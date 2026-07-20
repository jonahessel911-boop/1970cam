import { useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import type { CameraDevice, UserProfile } from '../data'
import { AddCameraSheet } from './AddCameraSheet'

type SettingsProps = {
  profile: UserProfile
  onOpenProfile: () => void
  onOpenCameraNetworks: (cameraId?: string) => void
  onAddCamera: (camera: CameraDevice) => void
}

type SettingsDetail = 'cameras' | 'account' | 'help' | null

export function Settings({
  profile,
  onOpenProfile,
  onOpenCameraNetworks,
  onAddCamera,
}: SettingsProps) {
  const [notifs, setNotifs] = useState(true)
  const [detail, setDetail] = useState<SettingsDetail>(null)
  const [instagramLinked, setInstagramLinked] = useState(false)
  const [vscoLinked, setVscoLinked] = useState(false)
  const [showAddCamera, setShowAddCamera] = useState(false)

  const cameras =
    profile.cameras.length > 0
      ? profile.cameras
      : [
          {
            id: 'primary',
            serialNumber: profile.cameraNumber,
            label: profile.cameraLabel,
            battery: profile.battery,
            storageUsed: profile.storageUsed,
            storageTotal: profile.storageTotal,
            activatedAt: profile.activatedAt,
            activatedLabel: profile.activatedLabel,
            currentNetwork: profile.currentNetwork,
            pairedNetworks: profile.pairedNetworks,
            wifiConnected: profile.wifiConnected,
            pairingCode: profile.pairingCode,
          } satisfies CameraDevice,
        ]

  const cameraSummary =
    cameras.length === 1
      ? `${cameras[0].battery}% · ${
          cameras[0].currentNetwork || 'geen wifi'
        }`
      : `${cameras.length} camera's`

  return (
    <div className="relative h-full">
      <div className="phone-scroll h-full overflow-y-auto pb-24">
        <header className="flex items-center justify-center px-4 pb-4 pt-2">
          <h1 className="text-[17px] font-medium">Instellingen</h1>
        </header>

        <button
          type="button"
          onClick={onOpenProfile}
          className="mx-4 mb-5 flex w-[calc(100%-2rem)] items-center gap-4 rounded-[16px] bg-[var(--color-surface)] px-4 py-4 text-left"
        >
          <div className="relative">
            {profile.avatarUrl ? (
              <img
                src={profile.avatarUrl}
                alt={profile.name}
                className="h-14 w-14 rounded-full object-cover"
                style={{ filter: 'sepia(0.2) saturate(0.9)' }}
              />
            ) : (
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[var(--color-ink)]">
                <span className="font-script text-[22px] text-[var(--color-bg)]">
                  {profile.name[0]}
                </span>
              </div>
            )}
          </div>
          <div className="flex-1">
            <p className="text-[16px] font-medium">{profile.name}</p>
            <p className="mt-0.5 text-[13px] text-[var(--color-muted)]">
              {cameras.map((c) => `nº ${c.serialNumber}`).join(' · ')}
            </p>
            <p className="mt-1 text-[12px] text-[var(--color-accent)]">
              Bekijk profiel
            </p>
          </div>
          <CameraIcon />
        </button>

        <div className="mx-4 overflow-hidden rounded-[16px] bg-[var(--color-surface)]">
          <Row
            label="Mijn camera's"
            value={cameraSummary}
            onClick={() => setDetail('cameras')}
          />
          <Divider />
          <button
            type="button"
            onClick={() => setShowAddCamera(true)}
            className="flex w-full items-center gap-3 px-4 py-3.5 text-left"
          >
            <PlusIcon />
            <span className="flex-1 text-[15px]">Nieuwe camera toevoegen</span>
            <Chevron />
          </button>
          <Divider />
          <div className="flex items-center justify-between px-4 py-3.5">
            <span className="text-[15px]">Notificaties</span>
            <button
              type="button"
              onClick={() => setNotifs((v) => !v)}
              className="relative h-[28px] w-[48px] rounded-full transition-colors duration-300"
              style={{ background: notifs ? '#E8862A' : '#C9BBA6' }}
              aria-label="Notificaties"
            >
              <motion.div
                className="absolute top-[3px] h-[22px] w-[22px] rounded-full bg-white"
                animate={{ left: notifs ? 23 : 3 }}
                transition={{ type: 'spring', stiffness: 500, damping: 30 }}
              />
            </button>
          </div>
          <Divider />
          <Row label="Account" onClick={() => setDetail('account')} />
          <Divider />
          <Row label="Help" onClick={() => setDetail('help')} last />
        </div>

        <div className="mx-4 mt-6">
          <h2 className="mb-1 px-1 text-[15px] font-medium text-[var(--color-ink)]">
            Snelkoppelingen inloggen
          </h2>
          <p className="mb-3 px-1 text-[13px] leading-relaxed text-[var(--color-muted)]">
            Plaats via de app eenvoudig je post als story of post naar Instagram
            of VSCO.
            <span className="mt-1 block text-[12px] opacity-80">
              (Hier komt later een API van.)
            </span>
          </p>

          <div className="overflow-hidden rounded-[16px] bg-[var(--color-surface)]">
            <ConnectRow
              name="Instagram"
              linked={instagramLinked}
              onToggle={() => setInstagramLinked((v) => !v)}
              icon={<InstagramIcon />}
            />
            <Divider />
            <ConnectRow
              name="VSCO"
              linked={vscoLinked}
              onToggle={() => setVscoLinked((v) => !v)}
              icon={<VscoIcon />}
            />
          </div>
        </div>
      </div>

      <AnimatePresence>
        {detail && (
          <SettingsPanel
            detail={detail}
            profile={profile}
            cameras={cameras}
            onBack={() => setDetail(null)}
            onAddNetwork={(cameraId) => {
              setDetail(null)
              onOpenCameraNetworks(cameraId)
            }}
            onOpenProfile={() => {
              setDetail(null)
              onOpenProfile()
            }}
            onAddCamera={() => {
              setDetail(null)
              setShowAddCamera(true)
            }}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showAddCamera && (
          <AddCameraSheet
            existingSerials={cameras.map((c) => c.serialNumber)}
            onClose={() => setShowAddCamera(false)}
            onAdded={(cam) => {
              onAddCamera(cam)
              setShowAddCamera(false)
              setDetail('cameras')
            }}
          />
        )}
      </AnimatePresence>
    </div>
  )
}

function ConnectRow({
  name,
  linked,
  onToggle,
  icon,
}: {
  name: string
  linked: boolean
  onToggle: () => void
  icon: ReactNode
}) {
  return (
    <div className="flex items-center gap-3 px-4 py-3.5">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-[11px]">
        {icon}
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-[15px] font-medium">{name}</p>
        <p className="text-[12px] text-[var(--color-muted)]">
          {linked ? 'Gekoppeld ✓' : 'Niet gekoppeld'}
        </p>
      </div>
      <button
        type="button"
        onClick={onToggle}
        className="rounded-full px-3.5 py-1.5 text-[13px] font-medium"
        style={{
          background: linked ? 'transparent' : '#1C1A17',
          color: linked ? '#8A7B62' : '#FAF7F2',
          border: linked ? '1px solid rgba(138,123,98,0.35)' : 'none',
        }}
      >
        {linked ? 'Ontkoppel' : 'Koppel'}
      </button>
    </div>
  )
}

function InstagramIcon() {
  return (
    <img
      src="/instagram.png"
      alt="Instagram"
      className="h-10 w-10 rounded-[11px] object-cover"
    />
  )
}

function VscoIcon() {
  return (
    <div className="flex h-10 w-10 items-center justify-center rounded-[11px] bg-black">
      <span
        className="text-[11px] font-medium tracking-[0.12em] text-white"
        style={{ fontFamily: 'Inter, system-ui, sans-serif' }}
      >
        VSCO
      </span>
    </div>
  )
}

function Row({
  label,
  value,
  onClick,
}: {
  label: string
  value?: string
  onClick: () => void
  last?: boolean
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center justify-between px-4 py-3.5 text-left"
    >
      <span className="text-[15px]">{label}</span>
      <div className="flex max-w-[55%] items-center gap-2">
        {value && (
          <span className="truncate text-[13px] text-[var(--color-muted)]">
            {value}
          </span>
        )}
        <Chevron />
      </div>
    </button>
  )
}

function Divider() {
  return <div className="mx-4 h-px bg-[var(--color-ink)]/6" />
}

function Chevron() {
  return (
    <svg width="8" height="14" viewBox="0 0 8 14" fill="none">
      <path
        d="M1 1l6 6-6 6"
        stroke="#8A7B62"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function PlusIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
      <circle cx="10" cy="10" r="9" stroke="#E8862A" strokeWidth="1.4" />
      <path
        d="M10 6v8M6 10h8"
        stroke="#E8862A"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  )
}

function CameraIcon() {
  return (
    <svg width="36" height="28" viewBox="0 0 36 28" fill="none">
      <rect
        x="1"
        y="6"
        width="28"
        height="18"
        rx="3"
        stroke="#8A7B62"
        strokeWidth="1.4"
      />
      <circle cx="15" cy="15" r="5" stroke="#8A7B62" strokeWidth="1.4" />
      <path
        d="M8 6V4.5A1.5 1.5 0 0 1 9.5 3h5A1.5 1.5 0 0 1 16 4.5V6"
        stroke="#8A7B62"
        strokeWidth="1.4"
      />
      <rect x="29" y="10" width="5" height="8" rx="1" fill="#E8862A" opacity="0.7" />
    </svg>
  )
}

function SettingsPanel({
  detail,
  profile,
  cameras,
  onBack,
  onAddNetwork,
  onOpenProfile,
  onAddCamera,
}: {
  detail: NonNullable<SettingsDetail>
  profile: UserProfile
  cameras: CameraDevice[]
  onBack: () => void
  onAddNetwork: (cameraId?: string) => void
  onOpenProfile: () => void
  onAddCamera: () => void
}) {
  const titles = {
    cameras: "Mijn camera's",
    account: 'Account',
    help: 'Help',
  }

  return (
    <motion.div
      className="absolute inset-0 z-40 bg-[var(--color-bg)]"
      initial={{ x: '100%' }}
      animate={{ x: 0 }}
      exit={{ x: '100%' }}
      transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="phone-safe-top flex items-center px-4 pt-2">
        <button
          type="button"
          onClick={onBack}
          className="py-2 text-[15px] text-[var(--color-muted)]"
        >
          Terug
        </button>
        <h2 className="flex-1 pr-12 text-center text-[16px] font-medium">
          {titles[detail]}
        </h2>
      </div>

      <div className="phone-scroll h-[calc(100%-80px)] overflow-y-auto px-5 pt-6 pb-10">
        {detail === 'cameras' && (
          <div className="space-y-4">
            {cameras.map((cam) => (
              <CameraCard
                key={cam.id}
                camera={cam}
                onManageWifi={() => onAddNetwork(cam.id)}
              />
            ))}
            <button
              type="button"
              onClick={onAddCamera}
              className="flex w-full items-center justify-center gap-2 rounded-full border border-[var(--color-muted)]/30 py-3.5 text-[14px] font-medium"
            >
              <PlusIcon />
              Nieuwe camera toevoegen
            </button>
          </div>
        )}
        {detail === 'account' && (
          <div className="space-y-4">
            <DetailCard label="Naam" value={profile.name} />
            <DetailCard label="E-mail" value={profile.email} />
            <DetailCard
              label="Camera's"
              value={cameras.map((c) => c.label).join(', ')}
            />
            <button
              type="button"
              onClick={onOpenProfile}
              className="w-full rounded-full border border-[var(--color-muted)]/30 py-3.5 text-[14px] font-medium"
            >
              Open social profiel
            </button>
          </div>
        )}
        {detail === 'help' && (
          <div className="space-y-3 text-[14px] leading-relaxed text-[var(--color-muted)]">
            <p>
              Je 1970cam maakt filmische foto&apos;s die syncen wanneer je
              camera op een gekoppeld wifi-netwerk zit.
            </p>
            <p>
              Je kunt meerdere camera&apos;s aan hetzelfde account koppelen.
              Elke camera heeft eigen wifi en batterijstatus.
            </p>
            <p className="pt-4 text-[var(--color-ink)]">
              Vragen? Mail ons op hallo@1970cam.app
            </p>
          </div>
        )}
      </div>
    </motion.div>
  )
}

function CameraCard({
  camera,
  onManageWifi,
}: {
  camera: CameraDevice
  onManageWifi: () => void
}) {
  return (
    <div className="overflow-hidden rounded-[16px] bg-[var(--color-surface)]">
      <div className="flex items-start gap-3 px-4 pt-4">
        <MiniCameraIcon />
        <div className="min-w-0 flex-1">
          <p className="text-[16px] font-medium">{camera.label}</p>
          <p className="mt-0.5 text-[12px] text-[var(--color-muted)]">
            Geactiveerd sinds {camera.activatedLabel}
          </p>
        </div>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-px bg-[var(--color-ink)]/6">
        <div className="bg-[var(--color-surface)] px-4 py-3">
          <p className="text-[11px] text-[var(--color-muted)]">Batterij</p>
          <p className="text-[15px] font-medium">{camera.battery}%</p>
        </div>
        <div className="bg-[var(--color-surface)] px-4 py-3">
          <p className="text-[11px] text-[var(--color-muted)]">Opslag</p>
          <p className="text-[15px] font-medium">
            {camera.storageUsed}/{camera.storageTotal} GB
          </p>
        </div>
      </div>
      <button
        type="button"
        onClick={onManageWifi}
        className="flex w-full items-center justify-between border-t border-[var(--color-ink)]/6 px-4 py-3.5 text-left"
      >
        <div className="min-w-0">
          <p className="text-[12px] text-[var(--color-muted)]">Wifi</p>
          <p className="truncate text-[14px] font-medium">
            {camera.currentNetwork
              ? `${camera.currentNetwork} ✓`
              : camera.wifiConnected
                ? 'Gekoppeld'
                : 'Nog niet gekoppeld'}
          </p>
        </div>
        <Chevron />
      </button>
    </div>
  )
}

function MiniCameraIcon() {
  return (
    <svg width="36" height="28" viewBox="0 0 36 28" fill="none" className="mt-0.5 shrink-0">
      <rect x="1" y="6" width="28" height="18" rx="3" stroke="#8A7B62" strokeWidth="1.4" />
      <circle cx="15" cy="15" r="5" stroke="#8A7B62" strokeWidth="1.4" />
      <rect x="29" y="10" width="5" height="8" rx="1" fill="#E8862A" opacity="0.7" />
    </svg>
  )
}

function DetailCard({
  label,
  value,
  hint,
}: {
  label: string
  value: string
  hint?: string
}) {
  return (
    <div className="rounded-[14px] bg-[var(--color-surface)] px-4 py-3.5">
      <p className="text-[12px] text-[var(--color-muted)]">{label}</p>
      <p className="mt-0.5 text-[16px] font-medium">{value}</p>
      {hint && (
        <p className="mt-1 text-[13px] text-[var(--color-muted)]">{hint}</p>
      )}
    </div>
  )
}
