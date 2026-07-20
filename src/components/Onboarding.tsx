import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ORDER_MOCK, type WifiNetwork } from '../data'
import {
  formatCameraCode,
  isCameraCodeComplete,
} from './CameraPairingSheet'
import {
  fetchWifiLinkStatus,
  hashWifiPassword,
  isValidWifiPassword,
  provisionWifiLink,
  wifiProvisionErrorMessage,
} from '../lib/wifiCredentials'
import { FilmPhoto } from './FilmPhoto'

type OnboardingProps = {
  onComplete: (payload: {
    displayName: string
    ssid: string
    passwordHash: string
  }) => void
}

type Step =
  | 'login'
  | 'password'
  | 'camera-code'
  | 'welcome'
  | 'wifi'
  | 'wifi-check'
  | 'first-photo'

export function Onboarding({ onComplete }: OnboardingProps) {
  const [step, setStep] = useState<Step>('login')
  const [email] = useState(ORDER_MOCK.email)
  const [password, setPassword] = useState('')
  const [loginError, setLoginError] = useState('')
  const [pw1, setPw1] = useState('')
  const [pw2, setPw2] = useState('')
  const [pwError, setPwError] = useState('')
  const [code, setCode] = useState('')
  const [manualCode, setManualCode] = useState(false)
  const [scanning, setScanning] = useState(false)
  const [displayName, setDisplayName] = useState<string>(ORDER_MOCK.displayName)
  const [editingName, setEditingName] = useState(false)
  const [pairSuccess, setPairSuccess] = useState(false)
  const [network, setNetwork] = useState('')
  const [nearby, setNearby] = useState<WifiNetwork[]>([])
  const [scanLoading, setScanLoading] = useState(false)
  const [scanError, setScanError] = useState('')
  const [pickNetwork, setPickNetwork] = useState(false)
  const [wifiPassword, setWifiPassword] = useState('')
  const [showWifiPw, setShowWifiPw] = useState(false)
  const [wifiPwError, setWifiPwError] = useState('')
  const wifiPwRef = useRef<HTMLInputElement>(null)
  const nameRef = useRef<HTMLInputElement>(null)
  const logoTapsRef = useRef(0)

  // WiFi check — alleen door na backend linked: true
  const [checkPhase, setCheckPhase] = useState<0 | 1 | 2 | 3 | 'fail' | 'ok'>(0)
  const [forceFail, setForceFail] = useState(false)
  const [checkFailMessage, setCheckFailMessage] = useState(
    'Verbinden mislukt. Controleer je wifi-wachtwoord.',
  )
  const [linkEventId, setLinkEventId] = useState<string | undefined>()

  // First photo develop
  const [photoReady, setPhotoReady] = useState(false)
  const [develop, setDevelop] = useState(0)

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
        const current = list.find((n) => n.current)
        return current?.ssid ?? list[0]?.ssid ?? ''
      })
      if (list.length === 0) {
        setScanError(
          'Geen wifi-netwerken in de buurt. Draai lokaal (npm run dev) met wifi aan.',
        )
      }
    } catch {
      setNearby([])
      setNetwork('')
      setScanError(
        'Kon netwerken niet scannen. Voor een echte koppeling: npm run dev op je Mac.',
      )
    } finally {
      setScanLoading(false)
    }
  }, [])

  useEffect(() => {
    if (editingName) nameRef.current?.focus()
  }, [editingName])

  useEffect(() => {
    if (step === 'wifi' || step === 'wifi-check') {
      if (step === 'wifi') void loadNearby()
    }
  }, [step, loadNearby])

  useEffect(() => {
    if (step !== 'wifi-check') return
    setCheckPhase(0)
    setLinkEventId(undefined)
    setCheckFailMessage('Verbinden mislukt. Controleer je wifi-wachtwoord.')
    let cancelled = false
    const run = async () => {
      await wait(200)
      if (cancelled) return
      setCheckPhase(1) // credentials naar camera
      await wait(900)
      if (cancelled) return
      setCheckPhase(2) // echte join + backend signaal

      if (forceFail) {
        await wait(1200)
        if (cancelled) return
        setCheckFailMessage('Verbinden mislukt. Controleer je wifi-wachtwoord.')
        setCheckPhase('fail')
        return
      }

      const result = await provisionWifiLink(network, wifiPassword)
      if (cancelled) return

      if (!result.ok || !result.linked) {
        setCheckFailMessage(wifiProvisionErrorMessage(result))
        setCheckPhase('fail')
        return
      }

      setLinkEventId(result.eventId)

      // Bevestig nogmaals via status-endpoint (server is source of truth)
      const status = await fetchWifiLinkStatus(network)
      if (cancelled) return
      if (!status.linked) {
        setCheckFailMessage(
          'Server heeft nog geen wifi-signaal bevestigd. Probeer opnieuw.',
        )
        setCheckPhase('fail')
        return
      }

      setCheckPhase(3)
      await wait(900)
      if (cancelled) return
      setCheckPhase('ok')
    }
    void run()
    return () => {
      cancelled = true
    }
  }, [step, forceFail, network, wifiPassword])

  useEffect(() => {
    if (step !== 'first-photo') return
    setPhotoReady(false)
    setDevelop(0)
    const t1 = setTimeout(() => setDevelop(1), 400)
    const t2 = setTimeout(() => setDevelop(2), 1400)
    const t3 = setTimeout(() => setDevelop(3), 2400)
    const t4 = setTimeout(() => setPhotoReady(true), 3000)
    return () => {
      clearTimeout(t1)
      clearTimeout(t2)
      clearTimeout(t3)
      clearTimeout(t4)
    }
  }, [step])

  const onLogin = () => {
    if (!password.trim()) {
      setLoginError('Vul je tijdelijke wachtwoord in.')
      return
    }
    setLoginError('')
    setStep('password')
  }

  const onSetPassword = () => {
    if (pw1.length < 8) {
      setPwError('Minimaal 8 tekens.')
      return
    }
    if (pw1 !== pw2) {
      setPwError('Wachtwoorden komen niet overeen.')
      return
    }
    setPwError('')
    setStep('camera-code')
  }

  const onScanCode = () => {
    setScanning(true)
    setTimeout(() => {
      setCode(ORDER_MOCK.pairingCode)
      setScanning(false)
      setStep('welcome')
    }, 1000)
  }

  const onSubmitCode = () => {
    if (!isCameraCodeComplete(code)) return
    setStep('welcome')
  }

  const onPairCamera = () => {
    setPairSuccess(true)
    setTimeout(() => {
      setPairSuccess(false)
      setStep('wifi')
    }, 1400)
  }

  const onConnectWifi = async () => {
    if (!network) {
      setWifiPwError('Kies eerst een wifi-netwerk in de buurt.')
      return
    }
    if (!nearby.some((n) => n.ssid === network)) {
      setWifiPwError('Kies een netwerk dat nu zichtbaar is.')
      void loadNearby()
      return
    }
    if (!isValidWifiPassword(wifiPassword)) {
      setWifiPwError('Wachtwoord minstens 8 tekens (WPA).')
      return
    }
    setWifiPwError('')
    setStep('wifi-check')
  }

  const onRetryWifi = () => {
    setForceFail(false)
    setStep('wifi')
    setTimeout(() => wifiPwRef.current?.focus(), 350)
  }

  const onFinish = async () => {
    const hash = await hashWifiPassword(wifiPassword)
    onComplete({
      displayName,
      ssid: network,
      passwordHash: hash,
    })
  }

  return (
    <div className="absolute inset-0 z-[5] flex flex-col bg-[var(--color-bg)]">
      <div className="phone-safe-top flex items-center justify-between px-4 pt-1">
        <button
          type="button"
          onClick={() => {
            logoTapsRef.current += 1
            if (logoTapsRef.current >= 5) {
              logoTapsRef.current = 0
              setForceFail((v) => !v)
            }
          }}
          className="font-script text-[18px] text-[var(--color-ink)]"
        >
          1970cam
        </button>
        {forceFail && step === 'wifi' && (
          <span className="rounded-full bg-[var(--color-accent)]/15 px-2 py-0.5 text-[10px] text-[var(--color-accent)]">
            fail-mock aan
          </span>
        )}
      </div>

      <div className="phone-scroll relative min-h-0 flex-1 overflow-y-auto">
        <AnimatePresence mode="wait">
          {step === 'login' && (
            <Screen key="login">
              <h1 className="text-[28px] font-medium tracking-tight">Log in</h1>
              <p className="mt-2 text-[14px] text-[var(--color-muted)]">
                Je account staat klaar via je bestelling.
              </p>
              <label className="mt-8 mb-1.5 block text-[13px] text-[var(--color-muted)]">
                E-mail
              </label>
              <input
                value={email}
                readOnly
                className="mb-4 w-full rounded-full bg-[var(--color-surface)] px-4 py-3.5 text-[15px] outline-none"
              />
              <label className="mb-1.5 block text-[13px] text-[var(--color-muted)]">
                Wachtwoord
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Tijdelijk wachtwoord"
                className="w-full rounded-full bg-[var(--color-surface)] px-4 py-3.5 text-[15px] outline-none placeholder:text-[var(--color-muted)]"
              />
              <p className="mt-2 text-[12px] leading-relaxed text-[var(--color-muted)]">
                Je tijdelijke wachtwoord staat in je bestelbevestiging.
              </p>
              {loginError && (
                <p className="mt-2 text-[12px] text-[var(--color-accent)]">
                  {loginError}
                </p>
              )}
              <PrimaryButton className="mt-8" onClick={onLogin}>
                Log in
              </PrimaryButton>
            </Screen>
          )}

          {step === 'password' && (
            <Screen key="password">
              <h1 className="text-[26px] font-medium tracking-tight">
                Kies je eigen wachtwoord
              </h1>
              <p className="mt-2 text-[14px] text-[var(--color-muted)]">
                Minimaal 8 tekens. Dit vervangt je tijdelijke wachtwoord.
              </p>
              <label className="mt-8 mb-1.5 block text-[13px] text-[var(--color-muted)]">
                Nieuw wachtwoord
              </label>
              <input
                type="password"
                value={pw1}
                onChange={(e) => setPw1(e.target.value)}
                className="mb-4 w-full rounded-full bg-[var(--color-surface)] px-4 py-3.5 text-[15px] outline-none"
              />
              <label className="mb-1.5 block text-[13px] text-[var(--color-muted)]">
                Herhaal wachtwoord
              </label>
              <input
                type="password"
                value={pw2}
                onChange={(e) => setPw2(e.target.value)}
                className="w-full rounded-full bg-[var(--color-surface)] px-4 py-3.5 text-[15px] outline-none"
              />
              {pwError && (
                <p className="mt-2 text-[12px] text-[var(--color-accent)]">
                  {pwError}
                </p>
              )}
              <PrimaryButton className="mt-8" onClick={onSetPassword}>
                Doorgaan
              </PrimaryButton>
            </Screen>
          )}

          {step === 'camera-code' && (
            <Screen key="camera-code">
              <h1 className="text-[24px] font-medium tracking-tight leading-snug">
                Scan de QR-code op je camera
              </h1>
              <button
                type="button"
                onClick={onScanCode}
                disabled={scanning}
                className="mt-10 flex w-full flex-col items-center gap-3 rounded-[20px] bg-[var(--color-surface)] py-14"
              >
                <motion.div
                  animate={scanning ? { opacity: [1, 0.35, 1] } : {}}
                  transition={{ repeat: Infinity, duration: 0.85 }}
                >
                  <BigQr />
                </motion.div>
                <span className="text-[15px] font-medium">
                  {scanning ? 'Scannen…' : 'QR-code scannen'}
                </span>
              </button>

              {!manualCode ? (
                <button
                  type="button"
                  onClick={() => setManualCode(true)}
                  className="mt-6 w-full text-center text-[14px] font-medium text-[var(--color-accent)]"
                >
                  Code handmatig invullen
                </button>
              ) : (
                <div className="mt-6">
                  <input
                    value={code}
                    onChange={(e) => setCode(formatCameraCode(e.target.value))}
                    placeholder="1970-XXXX-XXXX"
                    autoCapitalize="characters"
                    className="mb-4 w-full rounded-full bg-[var(--color-surface)] px-4 py-3.5 text-center text-[18px] font-medium tracking-[0.12em] outline-none placeholder:tracking-normal placeholder:text-[var(--color-muted)]"
                  />
                  <PrimaryButton
                    disabled={!isCameraCodeComplete(code)}
                    onClick={onSubmitCode}
                  >
                    Doorgaan
                  </PrimaryButton>
                </div>
              )}
            </Screen>
          )}

          {step === 'welcome' && (
            <Screen key="welcome" center>
              <AnimatePresence mode="wait">
                {pairSuccess ? (
                  <motion.div
                    key="ok"
                    initial={{ opacity: 0, scale: 0.88 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ type: 'spring', stiffness: 420, damping: 18 }}
                    className="text-center"
                  >
                    <p className="text-[20px] font-medium leading-snug">
                      nº {ORDER_MOCK.cameraSerial} is gekoppeld aan jouw telefoon
                      ✓
                    </p>
                  </motion.div>
                ) : (
                  <motion.div
                    key="form"
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className="flex w-full flex-col items-center"
                  >
                    <div className="flex flex-wrap items-baseline justify-center gap-x-1">
                      <span className="text-[34px] font-medium tracking-tight">
                        Welkom,{' '}
                      </span>
                      {editingName ? (
                        <input
                          ref={nameRef}
                          value={displayName}
                          onChange={(e) => setDisplayName(e.target.value)}
                          onBlur={() => {
                            if (!displayName.trim()) setDisplayName(ORDER_MOCK.displayName)
                            setEditingName(false)
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              ;(e.target as HTMLInputElement).blur()
                            }
                          }}
                          className="max-w-[160px] border-b-2 border-[var(--color-accent)] bg-transparent text-[34px] font-medium tracking-tight outline-none"
                        />
                      ) : (
                        <button
                          type="button"
                          onClick={() => setEditingName(true)}
                          className="inline-flex items-baseline gap-1.5 text-[34px] font-medium tracking-tight"
                        >
                          {displayName}
                          <PencilIcon />
                        </button>
                      )}
                    </div>

                    <div className="mt-10 flex flex-col items-center">
                      <SmallCamera />
                      <p className="mt-3 text-[16px] font-medium">
                        {ORDER_MOCK.cameraLabel}
                      </p>
                    </div>

                    <PrimaryButton className="mt-12 w-full" onClick={onPairCamera}>
                      Koppel deze camera
                    </PrimaryButton>
                  </motion.div>
                )}
              </AnimatePresence>
            </Screen>
          )}

          {step === 'wifi' && (
            <Screen key="wifi">
              <h1 className="text-[24px] font-medium tracking-tight leading-snug">
                Verbind je camera met thuis
              </h1>
              <p className="mt-2 text-[13px] leading-relaxed text-[var(--color-muted)]">
                Vul het echte wifi-wachtwoord in. De camera (sim) probeert te
                joinen; pas na een succes-signaal in de backend zie je
                &quot;gekoppeld&quot;.
              </p>

              {!pickNetwork ? (
                <>
                  <div className="mt-6 flex items-center justify-between rounded-[14px] bg-[var(--color-surface)] px-4 py-3.5">
                    <div className="min-w-0">
                      <p className="text-[12px] text-[var(--color-muted)]">
                        Netwerk in de buurt
                      </p>
                      <p className="truncate text-[15px] font-medium">
                        {scanLoading
                          ? 'Zoeken…'
                          : network || 'Geen netwerk gekozen'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        void loadNearby()
                        setPickNetwork(true)
                      }}
                      className="shrink-0 pl-3 text-[13px] font-medium text-[var(--color-accent)]"
                    >
                      wijzig
                    </button>
                  </div>

                  <label className="mt-5 mb-1.5 block text-[13px] text-[var(--color-muted)]">
                    Wifi-wachtwoord
                  </label>
                  <div className="relative">
                    <input
                      ref={wifiPwRef}
                      type={showWifiPw ? 'text' : 'password'}
                      value={wifiPassword}
                      onChange={(e) => setWifiPassword(e.target.value)}
                      autoComplete="current-password"
                      className="w-full rounded-full bg-[var(--color-surface)] py-3.5 pl-4 pr-12 text-[15px] outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowWifiPw((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-[13px] text-[var(--color-muted)]"
                    >
                      {showWifiPw ? 'Verberg' : 'Toon'}
                    </button>
                  </div>
                  <p className="mt-3 text-[13px] leading-relaxed text-[var(--color-muted)]">
                    Zonder geslaagde wifi-join geen uploads. Verkeerd wachtwoord
                    = geen koppeling in de database.
                  </p>
                  {(wifiPwError || scanError) && (
                    <p className="mt-2 text-[12px] text-[var(--color-accent)]">
                      {wifiPwError || scanError}
                    </p>
                  )}
                  <PrimaryButton
                    className="mt-8"
                    disabled={!network || scanLoading}
                    onClick={() => void onConnectWifi()}
                  >
                    Verbind camera
                  </PrimaryButton>
                </>
              ) : (
                <div className="mt-6 space-y-2">
                  <div className="mb-3 flex items-center justify-between">
                    <p className="text-[13px] text-[var(--color-muted)]">
                      Kies een netwerk in de buurt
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
                    <p className="py-6 text-center text-[14px] text-[var(--color-muted)]">
                      Scannen…
                    </p>
                  )}
                  {!scanLoading && nearby.length === 0 && (
                    <p className="py-6 text-center text-[13px] text-[var(--color-muted)]">
                      {scanError || 'Geen netwerken gevonden.'}
                    </p>
                  )}
                  {nearby.map((n) => (
                    <button
                      key={n.ssid}
                      type="button"
                      onClick={() => {
                        setNetwork(n.ssid)
                        setPickNetwork(false)
                      }}
                      className="flex w-full items-center justify-between rounded-[14px] bg-[var(--color-surface)] px-4 py-3.5 text-left"
                    >
                      <span className="text-[15px] font-medium">{n.ssid}</span>
                      <span className="text-[12px] text-[var(--color-muted)]">
                        {n.current ? 'huidig' : n.signal ?? ''}
                      </span>
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setPickNetwork(false)}
                    className="mt-4 w-full py-3 text-[14px] text-[var(--color-muted)]"
                  >
                    Annuleren
                  </button>
                </div>
              )}
            </Screen>
          )}

          {step === 'wifi-check' && (
            <WifiCheckScreen
              key="wifi-check"
              network={network}
              serial={ORDER_MOCK.cameraSerial}
              phase={checkPhase}
              failMessage={checkFailMessage}
              linkEventId={linkEventId}
              onNext={() => setStep('first-photo')}
              onRetry={onRetryWifi}
            />
          )}

          {step === 'first-photo' && (
            <Screen key="first-photo" center>
              <h1 className="text-center text-[22px] font-medium leading-snug tracking-tight">
                Pak je camera en maak een foto. Wij doen de rest.
              </h1>

              <div className="relative mt-10 aspect-[3/4] w-[210px] overflow-hidden rounded-[14px] bg-[var(--color-surface)] shadow-[0_12px_40px_rgba(28,26,23,0.12)]">
                <motion.div
                  className="absolute inset-0"
                  animate={{
                    filter:
                      develop >= 2
                        ? 'sepia(0.35) saturate(0.85) contrast(1.05)'
                        : develop >= 1
                          ? 'sepia(0.1) saturate(0.4) brightness(1.25)'
                          : 'saturate(0) brightness(1.45)',
                    opacity: develop >= 1 ? 1 : 0.35,
                  }}
                  transition={{ duration: 1.1 }}
                >
                  <FilmPhoto
                    src="https://picsum.photos/seed/1970camfirst/600/800"
                    dateStamp={develop >= 3 ? "20 07 '26" : ''}
                    className="h-full w-full"
                  />
                </motion.div>
                {develop < 3 && (
                  <motion.div
                    className="pointer-events-none absolute inset-0 bg-[#FAF7F2]/70"
                    animate={{ opacity: develop >= 2 ? 0 : develop >= 1 ? 0.35 : 0.7 }}
                    transition={{ duration: 1 }}
                  />
                )}
              </div>

              {photoReady && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mt-8 flex w-full flex-col items-center"
                >
                  <p className="text-[16px] font-medium">
                    Je eerste foto staat erop ✓
                  </p>
                  <PrimaryButton className="mt-6 w-full" onClick={() => void onFinish()}>
                    Naar mijn rol
                  </PrimaryButton>
                </motion.div>
              )}
            </Screen>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}

