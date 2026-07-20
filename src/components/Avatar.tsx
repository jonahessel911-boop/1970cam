type AvatarProps = {
  name: string
  src?: string | null
  size?: number
  className?: string
}

export function Avatar({ name, src, size = 36, className = '' }: AvatarProps) {
  return (
    <div
      className={`relative shrink-0 overflow-hidden rounded-full bg-[var(--color-ink)] ${className}`}
      style={{ width: size, height: size }}
    >
      {src ? (
        <img
          src={src}
          alt={name}
          className="h-full w-full object-cover"
          style={{ filter: 'sepia(0.2) saturate(0.9)' }}
        />
      ) : (
        <span
          className="font-script flex h-full w-full items-center justify-center text-[var(--color-bg)]"
          style={{ fontSize: size * 0.42 }}
        >
          {name[0]?.toUpperCase() ?? '?'}
        </span>
      )}
    </div>
  )
}
