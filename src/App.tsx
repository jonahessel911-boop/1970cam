import { useCallback, useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  emptyProfile,
  replaceAllPhotos,
  type CameraDevice,
  type Collection,
  type Photo,
  type Post,
  type UserProfile,
} from './data'
import {
  fetchBootstrap,
  saveAvatar,
  saveCollection,
  saveComment,
  saveLike,
  savePost,
  saveWifiNetwork,
  recordView,
} from './api/appData'
import { PhoneFrame } from './components/PhoneFrame'
import { LockScreen } from './components/LockScreen'
import { RollSheet } from './components/RollSheet'
import { ActionBar } from './components/ActionBar'
import { PhotoFullscreen } from './components/PhotoFullscreen'
import { PostComposer } from './components/PostComposer'
import { CollectionNaming } from './components/CollectionNaming'
import { TabBar, type TabId } from './components/TabBar'
import { Feed } from './components/Feed'
import { Collections } from './components/Collections'
import {
  CollectionDetail,
  ShareSheet,
} from './components/CollectionDetail'
import { Settings } from './components/Settings'
import { Profile } from './components/Profile'
import { CommentsSheet, ViewsSheet } from './components/CommentsSheet'
import { CameraPairingSheet } from './components/CameraPairingSheet'
import { Onboarding } from './components/Onboarding'
import {
  SocialShareSheet,
  type SocialTarget,
} from './components/SocialShareSheet'

type Phase = 'onboarding' | 'lock' | 'morphing' | 'app'

const ONBOARD_KEY = '1970cam_onboarded'

function hasCompletedOnboarding() {
  try {
    return sessionStorage.getItem(ONBOARD_KEY) === '1'
  } catch {
    return false
  }
}

