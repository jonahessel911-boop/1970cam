export type Photo = {
  id: string
  src: string
  dateStamp: string
  location?: string
}

export type Post = {
  id: string
  author: string
  location: string
  photo: Photo
  caption?: string
}

export type Collection = {
  id: string
  title: string
  photoCount: number
  dateLabel: string
  coverIds: string[]
  photoIds: string[]
}

export type MapPin = {
  id: string
  city: string
  x: number // % on map
  y: number
  photoIds: string[]
}

/** Stable picsum seeds for warm retro-looking placeholders */
const seed = (n: number, w = 600, h = 800) =>
  `https://picsum.photos/seed/1970cam${n}/${w}/${h}`

export const rollPhotos: Photo[] = Array.from({ length: 18 }, (_, i) => ({
  id: `roll-${i + 1}`,
  src: seed(i + 1, 400, 400),
  dateStamp: i < 6 ? "01 06 '26" : i < 12 ? "06 06 '26" : "12 06 '26",
}))

export const feedPosts: Post[] = [
  {
    id: 'post-1',
    author: 'Mila',
    location: 'Amsterdam · Jordaan',
    photo: { id: 'fp-1', src: seed(21, 800, 1000), dateStamp: "03 05 '26" },
  },
  {
    id: 'post-2',
    author: 'Noah',
    location: 'Marbella · Puerto Banús',
    photo: { id: 'fp-2', src: seed(22, 800, 1000), dateStamp: "18 04 '26" },
  },
  {
    id: 'post-3',
    author: 'Sofie',
    location: 'Lissabon · Alfama',
    photo: { id: 'fp-3', src: seed(23, 800, 1000), dateStamp: "22 03 '26" },
  },
  {
    id: 'post-4',
    author: 'Lars',
    location: 'Barcelona · El Born',
    photo: { id: 'fp-4', src: seed(24, 800, 1000), dateStamp: "11 02 '26" },
  },
  {
    id: 'post-5',
    author: 'Fay',
    location: 'Utrecht · Adriaanstraat',
    photo: { id: 'fp-5', src: seed(25, 800, 1000), dateStamp: "28 01 '26" },
  },
  {
    id: 'post-6',
    author: 'Emma',
    location: 'Amsterdam · Vondelpark',
    photo: { id: 'fp-6', src: seed(26, 800, 1000), dateStamp: "09 01 '26" },
  },
]

const collectionPhotoPool = Array.from({ length: 40 }, (_, i) => ({
  id: `col-ph-${i + 1}`,
  src: seed(40 + i, 400, 400),
  dateStamp: "15 04 '26",
}))

export const allPhotos: Record<string, Photo> = {
  ...Object.fromEntries(rollPhotos.map((p) => [p.id, p])),
  ...Object.fromEntries(collectionPhotoPool.map((p) => [p.id, p])),
  ...Object.fromEntries(feedPosts.map((p) => [p.photo.id, p.photo])),
}

export const initialCollections: Collection[] = [
  {
    id: 'col-1',
    title: 'Date dinner Adriaanstraat',
    photoCount: 8,
    dateLabel: '28 jan 2026',
    coverIds: ['col-ph-1', 'col-ph-2', 'col-ph-3'],
    photoIds: Array.from({ length: 8 }, (_, i) => `col-ph-${i + 1}`),
  },
  {
    id: 'col-2',
    title: "Marbella '26",
    photoCount: 34,
    dateLabel: '12–18 apr 2026',
    coverIds: ['col-ph-9', 'col-ph-10', 'col-ph-11'],
    photoIds: Array.from({ length: 34 }, (_, i) => `col-ph-${(i % 40) + 1}`),
  },
  {
    id: 'col-3',
    title: 'Kingsday',
    photoCount: 19,
    dateLabel: '27 apr 2026',
    coverIds: ['col-ph-20', 'col-ph-21', 'col-ph-22'],
    photoIds: Array.from({ length: 19 }, (_, i) => `col-ph-${(i % 40) + 1}`),
  },
]

export const mapPins: MapPin[] = [
  {
    id: 'pin-ams',
    city: 'Amsterdam',
    x: 48.5,
    y: 32,
    photoIds: ['fp-1', 'fp-6', 'col-ph-1'],
  },
  {
    id: 'pin-mar',
    city: 'Marbella',
    x: 44,
    y: 48,
    photoIds: ['fp-2', 'col-ph-9', 'col-ph-10'],
  },
  {
    id: 'pin-lis',
    city: 'Lissabon',
    x: 40,
    y: 46,
    photoIds: ['fp-3', 'col-ph-15', 'col-ph-16'],
  },
  {
    id: 'pin-bcn',
    city: 'Barcelona',
    x: 47,
    y: 44,
    photoIds: ['fp-4', 'col-ph-20', 'col-ph-21'],
  },
]

export const rollMeta = {
  title: 'Jouw rol',
  subtitle: '1 juni 13:32 — 12 juni 22:30',
  notificationMessage: "Je foto's van 1 juni t/m 12 juni staan klaar",
}

export const profile = {
  name: 'Fay',
  camera: '1970cam nº 0047',
  battery: 78,
  storageUsed: 42,
  storageTotal: 128,
  wifiConnected: true,
}
