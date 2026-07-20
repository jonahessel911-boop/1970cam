import { motion, type PanInfo } from 'framer-motion'
import { allPhotos, type Collection } from '../data'
import { FilmPhoto } from './FilmPhoto'
import { Avatar } from './Avatar'

type CollectionDetailProps = {
  collection: Collection
  onBack: () => void
  onShare: () => void
  onOpenOwner: () => void
}

export function CollectionDetail({
  collection,
  onBack,
  onShare,
  onOpenOwner,
}: CollectionDetailProps) {
  return (
    <motion.div
      className="absolute inset-0 z-[55] flex flex-col bg-[var(--color-bg)]"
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

      <div className="phone-scroll flex-1 overflow-y-auto px-4 pb-28">
        <h2 className="mt-2 text-[22px] font-medium tracking-tight">
          {collection.title}
        </h2>
        <p className="mt-1 text-[13px] text-[var(--color-muted)]">
          {collection.dateLabel} · {collection.photoCount} foto&apos;s
        </p>

        <button
          type="button"
          onClick={onOpenOwner}
          className="mt-3 flex items-center gap-2.5"
        >
          <Avatar
            name={collection.ownerName}
            src={collection.ownerAvatar}
            size={32}
          />
          <div className="text-left">
            <p className="text-[12px] text-[var(--color-muted)]">Van</p>
            <p className="text-[14px] font-medium">{collection.ownerName}</p>
          </div>
        </button>

        <div className="mt-5 grid grid-cols-3 gap-1.5">
          {collection.photoIds.slice(0, 18).map((id) => {
            const p = allPhotos[id]
            if (!p) return null
            return (
              <div
                key={id}
                className="aspect-square overflow-hidden rounded-[12px]"
              >
                <FilmPhoto
                  src={p.src}
                  dateStamp={p.dateStamp}
                  className="h-full w-full"
                />
              </div>
            )
          })}
        </div>
      </div>

      <div className="absolute inset-x-0 bottom-0 px-4 pb-10 pt-3">
        <button
          type="button"
          onClick={onShare}
          className="w-full rounded-full bg-[var(--color-ink)] py-3.5 text-[15px] font-medium text-[var(--color-bg)]"
        >
          Deel collectie
        </button>
      </div>
    </motion.div>
  )
}

type ShareSheetProps = {
  title: string
  onClose: () => void
}

export function ShareSheet({ title, onClose }: ShareSheetProps) {
  const link = `1970cam.app/c/${title.toLowerCase().replace(/\s+/g, '-').slice(0, 24)}`

  const handleDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.y > 80) onClose()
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
      />
      <motion.div
        drag="y"
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={{ top: 0.05, bottom: 0.5 }}
        onDragEnd={handleDragEnd}
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={{ type: 'spring', stiffness: 320, damping: 34 }}
        className="relative rounded-t-[24px] bg-[var(--color-bg)] px-5 pb-12 pt-3"
      >
        <div className="mx-auto mb-4 h-1 w-9 rounded-full bg-[var(--color-muted)]/30" />
        <h3 className="mb-1 text-center text-[17px] font-medium">Deel link</h3>
        <p className="mb-5 text-center text-[13px] text-[var(--color-muted)]">
          Iedereen met deze link kan meekijken
        </p>
        <div className="mb-4 rounded-[14px] bg-[var(--color-surface)] px-4 py-3.5">
          <p className="truncate text-center text-[14px] text-[var(--color-ink)]">
            {link}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="w-full rounded-full bg-[var(--color-ink)] py-3.5 text-[15px] font-medium text-[var(--color-bg)]"
        >
          Kopieer link
        </button>
      </motion.div>
    </motion.div>
  )
}
