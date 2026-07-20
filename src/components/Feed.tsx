import { motion } from 'framer-motion'
import type { Post } from '../data'
import { FilmPhoto } from './FilmPhoto'
import { Avatar } from './Avatar'

type FeedProps = {
  posts: Post[]
  onOpenProfile: (authorId: string) => void
  onToggleLike: (postId: string) => void
  onOpenComments: (postId: string) => void
  onOpenViews: (postId: string) => void
}

export function Feed({
  posts,
  onOpenProfile,
  onToggleLike,
  onOpenComments,
  onOpenViews,
}: FeedProps) {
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
            <div className="mb-2.5 flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => onOpenProfile(post.authorId)}
                className="flex min-w-0 items-center gap-2.5 text-left"
              >
                <Avatar
                  name={post.author}
                  src={post.authorAvatar}
                  size={32}
                />
                <div className="min-w-0">
                  <p className="truncate text-[14px] font-medium">
                    {post.author}
                  </p>
                  <p className="truncate text-[11px] text-[var(--color-muted)]">
                    {post.location}
                  </p>
                </div>
              </button>
              <span className="ml-auto shrink-0 font-script text-[12px] text-[var(--color-muted)]">
                shot on 1970cam
              </span>
            </div>

            <div className="overflow-hidden rounded-[14px]">
              <FilmPhoto
                src={post.photo.src}
                dateStamp={post.photo.dateStamp}
                className="aspect-[4/5] w-full"
              />
            </div>

            <div className="mt-2.5 flex items-center gap-1">
              <motion.button
                type="button"
                whileTap={{ scale: 0.88 }}
                onClick={() => onToggleLike(post.id)}
                className="flex items-center gap-1.5 rounded-full px-2 py-1.5"
                aria-label="Like"
              >
                <Heart filled={post.likedByMe} />
                <span className="text-[13px] font-medium tabular-nums">
                  {post.likes}
                </span>
              </motion.button>

              <button
                type="button"
                onClick={() => onOpenComments(post.id)}
                className="flex items-center gap-1.5 rounded-full px-2 py-1.5"
                aria-label="Reacties"
              >
                <CommentIcon />
                <span className="text-[13px] font-medium tabular-nums text-[var(--color-muted)]">
                  {post.comments.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => onOpenViews(post.id)}
                className="ml-auto flex items-center gap-1.5 rounded-full px-2 py-1.5"
                aria-label="Weergaven"
              >
                <EyeIcon />
                <span className="text-[13px] tabular-nums text-[var(--color-muted)]">
                  {post.views}
                </span>
              </button>
            </div>

            {post.caption && (
              <p className="mt-1 px-0.5 text-[14px] leading-snug">
                <button
                  type="button"
                  onClick={() => onOpenProfile(post.authorId)}
                  className="mr-1.5 font-medium"
                >
                  {post.author}
                </button>
                {post.caption}
              </p>
            )}

            {post.comments.length > 0 && (
              <button
                type="button"
                onClick={() => onOpenComments(post.id)}
                className="mt-1.5 px-0.5 text-left text-[13px] text-[var(--color-muted)]"
              >
                Bekijk {post.comments.length === 1 ? '1 reactie' : `alle ${post.comments.length} reacties`}
              </button>
            )}
          </article>
        ))}
      </div>
    </div>
  )
}

function Heart({ filled }: { filled: boolean }) {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill={filled ? '#E8862A' : 'none'}>
      <path
        d="M12 20s-7-4.4-9.2-8.2C1.2 9.2 2.4 6 5.5 5.4c1.8-.3 3.5.5 4.5 1.9 1-1.4 2.7-2.2 4.5-1.9 3.1.6 4.3 3.8 2.7 6.4C19 15.6 12 20 12 20Z"
        stroke={filled ? '#E8862A' : '#1C1A17'}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function CommentIcon() {
  return (
    <svg width="21" height="21" viewBox="0 0 24 24" fill="none">
      <path
        d="M6 18.5 3.5 21V7.5A3.5 3.5 0 0 1 7 4h10a3.5 3.5 0 0 1 3.5 3.5v7A3.5 3.5 0 0 1 17 18H6Z"
        stroke="#1C1A17"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function EyeIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
      <path
        d="M2.5 12s3.5-6.5 9.5-6.5S21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"
        stroke="#8A7B62"
        strokeWidth="1.5"
      />
      <circle cx="12" cy="12" r="2.5" stroke="#8A7B62" strokeWidth="1.5" />
    </svg>
  )
}
