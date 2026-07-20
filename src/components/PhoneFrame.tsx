import type { ReactNode } from 'react'
import { StatusBar } from './StatusBar'

type PhoneFrameProps = {
  children: ReactNode
  statusLight?: boolean
}

export function PhoneFrame({ children, statusLight = false }: PhoneFrameProps) {
  return (
    <div className="flex h-full w-full items-center justify-center p-4 sm:p-8">
      {/* Outer titanium bezel */}
      <div
        className="relative shrink-0"
        style={{
          width: 'min(390px, calc((100vh - 48px) * 390 / 844))',
          aspectRatio: '390 / 844',
        }}
      >
        <div
          className="absolute inset-0 rounded-[52px] p-[11px]"
          style={{
            background:
              'linear-gradient(145deg, #6a6762 0%, #3d3b38 25%, #8a8780 50%, #2e2c2a 75%, #5c5954 100%)',
            boxShadow:
              '0 40px 80px rgba(0,0,0,0.45), 0 0 0 1px rgba(255,255,255,0.08) inset',
          }}
        >
          {/* Inner black rim */}
          <div className="relative h-full w-full overflow-hidden rounded-[42px] bg-black">
            {/* Screen */}
            <div className="absolute inset-[2px] overflow-hidden rounded-[40px] bg-[var(--color-bg)]">
              <StatusBar light={statusLight} />

              {/* Dynamic Island */}
              <div className="pointer-events-none absolute left-1/2 top-[11px] z-[60] -translate-x-1/2">
                <div className="h-[34px] w-[120px] rounded-full bg-black" />
              </div>

              {/* App content */}
              <div className="relative h-full w-full overflow-hidden">
                {children}
              </div>

              {/* Home indicator */}
              <div className="pointer-events-none absolute inset-x-0 bottom-0 z-[60] flex justify-center pb-[8px]">
                <div
                  className="h-[5px] w-[134px] rounded-full"
                  style={{
                    background: statusLight
                      ? 'rgba(250,247,242,0.45)'
                      : 'rgba(28,26,23,0.35)',
                  }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
