import { useState } from 'react'
import { motion, type PanInfo } from 'framer-motion'
import type { Comment, Person } from '../data'
import { Avatar } from './Avatar'

type CommentsSheetProps = {
  comments: Comment[]
  onClose: () => void
  onAdd: (text: string) => void
  onOpenProfile?: (id: string) => void
  me: Person
}

export function CommentsSheet({
  comments,
  onClose,
  onAdd,
  onOpenProfile,
  me,
}: CommentsSheetProps) {
  const [text, setText] = useState('')

  const handleDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.y > 100) onClose()
  }

  return (
    <motion.div
      className="absolute inset-0 z-[85] flex flex-col justify-end"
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
        className="relative flex max-h-[78%] flex-col rounded-t-[24px] bg-[var(--color-bg)]"
      >
        <div className="flex shrink-0 flex-col items-center pt-3 pb-3">
          <div className="mb-3 h-1 w-9 rounded-full bg-[var(--color-muted)]/30" />
          <h3 className="text-[16px] font-medium">
            Reacties · {comments.length}
          </h3>
        </div>

        <div className="phone-scroll min-h-0 flex-1 overflow-y-auto px-4 pb-3">
          {comments.length === 0 ? (
            <p className="py-10 text-center text-[14px] text-[var(--color-muted)]">
              Nog geen reacties. Zeg iets warms.
            </p>
          ) : (
            <ul className="flex flex-col gap-4 pb-2">
              {comments.map((c) => (
                <li key={c.id} className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => onOpenProfile?.(c.author.id)}
                    className="shrink-0"
                  >
                    <Avatar
                      name={c.author.name}
                      src={c.author.avatar}
                      size={34}
                    />
                  </button>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline gap-2">
                      <button
                        type="button"
                        onClick={() => onOpenProfile?.(c.author.id)}
                        className="text-[14px] font-medium"
                      >
                        {c.author.name}
                      </button>
                      <span className="text-[11px] text-[var(--color-muted)]">
                        {c.timeLabel}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[14px] leading-snug text-[var(--color-ink)]">
                      {c.text}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <form
          className="flex shrink-0 items-center gap-2 border-t border-[var(--color-ink)]/6 px-3 pb-10 pt-3"
          onSubmit={(e) => {
            e.preventDefault()
            const t = text.trim()
            if (!t) return
            onAdd(t)
            setText('')
          }}
        >
          <Avatar name={me.name} src={me.avatar} size={32} />
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Schrijf een reactie..."
            className="min-w-0 flex-1 rounded-full bg-[var(--color-surface)] px-4 py-2.5 text-[14px] outline-none placeholder:text-[var(--color-muted)]"
          />
          <button
            type="submit"
            disabled={!text.trim()}
            className="px-2 text-[14px] font-medium text-[var(--color-accent)] disabled:opacity-30"
          >
            Plaats
          </button>
        </form>
      </motion.div>
    </motion.div>
  )
}

type ViewsSheetProps = {
  views: number
  viewedBy: Person[]
  onClose: () => void
  onOpenProfile: (id: string) => void
}

export function ViewsSheet({
  views,
  viewedBy,
  onClose,
  onOpenProfile,
}: ViewsSheetProps) {
  const handleDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.y > 100) onClose()
  }

  return (
    <motion.div
      className="absolute inset-0 z-[85] flex flex-col justify-end"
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
        className="relative flex max-h-[70%] flex-col rounded-t-[24px] bg-[var(--color-bg)]"
      >
        <div className="flex shrink-0 flex-col items-center pt-3 pb-3">
          <div className="mb-3 h-1 w-9 rounded-full bg-[var(--color-muted)]/30" />
          <h3 className="text-[16px] font-medium">Bekeken door</h3>
          <p className="mt-0.5 text-[13px] text-[var(--color-muted)]">
            {views} weergaven
          </p>
        </div>

        <div className="phone-scroll min-h-0 flex-1 overflow-y-auto px-4 pb-12">
          {viewedBy.length === 0 ? (
            <p className="py-10 text-center text-[14px] text-[var(--color-muted)]">
              Nog niemand heeft dit gezien.
            </p>
          ) : (
            <ul className="flex flex-col">
              {viewedBy.map((p) => (
                <li key={p.id}>
                  <button
                    type="button"
                    onClick={() => {
                      onClose()
                      onOpenProfile(p.id)
                    }}
                    className="flex w-full items-center gap-3 py-3 text-left"
                  >
                    <Avatar name={p.name} src={p.avatar} size={40} />
                    <span className="flex-1 text-[15px] font-medium">
                      {p.name}
                    </span>
                    <span className="text-[12px] text-[var(--color-muted)]">
                      Profiel
                    </span>
                  </button>
                </li>
              ))}
              {views > viewedBy.length && (
                <p className="pb-4 pt-1 text-center text-[12px] text-[var(--color-muted)]">
                  +{views - viewedBy.length} anderen
                </p>
              )}
            </ul>
          )}
        </div>
      </motion.div>
    </motion.div>
  )
}