export default function App() {
  const [phase, setPhase] = useState<Phase>(() =>
    hasCompletedOnboarding() ? 'lock' : 'onboarding',
  )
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
  const [createdPhotos, setCreatedPhotos] = useState<Photo[]>([])
  const [collections, setCollections] = useState<Collection[]>([])
  const [openCollectionId, setOpenCollectionId] = useState<string | null>(null)
  const [shareTitle, setShareTitle] = useState<string | null>(null)
  const [posts, setPosts] = useState<Post[]>([])
  const [rollPhotos, setRollPhotos] = useState<Photo[]>([])
  const [photosById, setPhotosById] = useState<Record<string, Photo>>({})
  const [profiles, setProfiles] = useState<Record<string, UserProfile>>({})
  const [toast, setToast] = useState<string | null>(null)
  const [myProfile, setMyProfile] = useState<UserProfile>(emptyProfile)
  const [viewingProfileId, setViewingProfileId] = useState<string | null>(null)
  const [commentsPostId, setCommentsPostId] = useState<string | null>(null)
  const [viewsPostId, setViewsPostId] = useState<string | null>(null)
  const [showAddNetwork, setShowAddNetwork] = useState(false)
  const [pairingMode, setPairingMode] = useState<'full' | 'wifi-only'>('full')
  const [socialShare, setSocialShare] = useState<'selection' | 'collection' | null>(
    null,
  )
  const [dbReady, setDbReady] = useState(false)
  const [dbError, setDbError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const data = await fetchBootstrap()
        if (cancelled) return
        replaceAllPhotos(data.photosById)
        setPhotosById(data.photosById)
        setRollPhotos(data.rollPhotos)
        setPosts(data.posts)
        setCollections(data.collections)
        setMyProfile(data.myProfile)
        setProfiles(data.profiles)
        setDbReady(true)
      } catch (e) {
        if (cancelled) return
        setDbError(e instanceof Error ? e.message : String(e))
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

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
    return profiles[viewingProfileId] ?? null
  }, [viewingProfileId, myProfile, profiles])

  const commentsPost = posts.find((p) => p.id === commentsPostId) ?? null
  const viewsPost = posts.find((p) => p.id === viewsPostId) ?? null

  useEffect(() => {
    const postId = commentsPostId ?? viewsPostId
    if (!postId) return
    void recordView(postId)
    setPosts((prev) =>
      prev.map((p) => {
        if (p.id !== postId) return p
        if (p.viewedBy.some((v) => v.id === myProfile.id)) return p
        return {
          ...p,
          views: p.views + 1,
          viewedBy: [
            ...p.viewedBy,
            {
              id: myProfile.id,
              name: myProfile.name,
              avatar: myProfile.avatarUrl,
            },
          ],
        }
      }),
    )
  }, [commentsPostId, viewsPostId, myProfile.id, myProfile.name, myProfile.avatarUrl])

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
    const post = posts.find((p) => p.id === postId)
    void saveLike(postId, !post?.likedByMe)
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
    void saveComment(postId, text)
  }

  const resolveProfile = (authorId: string) => {
    setViewingProfileId(authorId)
  }

  const finishOnboarding = (payload: {
    displayName: string
    ssid: string
    passwordHash: string
  }) => {
    try {
      sessionStorage.setItem(ONBOARD_KEY, '1')
    } catch {
      /* ignore */
    }
    const today = new Date().toLocaleDateString('nl-NL', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    })
    const network = {
      ssid: payload.ssid,
      pairedAt: today,
      uploadsWhenConnected: true,
      passwordHash: payload.passwordHash,
      passwordAlgo: 'sha256-proto' as const,
      syncIntervalMinutes: 10,
      lastProbeAt: new Date().toISOString(),
      provisionedToCamera: true,
    }
    setMyProfile((p) => {
      const cams =
        p.cameras.length > 0
          ? p.cameras.map((c, i) =>
              i === 0
                ? {
                    ...c,
                    currentNetwork: payload.ssid,
                    wifiConnected: true,
                    pairedNetworks: [network],
                  }
                : c,
            )
          : [
              {
                id: 'primary',
                serialNumber: p.cameraNumber || '0047',
                label: p.cameraLabel || '1970cam nº 0047',
                battery: p.battery || 78,
                storageUsed: p.storageUsed,
                storageTotal: p.storageTotal,
                activatedAt: p.activatedAt,
                activatedLabel: p.activatedLabel,
                currentNetwork: payload.ssid,
                pairedNetworks: [network],
                wifiConnected: true,
                pairingCode: p.pairingCode || '0047',
              },
            ]
      return {
        ...p,
        name: payload.displayName,
        currentNetwork: payload.ssid,
        wifiConnected: true,
        pairedNetworks: [network],
        cameras: cams,
      }
    })
    const firstPhoto: Photo = {
      id: `first-${Date.now()}`,
      src: 'https://picsum.photos/seed/1970camfirst/600/800',
      dateStamp: "20 07 '26",
    }
    setRollPhotos((prev) => [firstPhoto, ...prev])
    setPhotosById((prev) => {
      const next = { ...prev, [firstPhoto.id]: firstPhoto }
      replaceAllPhotos(next)
      return next
    })
    void saveWifiNetwork({
      ssid: payload.ssid,
      passwordHash: payload.passwordHash,
      passwordAlgo: 'sha256-proto',
    })
    setPhase('app')
    setShowRoll(true)
    setTab('feed')
    setSelected(new Set([firstPhoto.id]))
  }

  return (
    <PhoneFrame statusLight={phase === 'lock' && !morphing}>
      <AnimatePresence>
        {phase === 'onboarding' && (
          <Onboarding onComplete={finishOnboarding} />
        )}
      </AnimatePresence>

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
            {!dbReady && (
              <div className="flex flex-1 items-center justify-center px-8 text-center text-[14px] text-[var(--color-muted)]">
                {dbError
                  ? `Database: ${dbError}`
                  : 'Laden uit Supabase…'}
              </div>
            )}

            {dbReady && (
              <>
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
                    setPairingMode('wifi-only')
                    setShowAddNetwork(true)
                  }}
                  onAddCamera={(cam: CameraDevice) => {
                    setMyProfile((p) => {
                      const existing =
                        p.cameras.length > 0
                          ? p.cameras
                          : [
                              {
                                id: 'primary',
                                serialNumber: p.cameraNumber,
                                label: p.cameraLabel,
                                battery: p.battery,
                                storageUsed: p.storageUsed,
                                storageTotal: p.storageTotal,
                                activatedAt: p.activatedAt,
                                activatedLabel: p.activatedLabel,
                                currentNetwork: p.currentNetwork,
                                pairedNetworks: p.pairedNetworks,
                                wifiConnected: p.wifiConnected,
                                pairingCode: p.pairingCode,
                              },
                            ]
                      return { ...p, cameras: [...existing, cam] }
                    })
                    showToast(`${cam.label} toegevoegd`)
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
                    void savePost({
                      photoId: photo.id,
                      caption,
                      location: 'Zojuist gedeeld',
                    })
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
                    void (async () => {
                      try {
                        const col = await saveCollection(title, ids)
                        const newCol: Collection = {
                          id: col.id,
                          title,
                          photoCount: ids.length,
                          dateLabel: 'Nu',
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
                      } catch (e) {
                        showToast(
                          e instanceof Error ? e.message : 'Collectie mislukt',
                        )
                      }
                    })()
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
                    setProfiles((prev) => ({
                      ...prev,
                      [myProfile.id]: {
                        ...(prev[myProfile.id] ?? myProfile),
                        avatarUrl: url,
                      },
                    }))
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
                    void saveAvatar(url)
                    showToast('Profielfoto bijgewerkt')
                  }}
                  onAddNetwork={() => {
                    setPairingMode('full')
                    setShowAddNetwork(true)
                  }}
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
                      void savePost({
                        photoId: photo.id,
                        caption: 'via DispoCam',
                        location: 'Gedeeld via DispoCam',
                      })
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
                    .map((id) => photosById[id])
                    .filter((p): p is Photo => Boolean(p))}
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
                    setViewingProfileId(id)
                  }}
                />
              )}
            </AnimatePresence>

            <AnimatePresence>
              {showAddNetwork && (
                <CameraPairingSheet
                  key={pairingMode}
                  mode={pairingMode}
                  cameraLabel={myProfile.cameraLabel}
                  cameraNumber={myProfile.cameraNumber}
                  preferredSsid={myProfile.currentNetwork}
                  onClose={() => setShowAddNetwork(false)}
                  onSkipWifi={() => {
                    setShowAddNetwork(false)
                    showToast(
                      "Je kunt dit later aanzetten via Instellingen → Mijn camera's.",
                    )
                  }}
                  onWifiConnected={({ ssid, passwordHash, passwordAlgo }) => {
                    const today = new Date().toLocaleDateString('nl-NL', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })
                    const net = {
                      ssid,
                      pairedAt: today,
                      uploadsWhenConnected: true,
                      passwordHash,
                      passwordAlgo,
                      syncIntervalMinutes: 10,
                      lastProbeAt: null as string | null,
                      provisionedToCamera: true,
                    }
                    setMyProfile((p) => {
                      const pairedNetworks = [
                        ...p.pairedNetworks.filter((n) => n.ssid !== ssid),
                        net,
                      ]
                      const cameras =
                        p.cameras.length > 0
                          ? p.cameras.map((c, i) =>
                              i === 0
                                ? {
                                    ...c,
                                    currentNetwork: ssid,
                                    wifiConnected: true,
                                    pairedNetworks: [
                                      ...c.pairedNetworks.filter(
                                        (n) => n.ssid !== ssid,
                                      ),
                                      net,
                                    ],
                                  }
                                : c,
                            )
                          : p.cameras
                      return {
                        ...p,
                        currentNetwork: ssid,
                        wifiConnected: true,
                        pairedNetworks,
                        cameras,
                      }
                    })
                    void saveWifiNetwork({ ssid, passwordHash, passwordAlgo })
                    setShowAddNetwork(false)
                    showToast(`Camera provisioned op ${ssid}`)
                    window.setTimeout(() => {
                      setMyProfile((p) => ({
                        ...p,
                        pairedNetworks: p.pairedNetworks.map((n) =>
                          n.ssid === ssid
                            ? {
                                ...n,
                                lastProbeAt: new Date().toISOString(),
                              }
                            : n,
                        ),
                        cameras: p.cameras.map((c, i) =>
                          i === 0
                            ? {
                                ...c,
                                pairedNetworks: c.pairedNetworks.map((n) =>
                                  n.ssid === ssid
                                    ? {
                                        ...n,
                                        lastProbeAt: new Date().toISOString(),
                                      }
                                    : n,
                                ),
                              }
                            : c,
                        ),
                      }))
                      setShowRoll(true)
                      showToast("Nieuwe foto's van je camera staan klaar")
                    }, 12000)
                  }}
                />
              )}
            </AnimatePresence>
              </>
            )}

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
