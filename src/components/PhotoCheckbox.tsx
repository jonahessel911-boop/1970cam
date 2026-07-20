import { motion } from 'framer-motion'

type PhotoCheckboxProps = {
  selected: boolean
  onToggle: () => void
  size?: number
}

export function PhotoCheckbox({
  selected,
  onToggle,
  size = 28,
}: PhotoCheckboxProps) {
  return (
    <motion.button
      type="button"
      onClick={(e) => {
        e.stopPropagation()
        onToggle()
      }}
      whileTap={{ scale: 0.82 }}
      animate={{ scale: selected ? [1, 1.18, 1] : 1 }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
      className="relative z-10 flex shrink-0 items-center justify-center rounded-full"
      style={{
        width: size,
        height: size,
        background: selected ? '#E8862A' : '#F2EDE3',
        boxShadow: '0 1px 4px rgba(28,26,23,0.12)',
        border: selected ? 'none' : '1.5px solid rgba(138,123,98,0.35)',
      }}
      aria-label={selected ? 'Deselecteer' : 'Selecteer'}
    >
      {selected && (
        <motion.svg
          initial={{ scale: 0.4, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          width={size * 0.45}
          height={size * 0.45}
          viewBox="0 0 12 10"
          fill="none"
        >
          <path
            d="M1 5.2 4.2 8.5 11 1.5"
            stroke="#FAF7F2"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </motion.svg>
      )}
    </motion.button>
  )
}
