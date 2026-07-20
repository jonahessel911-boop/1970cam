import { motion, type PanInfo } from 'framer-motion'
import type { Photo } from '../data'
import { FilmPhoto } from './FilmPhoto'
import { Avatar } from './Avatar'

export type SocialTarget =
  | 'instagram'
  | 'facebook'
  | 'whatsapp'
  | 'messages'
  | 'dispocam'

type SocialShareSheetProps = {
  photos: Photo[]
  ownerName: string
  ownerAvatar: string | null
  ownerId: string
  onClose: () => void
  onShare: (target: SocialTarget) => void
  onOpenOwner: () => void
}

const TARGETS: {
  id: SocialTarget
  label: string
  direct?: boolean
}[] = [
  { id: 'dispocam', label: 'DispoCam', direct: true },
  { id: 'instagram', label: 'Instagram' },
  { id: 'facebook', label: 'Facebook' },
  { id: 'whatsapp', label: 'WhatsApp' },
  { id: 'messages', label: 'Berichten' },
]

export function SocialShareSheet({
  photos,
  ownerName,
  ownerAvatar,
  onClose,
  onShare,
  onOpenOwner,
}: SocialShareSheetProps) {
  const handleDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.y > 100) onClose()
  }

  const preview = photos.slice(0, 3)

  return (
    <motion.div
      className="absolute inset-0 z-[88] flex flex-col justify-end"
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
        dragElastic={{ top: 0.05, bottom: 0.45 }}
        onDragEnd={handleDragEnd}
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={{ type: 'spring', stiffness: 320, damping: 34 }}
        className="relative rounded-t-[24px] bg-[var(--color-bg)] px-5 pb-12 pt-3"
      >
        <div className="mx-auto mb-4 h-1 w-9 rounded-full bg-[var(--color-muted)]/30" />
        <h3 className="mb-1 text-center text-[17px] font-medium">Deel</h3>
        <p className="mb-4 text-center text-[13px] text-[var(--color-muted)]">
          {photos.length} foto{photos.length === 1 ? '' : "'s"}
        </p>

        {/* Owner attribution */}
        <button
          type="button"
          onClick={onOpenOwner}
          className="mb-5 flex w-full items-center gap-3 rounded-[14px] bg-[var(--color-surface)] px-3.5 py-3 text-left"
        >
          <Avatar name={ownerName} src={ownerAvatar} size={40} />
          <div className="min-w-0 flex-1">
            <p className="text-[12px] text-[var(--color-muted)]">Foto&apos;s van</p>
            <p className="truncate text-[15px] font-medium">{ownerName}</p>
          </div>
          <span className="text-[12px] text-[var(--color-accent)]">Profiel</span>
        </button>

        {/* Preview strip */}
        <div className="mb-6 flex justify-center gap-1.5">
          {preview.map((p) => (
            <div
              key={p.id}
              className="h-16 w-16 overflow-hidden rounded-[10px]"
            >
              <FilmPhoto
                src={p.src}
                dateStamp=""
                className="h-full w-full"
              />
            </div>
          ))}
          {photos.length > 3 && (
            <div className="flex h-16 w-16 items-center justify-center rounded-[10px] bg-[var(--color-surface)] text-[13px] font-medium text-[var(--color-muted)]">
              +{photos.length - 3}
            </div>
          )}
        </div>

        <div className="flex justify-between gap-2 px-1">
          {TARGETS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => onShare(t.id)}
              className="flex flex-1 flex-col items-center gap-2"
            >
              <div className="flex h-14 w-14 items-center justify-center rounded-[16px] bg-[var(--color-surface)]">
                <ShareIcon id={t.id} />
              </div>
              <span className="text-[11px] font-medium text-[var(--color-ink)]">
                {t.label}
              </span>
              {t.direct && (
                <span className="text-[9px] text-[var(--color-accent)]">direct</span>
              )}
            </button>
          ))}
        </div>
      </motion.div>
    </motion.div>
  )
}

