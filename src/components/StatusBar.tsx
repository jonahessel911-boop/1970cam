export function StatusBar({ light = false }: { light?: boolean }) {
  const color = light ? '#FAF7F2' : '#1C1A17'

  return (
    <div
      className="pointer-events-none absolute inset-x-0 top-0 z-50 flex h-[54px] items-end justify-between px-7 pb-2"
      style={{ color }}
    >
      <span className="text-[15px] font-medium tracking-tight">09:41</span>
      <div className="flex items-center gap-1.5">
        {/* Signal */}
        <svg width="17" height="12" viewBox="0 0 17 12" fill="currentColor">
          <rect x="0" y="8" width="3" height="4" rx="0.5" />
          <rect x="4.5" y="5.5" width="3" height="6.5" rx="0.5" />
          <rect x="9" y="3" width="3" height="9" rx="0.5" />
          <rect x="13.5" y="0" width="3" height="12" rx="0.5" opacity="0.35" />
        </svg>
        {/* Wifi */}
        <svg width="16" height="12" viewBox="0 0 16 12" fill="currentColor">
          <path d="M8 9.5a1.25 1.25 0 1 1 0 2.5 1.25 1.25 0 0 1 0-2.5Z" />
          <path
            d="M4.4 7.6a5.1 5.1 0 0 1 7.2 0"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
          <path
            d="M1.8 5a8.6 8.6 0 0 1 12.4 0"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
        </svg>
        {/* Battery */}
        <div className="flex items-center gap-0.5">
          <div
            className="relative h-[11px] w-[24px] rounded-[3px] border"
            style={{ borderColor: color, opacity: 0.9 }}
          >
            <div
              className="absolute inset-[1.5px] rounded-[1.5px]"
              style={{ background: color, width: '70%' }}
            />
          </div>
          <div
            className="h-[5px] w-[1.5px] rounded-r-sm opacity-40"
            style={{ background: color }}
          />
        </div>
      </div>
    </div>
  )
}
