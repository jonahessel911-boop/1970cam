import { motion } from 'framer-motion'

type ActionBarProps = {
  count: number
  onShareSocial: () => void
  onShare1970: () => void
  onMakeCollection: () => void
}

export function ActionBar({
  count,
  onShareSocial,
  onShare1970,
  onMakeCollection,
}: ActionBarProps) {
  if (count === 0) return null

  const single = count === 1

  return (
    <motion.div
      initial={{ y: 80, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      exit={{ y: 80, opacity: 0 }}
      transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
      className="absolute inset-x-0 bottom-0 z-50 px-4 pb-10 pt-3"
      style={{
        background:
          'linear-gradient(to top, var(--color-bg) 70%, transparent)',
      }}
    >
      <p className="mb-2.5 text-center text-[12px] text-[var(--color-muted)]">
        {count} foto{count === 1 ? '' : "'s"} geselecteerd
      </p>
      <div className="flex gap-2.5">
        <button
          type="button"
          onClick={onShareSocial}
          className="flex-1 rounded-full border border-[var(--color-muted)]/30 bg-[var(--color-surface)] py-3.5 text-[14px] font-medium text-[var(--color-ink)]"
        >
          Deel op social
        </button>
        {single ? (
          <button
            type="button"
            onClick={onShare1970}
            className="flex-1 rounded-full bg-[var(--color-ink)] py-3.5 text-[14px] font-medium text-[var(--color-bg)]"
          >
            Deel op 1970cam
          </button>
        ) : (
          <button
            type="button"
            onClick={onMakeCollection}
            className="flex-1 rounded-full bg-[var(--color-ink)] py-3.5 text-[14px] font-medium text-[var(--color-bg)]"
          >
            Maak een collectie
          </button>
        )}
      </div>
    </motion.div>
  )
}
