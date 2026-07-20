import { allPhotos, type Collection } from '../data'
import { FilmPhoto } from './FilmPhoto'
import { Avatar } from './Avatar'

type CollectionsProps = {
  collections: Collection[]
  /** Only show collections for this owner; omit = all (own tab shows mine) */
  ownerId?: string
  onOpen: (id: string) => void
  onOpenOwner: (ownerId: string) => void
}

export function Collections({
  collections,
  ownerId,
  onOpen,
  onOpenOwner,
}: CollectionsProps) {
  const list = ownerId
    ? collections.filter((c) => c.ownerId === ownerId)
    : collections.filter((c) => c.ownerId === 'fay')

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
        <div className="flex flex-col gap-5 px-4">
          {list.map((col) => (
            <div key={col.id}>
              <button
                type="button"
                onClick={() => onOpenOwner(col.ownerId)}
                className="mb-2 flex items-center gap-2"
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
                <div className="flex gap-1 overflow-hidden rounded-[14px]">
                  {col.coverIds.map((id, i) => {
                    const p = allPhotos[id]
                    if (!p) return null
                    return (
                      <div
                        key={id}
                        className={`h-[100px] overflow-hidden ${i === 0 ? 'flex-[1.4]' : 'flex-1'}`}
                      >
                        <FilmPhoto
                          src={p.src}
                          dateStamp=""
                          className="h-full w-full"
                        />
                      </div>
                    )
                  })}
                </div>
                <div className="mt-2.5 px-0.5">
                  <p className="text-[15px] font-medium text-[var(--color-ink)]">
                    {col.title}
                  </p>
                  <p className="mt-0.5 text-[13px] text-[var(--color-muted)]">
                    {col.photoCount} foto&apos;s · {col.dateLabel}
                  </p>
                </div>
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
