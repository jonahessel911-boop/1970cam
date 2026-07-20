type FilmPhotoProps = {
  src: string
  dateStamp: string
  className?: string
  alt?: string
}

export function FilmPhoto({
  src,
  dateStamp,
  className = '',
  alt = 'Foto',
}: FilmPhotoProps) {
  return (
    <div className={`film-photo ${className}`}>
      <img src={src} alt={alt} loading="lazy" draggable={false} />
      {dateStamp ? <span className="film-date">{dateStamp}</span> : null}
    </div>
  )
}
