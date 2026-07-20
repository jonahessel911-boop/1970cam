import { useCallback, useEffect, useState } from 'react'
import { motion, type PanInfo, AnimatePresence } from 'framer-motion'
import type { WifiNetwork } from '../data'
import {
  hashWifiPassword,
  isValidWifiPassword,
  provisionWifiLink,
  fetchWifiLinkStatus,
  wifiProvisionErrorMessage,
} from '../lib/wifiCredentials'

/** Format raw input into 1970-XXXX-XXXX */
export function formatCameraCode(raw: string): string {
  const cleaned = raw
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 12)
  const parts = [
    cleaned.slice(0, 4),
    cleaned.slice(4, 8),
    cleaned.slice(8, 12),
  ].filter(Boolean)
  return parts.join('-')
}

export function isCameraCodeComplete(formatted: string): boolean {
  return /^[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(formatted)
}

type CameraPairingSheetProps = {
  cameraLabel: string
  cameraNumber: string
  /** 'full' = pair then wifi; 'wifi-only' = reopen step 2 from settings */
  mode?: 'full' | 'wifi-only'
  /** Alleen gebruiken als dit SSID nog steeds in de buurt-scan staat */
  preferredSsid?: string
  onClose: () => void
  onSkipWifi: () => void
  /** ssid + passwordHash gaan naar camera/DB — nooit plaintext bewaren in parent */
  onWifiConnected: (payload: {
    ssid: string
    passwordHash: string
    passwordAlgo: 'sha256-proto'
  }) => void
}

type Step =
  | 'pair'
  | 'pair-success'
  | 'wifi'
  | 'pick-network'
  | 'connecting'
  | 'wifi-success'

export function CameraPairingSheet({
  cameraLabel,
  cameraNumber,
  mode = 'full',
  preferredSsid = '',
  onClose,
  onSkipWifi,
  onWifiConnected,
}: CameraPairingSheetProps) {
  const [step, setStep] = useState<Step>(mode === 'wifi-only' ? 'wifi' : 'pair')
  const [code, setCode] = useState('')
  const [network, setNetwork] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [scanning, setScanning] = useState(false)
  const [nearby, setNearby] = useState<WifiNetwork[]>([])
  const [scanLoading, setScanLoading] = useState(false)
  const [scanError, setScanError] = useState('')

  const pickBestNetwork = useCallback(
    (list: WifiNetwork[]) => {
      if (list.length === 0) return ''
      if (preferredSsid && list.some((n) => n.ssid === preferredSsid)) {
        return preferredSsid
      }
      const current = list.find((n) => n.current)
      return current?.ssid ?? list[0].ssid
    },
    [preferredSsid],
  )

  const [passwordError, setPasswordError] = useState('')
  const [pendingHash, setPendingHash] = useState<string | null>(null)

  const loadNearby = useCallback(async () => {
    setScanLoading(true)
    setScanError('')
    try {
      const res = await fetch('/api/wifi-networks')
      if (!res.ok) throw new Error('scan mislukt')
      const data = (await res.json()) as { networks?: WifiNetwork[] }
      const list = data.networks ?? []
      setNearby(list)
      setNetwork((prev) => {
        if (prev && list.some((n) => n.ssid === prev)) return prev
        return pickBestNetwork(list)
      })
    } catch {
      setNearby([])
      setNetwork('')
      setScanError(
        'Kon geen lokale netwerken vinden. Draai de app lokaal (npm run dev) en zet wifi aan.',
      )
    } finally {
      setScanLoading(false)
    }
  }, [pickBestNetwork])

  // Scan zodra we in wifi-flow komen
  useEffect(() => {
    if (step === 'wifi' || step === 'pick-network') {
      void loadNearby()
    }
  }, [step, loadNearby])

  useEffect(() => {
    if (step === 'pair-success') {
      const t = setTimeout(() => setStep('wifi'), 1000)
      return () => clearTimeout(t)
    }
    if (step === 'wifi-success') {
      const t = setTimeout(() => {
        if (!network || !pendingHash) return
        onWifiConnected({
          ssid: network,
          passwordHash: pendingHash,
          passwordAlgo: 'sha256-proto',
        })
      }, 1400)
      return () => clearTimeout(t)
    }
  }, [step, network, pendingHash, onWifiConnected])

  const handleDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.y > 100) onClose()
  }

  const title =
    step === 'pair' || step === 'pair-success'
      ? 'Koppel je camera'
      : step === 'pick-network'
        ? 'Kies netwerk'
        : 'Laat je camera thuis uploaden'

  const onKoppel = () => {
    if (!isCameraCodeComplete(code)) return
    setStep('pair-success')
  }

  const onScanQr = () => {
    setScanning(true)
    setTimeout(() => {
      setCode(formatCameraCode(`1970${cameraNumber}${cameraNumber}`))
      setScanning(false)
    }, 900)
  }

  const onVerbind = async () => {
    setPasswordError('')
    if (!network) return
    if (!nearby.some((n) => n.ssid === network)) {
      setScanError('Kies een netwerk dat nu in de buurt is.')
      setStep('pick-network')
      return
    }
    if (!isValidWifiPassword(password)) {
      setPasswordError(
        'Wifi-wachtwoord moet 8–63 tekens zijn (WPA). Dit wachtwoord gaat naar je camera.',
      )
      return
    }
    setStep('connecting')
    try {
      const result = await provisionWifiLink(network, password)
      if (!result.ok || !result.linked) {
        setStep('wifi')
        setPasswordError(wifiProvisionErrorMessage(result))
        return
      }
      const status = await fetchWifiLinkStatus(network)
      if (!status.linked) {
        setStep('wifi')
        setPasswordError(
          'Server heeft de wifi-koppeling nog niet bevestigd. Probeer opnieuw.',
        )
        return
      }
      const passwordHash = await hashWifiPassword(password)
      setPendingHash(passwordHash)
      setTimeout(() => setStep('wifi-success'), 800)
    } catch {
      setStep('wifi')
      setPasswordError('Kon wifi niet koppelen. Probeer opnieuw.')
    }
  }

  const canConnect =
    Boolean(network) &&
    isValidWifiPassword(password) &&
    nearby.some((n) => n.ssid === network)

  return (
    <motion.div
      className="absolute inset-0 z-[90] flex flex-col justify-end"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <button
        type="button"
        className="absolute inset-0 bg-black/30"
        onClick={onClose}
        aria-label="Sluiten"
      />
      <motion.div
        drag="y"
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={{ top: 0.04, bottom: 0.4 }}
        onDragEnd={handleDragEnd}
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={{ type: 'spring', stiffness: 320, damping: 34 }}
        className="relative flex max-h-[90%] flex-col rounded-t-[24px] bg-[var(--color-bg)]"
      >
        <div className="flex shrink-0 flex-col items-center px-5 pt-3 pb-2">
          <div className="mb-3 h-1 w-9 rounded-full bg-[var(--color-muted)]/30" />
          {step !== 'pair-success' &&
            step !== 'connecting' &&
            step !== 'wifi-success' && (
              <h3 className="text-[17px] font-medium">{title}</h3>
            )}
        </div>

        <div className="phone-scroll min-h-0 flex-1 overflow-y-auto px-5 pb-10">
          <AnimatePresence mode="wait">
            {step === 'pair' && (
              <motion.div
                key="pair"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.28 }}
              >
                <p className="mb-5 text-center text-[13px] leading-relaxed text-[var(--color-muted)]">
                  Scan de QR-code op je camera, of vul de code in die op de
                  onderkant en in de doos staat.
                </p>

                <button
                  type="button"
                  onClick={onScanQr}
                  disabled={scanning}
                  className="mb-4 flex w-full flex-col items-center gap-2 rounded-[16px] bg-[var(--color-surface)] py-7"
                >
                  <ViewfinderIcon spinning={scanning} />
                  <span className="text-[14px] font-medium">
                    {scanning ? 'Scannen…' : 'Scan QR-code'}
                  </span>
                </button>

                <div className="mb-4 flex items-center gap-3">
                  <div className="h-px flex-1 bg-[var(--color-ink)]/10" />
                  <span className="text-[12px] text-[var(--color-muted)]">of</span>
                  <div className="h-px flex-1 bg-[var(--color-ink)]/10" />
                </div>

                <input
                  value={code}
                  onChange={(e) => setCode(formatCameraCode(e.target.value))}
                  placeholder="1970-XXXX-XXXX"
                  autoCapitalize="characters"
                  autoCorrect="off"
                  spellCheck={false}
                  className="mb-5 w-full rounded-full bg-[var(--color-surface)] px-4 py-3.5 text-center text-[20px] font-medium tracking-[0.12em] outline-none placeholder:tracking-normal placeholder:text-[var(--color-muted)]"
                  style={{
                    caretColor: '#E8862A',
                    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
                  }}
                  aria-label="Cameracode"
                />

                <button
                  type="button"
                  onClick={onKoppel}
                  disabled={!isCameraCodeComplete(code)}
                  className="w-full rounded-full bg-[var(--color-ink)] py-3.5 text-[15px] font-medium text-[var(--color-bg)] disabled:opacity-35"
                >
                  Koppel
                </button>
              </motion.div>
            )}

            {step === 'pair-success' && (
              <motion.div
                key="pair-success"
                initial={{ scale: 0.92, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ type: 'spring', stiffness: 380, damping: 24 }}
                className="flex flex-col items-center px-4 py-10 text-center"
              >
                <MiniCamera />
                <p className="mt-5 text-[16px] font-medium leading-snug text-[var(--color-ink)]">
                  {cameraLabel} is nu van jou ✓
                </p>
              </motion.div>
            )}

            {(step === 'wifi' ||
              step === 'connecting' ||
              step === 'wifi-success') && (
              <motion.div
                key="wifi"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.28 }}
              >
                {step === 'wifi-success' ? (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex flex-col items-center px-2 py-10 text-center"
                  >
                    <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[#E8F5E9]">
                      <span className="text-[22px] text-[#2E7D32]">✓</span>
                    </div>
                    <p className="text-[15px] font-medium leading-snug text-[var(--color-ink)]">
                      ✓ nº {cameraNumber} heeft de wifi-gegevens ontvangen
                    </p>
                    <p className="mt-2 text-[13px] leading-relaxed text-[var(--color-muted)]">
                      Op <span className="text-[var(--color-ink)]">{network}</span>{' '}
                      checkt de camera ~elke 10 min. en uploadt dan zelf naar
                      je account.
                    </p>
                  </motion.div>
                ) : (
                  <>
                    <div className="mb-5 flex items-center justify-between rounded-[14px] bg-[var(--color-surface)] px-4 py-3.5">
                      <div className="min-w-0 flex-1">
                        <p className="text-[12px] text-[var(--color-muted)]">
                          Netwerk
                        </p>
                        <p className="truncate text-[15px] font-medium">
                          {scanLoading
                            ? 'Zoeken in de buurt…'
                            : network || 'Geen netwerk gekozen'}
                        </p>
                        {network && (
                          <p className="mt-0.5 text-[11px] text-[var(--color-muted)]">
                            Lokaal gevonden
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        disabled={step === 'connecting'}
                        onClick={() => setStep('pick-network')}
                        className="shrink-0 pl-3 text-[13px] font-medium text-[var(--color-accent)]"
                      >
                        {network ? 'wijzig' : 'kies'}
                      </button>
                    </div>

                    <label className="mb-1.5 block text-[13px] text-[var(--color-muted)]">
                      Wifi-wachtwoord
                    </label>
                    <div className="relative mb-3">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={(e) => {
                          setPassword(e.target.value)
                          setPasswordError('')
                        }}
                        disabled={step === 'connecting' || !network}
                        placeholder="Minimaal 8 tekens"
                        autoComplete="off"
                        className="w-full rounded-full bg-[var(--color-surface)] py-3.5 pl-4 pr-12 text-[15px] outline-none placeholder:text-[var(--color-muted)] disabled:opacity-60"
                        style={{ caretColor: '#E8862A' }}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-[var(--color-muted)]"
                        aria-label={
                          showPassword ? 'Verberg wachtwoord' : 'Toon wachtwoord'
                        }
                      >
                        <EyeIcon open={showPassword} />
                      </button>
                    </div>

                    <p className="mb-3 text-[13px] leading-relaxed text-[var(--color-muted)]">
                      Vul het wachtwoord van dit netwerk in. Dit wifi-wachtwoord
                      wordt veilig naar je camera gestuurd (niet in de app
                      bewaard als tekst). Je camera checkt ongeveer elke 10
                      minuten of dit netwerk in de buurt is, verbindt zelf, en
                      uploadt foto&apos;s naar je account — ook als je telefoon
                      er niet is. Daarna krijg je een melding.
                    </p>

                    {passwordError && (
                      <p className="mb-3 text-center text-[12px] text-[var(--color-accent)]">
                        {passwordError}
                      </p>
                    )}
                    {scanError && (
                      <p className="mb-3 text-center text-[12px] text-[var(--color-accent)]">
                        {scanError}
                      </p>
                    )}

                    <div className="flex gap-2.5">
                      <button
                        type="button"
                        onClick={onSkipWifi}
                        disabled={step === 'connecting'}
                        className="flex-1 rounded-full border border-[var(--color-muted)]/30 py-3.5 text-[14px] font-medium disabled:opacity-40"
                      >
                        Sla over
                      </button>
                      <button
                        type="button"
                        onClick={onVerbind}
                        disabled={!canConnect || step === 'connecting'}
                        className="flex flex-1 items-center justify-center gap-2 rounded-full bg-[var(--color-ink)] py-3.5 text-[14px] font-medium text-[var(--color-bg)] disabled:opacity-35"
                      >
                        {step === 'connecting' ? (
                          <>
                            <Spinner />
                            Camera verbindt...
                          </>
                        ) : (
                          'Verbind camera'
                        )}
                      </button>
                    </div>
                  </>
                )}
              </motion.div>
            )}

            {step === 'pick-network' && (
              <motion.div
                key="pick"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
              >
                <div className="mb-3 flex items-center justify-between">
                  <p className="text-[13px] text-[var(--color-muted)]">
                    {scanLoading
                      ? 'Scannen…'
                      : `${nearby.length} in de buurt`}
                  </p>
                  <button
                    type="button"
                    onClick={() => void loadNearby()}
                    className="text-[12px] font-medium text-[var(--color-accent)]"
                  >
                    Vernieuw
                  </button>
                </div>

                {scanLoading && (
                  <p className="py-8 text-center text-[14px] text-[var(--color-muted)]">
                    Lokale wifi zoeken…
                  </p>
                )}

                {!scanLoading && nearby.length === 0 && (
                  <p className="mb-4 px-1 py-6 text-center text-[13px] leading-relaxed text-[var(--color-muted)]">
                    Geen netwerken in de buurt gevonden. Alleen lokaal
                    vindbare wifi kan gekoppeld worden.
                  </p>
                )}

                <div className="mb-4 flex flex-col gap-1.5">
                  {nearby.map((n) => (
                    <button
                      key={n.ssid}
                      type="button"
                      onClick={() => {
                        setNetwork(n.ssid)
                        setPassword('')
                        setScanError('')
                        setStep('wifi')
                      }}
                      className="flex items-center justify-between rounded-[14px] bg-[var(--color-surface)] px-4 py-3.5 text-left"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-[15px] font-medium">
                          {n.ssid}
                        </p>
                        <p className="text-[12px] text-[var(--color-muted)]">
                          {n.current
                            ? 'Huidig netwerk'
                            : n.signal
                              ? n.signal
                              : n.secure
                                ? 'Beveiligd'
                                : 'Open'}
                        </p>
                      </div>
                      {n.ssid === network && (
                        <span className="text-[12px] text-[var(--color-accent)]">
                          Geselecteerd
                        </span>
                      )}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => setStep('wifi')}
                  className="w-full rounded-full border border-[var(--color-muted)]/30 py-3.5 text-[14px] font-medium"
                >
                  Terug
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </motion.div>
  )
}

function ViewfinderIcon({ spinning }: { spinning?: boolean }) {
  return (
    <motion.svg
      width="40"
      height="40"
      viewBox="0 0 40 40"
      fill="none"
      animate={spinning ? { rotate: 360 } : { rotate: 0 }}
      transition={
        spinning
          ? { repeat: Infinity, duration: 1.2, ease: 'linear' }
          : { duration: 0.2 }
      }
    >
      <path
        d="M6 14V10a4 4 0 0 1 4-4h4M26 6h4a4 4 0 0 1 4 4v4M34 26v4a4 4 0 0 1-4 4h-4M14 34H10a4 4 0 0 1-4-4v-4"
        stroke="#1C1A17"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <circle cx="20" cy="20" r="7" stroke="#E8862A" strokeWidth="2" />
    </motion.svg>
  )
}

function MiniCamera() {
  return (
    <svg width="56" height="42" viewBox="0 0 56 42" fill="none">
      <rect
        x="2"
        y="8"
        width="40"
        height="28"
        rx="5"
        stroke="#1C1A17"
        strokeWidth="1.8"
      />
      <circle cx="22" cy="22" r="8" stroke="#1C1A17" strokeWidth="1.8" />
      <circle cx="22" cy="22" r="3.5" fill="#E8862A" />
      <path
        d="M14 8V5.5A2.5 2.5 0 0 1 16.5 3h9A2.5 2.5 0 0 1 28 5.5V8"
        stroke="#1C1A17"
        strokeWidth="1.8"
      />
      <rect x="44" y="14" width="10" height="14" rx="2" fill="#1C1A17" />
    </svg>
  )
}

function EyeIcon({ open }: { open: boolean }) {
  if (open) {
    return (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
        <path
          d="M2.5 12s3.5-6.5 9.5-6.5S21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"
          stroke="currentColor"
          strokeWidth="1.5"
        />
        <circle cx="12" cy="12" r="2.5" stroke="currentColor" strokeWidth="1.5" />
      </svg>
    )
  }
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
      <path
        d="M3 3l18 18M10.5 10.6A2.5 2.5 0 0 0 13.4 13.5M7 7.2C4.4 8.7 2.5 12 2.5 12S6 18.5 12 18.5c1.6 0 3-.3 4.2-.8M16.8 15.2C19.2 13.7 21.5 12 21.5 12S18 5.5 12 5.5c-.7 0-1.4.1-2 .2"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  )
}

function Spinner() {
  return (
    <motion.span
      className="inline-block h-3.5 w-3.5 rounded-full border-2 border-white/30 border-t-white"
      animate={{ rotate: 360 }}
      transition={{ repeat: Infinity, duration: 0.8, ease: 'linear' }}
    />
  )
}
