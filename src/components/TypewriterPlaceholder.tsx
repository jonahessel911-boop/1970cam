import { useEffect, useState } from 'react'

const PHRASES = [
  'Collectie Marbella...',
  'Date dinner mei 2026',
  'Weekendje weg...',
]

type TypewriterPlaceholderProps = {
  active: boolean
  className?: string
}

export function TypewriterPlaceholder({
  active,
  className = '',
}: TypewriterPlaceholderProps) {
  const [text, setText] = useState('')
  const [phraseIndex, setPhraseIndex] = useState(0)
  const [phase, setPhase] = useState<'typing' | 'pause' | 'deleting'>('typing')

  useEffect(() => {
    if (!active) return

    const phrase = PHRASES[phraseIndex]
    let timeout: ReturnType<typeof setTimeout>

    if (phase === 'typing') {
      if (text.length < phrase.length) {
        timeout = setTimeout(() => {
          setText(phrase.slice(0, text.length + 1))
        }, 55 + Math.random() * 40)
      } else {
        timeout = setTimeout(() => setPhase('pause'), 1400)
      }
    } else if (phase === 'pause') {
      timeout = setTimeout(() => setPhase('deleting'), 200)
    } else {
      if (text.length > 0) {
        timeout = setTimeout(() => {
          setText(text.slice(0, -1))
        }, 32)
      } else {
        setPhraseIndex((i) => (i + 1) % PHRASES.length)
        setPhase('typing')
      }
    }

    return () => clearTimeout(timeout)
  }, [active, text, phase, phraseIndex])

  if (!active) return null

  return (
    <span className={`pointer-events-none text-[var(--color-muted)] ${className}`}>
      {text}
      <span className="cursor-blink ml-px inline-block h-[1.1em] w-[2px] translate-y-[2px] bg-[var(--color-muted)] align-middle" />
    </span>
  )
}
