import { useRef, useState } from 'react'
import { motion } from 'framer-motion'
import type { Photo } from '../data'
import { TypewriterPlaceholder } from './TypewriterPlaceholder'
import { FilmPhoto } from './FilmPhoto'

type CollectionNamingProps = {
  onCreate: (title: string) => void
  onBack: () => void
  onDone?: () => void
  success?: boolean
  successTitle?: string
  successPhotos?: Photo[]
}

export function CollectionNaming({
  onCreate,
  onBack,
  onDone,
  success = false,
  successTitle = '',
  successPhotos = [],
}: CollectionNamingProps) {
  const [value, setValue] = useState('')
  const [focused, setFocused] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const showTypewriter = !focused && value.length === 0

  if (success) {
    return (
      <motion.div
        className="absolute inset-0 z-[80] flex flex-col bg-[var(--color-bg)]"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.4 }}
      >
        <div className="phone-safe-top flex-1 overflow-y-auto phone-scroll px-5 pb-28 pt-6">
          <motion.div
            initial={{ y: 12, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="text-center"
          >
            <p className="font-script text-[28px] text-[var(--color-accent)]">
              aangemaakt
            </p>
            <h2 className="mt-2 text-[24px] font-medium tracking-tight text-[var(--color-ink)]">
              {successTitle}
            </h2>
            <p className="mt-2 text-[13px] text-[var(--color-muted)]">
              {successPhotos.length} foto
              {successPhotos.length === 1 ? '' : "'s"} in deze collectie
            </p>
          </motion.div>

          <motion.div
            initial={{ y: 16, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.15, duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            className="mt-6 grid grid-cols-3 gap-1.5"
          >
            {successPhotos.map((photo, i) => (
              <motion.div
                key={photo.id}
                initial={{ opacity: 0, scale: 0.92 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.2 + i * 0.04, duration: 0.3 }}
                className="aspect-square overflow-hidden rounded-[12px]"
              >
                <FilmPhoto
                  src={photo.src}
                  dateStamp={photo.dateStamp}
                  className="h-full w-full"
                />
              </motion.div>
            ))}
          </motion.div>
        </div>

        <div className="absolute inset-x-0 bottom-0 px-5 pb-10 pt-3">
          <button
            type="button"
            onClick={onDone}
            className="w-full rounded-full bg-[var(--color-ink)] py-3.5 text-[15px] font-medium text-[var(--color-bg)]"
          >
            Bekijk collectie
          </button>
        </div>
      </motion.div>
    )
  }

  return (
    <motion.div
      className="absolute inset-0 z-[80] flex flex-col bg-[var(--color-bg)]"
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 16 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="phone-safe-top flex items-center px-4 pt-2">
        <button
          type="button"
          onClick={onBack}
          className="py-2 text-[15px] text-[var(--color-muted)]"
        >
          Terug
        </button>
      </div>

      <div className="flex flex-1 flex-col items-center justify-center px-8 pb-24">
        <p className="mb-10 text-[13px] tracking-wide text-[var(--color-muted)]">
          Geef je collectie een naam
        </p>

        <div
          className="relative w-full max-w-[300px] cursor-text"
          onClick={() => inputRef.current?.focus()}
        >
          <div className="dotted-underline relative min-h-[40px] w-full text-center">
            {showTypewriter && (
              <div className="absolute inset-0 flex items-center justify-center text-[22px]">
                <TypewriterPlaceholder active />
              </div>
            )}
            <input
              ref={inputRef}
              value={value}
              onChange={(e) => setValue(e.target.value)}
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              className="relative z-10 w-full bg-transparent text-center text-[22px] font-medium text-[var(--color-ink)] outline-none"
              style={{ caretColor: '#E8862A' }}
              aria-label="Collectienaam"
            />
          </div>
        </div>

        <button
          type="button"
          disabled={value.trim().length === 0}
          onClick={() => onCreate(value.trim())}
          className="mt-14 w-full max-w-[300px] rounded-full bg-[var(--color-ink)] py-4 text-[15px] font-medium text-[var(--color-bg)] disabled:opacity-35"
        >
          Maak collectie ✓
        </button>
      </div>
    </motion.div>
  )
}
