import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, type PanInfo } from 'framer-motion'
import type { CameraDevice } from '../data'
import {
  formatCameraCode,
  isCameraCodeComplete,
} from './CameraPairingSheet'

type AddCameraSheetProps = {
  existingSerials: string[]
  onClose: () => void
  onAdded: (camera: CameraDevice) => void
}

export function AddCameraSheet({
  existingSerials,
  onClose,
  onAdded,
}: AddCameraSheetProps) {
  const [code, setCode] = useState('')
  const [scanning, setScanning] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState<CameraDevice | null>(null)

  useEffect(() => {
    if (!success) return
    const t = setTimeout(() => {
      onAdded(success)
      onClose()
    }, 1600)
    return () => clearTimeout(t)
  }, [success, onAdded, onClose])

  const submit = (formatted: string) => {
    if (!isCameraCodeComplete(formatted)) return
    // Prototype: nieuwe camera is altijd nº 0112 op dit account
    const serialNumber = '0112'
    if (existingSerials.includes(serialNumber)) {
      setError('Deze camera staat al op jouw account.')
      return
    }

    const cam: CameraDevice = {
      id: `cam-${serialNumber}-${Date.now()}`,
      serialNumber,
      label: `1970cam nº ${serialNumber}`,
      battery: 92,
      storageUsed: 2,
      storageTotal: 128,
      activatedAt: new Date().toISOString().slice(0, 10),
      activatedLabel: new Date().toLocaleDateString('nl-NL', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      }),
      currentNetwork: '',
      pairedNetworks: [],
      wifiConnected: false,
      pairingCode: formatted.startsWith('1970-0112')
        ? formatted
        : '1970-0112-0112',
    }
    setSuccess(cam)
  }

  const onScan = () => {
    setScanning(true)
    setError('')
    setTimeout(() => {
      const mock = '1970-0112-0112'
      setCode(mock)
      setScanning(false)
      submit(mock)
    }, 900)
  }

  const onDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.y > 80 || info.velocity.y > 400) onClose()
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
        className="absolute inset-0 bg-black/35"
        aria-label="Sluiten"
        onClick={onClose}
      />
      <motion.div
        className="relative flex max-h-[88%] flex-col rounded-t-[24px] bg-[var(--color-bg)] px-5 pb-10 pt-3"
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={{ type: 'spring', stiffness: 380, damping: 34 }}
        drag="y"
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={0.12}
        onDragEnd={onDragEnd}
      >
        <div className="mx-auto mb-4 h-1 w-9 rounded-full bg-[var(--color-muted)]/30" />

        <AnimatePresence mode="wait">
          {success ? (
            <motion.div
              key="ok"
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              className="flex flex-col items-center px-2 py-10 text-center"
            >
              <motion.div
                initial={{ scale: 0.5 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 420, damping: 18 }}
                className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[var(--color-accent)]/15"
              >
                <CheckIcon />
              </motion.div>
              <p className="text-[17px] font-medium leading-snug text-[var(--color-ink)]">
                {success.label} toegevoegd aan jouw account ✓
              </p>
            </motion.div>
          ) : (
            <motion.div
              key="form"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <h2 className="text-center text-[20px] font-medium tracking-tight">
                Nieuwe camera
              </h2>
              <p className="mt-2 text-center text-[13px] leading-relaxed text-[var(--color-muted)]">
                Camera&apos;s worden toegevoegd aan dit account — geen nieuw
                account.
              </p>

              <button
                type="button"
                onClick={onScan}
                disabled={scanning}
                className="mt-6 flex w-full flex-col items-center gap-2 rounded-[16px] bg-[var(--color-surface)] py-7"
              >
                <QrIcon spinning={scanning} />
                <span className="text-[14px] font-medium">
                  {scanning ? 'Scannen…' : 'QR-code scannen'}
                </span>
              </button>

              <div className="my-4 flex items-center gap-3">
                <div className="h-px flex-1 bg-[var(--color-ink)]/10" />
                <span className="text-[12px] text-[var(--color-muted)]">of</span>
                <div className="h-px flex-1 bg-[var(--color-ink)]/10" />
              </div>

              <label className="mb-1.5 block text-[13px] text-[var(--color-muted)]">
                Cameracode
              </label>
              <input
                value={code}
                onChange={(e) => {
                  setError('')
                  setCode(formatCameraCode(e.target.value))
                }}
                placeholder="1970-XXXX-XXXX"
                autoCapitalize="characters"
                className="mb-3 w-full rounded-full bg-[var(--color-surface)] px-4 py-3.5 text-center text-[18px] font-medium tracking-[0.12em] outline-none placeholder:tracking-normal placeholder:text-[var(--color-muted)]"
              />
              {error && (
                <p className="mb-3 text-center text-[12px] text-[var(--color-accent)]">
                  {error}
                </p>
              )}
              <button
                type="button"
                disabled={!isCameraCodeComplete(code)}
                onClick={() => submit(code)}
                className="w-full rounded-full bg-[var(--color-ink)] py-3.5 text-[15px] font-medium text-[var(--color-bg)] disabled:opacity-35"
              >
                Camera toevoegen
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </motion.div>
  )
}

function CheckIcon() {
  return (
    <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
      <path
        d="M7 14.5l4.5 4.5L21 9"
        stroke="#E8862A"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function QrIcon({ spinning }: { spinning?: boolean }) {
  const ref = useRef<SVGSVGElement>(null)
  return (
    <motion.svg
      ref={ref}
      width="40"
      height="40"
      viewBox="0 0 40 40"
      fill="none"
      animate={spinning ? { opacity: [1, 0.4, 1] } : { opacity: 1 }}
      transition={spinning ? { repeat: Infinity, duration: 0.9 } : undefined}
    >
      <rect x="4" y="4" width="12" height="12" rx="2" stroke="#1C1A17" strokeWidth="1.6" />
      <rect x="24" y="4" width="12" height="12" rx="2" stroke="#1C1A17" strokeWidth="1.6" />
      <rect x="4" y="24" width="12" height="12" rx="2" stroke="#1C1A17" strokeWidth="1.6" />
      <path d="M24 24h5v5M29 24v-3h3M35 29v6h-6M24 35h5" stroke="#1C1A17" strokeWidth="1.6" strokeLinecap="round" />
    </motion.svg>
  )
}