function WifiCheckScreen({
  network,
  serial,
  phase,
  failMessage,
  linkEventId,
  onNext,
  onRetry,
}: {
  network: string
  serial: string
  phase: 0 | 1 | 2 | 3 | 'fail' | 'ok'
  failMessage: string
  linkEventId?: string
  onNext: () => void
  onRetry: () => void
}) {
  const steps = [
    {
      id: 1 as const,
      label: 'Wachtwoord doorgeven aan camera...',
      icon: <BluetoothIcon />,
    },
    {
      id: 2 as const,
      label: `Camera verbindt met ${network || 'wifi'}...`,
      icon: <WifiIcon />,
    },
    {
      id: 3 as const,
      label: 'Succes-signaal van de server...',
      icon: <CloudIcon />,
    },
  ]

  const failed = phase === 'fail'
  const success = phase === 'ok'
  const activeNum = typeof phase === 'number' ? phase : success ? 3 : failed ? 2 : 0

  return (
    <motion.div
      className="flex min-h-full flex-col px-6 pb-10 pt-6"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <h1 className="text-[22px] font-medium tracking-tight">Wifi-check</h1>
      <p className="mt-2 text-[13px] text-[var(--color-muted)]">
        Zonder geslaagde check kan nº {serial} geen foto&apos;s uploaden.
      </p>

      <div className="mt-10 flex-1 space-y-4">
        {steps.map((s) => {
          const done =
            success ||
            (typeof phase === 'number' && phase > s.id) ||
            (failed && s.id < 2)
          const active = activeNum === s.id && !success
          const isFailStep = failed && s.id === 2
          return (
            <motion.div
              key={s.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{
                opacity: activeNum >= s.id || success || (failed && s.id <= 2) ? 1 : 0.25,
                y: 0,
                x: isFailStep ? [0, -8, 8, -6, 6, 0] : 0,
              }}
              transition={{
                opacity: { duration: 0.35 },
                x: isFailStep
                  ? { duration: 0.45, delay: 0.1 }
                  : undefined,
              }}
              className="flex items-center gap-3 rounded-[14px] bg-[var(--color-surface)] px-4 py-3.5"
            >
              <div
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
                style={{
                  background: isFailStep
                    ? 'rgba(232,134,42,0.18)'
                    : done || active
                      ? 'rgba(232,134,42,0.12)'
                      : 'rgba(28,26,23,0.04)',
                }}
              >
                {s.icon}
              </div>
              <p
                className={`text-[14px] leading-snug ${
                  isFailStep
                    ? 'font-medium text-[var(--color-accent)]'
                    : 'text-[var(--color-ink)]'
                }`}
              >
                {s.label}
                {active && !isFailStep && (
                  <motion.span
                    className="ml-1 inline-block"
                    animate={{ opacity: [1, 0.2, 1] }}
                    transition={{ repeat: Infinity, duration: 1 }}
                  >
                    ···
                  </motion.span>
                )}
                {done && !isFailStep && !active && (
                  <span className="ml-1 text-[var(--color-accent)]">✓</span>
                )}
              </p>
            </motion.div>
          )
        })}
      </div>

      {failed && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-6"
        >
          <p className="text-center text-[15px] font-medium leading-snug">
            {failMessage}
          </p>
          <PrimaryButton className="mt-5" onClick={onRetry}>
            Opnieuw proberen
          </PrimaryButton>
        </motion.div>
      )}

      {success && (
        <motion.div
          initial={{ opacity: 0, scale: 0.92 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: 'spring', stiffness: 400, damping: 18 }}
          className="mt-6 flex flex-col items-center text-center"
        >
          <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-[var(--color-accent)]/15">
            <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
              <path
                d="M8 16.5l5 5L24 10"
                stroke="#E8862A"
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
          <p className="text-[17px] font-medium leading-snug">
            Verbonden ✓ — nº {serial} kan nu foto&apos;s uploaden.
          </p>
          {linkEventId ? (
            <p className="mt-2 text-[11px] text-[var(--color-muted)]">
              Backend-signaal · {linkEventId.slice(0, 8)}…
            </p>
          ) : null}
          <PrimaryButton className="mt-6 w-full" onClick={onNext}>
            Volgende
          </PrimaryButton>
        </motion.div>
      )}
    </motion.div>
  )
}

