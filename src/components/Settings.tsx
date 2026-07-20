import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import type { UserProfile } from '../data'

type SettingsProps = {
  profile: UserProfile
  onOpenProfile: () => void
  onOpenCameraNetworks: () => void
}

type SettingsDetail = 'camera' | 'account' | 'help' | null

export function Settings({
  profile,
  onOpenProfile,
  onOpenCameraNetworks,
}: SettingsProps) {
  const [notifs, setNotifs] = useState(true)
  const [detail, setDetail] = useState<SettingsDetail>(null)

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
              {profile.cameraLabel}
            </p>
            <p className="mt-1 text-[12px] text-[var(--color-accent)]">
              Bekijk profiel
            </p>
          </div>
          <CameraIcon />
        </button>

        <div className="mx-4 overflow-hidden rounded-[16px] bg-[var(--color-surface)]">
          <Row
            label="Mijn camera"
            value={`${profile.battery}% · ${profile.currentNetwork}`}
            onClick={() => setDetail('camera')}
          />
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
      </div>

      <AnimatePresence>
        {detail && (
          <SettingsPanel
            detail={detail}
            profile={profile}
            onBack={() => setDetail(null)}
            onAddNetwork={() => {
              setDetail(null)
              onOpenCameraNetworks()
            }}
            onOpenProfile={() => {
              setDetail(null)
              onOpenProfile()
            }}
          />
        )}
      </AnimatePresence>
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
  onBack,
  onAddNetwork,
  onOpenProfile,
}: {
  detail: NonNullable<SettingsDetail>
  profile: UserProfile
  onBack: () => void
  onAddNetwork: () => void
  onOpenProfile: () => void
}) {
  const titles = {
    camera: 'Mijn camera',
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
        {detail === 'camera' && (
          <div className="space-y-4">
            <DetailCard
              label="Nummer"
              value={profile.cameraLabel}
              hint={`Geactiveerd sinds ${profile.activatedLabel}`}
            />
            <DetailCard
              label="Batterij"
              value={`${profile.battery}%`}
              hint="Nog zo'n 4 rollen"
            />
            <DetailCard
              label="Opslag"
              value={`${profile.storageUsed} / ${profile.storageTotal} GB`}
              hint="Foto's wachten op sync"
            />
            <DetailCard
              label="Huidig wifi"
              value={profile.currentNetwork}
              hint={
                profile.wifiConnected
                  ? 'Verbonden · upload actief ✓'
                  : 'Niet verbonden'
              }
            />
            <button
              type="button"
              onClick={onAddNetwork}
              className="w-full rounded-full bg-[var(--color-ink)] py-3.5 text-[14px] font-medium text-[var(--color-bg)]"
            >
              Voeg netwerk toe
            </button>
          </div>
        )}
        {detail === 'account' && (
          <div className="space-y-4">
            <DetailCard label="Naam" value={profile.name} />
            <DetailCard label="E-mail" value={profile.email} />
            <DetailCard label="Camera" value={profile.cameraLabel} />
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
              Koppel netwerken via je profiel of Mijn camera. Vul de code op je
              camera in om te bevestigen.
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
