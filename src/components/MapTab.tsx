import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { allPhotos, type MapPin } from '../data'
import { FilmPhoto } from './FilmPhoto'

type MapTabProps = {
  pins: MapPin[]
}

/** Minimal cream-toned world map SVG with photo pins */
export function MapTab({ pins }: MapTabProps) {
  const [activePin, setActivePin] = useState<MapPin | null>(null)

  return (
    <div className="relative flex h-full flex-col pb-20">
      <header className="flex items-center justify-center px-4 pb-2 pt-2">
        <h1 className="text-[17px] font-medium text-[var(--color-ink)]">Kaart</h1>
      </header>

      <div className="relative mx-3 flex-1 overflow-hidden rounded-[16px] bg-[var(--color-surface)]">
        <svg
          viewBox="0 0 800 420"
          className="h-full w-full"
          preserveAspectRatio="xMidYMid slice"
        >
          <rect width="800" height="420" fill="#EDE6D9" />
          {/* Simplified continents — warm muted shapes */}
          <g fill="#D4C8B4" stroke="#C4B59E" strokeWidth="0.8">
            {/* N America */}
            <path d="M80 70c40-20 90-15 120 5 30 20 45 55 35 90-15 50-55 70-95 65-45-5-75-40-80-80-3-30 5-60 20-80z" />
            {/* S America */}
            <path d="M175 230c25-5 45 15 50 45 5 35-5 70-25 95-15 18-40 20-55 5-12-12-15-40-10-65 5-30 20-70 40-80z" />
            {/* Europe */}
            <path d="M380 90c25-15 55-10 70 10 12 18 10 40-5 55-20 18-50 15-65-5-12-18-10-40 0-60z" />
            {/* Africa */}
            <path d="M390 160c30-5 55 20 60 55 8 50-10 95-40 120-25 20-55 15-70-10-18-30-15-75 5-110 12-22 25-45 45-55z" />
            {/* Asia */}
            <path d="M470 70c60-25 130-15 170 25 35 35 40 90 20 130-25 50-80 70-130 55-45-12-75-50-80-95-5-40 10-85 20-115z" />
            {/* Australia */}
            <path d="M620 300c30-10 55 5 60 30 5 28-10 50-35 55-28 5-55-10-60-35-4-22 10-42 35-50z" />
          </g>
          {/* Soft grid lines */}
          <g stroke="#C9BBA6" strokeWidth="0.4" opacity="0.4">
            {[80, 160, 240, 320].map((y) => (
              <line key={y} x1="0" y1={y} x2="800" y2={y} />
            ))}
            {[100, 200, 300, 400, 500, 600, 700].map((x) => (
              <line key={x} x1={x} y1="0" x2={x} y2="420" />
            ))}
          </g>
        </svg>

        {/* Pins */}
        {pins.map((pin) => {
          const photo = allPhotos[pin.photoIds[0]]
          if (!photo) return null
          return (
            <button
              key={pin.id}
              type="button"
              onClick={() => setActivePin(pin)}
              className="absolute -translate-x-1/2 -translate-y-1/2"
              style={{ left: `${pin.x}%`, top: `${pin.y}%` }}
            >
              <motion.div
                whileTap={{ scale: 0.9 }}
                className="h-11 w-11 overflow-hidden rounded-full border-2 border-[var(--color-bg)]"
                style={{ boxShadow: '0 2px 10px rgba(28,26,23,0.18)' }}
              >
                <FilmPhoto
                  src={photo.src}
                  dateStamp=""
                  className="h-full w-full"
                />
              </motion.div>
              <span className="mt-1 block text-center text-[10px] font-medium text-[var(--color-ink)]">
                {pin.city}
              </span>
            </button>
          )
        })}
      </div>

      <AnimatePresence>
        {activePin && (
          <motion.div
            className="absolute inset-0 z-20 flex flex-col justify-end"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <button
              type="button"
              className="absolute inset-0 bg-black/20"
              onClick={() => setActivePin(null)}
            />
            <motion.div
              initial={{ y: 80 }}
              animate={{ y: 0 }}
              exit={{ y: 80 }}
              transition={{ type: 'spring', stiffness: 340, damping: 32 }}
              className="relative rounded-t-[22px] bg-[var(--color-bg)] px-4 pb-24 pt-4"
            >
              <div className="mx-auto mb-3 h-1 w-9 rounded-full bg-[var(--color-muted)]/30" />
              <h3 className="mb-3 text-[17px] font-medium">{activePin.city}</h3>
              <div className="grid grid-cols-3 gap-1.5">
                {activePin.photoIds.map((id) => {
                  const p = allPhotos[id]
                  if (!p) return null
                  return (
                    <div
                      key={id}
                      className="aspect-square overflow-hidden rounded-[12px]"
                    >
                      <FilmPhoto
                        src={p.src}
                        dateStamp={p.dateStamp}
                        className="h-full w-full"
                      />
                    </div>
                  )
                })}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
