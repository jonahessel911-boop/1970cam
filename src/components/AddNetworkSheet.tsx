import { useEffect, useState } from 'react'
import { motion, type PanInfo } from 'framer-motion'
import type { WifiNetwork } from '../data'

type AddNetworkSheetProps = {
  pairingCode: string
  existingSsids: string[]
  onClose: () => void
  onPaired: (ssid: string) => void
}

export function AddNetworkSheet({
  pairingCode,
  existingSsids,
  onClose,
  onPaired,
}: AddNetworkSheetProps) {
  const [networks, setNetworks] = useState<WifiNetwork[]>([])
  const [loading, setLoading] = useState(true)
  const [source, setSource] = useState('')
  const [selected, setSelected] = useState<string | null>(null)
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [step, setStep] = useState<'list' | 'code' | 'done'>('list')

  const load = async () => {
    setLoading(true)
    setError('')
    try {
      const res = await fetch('/api/wifi-networks')
      if (!res.ok) throw new Error('scan mislukt')
      const data = (await res.json()) as {
        networks: WifiNetwork[]
        source: string
      }
      setNetworks(data.networks ?? [])
      setSource(data.source)
    } catch {
      setNetworks([])
      setSource('error')
      setError(
        'Kon netwerken niet scannen. Draai de app lokaal (npm run dev) om echte wifi te zien.',
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
  }, [])

  const handleDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.y > 100) onClose()
  }

  const submitCode = () => {
    if (!selected) return
    if (code.trim() !== pairingCode) {
      setError(`Onjuiste code. Tip voor dit prototype: ${pairingCode}`)
      return
    }
    setError('')
    setStep('done')
    setTimeout(() => onPaired(selected), 1100)
  }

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
        className="relative flex max-h-[88%] flex-col rounded-t-[24px] bg-[var(--color-bg)]"
      >
        <div className="flex shrink-0 flex-col items-center px-5 pt-3 pb-3">
          <div className="mb-3 h-1 w-9 rounded-full bg-[var(--color-muted)]/30" />
          <h3 className="text-[17px] font-medium">
            {step === 'list' && 'Voeg netwerk toe'}
            {step === 'code' && 'Koppelcamera-code'}
            {step === 'done' && 'Gekoppeld'}
          </h3>
          {step === 'list' && (
            <p className="mt-1 text-center text-[13px] text-[var(--color-muted)]">
              Lokale wifi in de buurt. Je camera uploadt foto&apos;s naar je
              account zodra die hierop zit.
            </p>
          )}
        </div>

        {step === 'list' && (
          <>
            <div className="flex items-center justify-between px-5 pb-2">
              <span className="text-[11px] text-[var(--color-muted)]">
                {loading
                  ? 'Scannen…'
                  : source === 'local-scan'
                    ? `${networks.length} netwerken gevonden`
                    : 'Geen scan'}
              </span>
              <button
                type="button"
                onClick={() => void load()}
                className="text-[12px] font-medium text-[var(--color-accent)]"
              >
                Vernieuw
              </button>
            </div>

            <div className="phone-scroll min-h-0 flex-1 overflow-y-auto px-3 pb-28">
              {loading && (
                <p className="py-12 text-center text-[14px] text-[var(--color-muted)]">
                  Wifi-netwerken zoeken…
                </p>
              )}
              {!loading && error && (
                <p className="px-2 py-8 text-center text-[13px] leading-relaxed text-[var(--color-muted)]">
                  {error}
                </p>
              )}
              {!loading &&
                !error &&
                networks.map((n) => {
                  const already = existingSsids.includes(n.ssid)
                  return (
                    <button
                      key={n.ssid}
                      type="button"
                      disabled={already}
                      onClick={() => {
                        setSelected(n.ssid)
                        setStep('code')
                        setCode('')
                        setError('')
                      }}
                      className="mb-1.5 flex w-full items-center gap-3 rounded-[14px] bg-[var(--color-surface)] px-4 py-3.5 text-left disabled:opacity-45"
                    >
                      <WifiGlyph />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[15px] font-medium">
                          {n.ssid}
                        </p>
                        <p className="text-[12px] text-[var(--color-muted)]">
                          {already
                            ? 'Al gekoppeld'
                            : n.current
                              ? 'Huidig netwerk'
                              : n.signal
                                ? n.signal
                                : n.secure
                                  ? 'Beveiligd'
                                  : 'Open'}
                        </p>
                      </div>
                      {!already && (
                        <span className="text-[12px] text-[var(--color-accent)]">
                          Kies
                        </span>
                      )}
                    </button>
                  )
                })}
            </div>
          </>
        )}

        {step === 'code' && selected && (
          <div className="px-5 pb-28 pt-2">
            <p className="mb-1 text-[13px] text-[var(--color-muted)]">
              Netwerk
            </p>
            <p className="mb-5 text-[16px] font-medium">{selected}</p>
            <p className="mb-3 text-[13px] leading-relaxed text-[var(--color-muted)]">
              Vul de code in die op je camera staat (of in de doos). Daarna
              uploadt nº {pairingCode} automatisch naar dit account op dit
              netwerk.
            </p>
            <input
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              inputMode="numeric"
              placeholder="Code"
              className="mb-3 w-full rounded-[14px] bg-[var(--color-surface)] px-4 py-3.5 text-center text-[22px] font-medium tracking-[0.35em] outline-none placeholder:tracking-normal placeholder:text-[var(--color-muted)]"
              style={{ caretColor: '#E8862A' }}
            />
            {error && (
              <p className="mb-3 text-center text-[12px] text-[var(--color-accent)]">
                {error}
              </p>
            )}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setStep('list')
                  setError('')
                }}
                className="flex-1 rounded-full border border-[var(--color-muted)]/30 py-3.5 text-[14px] font-medium"
              >
                Terug
              </button>
              <button
                type="button"
                onClick={submitCode}
                disabled={code.length < 3}
                className="flex-1 rounded-full bg-[var(--color-ink)] py-3.5 text-[14px] font-medium text-[var(--color-bg)] disabled:opacity-35"
              >
                Koppel
              </button>
            </div>
          </div>
        )}

        {step === 'done' && (
          <div className="flex flex-col items-center px-8 pb-28 pt-8 text-center">
            <p className="font-script text-[32px]">Klaar</p>
            <p className="mt-3 text-[14px] leading-relaxed text-[var(--color-muted)]">
              Camera uploadt naar je account zodra die verbonden is met{' '}
              <span className="text-[var(--color-ink)]">{selected}</span>.
            </p>
          </div>
        )}
      </motion.div>
    </motion.div>
  )
}

function WifiGlyph() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" className="text-[var(--color-muted)]">
      <path
        d="M12 18.5a1.25 1.25 0 1 1 0 2.5 1.25 1.25 0 0 1 0-2.5Z"
        fill="currentColor"
      />
      <path
        d="M8.2 15.2a5.4 5.4 0 0 1 7.6 0M5 12a9.2 9.2 0 0 1 14 0M2.2 8.5a13.2 13.2 0 0 1 19.6 0"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  )
}
