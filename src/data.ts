export type Photo = {
  id: string
  src: string
  dateStamp: string
  location?: string
}

export type Person = {
  id: string
  name: string
  avatar: string | null
}

export type Comment = {
  id: string
  author: Person
  text: string
  timeLabel: string
}

export type Post = {
  id: string
  authorId: string
  author: string
  authorAvatar: string | null
  location: string
  photo: Photo
  caption?: string
  likes: number
  likedByMe: boolean
  comments: Comment[]
  views: number
  viewedBy: Person[]
}

export type Collection = {
  id: string
  title: string
  photoCount: number
  dateLabel: string
  coverIds: string[]
  photoIds: string[]
  ownerId: string
  ownerName: string
  ownerAvatar: string | null
}

export type PairedNetwork = {
  ssid: string
  pairedAt: string
  uploadsWhenConnected: boolean
  /** argon2id/sha256 hash — nooit plaintext in state of DB */
  passwordHash: string
  passwordAlgo: 'argon2id' | 'sha256-proto'
  /** Camera zoekt dit netwerk periodiek (hardware) */
  syncIntervalMinutes: number
  lastProbeAt: string | null
  /** Credentials staan op de camera */
  provisionedToCamera: boolean
}

/** One physical camera linked to the same account */
export type CameraDevice = {
  id: string
  serialNumber: string
  label: string
  battery: number
  storageUsed: number
  storageTotal: number
  activatedAt: string
  activatedLabel: string
  currentNetwork: string
  pairedNetworks: PairedNetwork[]
  wifiConnected: boolean
  pairingCode: string
}

export type UserProfile = {
  id: string
  name: string
  bio: string
  avatarUrl: string | null
  email: string
  /** Primary / first camera (compat) */
  cameraNumber: string
  cameraLabel: string
  activatedAt: string
  activatedLabel: string
  currentNetwork: string
  pairedNetworks: PairedNetwork[]
  battery: number
  storageUsed: number
  storageTotal: number
  wifiConnected: boolean
  pairingCode: string
  /** All cameras on this account */
  cameras: CameraDevice[]
  followers: number
  following: number
}

export type WifiNetwork = {
  ssid: string
  signal: string | null
  secure: boolean
  current: boolean
}

/** Zelfde picsum-seeds voor alle accounts (seed-script / DB) */
export const MOCK_PHOTO_URLS = [
  'https://picsum.photos/seed/1970cam21/800/1000',
  'https://picsum.photos/seed/1970cam22/800/1000',
  'https://picsum.photos/seed/1970cam23/800/1000',
  'https://picsum.photos/seed/1970cam24/800/1000',
  'https://picsum.photos/seed/1970cam25/800/1000',
  'https://picsum.photos/seed/1970cam26/800/1000',
] as const

/** Mutable lookup — gevuld vanuit Supabase bootstrap */
export const allPhotos: Record<string, Photo> = {}

export function replaceAllPhotos(map: Record<string, Photo>) {
  for (const key of Object.keys(allPhotos)) delete allPhotos[key]
  Object.assign(allPhotos, map)
}

export const rollMeta = {
  title: 'Jouw rol',
  subtitle: '1 juni 13:32 — 12 juni 22:30',
  notificationMessage: "Je foto's van 1 juni t/m 12 juni staan klaar",
}

/** Lege defaults tot bootstrap klaar is */
export const emptyProfile: UserProfile = {
  id: '11111111-1111-1111-1111-111111111111',
  name: '…',
  bio: '',
  avatarUrl: null,
  email: '',
  cameraNumber: '—',
  cameraLabel: '1970cam',
  activatedAt: '',
  activatedLabel: '',
  currentNetwork: '',
  pairedNetworks: [],
  battery: 0,
  storageUsed: 0,
  storageTotal: 128,
  wifiConnected: false,
  pairingCode: '',
  cameras: [],
  followers: 0,
  following: 0,
}

/** Order-based onboarding mock (bestelbevestiging) */
export const ORDER_MOCK = {
  email: 'fay@example.com',
  tempPassword: '1970cam!',
  displayName: 'Fay',
  cameraSerial: '0047',
  cameraLabel: '1970cam nº 0047',
  pairingCode: '1970-0047-0047',
} as const
