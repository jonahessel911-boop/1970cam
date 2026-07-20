import { useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { allPhotos, type Collection, type Post, type UserProfile } from '../data'
import { Avatar } from './Avatar'
import { FilmPhoto } from './FilmPhoto'

type ProfileProps = {
  profile: UserProfile
  posts: Post[]
  collections: Collection[]
  isOwn: boolean
  onBack: () => void
  onAvatarChange?: (dataUrl: string) => void
  onAddNetwork?: () => void
  onOpenCollection: (id: string) => void
}

export function Profile({
  profile,
  posts,
  collections,
  isOwn,
  onBack,
  onAvatarChange,
  onAddNetwork,
  onOpenCollection,
}: ProfileProps) {
  const fileRef = useRef<HTMLInputElement>(null)
  const [section, setSection] = useState<'fotos' | 'collecties'>('fotos')
  const userPosts = posts.filter((p) => p.authorId === profile.id)
  const userCollections = collections.filter((c) => c.ownerId === profile.id)

  const onPickAvatar = (file: File | undefined) => {
    if (!file || !onAvatarChange) return
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') onAvatarChange(reader.result)
    }
    reader.readAsDataURL(file)
  }

  return (
    <motion.div
      className="absolute inset-0 z-40 flex flex-col bg-[var(--color-bg)]"
      initial={{ x: '100%' }}
      animate={{ x: 0 }}
      exit={{ x: '100%' }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="phone-safe-top flex items-center justify-between px-4 pt-2">
        <button
          type="button"
          onClick={onBack}
          className="py-2 text-[15px] text-[var(--color-muted)]"
        >
          Terug
        </button>
        <span className="font-script text-[18px]">1970cam</span>
        <div className="w-12" />
      </div>

      <div className="phone-scroll flex-1 overflow-y-auto pb-28">
        <div className="flex flex-col items-center px-5 pt-2">
          <button
            type="button"
            disabled={!isOwn}
            onClick={() => isOwn && fileRef.current?.click()}
            className="relative"
          >
            <Avatar name={profile.name} src={profile.avatarUrl} size={88} />
            {isOwn && (
              <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 rounded-full bg-[var(--color-ink)] px-2 py-0.5 text-[10px] font-medium text-[var(--color-bg)]">
                Wijzig
              </span>
            )}
          </button>
          {isOwn && (
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => onPickAvatar(e.target.files?.[0])}
            />
          )}

          <h1 className="mt-4 text-[22px] font-medium tracking-tight">
            {profile.name}
          </h1>
          <p className="mt-1.5 max-w-[280px] text-center text-[14px] leading-snug text-[var(--color-muted)]">
            {profile.bio}
          </p>

          <div className="mt-4 flex gap-8 text-center">
            <Stat value={String(userPosts.length)} label="Foto's" />
            <Stat value={String(userCollections.length)} label="Collecties" />
            <Stat value={String(profile.followers)} label="Volgers" />
          </div>
        </div>

        {/* Camera — compact for others, full for own */}
        <div className="mx-4 mt-6 rounded-[16px] bg-[var(--color-surface)] px-4 py-4">
          <div className="flex items-start gap-3">
            <CameraIllustration />
            <div className="min-w-0 flex-1">
              <p className="text-[12px] text-[var(--color-muted)]">Camera</p>
              <p className="text-[16px] font-medium">{profile.cameraLabel}</p>
              <p className="mt-2 text-[13px] text-[var(--color-muted)]">
                Geactiveerd sinds{' '}
                <span className="text-[var(--color-ink)]">
                  {profile.activatedLabel}
                </span>
              </p>
              {isOwn && (
                <>
                  <p className="mt-1 text-[13px] text-[var(--color-muted)]">
                    Wifi:{' '}
                    <span className="text-[var(--color-ink)]">
                      {profile.pairedNetworks.length > 0
                        ? profile.currentNetwork ||
                          profile.pairedNetworks[0]?.ssid
                        : 'Nog niet gekoppeld'}
                    </span>
                    {profile.wifiConnected && profile.pairedNetworks.length > 0
                      ? ' ✓'
                      : ''}
                  </p>
                  <p className="mt-1 text-[13px] text-[var(--color-muted)]">
                    Batterij {profile.battery}% · opslag {profile.storageUsed}/
                    {profile.storageTotal} GB
                  </p>
                </>
              )}
            </div>
          </div>

          {isOwn && (
            <>
              {profile.pairedNetworks.length > 0 && (
                <div className="mt-4 border-t border-[var(--color-ink)]/6 pt-3">
                  <p className="mb-2 text-[12px] text-[var(--color-muted)]">
                    Upload-netwerken
                  </p>
                  {profile.pairedNetworks.map((n) => (
                    <div
                      key={n.ssid}
                      className="flex items-center justify-between py-1.5"
                    >
                      <div>
                        <p className="text-[14px] font-medium">{n.ssid}</p>
                        <p className="text-[11px] text-[var(--color-muted)]">
                          Credentials op camera · check ~elke{' '}
                          {n.syncIntervalMinutes} min
                          {n.lastProbeAt ? ' · laatst gezien' : ''}
                        </p>
                      </div>
                      {n.ssid === profile.currentNetwork && (
                        <span className="text-[11px] text-[var(--color-accent)]">
                          Nu
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              )}
              <button
                type="button"
                onClick={onAddNetwork}
                className="mt-4 w-full rounded-full bg-[var(--color-ink)] py-3 text-[14px] font-medium text-[var(--color-bg)]"
              >
                Koppel camera / wifi
              </button>
            </>
          )}
        </div>

        {/* Section tabs */}
        <div className="mx-4 mt-6 flex gap-1 rounded-full bg-[var(--color-surface)] p-1">
          <TabButton
            active={section === 'fotos'}
            onClick={() => setSection('fotos')}
            label={`Foto's (${userPosts.length})`}
          />
          <TabButton
            active={section === 'collecties'}
            onClick={() => setSection('collecties')}
            label={`Collecties (${userCollections.length})`}
          />
        </div>

        <div className="mt-4 px-4">
          {section === 'fotos' &&
            (userPosts.length === 0 ? (
              <Empty
                text={
                  isOwn
                    ? 'Nog niets gedeeld.'
                    : `${profile.name} heeft nog geen foto's gedeeld.`
                }
              />
            ) : (
              <div className="grid grid-cols-3 gap-1.5">
                {userPosts.map((p) => (
                  <div
                    key={p.id}
                    className="aspect-square overflow-hidden rounded-[12px]"
                  >
                    <FilmPhoto
                      src={p.photo.src}
                      dateStamp={p.photo.dateStamp}
                      className="h-full w-full"
                    />
                  </div>
                ))}
              </div>
            ))}

          {section === 'collecties' &&
            (userCollections.length === 0 ? (
              <Empty
                text={
                  isOwn
                    ? 'Nog geen collecties.'
                    : `${profile.name} heeft nog geen collecties.`
                }
              />
            ) : (
              <div className="flex flex-col gap-5">
                {userCollections.map((col) => {
                  const ids = (
                    col.photoIds.length > 0 ? col.photoIds : col.coverIds
                  ).slice(0, 4)
                  const grid = [...ids]
                  while (grid.length < 4) grid.push('')
                  return (
                    <button
                      key={col.id}
                      type="button"
                      onClick={() => onOpenCollection(col.id)}
                      className="text-left"
                    >
                      <p className="text-[16px] font-medium tracking-tight">
                        {col.title}
                      </p>
                      <p className="mt-0.5 text-[12px] text-[var(--color-muted)]">
                        {col.photoCount} foto&apos;s · {col.dateLabel}
                      </p>
                      <div className="mt-2.5 grid grid-cols-2 gap-1.5">
                        {grid.map((id, i) => {
                          const ph = id ? allPhotos[id] : null
                          return (
                            <div
                              key={id || `empty-${col.id}-${i}`}
                              className="aspect-[4/5] overflow-hidden rounded-[12px] bg-[var(--color-surface)]"
                            >
                              {ph ? (
                                <FilmPhoto
                                  src={ph.src}
                                  dateStamp=""
                                  className="h-full w-full"
                                />
                              ) : null}
                            </div>
                          )
                        })}
                      </div>
                    </button>
                  )
                })}
              </div>
            ))}
        </div>
      </div>
    </motion.div>
  )
}

function TabButton({
  active,
  onClick,
  label,
}: {
  active: boolean
  onClick: () => void
  label: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex-1 rounded-full py-2 text-[13px] font-medium transition-colors"
      style={{
        background: active ? '#1C1A17' : 'transparent',
        color: active ? '#FAF7F2' : '#8A7B62',
      }}
    >
      {label}
    </button>
  )
}

function Empty({ text }: { text: string }) {
  return (
    <p className="py-10 text-center text-[14px] text-[var(--color-muted)]">
      {text}
    </p>
  )
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div>
      <p className="text-[17px] font-medium">{value}</p>
      <p className="text-[11px] text-[var(--color-muted)]">{label}</p>
    </div>
  )
}

function CameraIllustration() {
  return (
    <svg width="44" height="34" viewBox="0 0 44 34" fill="none" className="mt-0.5 shrink-0">
      <rect x="1.5" y="7" width="32" height="22" rx="4" stroke="#8A7B62" strokeWidth="1.5" />
      <circle cx="17.5" cy="18" r="6" stroke="#8A7B62" strokeWidth="1.5" />
      <circle cx="17.5" cy="18" r="2.5" fill="#E8862A" opacity="0.7" />
      <path
        d="M10 7V5.2A2.2 2.2 0 0 1 12.2 3h7.6A2.2 2.2 0 0 1 22 5.2V7"
        stroke="#8A7B62"
        strokeWidth="1.5"
      />
      <rect x="35" y="12" width="7" height="10" rx="1.5" fill="#1C1A17" />
    </svg>
  )
}
