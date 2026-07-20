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

export type MapPin = {
  id: string
  city: string
  x: number
  y: number
  photoIds: string[]
}

export type PairedNetwork = {
  ssid: string
  pairedAt: string
  uploadsWhenConnected: boolean
}

export type UserProfile = {
  id: string
  name: string
  bio: string
  avatarUrl: string | null
  email: string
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
  /** Pairing code printed on the camera / box */
  pairingCode: string
  followers: number
  following: number
}

export type WifiNetwork = {
  ssid: string
  signal: string | null
  secure: boolean
  current: boolean
}

/** Stable picsum seeds for warm retro-looking placeholders */
const seed = (n: number, w = 600, h = 800) =>
  `https://picsum.photos/seed/1970cam${n}/${w}/${h}`

const avatar = (n: number) =>
  `https://picsum.photos/seed/1970avatar${n}/200/200`

export const people: Record<string, Person> = {
  fay: { id: 'fay', name: 'Fay', avatar: null },
  mila: { id: 'mila', name: 'Mila', avatar: avatar(1) },
  noah: { id: 'noah', name: 'Noah', avatar: avatar(2) },
  sofie: { id: 'sofie', name: 'Sofie', avatar: avatar(3) },
  lars: { id: 'lars', name: 'Lars', avatar: avatar(4) },
  emma: { id: 'emma', name: 'Emma', avatar: avatar(5) },
  jort: { id: 'jort', name: 'Jort', avatar: avatar(6) },
  anna: { id: 'anna', name: 'Anna', avatar: avatar(7) },
  bas: { id: 'bas', name: 'Bas', avatar: avatar(8) },
}

export const rollPhotos: Photo[] = Array.from({ length: 18 }, (_, i) => ({
  id: `roll-${i + 1}`,
  src: seed(i + 1, 400, 400),
  dateStamp: i < 6 ? "01 06 '26" : i < 12 ? "06 06 '26" : "12 06 '26",
}))

