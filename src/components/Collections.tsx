import { allPhotos, type Collection, type Photo } from '../data'
import { FilmPhoto } from './FilmPhoto'
import { Avatar } from './Avatar'

type CollectionsProps = {
  collections: Collection[]
  /** Only show collections for this owner; omit = all */
  ownerId?: string
  onOpen: (id: string) => void
  onOpenOwner: (ownerId: string) => void
}

function previewPhotos(col: Collection): (Photo | null)[] {
  const ids = (col.photoIds.length > 0 ? col.photoIds : col.coverIds).slice(
    0,
    4,
  )
  const photos: (Photo | null)[] = ids.map((id) => allPhotos[id] ?? null)
  while (photos.length < 4) photos.push(null)
  return photos
}

export function Collections({
  collections,
  ownerId,
  onOpen,
  onOpenOwner,
}: CollectionsProps) {
  const list = ownerId
    ? collections.filter((c) => c.ownerId === ownerId)
    : collections

  return (
    <div className="phone-scroll h-full overflow-y-auto pb-24">
      <header className="flex items-center justify-center px-4 pb-4 pt-2">
        <h1 className="text-[17px] font-medium text-[var(--color-ink)]">
          Collecties
        </h1>
      </header>

      {list.length === 0 ? (
        <div className="flex flex-col items-center px-10 pt-20 text-center">
          <p className="text-[15px] leading-relaxed text-[var(--color-muted)]">
            Nog geen collecties. Selecteer foto&apos;s uit je rol om er een te
            maken.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-7 px-4">
          {list.map((col) => {
            const grid = previewPhotos(col)
            return (
              <article key={col.id}>
                <button
                  type="button"
                  onClick={() => onOpenOwner(col.ownerId)}
                  className="mb-2.5 flex items-center gap-2"
                >
                  <Avatar
                    name={col.ownerName}
                    src={col.ownerAvatar}
                    size={26}
                  />
                  <span className="text-[13px] font-medium">{col.ownerName}</span>
                  <span className="text-[12px] text-[var(--color-muted)]">
                    · collectie
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => onOpen(col.id)}
                  className="w-full text-left"
                >
                  <p className="text-[18px] font-medium tracking-tight text-[var(--color-ink)]">
                    {col.title}
                  </p>
                  <p className="mt-0.5 text-[13px] text-[var(--color-muted)]">
                    {col.photoCount} foto&apos;s · {col.dateLabel}
                  </p>

                  <div className="mt-3 grid grid-cols-2 gap-1.5">
                    {grid.map((p, i) => (
                      <div
                        key={p?.id ?? `empty-${col.id}-${i}`}
                        className="aspect-[4/5] overflow-hidden rounded-[12px] bg-[var(--color-surface)]"
                      >
                        {p ? (
                          <FilmPhoto
                            src={p.src}
                            dateStamp=""
                            className="h-full w-full"
                          />
                        ) : null}
                      </div>
                    ))}
                  </div>
                </button>
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}
