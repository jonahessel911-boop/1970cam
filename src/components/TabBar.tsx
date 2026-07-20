import type { ReactNode } from 'react'
import { motion } from 'framer-motion'

export type TabId = 'feed' | 'kaart' | 'collecties' | 'instellingen'

const TABS: { id: TabId; label: string; icon: (active: boolean) => ReactNode }[] = [
  {
    id: 'feed',
    label: 'Feed',
    icon: (a) => (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={a ? 2 : 1.6}>
        <rect x="3" y="3" width="7" height="7" rx="1.5" />
        <rect x="14" y="3" width="7" height="7" rx="1.5" />
        <rect x="3" y="14" width="7" height="7" rx="1.5" />
        <rect x="14" y="14" width="7" height="7" rx="1.5" />
      </svg>
    ),
  },
  {
    id: 'kaart',
    label: 'Kaart',
    icon: (a) => (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={a ? 2 : 1.6}>
        <path d="M9 4.5 3 7v12.5l6-2.5 6 2.5 6-2.5V4.5L15 7 9 4.5Z" strokeLinejoin="round" />
        <path d="M9 4.5v12.5M15 7v12.5" />
      </svg>
    ),
  },
  {
    id: 'collecties',
    label: 'Collecties',
    icon: (a) => (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={a ? 2 : 1.6}>
        <rect x="4" y="6" width="14" height="14" rx="2" />
        <path d="M8 6V5a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-1" />
      </svg>
    ),
  },
  {
    id: 'instellingen',
    label: 'Instellingen',
    icon: (a) => (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={a ? 2 : 1.6}>
        <circle cx="12" cy="12" r="3" />
        <path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4" strokeLinecap="round" />
      </svg>
    ),
  },
]

type TabBarProps = {
  active: TabId
  onChange: (tab: TabId) => void
}

export function TabBar({ active, onChange }: TabBarProps) {
  return (
    <nav className="absolute inset-x-0 bottom-0 z-30 border-t border-[var(--color-ink)]/6 bg-[var(--color-bg)]/95 pb-7 pt-2 backdrop-blur-md">
      <div className="flex items-center justify-around px-2">
        {TABS.map((tab) => {
          const isActive = active === tab.id
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onChange(tab.id)}
              className="relative flex flex-col items-center gap-0.5 px-3 py-1"
              style={{ color: isActive ? '#1C1A17' : '#8A7B62' }}
            >
              {tab.icon(isActive)}
              <span className="text-[10px] font-medium">{tab.label}</span>
              {isActive && (
                <motion.div
                  layoutId="tab-dot"
                  className="absolute -bottom-0.5 h-1 w-1 rounded-full bg-[var(--color-accent)]"
                />
              )}
            </button>
          )
        })}
      </div>
    </nav>
  )
}