function Screen({
  children,
  center,
}: {
  children: ReactNode
  center?: boolean
}) {
  return (
    <motion.div
      className={`flex min-h-full flex-col px-6 pb-10 pt-4 ${
        center ? 'items-center justify-center' : ''
      }`}
      initial={{ opacity: 0, x: 24 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -18 }}
      transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  )
}

function PrimaryButton({
  children,
  onClick,
  className = '',
  disabled,
}: {
  children: ReactNode
  onClick?: () => void
  className?: string
  disabled?: boolean
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`rounded-full bg-[var(--color-ink)] py-3.5 text-[15px] font-medium text-[var(--color-bg)] disabled:opacity-35 ${className}`}
    >
      {children}
    </button>
  )
}

function wait(ms: number) {
  return new Promise((r) => setTimeout(r, ms))
}

function PencilIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" className="mb-1 inline">
      <path
        d="M12.5 3.5l2 2M3 15l.7-3.2L12.2 3.3a1.4 1.4 0 0 1 2 2L5.7 13.8 3 15z"
        stroke="#E8862A"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function SmallCamera() {
  return (
    <svg width="72" height="52" viewBox="0 0 72 52" fill="none">
      <rect x="6" y="12" width="50" height="32" rx="5" stroke="#1C1A17" strokeWidth="1.8" />
      <circle cx="31" cy="28" r="9" stroke="#1C1A17" strokeWidth="1.8" />
      <circle cx="31" cy="28" r="4" fill="#E8862A" opacity="0.55" />
      <path
        d="M18 12V9.5A2.5 2.5 0 0 1 20.5 7h10A2.5 2.5 0 0 1 33 9.5V12"
        stroke="#1C1A17"
        strokeWidth="1.8"
      />
      <rect x="58" y="20" width="8" height="14" rx="1.5" fill="#E8862A" opacity="0.75" />
    </svg>
  )
}

