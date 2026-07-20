import { useEffect, useState } from 'react'
import { motion, type PanInfo, AnimatePresence } from 'framer-motion'
import type { Photo } from '../data'
import { FilmPhoto } from './FilmPhoto'
import { PhotoCheckbox } from './PhotoCheckbox'

type PhotoFullscreenProps = {
  photos: Photo[]
  index: number
  selected: Set<string>
  onToggle: (id: string) => void
  onClose: () => void
  onIndexChange: (i: number) => void
}

export function PhotoFullscreen({
  photos,
  index,
  selected,
  onToggle,
  onClose,
  onIndexChange,
}: PhotoFullscreenProps) {
  const [dir, setDir] = useState(0)
  const photo = photos[index]

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowRight' && index < photos.length - 1) {
        setDir(1)
        onIndexChange(index + 1)
      }
      if (e.key === 'ArrowLeft' && index > 0) {
        setDir(-1)
        onIndexChange(index - 1)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [index, photos.length, onClose, onIndexChange])

  const swipe = (_: unknown, info: PanInfo) => {
    if (info.offset.y > 90) {
      onClose()
      return
    }
    if (info.offset.x < -60 && index < photos.length - 1) {
      setDir(1)
      onIndexChange(index + 1)
    } else if (info.offset.x > 60 && index > 0) {
      setDir(-1)
      onIndexChange(index - 1)
    }
  }

  if (!photo) return null

  return (
    <motion.div
      className="absolute inset-0 z-[70] flex flex-col bg-black"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.28 }}
    >
      <div className="phone-safe-top flex items-center justify-between px-4 pb-2 pt-2">
        <button
          type="button"
          onClick={onClose}
          className="rounded-full px-3 py-2 text-[15px] font-medium text-[#FAF7F2]"
        >
          Sluiten
        </button>
        <span className="text-[13px] text-[#FAF7F2]/70">
          {index + 1} / {photos.length}
        </span>
        <PhotoCheckbox
          selected={selected.has(photo.id)}
          onToggle={() => onToggle(photo.id)}
        />
      </div>

      <div className="relative flex min-h-0 flex-1 items-center justify-center px-2">
        <AnimatePresence mode="wait" custom={dir}>
          <motion.div
            key={photo.id}
            custom={dir}
            drag
            dragConstraints={{ left: 0, right: 0, top: 0, bottom: 0 }}
            dragElastic={0.2}
            onDragEnd={swipe}
            initial={{ opacity: 0, x: dir >= 0 ? 40 : -40 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: dir >= 0 ? -40 : 40 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="h-full w-full max-h-[70vh]"
          >
            <FilmPhoto
              src={photo.src}
              dateStamp={photo.dateStamp}
              className="h-full w-full rounded-[14px]"
            />
          </motion.div>
        </AnimatePresence>
      </div>

      <p className="pb-12 pt-3 text-center text-[12px] text-[#FAF7F2]/50">
        Veeg om te bladeren · trek omlaag om te sluiten
      </p>
    </motion.div>
  )
}
