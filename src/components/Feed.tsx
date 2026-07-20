import type { Post } from '../data'
import { FilmPhoto } from './FilmPhoto'

type FeedProps = {
  posts: Post[]
}

export function Feed({ posts }: FeedProps) {
  if (posts.length === 0) {
    return (
      <div className="flex h-full flex-col items-center justify-center px-10 text-center">
        <p className="font-script text-[28px] text-[var(--color-ink)]">1970cam</p>
        <p className="mt-4 text-[15px] leading-relaxed text-[var(--color-muted)]">
          Nog niets gedeeld. Jouw eerste rol komt eraan.
        </p>
      </div>
    )
  }

  return (
    <div className="phone-scroll h-full overflow-y-auto pb-24">
      <header className="flex items-center justify-center px-4 pb-3 pt-2">
        <h1 className="font-script text-[26px] text-[var(--color-ink)]">1970cam</h1>
      </header>

      <div className="flex flex-col gap-8 px-4 pb-6">
        {posts.map((post) => (
          <article key={post.id}>
            <div className="overflow-hidden rounded-[14px]">
              <FilmPhoto
                src={post.photo.src}
                dateStamp={post.photo.dateStamp}
                className="aspect-[4/5] w-full"
              />
            </div>
            <div className="mt-3 px-0.5">
              <div className="flex items-baseline gap-2">
                <span className="text-[15px] font-medium text-[var(--color-ink)]">
                  {post.author}
                </span>
                <span className="font-script text-[13px] text-[var(--color-muted)]">
                  shot on 1970cam
                </span>
              </div>
              <p className="mt-0.5 text-[13px] text-[var(--color-muted)]">
                {post.location}
              </p>
              {post.caption && (
                <p className="mt-2 text-[14px] leading-snug text-[var(--color-ink)]">
                  {post.caption}
                </p>
              )}
            </div>
          </article>
        ))}
      </div>
    </div>
  )
}
