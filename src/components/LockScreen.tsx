import { motion } from 'framer-motion'
import { FilmPhoto } from './FilmPhoto'

type LockScreenProps = {
  onOpenNotification: () => void
  showNotification: boolean
  notificationExpanding: boolean
}

export function LockScreen({
  onOpenNotification,
  showNotification,
  notificationExpanding,
}: LockScreenProps) {
  return (
    <div className="absolute inset-0 bg-black">
      {/* Wallpaper */}
      <motion.div
        className="absolute inset-0 scale-105"
        animate={{ opacity: notificationExpanding ? 0 : 1 }}
        transition={{ duration: 0.4 }}
      >
        <FilmPhoto
          src="https://picsum.photos/seed/1970camlock/800/1400"
          dateStamp=""
          className="h-full w-full blur-[2px] brightness-[0.65]"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/30 via-transparent to-black/50" />
      </motion.div>

      {/* Clock */}
      <motion.div
        className="phone-safe-top relative z-10 flex flex-col items-center pt-10 text-[#FAF7F2]"
        animate={{ opacity: notificationExpanding ? 0 : 1, y: notificationExpanding ? -20 : 0 }}
        transition={{ duration: 0.35 }}
      >
        <p className="text-[18px] font-medium tracking-wide opacity-90">
          maandag 20 juli
        </p>
        <p className="mt-1 text-[78px] font-medium leading-none tracking-tight">
          09:41
        </p>
      </motion.div>

      {/* Notification card */}
      {showNotification && (
        <motion.button
          type="button"
          layoutId="notif-card"
          onClick={onOpenNotification}
          initial={{ y: -80, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 380, damping: 28, delay: 0.55 }}
          className="absolute inset-x-3 top-[160px] z-20 cursor-pointer text-left"
        >
          <div
            className="flex items-start gap-3 rounded-[22px] px-3.5 py-3.5"
            style={{
              background: 'rgba(250, 247, 242, 0.72)',
              backdropFilter: 'blur(24px) saturate(1.4)',
              WebkitBackdropFilter: 'blur(24px) saturate(1.4)',
              boxShadow: '0 8px 32px rgba(0,0,0,0.18)',
            }}
          >
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[11px] bg-[#1C1A17]">
              <span className="font-script text-[18px] leading-none text-[#FAF7F2]">
                70
              </span>
            </div>
            <div className="min-w-0 flex-1 pt-0.5">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-[14px] font-medium text-[#1C1A17]">
                  1970cam
                </span>
                <span className="text-[12px] text-[#8A7B62]">nu</span>
              </div>
              <p className="mt-0.5 text-[14px] leading-snug text-[#1C1A17]/opacity-90">
                Je foto&apos;s van 1 juni t/m 12 juni staan klaar
              </p>
            </div>
          </div>
        </motion.button>
      )}

      {/* Expanding morph target */}
      {notificationExpanding && (
        <motion.div
          layoutId="notif-card"
          className="absolute inset-0 z-30 overflow-hidden bg-[var(--color-bg)]"
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="phone-safe-top flex items-center justify-center pt-3">
            <span className="font-script text-[26px] text-[var(--color-ink)]">
              1970cam
            </span>
          </div>
        </motion.div>
      )}
    </div>
  )
}
