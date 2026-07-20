import { useState } from 'react'
import { motion, type PanInfo } from 'framer-motion'
import type { Photo } from '../data'
import { FilmPhoto } from './FilmPhoto'

type PostComposerProps = {
  photo: Photo
  onClose: () => void
  onShare: (caption: string) => void
}

export function PostComposer({ photo, onClose, onShare }: PostComposerProps) {
  const [caption, setCaption] = useState('')

  const handleDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.y > 100) onClose()
  }

  return (
    <motion.div
      className="absolute inset-0 z-[80] flex flex-col justify-end"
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
        dragElastic={{ top: 0.05, bottom: 0.5 }}
        onDragEnd={handleDragEnd}
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={{ type: 'spring', stiffness: 320, damping: 34 }}
        className="relative rounded-t-[24px] bg-[var(--color-bg)] px-5 pb-12 pt-3"
      >
        <div className="mx-auto mb-5 h-1 w-9 rounded-full bg-[var(--color-muted)]/30" />
        <h2 className="mb-4 text-center text-[18px] font-medium">
          Deel op 1970cam
        </h2>

        <div className="mx-auto mb-5 aspect-[3/4] w-[200px] overflow-hidden rounded-[14px]">
          <FilmPhoto
            src={photo.src}
            dateStamp={photo.dateStamp}
            className="h-full w-full"
          />
        </div>

        <textarea
          value={caption}
          onChange={(e) => setCaption(e.target.value)}
          placeholder="Schrijf er iets bij..."
          rows={3}
          className="mb-5 w-full resize-none rounded-[14px] bg-[var(--color-surface)] px-4 py-3.5 text-[15px] text-[var(--color-ink)] outline-none placeholder:text-[var(--color-muted)]"
        />

        <button
          type="button"
          onClick={() => onShare(caption)}
          className="w-full rounded-full bg-[var(--color-ink)] py-3.5 text-[15px] font-medium text-[var(--color-bg)]"
        >
          Plaats
        </button>
      </motion.div>
    </motion.div>
  )
}
