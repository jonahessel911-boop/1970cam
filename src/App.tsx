import { useCallback, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  feedPosts,
  initialCollections,
  initialProfile,
  mapPins,
  people,
  publicProfiles,
  rollPhotos,
  allPhotos,
  type Collection,
  type Post,
  type UserProfile,
} from './data'
import { PhoneFrame } from './components/PhoneFrame'
import { LockScreen } from './components/LockScreen'
import { RollSheet } from './components/RollSheet'
import { ActionBar } from './components/ActionBar'
import { PhotoFullscreen } from './components/PhotoFullscreen'
import { PostComposer } from './components/PostComposer'
import { CollectionNaming } from './components/CollectionNaming'
import { TabBar, type TabId } from './components/TabBar'
import { Feed } from './components/Feed'
import { MapTab } from './components/MapTab'
import { Collections } from './components/Collections'
import {
  CollectionDetail,
  ShareSheet,
} from './components/CollectionDetail'
import { Settings } from './components/Settings'
import { Profile } from './components/Profile'
import { CommentsSheet, ViewsSheet } from './components/CommentsSheet'
import { AddNetworkSheet } from './components/AddNetworkSheet'
import {
  SocialShareSheet,
  type SocialTarget,
} from './components/SocialShareSheet'

type Phase = 'lock' | 'morphing' | 'app'