export const feedPosts: Post[] = [
  {
    id: 'post-1',
    authorId: 'mila',
    author: 'Mila',
    authorAvatar: people.mila.avatar,
    location: 'Amsterdam · Jordaan',
    photo: { id: 'fp-1', src: seed(21, 800, 1000), dateStamp: "03 05 '26" },
    likes: 24,
    likedByMe: false,
    comments: [
      {
        id: 'c1',
        author: people.noah,
        text: 'Die kleuren… pure film.',
        timeLabel: '2u',
      },
      {
        id: 'c2',
        author: people.fay,
        text: 'Jordaan light is onverslaanbaar.',
        timeLabel: '1u',
      },
    ],
    views: 186,
    viewedBy: [people.noah, people.sofie, people.lars, people.emma, people.jort, people.anna],
  },
  {
    id: 'post-2',
    authorId: 'noah',
    author: 'Noah',
    authorAvatar: people.noah.avatar,
    location: 'Marbella · Puerto Banús',
    photo: { id: 'fp-2', src: seed(22, 800, 1000), dateStamp: "18 04 '26" },
    likes: 41,
    likedByMe: true,
    comments: [
      {
        id: 'c3',
        author: people.mila,
        text: 'Zon op film. Perfect.',
        timeLabel: '5u',
      },
    ],
    views: 312,
    viewedBy: [people.mila, people.fay, people.bas, people.anna, people.emma],
  },
  {
    id: 'post-3',
    authorId: 'sofie',
    author: 'Sofie',
    authorAvatar: people.sofie.avatar,
    location: 'Lissabon · Alfama',
    photo: { id: 'fp-3', src: seed(23, 800, 1000), dateStamp: "22 03 '26" },
    likes: 18,
    likedByMe: false,
    comments: [],
    views: 97,
    viewedBy: [people.lars, people.noah, people.fay],
  },
  {
    id: 'post-4',
    authorId: 'lars',
    author: 'Lars',
    authorAvatar: people.lars.avatar,
    location: 'Barcelona · El Born',
    photo: { id: 'fp-4', src: seed(24, 800, 1000), dateStamp: "11 02 '26" },
    likes: 33,
    likedByMe: false,
    comments: [
      {
        id: 'c4',
        author: people.emma,
        text: 'Die schaduwlijn is zo goed.',
        timeLabel: '1d',
      },
    ],
    views: 204,
    viewedBy: [people.emma, people.mila, people.sofie, people.jort],
  },
  {
    id: 'post-5',
    authorId: 'fay',
    author: 'Fay',
    authorAvatar: null,
    location: 'Utrecht · Adriaanstraat',
    photo: { id: 'fp-5', src: seed(25, 800, 1000), dateStamp: "28 01 '26" },
    likes: 52,
    likedByMe: false,
    comments: [
      {
        id: 'c5',
        author: people.jort,
        text: 'Thuis voelt als vakantie zo.',
        timeLabel: '3d',
      },
      {
        id: 'c6',
        author: people.anna,
        text: 'Shot on 1970cam 🧡',
        timeLabel: '2d',
      },
    ],
    views: 428,
    viewedBy: [
      people.jort,
      people.anna,
      people.mila,
      people.noah,
      people.bas,
      people.emma,
      people.sofie,
      people.lars,
    ],
  },
  {
    id: 'post-6',
    authorId: 'emma',
    author: 'Emma',
    authorAvatar: people.emma.avatar,
    location: 'Amsterdam · Vondelpark',
    photo: { id: 'fp-6', src: seed(26, 800, 1000), dateStamp: "09 01 '26" },
    likes: 15,
    likedByMe: false,
    comments: [],
    views: 64,
    viewedBy: [people.fay, people.mila],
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
    ownerId: 'fay',
    ownerName: 'Fay',
    ownerAvatar: null,
  },
  {
    id: 'col-2',
    title: "Marbella '26",
    photoCount: 34,
    dateLabel: '12–18 apr 2026',
    coverIds: ['col-ph-9', 'col-ph-10', 'col-ph-11'],
    photoIds: Array.from({ length: 34 }, (_, i) => `col-ph-${(i % 40) + 1}`),
    ownerId: 'fay',
    ownerName: 'Fay',
    ownerAvatar: null,
  },
  {
    id: 'col-3',
    title: 'Kingsday',
    photoCount: 19,
    dateLabel: '27 apr 2026',
    coverIds: ['col-ph-20', 'col-ph-21', 'col-ph-22'],
    photoIds: Array.from({ length: 19 }, (_, i) => `col-ph-${(i % 40) + 1}`),
    ownerId: 'fay',
    ownerName: 'Fay',
    ownerAvatar: null,
  },
  {
    id: 'col-mila-1',
    title: 'Jordaan ochtenden',
    photoCount: 12,
    dateLabel: 'mei 2026',
    coverIds: ['col-ph-4', 'col-ph-5', 'col-ph-6'],
    photoIds: Array.from({ length: 12 }, (_, i) => `col-ph-${(i % 40) + 1}`),
    ownerId: 'mila',
    ownerName: 'Mila',
    ownerAvatar: people.mila.avatar,
  },
  {
    id: 'col-mila-2',
    title: 'Weekend Noorderpark',
    photoCount: 7,
    dateLabel: 'apr 2026',
    coverIds: ['col-ph-12', 'col-ph-13', 'col-ph-14'],
    photoIds: Array.from({ length: 7 }, (_, i) => `col-ph-${(i + 10) % 40 + 1}`),
    ownerId: 'mila',
    ownerName: 'Mila',
    ownerAvatar: people.mila.avatar,
  },
  {
    id: 'col-noah-1',
    title: 'Puerto Banús gold',
    photoCount: 22,
    dateLabel: 'apr 2026',
    coverIds: ['col-ph-9', 'col-ph-17', 'col-ph-18'],
    photoIds: Array.from({ length: 22 }, (_, i) => `col-ph-${(i % 40) + 1}`),
    ownerId: 'noah',
    ownerName: 'Noah',
    ownerAvatar: people.noah.avatar,
  },
  {
    id: 'col-sofie-1',
    title: 'Alfama rolls',
    photoCount: 15,
    dateLabel: 'mrt 2026',
    coverIds: ['col-ph-15', 'col-ph-16', 'col-ph-19'],
    photoIds: Array.from({ length: 15 }, (_, i) => `col-ph-${(i + 5) % 40 + 1}`),
    ownerId: 'sofie',
    ownerName: 'Sofie',
    ownerAvatar: people.sofie.avatar,
  },
  {
    id: 'col-lars-1',
    title: 'El Born lines',
    photoCount: 9,
    dateLabel: 'feb 2026',
    coverIds: ['col-ph-23', 'col-ph-24', 'col-ph-25'],
    photoIds: Array.from({ length: 9 }, (_, i) => `col-ph-${(i + 20) % 40 + 1}`),
    ownerId: 'lars',
    ownerName: 'Lars',
    ownerAvatar: people.lars.avatar,
  },
  {
    id: 'col-emma-1',
    title: 'Vondel soft',
    photoCount: 11,
    dateLabel: 'jan 2026',
    coverIds: ['col-ph-26', 'col-ph-27', 'col-ph-28'],
    photoIds: Array.from({ length: 11 }, (_, i) => `col-ph-${(i + 25) % 40 + 1}`),
    ownerId: 'emma',
    ownerName: 'Emma',
    ownerAvatar: people.emma.avatar,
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

export const initialProfile: UserProfile = {
  id: 'fay',
  name: 'Fay',
  bio: 'Analog vibes, digitale rollen. Utrecht & onderweg.',
  avatarUrl: null,
  email: 'fay@example.com',
  cameraNumber: '0047',
  cameraLabel: '1970cam nº 0047',
  activatedAt: '2025-11-12',
  activatedLabel: '12 nov 2025',
  currentNetwork: 'Livebox-ED90',
  pairedNetworks: [
    {
      ssid: 'Livebox-ED90',
      pairedAt: '12 nov 2025',
      uploadsWhenConnected: true,
    },
  ],
  battery: 78,
  storageUsed: 42,
  storageTotal: 128,
  wifiConnected: true,
  pairingCode: '0047',
  followers: 128,
  following: 64,
}

/** Other users' public profiles (for tapping authors in the feed) */
export const publicProfiles: Record<string, UserProfile> = {
  mila: {
    id: 'mila',
    name: 'Mila',
    bio: 'Straatlicht & ochtendkoffie.',
    avatarUrl: people.mila.avatar,
    email: '',
    cameraNumber: '0012',
    cameraLabel: '1970cam nº 0012',
    activatedAt: '2025-08-03',
    activatedLabel: '3 aug 2025',
    currentNetwork: 'Ziggo1078198',
    pairedNetworks: [
      {
        ssid: 'Ziggo1078198',
        pairedAt: '3 aug 2025',
        uploadsWhenConnected: true,
      },
    ],
    battery: 62,
    storageUsed: 28,
    storageTotal: 128,
    wifiConnected: true,
    pairingCode: '0012',
    followers: 240,
    following: 91,
  },
  noah: {
    id: 'noah',
    name: 'Noah',
    bio: 'Zuidlicht. Weinig filters, veel film.',
    avatarUrl: people.noah.avatar,
    email: '',
    cameraNumber: '0088',
    cameraLabel: '1970cam nº 0088',
    activatedAt: '2025-09-20',
    activatedLabel: '20 sep 2025',
    currentNetwork: 'Hotel De Bilt Utrecht',
    pairedNetworks: [],
    battery: 45,
    storageUsed: 71,
    storageTotal: 128,
    wifiConnected: false,
    pairingCode: '0088',
    followers: 310,
    following: 44,
  },
  sofie: {
    id: 'sofie',
    name: 'Sofie',
    bio: 'Alfama tot Amsterdam.',
    avatarUrl: people.sofie.avatar,
    email: '',
    cameraNumber: '0031',
    cameraLabel: '1970cam nº 0031',
    activatedAt: '2025-10-01',
    activatedLabel: '1 okt 2025',
    currentNetwork: 'CafeOrloff-Gast',
    pairedNetworks: [],
    battery: 90,
    storageUsed: 12,
    storageTotal: 128,
    wifiConnected: true,
    pairingCode: '0031',
    followers: 98,
    following: 120,
  },
  lars: {
    id: 'lars',
    name: 'Lars',
    bio: 'Architectuur op 1970cam.',
    avatarUrl: people.lars.avatar,
    email: '',
    cameraNumber: '0055',
    cameraLabel: '1970cam nº 0055',
    activatedAt: '2025-07-14',
    activatedLabel: '14 jul 2025',
    currentNetwork: 'UniWi',
    pairedNetworks: [],
    battery: 33,
    storageUsed: 88,
    storageTotal: 128,
    wifiConnected: true,
    pairingCode: '0055',
    followers: 176,
    following: 52,
  },
  emma: {
    id: 'emma',
    name: 'Emma',
    bio: 'Parkdagen & zachte korrel.',
    avatarUrl: people.emma.avatar,
    email: '',
    cameraNumber: '0099',
    cameraLabel: '1970cam nº 0099',
    activatedAt: '2026-01-05',
    activatedLabel: '5 jan 2026',
    currentNetwork: 'Maliebaan',
    pairedNetworks: [],
    battery: 81,
    storageUsed: 19,
    storageTotal: 128,
    wifiConnected: true,
    pairingCode: '0099',
    followers: 67,
    following: 88,
  },
}

/** @deprecated use initialProfile */
export const profile = initialProfile