function BigQr() {
  return (
    <svg width="72" height="72" viewBox="0 0 72 72" fill="none">
      <rect x="8" y="8" width="22" height="22" rx="3" stroke="#1C1A17" strokeWidth="2" />
      <rect x="42" y="8" width="22" height="22" rx="3" stroke="#1C1A17" strokeWidth="2" />
      <rect x="8" y="42" width="22" height="22" rx="3" stroke="#1C1A17" strokeWidth="2" />
      <path
        d="M42 42h10v10M52 42v-6h6M64 52v12H52M42 64h10"
        stroke="#1C1A17"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  )
}

function BluetoothIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
      <path
        d="M10 2v16l6-5-6-3 6-3-6-5zM4 7l6 3M4 13l6-3"
        stroke="#E8862A"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function WifiIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
      <path
        d="M3 8c3.8-3.5 10.2-3.5 14 0M5.5 11c2.5-2.2 6.5-2.2 9 0M8 14c1.1-.9 2.9-.9 4 0"
        stroke="#E8862A"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <circle cx="10" cy="16.5" r="1.2" fill="#E8862A" />
    </svg>
  )
}

function CloudIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
      <path
        d="M6 14.5h8.5a3 3 0 0 0 .4-6 4.5 4.5 0 0 0-8.6-1.2A3.2 3.2 0 0 0 6 14.5z"
        stroke="#E8862A"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  )
}
