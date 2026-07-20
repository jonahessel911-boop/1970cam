import { motion, type PanInfo } from 'framer-motion'
import { rollMeta, type Photo } from '../data'
import { FilmPhoto } from './FilmPhoto'
import { PhotoCheckbox } from './PhotoCheckbox'
import { Avatar } from './Avatar'

type RollSheetProps = {
  photos: Photo[]
  selected: Set<string>
  ownerName: string
  ownerAvatar: string | null
  onToggle: (id: string) => void
  onOpenPhoto: (id: string) => void
  onOpenOwner: () => void
  onClose: () => void
}

export function RollSheet({
  photos,
  selected,
  ownerName,
  ownerAvatar,
  onToggle,
  onOpenPhoto,
  onOpenOwner,
  onClose,
}: RollSheetProps) {
  const handleDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.y > 100 || info.velocity.y > 500) {
      onClose()
    }
  }

  return (
    <motion.div
      className="absolute inset-0 z-40 flex flex-col justify-end"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
    >
      <button
        type="button"
        className="absolute inset-0 bg-black/25"
        onClick={onClose}
        aria-label="Sluiten"
      />

      <motion.div
        drag="y"
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={{ top: 0.05, bottom: 0.55 }}
        onDragEnd={handleDragEnd}
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={{ type: 'spring', stiffness: 320, damping: 34 }}
        className="relative flex max-h-[88%] flex-col rounded-t-[24px] bg-[var(--color-bg)]"
      >
        <div className="flex shrink-0 flex-col items-center pt-3 pb-3">
          <div className="mb-3 h-1 w-9 rounded-full bg-[var(--color-muted)]/30" />
          <h2 className="text-[22px] font-medium tracking-tight text-[var(--color-ink)]">
            {rollMeta.title}
          </h2>
          <p className="mt-1 text-[13px] text-[var(--color-muted)]">
            {rollMeta.subtitle}
          </p>
          <button
            type="button"
            onClick={onOpenOwner}
            className="mt-3 flex items-center gap-2 rounded-full bg-[var(--color-surface)] px-3 py-1.5"
          >
            <Avatar name={ownerName} src={ownerAvatar} size={22} />
            <span className="text-[13px]">
              Foto&apos;s van <span className="font-medium">{ownerName}</span>
            </span>
          </button>
        </div>

        <div className="phone-scroll min-h-0 flex-1 overflow-y-auto px-3 pb-36">
          <div className="grid grid-cols-3 gap-1.5">
            {photos.map((photo) => (
              <button
                key={photo.id}
                type="button"
                onClick={() => onOpenPhoto(photo.id)}
                className="relative aspect-square overflow-hidden rounded-[12px]"
              >
                <FilmPhoto
                  src={photo.src}
                  dateStamp={photo.dateStamp}
                  className="h-full w-full"
                />
                <div className="absolute right-1.5 top-1.5">
                  <PhotoCheckbox
                    selected={selected.has(photo.id)}
                    onToggle={() => onToggle(photo.id)}
                  />
                </div>
              </button>
            ))}
          </div>
        </div>
      </motion.div>
    </motion.div>
  )
}