function ShareIcon({ id }: { id: SocialTarget }) {
  if (id === 'dispocam') {
    return (
      <svg width="36" height="36" viewBox="0 0 36 36" fill="none">
        <rect width="36" height="36" rx="10" fill="#1A1A1A" />
        <rect x="6" y="12" width="18" height="13" rx="2" fill="#52ED09" />
        <circle cx="15" cy="18.5" r="4" fill="#1A1A1A" />
        <circle cx="15" cy="18.5" r="2" fill="#52ED09" />
        <rect x="25" y="14" width="5" height="7" rx="1" fill="#52ED09" />
        <text
          x="18"
          y="10"
          textAnchor="middle"
          fill="#52ED09"
          fontSize="5.5"
          fontFamily="system-ui, sans-serif"
          fontWeight="700"
        >
          DISPO
        </text>
      </svg>
    )
  }
  if (id === 'instagram') {
    return (
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
        <defs>
          <linearGradient id="ig" x1="0" y1="24" x2="24" y2="0">
            <stop stopColor="#f58529" />
            <stop offset="0.5" stopColor="#dd2a7b" />
            <stop offset="1" stopColor="#515bd4" />
          </linearGradient>
        </defs>
        <rect x="2" y="2" width="20" height="20" rx="6" stroke="url(#ig)" strokeWidth="2" />
        <circle cx="12" cy="12" r="4.5" stroke="url(#ig)" strokeWidth="2" />
        <circle cx="17.5" cy="6.5" r="1.2" fill="#dd2a7b" />
      </svg>
    )
  }
  if (id === 'facebook') {
    return (
      <svg width="28" height="28" viewBox="0 0 24 24" fill="#1877F2">
        <path d="M14 8.2h2.2V5H14c-2.5 0-4.2 1.6-4.2 4.3V11H7.5v3.2h2.3V22h3.3v-7.8H16l.5-3.2h-3.2V9.5c0-.8.3-1.3 1.2-1.3Z" />
      </svg>
    )
  }
  if (id === 'whatsapp') {
    return (
      <svg width="28" height="28" viewBox="0 0 24 24" fill="#25D366">
        <path d="M12 2.1C6.5 2.1 2 6.5 2 11.9c0 1.8.5 3.5 1.4 5L2 22l5.3-1.4c1.4.8 3 1.2 4.7 1.2 5.5 0 9.9-4.4 9.9-9.9S17.5 2.1 12 2.1Zm0 17.9c-1.5 0-2.9-.4-4.1-1.1l-.3-.2-3.1.8.8-3-.2-.3A7.8 7.8 0 0 1 4.1 12c0-4.3 3.5-7.8 7.9-7.8s7.9 3.5 7.9 7.8-3.5 7.9-7.9 7.9Zm4.3-5.8c-.2-.1-1.4-.7-1.6-.8-.2-.1-.4-.1-.5.1-.2.2-.6.8-.7.9-.1.2-.3.2-.5.1-.2-.1-.9-.3-1.8-1.1-.7-.6-1.1-1.3-1.2-1.5-.1-.2 0-.4.1-.5l.4-.5c.1-.1.2-.3.2-.4 0-.1 0-.3-.1-.4-.1-.1-.5-1.3-.7-1.7-.2-.5-.4-.4-.5-.4h-.4c-.2 0-.4.1-.6.3-.2.2-.8.8-.8 1.9s.8 2.2.9 2.3c.1.2 1.6 2.5 3.9 3.4.5.2 1 .4 1.3.5.6.2 1.1.1 1.5.1.5-.1 1.4-.6 1.6-1.1.2-.5.2-1 .1-1.1-.1-.1-.3-.2-.5-.3Z" />
      </svg>
    )
  }
  // messages
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
      <defs>
        <linearGradient id="msg" x1="0" y1="0" x2="24" y2="24">
          <stop stopColor="#5BFE59" />
          <stop offset="1" stopColor="#1FF0F1" />
        </linearGradient>
      </defs>
      <path
        d="M12 2C6.5 2 2 5.9 2 10.7c0 2.8 1.5 5.3 3.9 6.9L5 21l4.1-1.6c.9.2 1.9.4 2.9.4 5.5 0 10-3.9 10-8.7S17.5 2 12 2Z"
        fill="url(#msg)"
      />
    </svg>
  )
}
