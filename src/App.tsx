import { useCallback, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  feedPosts,
  initialCollections,
  mapPins,
  rollPhotos,
  type Collection,
  type Post,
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
  const [collections, setCollections] =
    useState<Collection[]>(initialCollections)
  const [openCollectionId, setOpenCollectionId] = useState<string | null>(null)
  const [shareTitle, setShareTitle] = useState<string | null>(null)
  const [posts, setPosts] = useState<Post[]>(feedPosts)
  const [toast, setToast] = useState<string | null>(null)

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

  return (
    <PhoneFrame statusLight={phase === 'lock' && !morphing}>
      {/* Lock screen */}
      <AnimatePresence>
        {(phase === 'lock' || morphing) && (
          <LockScreen
            showNotification={phase === 'lock' && !morphing}
            notificationExpanding={morphing}
            onOpenNotification={openFromNotification}
          />
        )}
      </AnimatePresence>

      {/* Main app */}
      <AnimatePresence>
        {phase === 'app' && (
          <motion.div
            className="absolute inset-0 flex flex-col bg-[var(--color-bg)]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="phone-safe-top relative min-h-0 flex-1">
              {tab === 'feed' && <Feed posts={posts} />}
              {tab === 'kaart' && <MapTab pins={mapPins} />}
              {tab === 'collecties' && (
                <Collections
                  collections={collections}
                  onOpen={setOpenCollectionId}
                />
              )}
              {tab === 'instellingen' && <Settings />}
            </div>

            <TabBar active={tab} onChange={setTab} />

            {/* Roll sheet */}
            <AnimatePresence>
              {showRoll && (
                <RollSheet
                  photos={rollPhotos}
                  selected={selected}
                  onToggle={togglePhoto}
                  onOpenPhoto={(id) => {
                    const i = rollPhotos.findIndex((p) => p.id === id)
                    if (i >= 0) setFullscreenIndex(i)
                  }}
                  onClose={() => setShowRoll(false)}
                />
              )}
            </AnimatePresence>

            {/* Selection action bar (over roll or after) */}
            <AnimatePresence>
              {showRoll && selected.size > 0 && fullscreenIndex === null && (
                <ActionBar
                  count={selected.size}
                  onShareSocial={() =>
                    showToast('Gedeeld naar social (prototype)')
                  }
                  onShare1970={() => setShowComposer(true)}
                  onMakeCollection={() => setShowNaming(true)}
                />
              )}
            </AnimatePresence>

            {/* Fullscreen viewer */}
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

            {/* Post composer */}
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
                        author: 'Fay',
                        location: 'Zojuist gedeeld',
                        caption: caption || undefined,
                        photo,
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

            {/* Collection naming */}
            <AnimatePresence>
              {showNaming && (
                <CollectionNaming
                  success={namingSuccess}
                  onBack={() => {
                    setShowNaming(false)
                    setNamingSuccess(false)
                  }}
                  onCreate={(title) => {
                    const ids = [...selected]
                    const newCol: Collection = {
                      id: `col-${Date.now()}`,
                      title,
                      photoCount: ids.length,
                      dateLabel: 'Juni 2026',
                      coverIds: ids.slice(0, 3),
                      photoIds: ids,
                    }
                    setCollections((prev) => [newCol, ...prev])
                    setNamingSuccess(true)
                    setTimeout(() => {
                      setShowNaming(false)
                      setNamingSuccess(false)
                      setShowRoll(false)
                      setSelected(new Set())
                      setTab('collecties')
                    }, 1600)
                  }}
                />
              )}
            </AnimatePresence>

            {/* Collection detail */}
            <AnimatePresence>
              {openCollection && (
                <CollectionDetail
                  collection={openCollection}
                  onBack={() => setOpenCollectionId(null)}
                  onShare={() => setShareTitle(openCollection.title)}
                />
              )}
            </AnimatePresence>

            {/* Share sheet */}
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

            {/* Toast */}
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
