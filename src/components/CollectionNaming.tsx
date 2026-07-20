import { useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { TypewriterPlaceholder } from './TypewriterPlaceholder'

type CollectionNamingProps = {
  onCreate: (title: string) => void
  onBack: () => void
  success?: boolean
}

export function CollectionNaming({
  onCreate,
  onBack,
  success = false,
}: CollectionNamingProps) {
  const [value, setValue] = useState('')
  const [focused, setFocused] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const showTypewriter = !focused && value.length === 0

  if (success) {
    return (
      <motion.div
        className="absolute inset-0 z-[80] flex flex-col items-center justify-center bg-[var(--color-bg)] px-8"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.4 }}
      >
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="text-center"
        >
          <p className="font-script text-[36px] text-[var(--color-ink)]">
            Klaar
          </p>
          <p className="mt-3 text-[15px] text-[var(--color-muted)]">
            Je collectie staat bij Collecties.
          </p>
        </motion.div>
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