export default function App() {
  const [phase, setPhase] = useState<Phase>('lock')
  const [morphing, setMorphing] = useState(false)
  const [tab, setTab] = useState<TabId>('feed')
  const [showRoll, setShowRoll] = useState(true)
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [fullscreenIndex, setFullscreenIndex] = useState<number | null>(null)
  const [showComposer, setShowComposer] = useState(false)
  const [showNaming, setShowNaming] = useState(false)
  const [namingSuccess, setNamingSuccess] = useState(false)
  const [createdCollectionId, setCreatedCollectionId] = useState<string | null>(
    null,
  )
  const [createdTitle, setCreatedTitle] = useState('')
  const [createdPhotos, setCreatedPhotos] = useState<typeof rollPhotos>([])
  const [collections, setCollections] =
    useState<Collection[]>(initialCollections)
  const [openCollectionId, setOpenCollectionId] = useState<string | null>(null)
  const [shareTitle, setShareTitle] = useState<string | null>(null)
  const [posts, setPosts] = useState<Post[]>(feedPosts)
  const [toast, setToast] = useState<string | null>(null)
  const [myProfile, setMyProfile] = useState<UserProfile>(initialProfile)
  const [viewingProfileId, setViewingProfileId] = useState<string | null>(null)
  const [commentsPostId, setCommentsPostId] = useState<string | null>(null)
  const [viewsPostId, setViewsPostId] = useState<string | null>(null)
  const [showAddNetwork, setShowAddNetwork] = useState(false)
  const [socialShare, setSocialShare] = useState<'selection' | 'collection' | null>(
    null,
  )

  const showToast = (msg: string) => {
    setToast(msg)
    setTimeout(() => setToast(null), 2200)
  }

  const openFromNotification = () => {
    setMorphing(true)
    setTimeout(() => {
      setPhase('app')
      setMorphing(false)
      setShowRoll(true)
    }, 520)
  }

  const togglePhoto = useCallback((id: string) => {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }, [])

  const selectedList = rollPhotos.filter((p) => selected.has(p.id))
  const openCollection = collections.find((c) => c.id === openCollectionId)

  const viewingProfile = useMemo((): UserProfile | null => {
    if (!viewingProfileId) return null
    if (viewingProfileId === myProfile.id) return myProfile
    if (publicProfiles[viewingProfileId]) return publicProfiles[viewingProfileId]
    const person = people[viewingProfileId]
    if (!person) return null
    return {
      id: person.id,
      name: person.name,
      bio: 'Shot on 1970cam.',
      avatarUrl: person.avatar,
      email: '',
      cameraNumber: '—',
      cameraLabel: '1970cam',
      activatedAt: '',
      activatedLabel: 'Onbekend',
      currentNetwork: '—',
      pairedNetworks: [],
      battery: 0,
      storageUsed: 0,
      storageTotal: 128,
      wifiConnected: false,
      pairingCode: '',
      followers: 12,
      following: 8,
    }
  }, [viewingProfileId, myProfile])

  const commentsPost = posts.find((p) => p.id === commentsPostId) ?? null
  const viewsPost = posts.find((p) => p.id === viewsPostId) ?? null

  const mePerson = {
    id: myProfile.id,
    name: myProfile.name,
    avatar: myProfile.avatarUrl,
  }

  const toggleLike = (postId: string) => {
    setPosts((prev) =>
      prev.map((p) =>
        p.id === postId
          ? {
              ...p,
              likedByMe: !p.likedByMe,
              likes: p.likedByMe ? p.likes - 1 : p.likes + 1,
            }
          : p,
      ),
    )
  }

  const addComment = (postId: string, text: string) => {
    setPosts((prev) =>
      prev.map((p) =>
        p.id === postId
          ? {
              ...p,
              comments: [
                ...p.comments,
                {
                  id: `c-${Date.now()}`,
                  author: mePerson,
                  text,
                  timeLabel: 'nu',
                },
              ],
            }
          : p,
      ),
    )
  }

  const resolveProfile = (authorId: string) => {
    setViewingProfileId(authorId)
  }

  return (
    <PhoneFrame statusLight={phase === 'lock' && !morphing}>
      <AnimatePresence>
        {(phase === 'lock' || morphing) && (
          <LockScreen
            showNotification={phase === 'lock' && !morphing}
            notificationExpanding={morphing}
            onOpenNotification={openFromNotification}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {phase === 'app' && (
          <motion.div
            className="absolute inset-0 flex flex-col bg-[var(--color-bg)]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="phone-safe-top relative min-h-0 flex-1">
              {tab === 'feed' && (
                <Feed
                  posts={posts}
                  onOpenProfile={resolveProfile}
                  onToggleLike={toggleLike}
                  onOpenComments={setCommentsPostId}
                  onOpenViews={setViewsPostId}
                />
              )}
              {tab === 'kaart' && <MapTab pins={mapPins} />}
              {tab === 'collecties' && (
                <Collections
                  collections={collections}
                  ownerId={myProfile.id}
                  onOpen={setOpenCollectionId}
                  onOpenOwner={resolveProfile}
                />
              )}
              {tab === 'instellingen' && (
                <Settings
                  profile={myProfile}
                  onOpenProfile={() => setViewingProfileId(myProfile.id)}
                  onOpenCameraNetworks={() => {
                    setViewingProfileId(myProfile.id)
                    setShowAddNetwork(true)
                  }}
                />
              )}
            </div>

            <TabBar active={tab} onChange={setTab} />

            <AnimatePresence>
              {showRoll && (
                <RollSheet
                  photos={rollPhotos}
                  selected={selected}
                  ownerName={myProfile.name}
                  ownerAvatar={myProfile.avatarUrl}
                  onToggle={togglePhoto}
                  onOpenPhoto={(id) => {
                    const i = rollPhotos.findIndex((p) => p.id === id)
                    if (i >= 0) setFullscreenIndex(i)
                  }}
                  onOpenOwner={() => {
                    setShowRoll(false)
                    setViewingProfileId(myProfile.id)
                  }}
                  onClose={() => setShowRoll(false)}
                />
              )}
            </AnimatePresence>

            <AnimatePresence>
              {showRoll &&
                selected.size > 0 &&
                fullscreenIndex === null &&
                !socialShare && (
                <ActionBar
                  count={selected.size}
                  onShareSocial={() => setSocialShare('selection')}
                  onShare1970={() => setShowComposer(true)}
                  onMakeCollection={() => setShowNaming(true)}
                />
              )}
            </AnimatePresence>

            <AnimatePresence>
              {fullscreenIndex !== null && (
                <PhotoFullscreen
                  photos={rollPhotos}
                  index={fullscreenIndex}
                  selected={selected}
                  onToggle={togglePhoto}
                  onClose={() => setFullscreenIndex(null)}
                  onIndexChange={setFullscreenIndex}
                />
              )}
            </AnimatePresence>

            <AnimatePresence>
              {showComposer && selectedList[0] && (
                <PostComposer
                  photo={selectedList[0]}
                  onClose={() => setShowComposer(false)}
                  onShare={(caption) => {
                    const photo = selectedList[0]
                    setPosts((prev) => [
                      {
                        id: `post-new-${Date.now()}`,
                        authorId: myProfile.id,
                        author: myProfile.name,
                        authorAvatar: myProfile.avatarUrl,
                        location: 'Zojuist gedeeld',
                        caption: caption || undefined,
                        photo,
                        likes: 0,
                        likedByMe: false,
                        comments: [],
                        views: 1,
                        viewedBy: [mePerson],
                      },
                      ...prev,
                    ])
                    setShowComposer(false)
                    setShowRoll(false)
                    setSelected(new Set())
                    setTab('feed')
                    showToast('Geplaatst op 1970cam')
                  }}
                />
              )}
            </AnimatePresence>

            <AnimatePresence>
              {showNaming && (
                <CollectionNaming
                  success={namingSuccess}
                  successTitle={createdTitle}
                  successPhotos={createdPhotos}
                  onBack={() => {
                    setShowNaming(false)
                    setNamingSuccess(false)
                    setCreatedCollectionId(null)
                    setCreatedTitle('')
                    setCreatedPhotos([])
                  }}
                  onDone={() => {
                    const id = createdCollectionId
                    setShowNaming(false)
                    setNamingSuccess(false)
                    setShowRoll(false)
                    setSelected(new Set())
                    setCreatedCollectionId(null)
                    setCreatedTitle('')
                    setCreatedPhotos([])
                    setTab('collecties')
                    if (id) setOpenCollectionId(id)
                  }}
                  onCreate={(title) => {
                    const ids = [...selected]
                    const photos = rollPhotos.filter((p) => selected.has(p.id))
                    const newCol: Collection = {
                      id: `col-${Date.now()}`,
                      title,
                      photoCount: ids.length,
                      dateLabel: 'Juni 2026',
                      coverIds: ids.slice(0, 3),
                      photoIds: ids,
                      ownerId: myProfile.id,
                      ownerName: myProfile.name,
                      ownerAvatar: myProfile.avatarUrl,
                    }
                    setCollections((prev) => [newCol, ...prev])
                    setCreatedCollectionId(newCol.id)
                    setCreatedTitle(title)
                    setCreatedPhotos(photos)
                    setNamingSuccess(true)
                  }}
                />
              )}
            </AnimatePresence>

            <AnimatePresence>
              {openCollection && (
                <CollectionDetail
                  collection={openCollection}
                  onBack={() => setOpenCollectionId(null)}
                  onShare={() => {
                    setSocialShare('collection')
                  }}
                  onOpenOwner={() => {
                    setOpenCollectionId(null)
                    setViewingProfileId(openCollection.ownerId)
                  }}
                />
              )}
            </AnimatePresence>

            <AnimatePresence>
              {shareTitle && (
                <ShareSheet
                  title={shareTitle}
                  onClose={() => {
                    setShareTitle(null)
                    showToast('Link gekopieerd')
                  }}
                />
              )}
            </AnimatePresence>

            <AnimatePresence>
              {viewingProfile && (
                <Profile
                  profile={viewingProfile}
                  posts={posts}
                  collections={collections}
                  isOwn={viewingProfile.id === myProfile.id}
                  onBack={() => setViewingProfileId(null)}
                  onAvatarChange={(url) => {
                    setMyProfile((p) => ({ ...p, avatarUrl: url }))
                    setPosts((prev) =>
                      prev.map((post) =>
                        post.authorId === myProfile.id
                          ? { ...post, authorAvatar: url }
                          : post,
                      ),
                    )
                    setCollections((prev) =>
                      prev.map((c) =>
                        c.ownerId === myProfile.id
                          ? { ...c, ownerAvatar: url }
                          : c,
                      ),
                    )
                    showToast('Profielfoto bijgewerkt')
                  }}
                  onAddNetwork={() => setShowAddNetwork(true)}
                  onOpenCollection={(id) => setOpenCollectionId(id)}
                />
              )}
            </AnimatePresence>

            <AnimatePresence>
              {socialShare === 'selection' && selectedList.length > 0 && (
                <SocialShareSheet
                  photos={selectedList}
                  ownerName={myProfile.name}
                  ownerAvatar={myProfile.avatarUrl}
                  ownerId={myProfile.id}
                  onClose={() => setSocialShare(null)}
                  onOpenOwner={() => {
                    setSocialShare(null)
                    setShowRoll(false)
                    setViewingProfileId(myProfile.id)
                  }}
                  onShare={(target: SocialTarget) => {
                    if (target === 'dispocam') {
                      const photo = selectedList[0]
                      setPosts((prev) => [
                        {
                          id: `post-dispo-${Date.now()}`,
                          authorId: myProfile.id,
                          author: myProfile.name,
                          authorAvatar: myProfile.avatarUrl,
                          location: 'Gedeeld via DispoCam',
                          caption: 'via DispoCam',
                          photo,
                          likes: 0,
                          likedByMe: false,
                          comments: [],
                          views: 1,
                          viewedBy: [mePerson],
                        },
                        ...prev,
                      ])
                      setSocialShare(null)
                      setShowRoll(false)
                      setSelected(new Set())
                      setTab('feed')
                      showToast('Direct geplaatst op DispoCam')
                      return
                    }
                    const labels: Record<SocialTarget, string> = {
                      dispocam: 'DispoCam',
                      instagram: 'Instagram',
                      facebook: 'Facebook',
                      whatsapp: 'WhatsApp',
                      messages: 'Berichten',
                    }
                    setSocialShare(null)
                    showToast(`Geopend in ${labels[target]}`)
                  }}
                />
              )}
            </AnimatePresence>

            <AnimatePresence>
              {socialShare === 'collection' && openCollection && (
                <SocialShareSheet
                  photos={openCollection.photoIds
                    .slice(0, 6)
                    .map((id) => allPhotos[id])
                    .filter((p): p is NonNullable<typeof p> => Boolean(p))}
                  ownerName={openCollection.ownerName}
                  ownerAvatar={openCollection.ownerAvatar}
                  ownerId={openCollection.ownerId}
                  onClose={() => setSocialShare(null)}
                  onOpenOwner={() => {
                    setSocialShare(null)
                    setOpenCollectionId(null)
                    setViewingProfileId(openCollection.ownerId)
                  }}
                  onShare={(target: SocialTarget) => {
                    if (target === 'dispocam') {
                      setSocialShare(null)
                      showToast('Collectie geplaatst op DispoCam')
                      return
                    }
                    const labels: Record<SocialTarget, string> = {
                      dispocam: 'DispoCam',
                      instagram: 'Instagram',
                      facebook: 'Facebook',
                      whatsapp: 'WhatsApp',
                      messages: 'Berichten',
                    }
                    setSocialShare(null)
                    showToast(`Geopend in ${labels[target]}`)
                  }}
                />
              )}
            </AnimatePresence>

            <AnimatePresence>
              {commentsPost && (
                <CommentsSheet
                  comments={commentsPost.comments}
                  me={mePerson}
                  onClose={() => setCommentsPostId(null)}
                  onAdd={(text) => addComment(commentsPost.id, text)}
                  onOpenProfile={(id) => {
                    setCommentsPostId(null)
                    setViewingProfileId(id)
                  }}
                />
              )}
            </AnimatePresence>

            <AnimatePresence>
              {viewsPost && (
                <ViewsSheet
                  views={viewsPost.views}
                  viewedBy={viewsPost.viewedBy}
                  onClose={() => setViewsPostId(null)}
                  onOpenProfile={(id) => {
                    setViewsPostId(null)
                    // Prefer known people / public profiles; fall back to stub
                    if (id === myProfile.id || publicProfiles[id] || people[id]) {
                      setViewingProfileId(id)
                    } else {
                      setViewingProfileId(id)
                    }
                  }}
                />
              )}
            </AnimatePresence>

            <AnimatePresence>
              {showAddNetwork && (
                <AddNetworkSheet
                  pairingCode={myProfile.pairingCode}
                  existingSsids={myProfile.pairedNetworks.map((n) => n.ssid)}
                  onClose={() => setShowAddNetwork(false)}
                  onPaired={(ssid) => {
                    const today = new Date().toLocaleDateString('nl-NL', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })
                    setMyProfile((p) => ({
                      ...p,
                      currentNetwork: ssid,
                      wifiConnected: true,
                      pairedNetworks: [
                        ...p.pairedNetworks.filter((n) => n.ssid !== ssid),
                        {
                          ssid,
                          pairedAt: today,
                          uploadsWhenConnected: true,
                        },
                      ],
                    }))
                    setShowAddNetwork(false)
                    showToast(`Camera uploadt op ${ssid}`)
                  }}
                />
              )}
            </AnimatePresence>

            <AnimatePresence>
              {toast && (
                <motion.div
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 8 }}
                  className="absolute bottom-24 left-1/2 z-[100] -translate-x-1/2 rounded-full bg-[var(--color-ink)] px-4 py-2 text-[13px] text-[var(--color-bg)]"
                >
                  {toast}
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>
    </PhoneFrame>
  )
}
