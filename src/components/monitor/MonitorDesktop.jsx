import { useEffect, useRef, useState } from 'react'
import { portfolio } from '../../data/portfolio'
import useClock from '../../hooks/useClock'
import { useExperienceStore } from '../../state/useExperienceStore'

const DESKTOP_WIDTH = 1440
const DESKTOP_HEIGHT = 800
const TASKBAR_HEIGHT = 58
const MONITOR_LOCKSCREEN_URL = '/assets/wallpaper_images/monitor-lockscreen.jpg'
const PROJECT_DETAIL_SIZE = { width: 1060, height: 650 }
const PROJECT_DETAIL_POSITION = {
  x: (DESKTOP_WIDTH - PROJECT_DETAIL_SIZE.width) / 2,
  y: (DESKTOP_HEIGHT - TASKBAR_HEIGHT - PROJECT_DETAIL_SIZE.height) / 2,
}
const explorerFolders = {
  root: 'Cole\'s Files',
  major: 'Major Projects',
  minor: 'Minor Coding Projects',
  pictures: 'Pictures',
}
const minorCodingProjects = [
  {
    name: 'ECE 312 Software Design and Implementation I',
    href: 'https://www.dropbox.com/scl/fo/xvt5ubksri6sjr7nqddwq/AAJtTDh7Pg7mKc8QTPpNOsk?rlkey=vz923nl9zvwh1h4qt5msg4vyt&st=fv472nze&dl=0',
  },
  {
    name: 'ECE 316 Digital Logic Design',
    href: 'https://www.dropbox.com/scl/fo/n11xlz9xf1a9302uc24vq/AOr64GytM-mCB8Dm6Q_oMY8?rlkey=tbcsvgcnts43kwevp8p8pwuek&st=rjyzail0&dl=0',
  },
  {
    name: 'ECE 360C Algorithms',
    href: 'https://www.dropbox.com/scl/fo/5p0dz4wx2hzyjqc68femr/AJGDKGL0aqfFyZBh0HSN31w?rlkey=3cg6lycz5g0t0qyugyxdqlq73&st=wsb6o3ht&dl=0',
  },
  {
    name: 'ECE 360T Software Testing',
    href: 'https://www.dropbox.com/scl/fo/7fl112hvhzpgwhe4mrkdg/AHGrX3vj5urQYA3Ffj5Myck?rlkey=qgd63ce3fcsdagy6ixd272sby&st=uh119d8f&dl=0',
  },
  {
    name: 'ECE 422C Software Design and Implementation II',
    href: 'https://www.dropbox.com/scl/fo/wvwz03ll8j870o7m8h577/APPkPjL5BH230tuL8fjpJsw?rlkey=0k3qn38xx0f06v5ktl9tgd0sk&st=rxquoywt&dl=0',
  },
  {
    name: 'ECE 461L Software Engineering and Design Lab',
    href: 'https://www.dropbox.com/scl/fo/do2tv6c6yeuxfkjja3y6q/AMMOIMaTnzcKst2gqcGs6S4?rlkey=4na8kgbvjup5bbkby9l8e1n8y&st=si736vgy&dl=0',
  },
]
const galleryImageFiles = [
  '71028404173__5E902200-E23B-420F-9E4D-8EB50AC0D137.fullsizerender.jpg',
  '8A04D648-202E-4F5B-A580-76B8F888D4C9.jpg',
  'desk-photo.jpg',
  'IMG_0181.JPG',
  'IMG_1097.jpg',
  'IMG_3069.jpg',
  'IMG_3565.jpg',
  'IMG_3585.jpg',
  'IMG_4185.JPG',
  'IMG_4266.jpg',
  'IMG_6233.jpg',
  'IMG_6573.jpg',
  'IMG_6686.jpg',
  'IMG_6748.jpg',
  'IMG_6782.jpg',
  'IMG_6788.jpg',
  'IMG_6826.jpg',
  'IMG_8004.jpg',
  'wall1.jpg',
  'wall2.jpg',
  'wall3.jpg',
]

const pictureAlbum = galleryImageFiles.map((name) => ({
  name,
  src: `/assets/gallery_images/${encodeURIComponent(name)}`,
  thumbnailSrc: `/assets/gallery_thumbnails/${encodeURIComponent(`${name}.thumb.jpg`)}`,
  alt: `Gallery photo: ${name}`,
}))

const initialWindows = {
  projects: {
    id: 'projects',
    title: 'File Navigator',
    isOpen: true,
    isMinimized: false,
    isClosable: false,
    isMinimizable: false,
    zIndex: 5,
    position: { x: 410, y: 18 },
    size: { width: 900, height: 625 },
  },
  resume: {
    id: 'resume',
    title: 'Resume.pdf',
    isOpen: true,
    isMinimized: false,
    isClosable: true,
    isMinimizable: true,
    zIndex: 3,
    position: { x: 125, y: 42 },
    size: { width: 860, height: 642 },
  },
  picture: {
    id: 'picture',
    title: 'portrait-placeholder.png',
    isOpen: false,
    isMinimized: false,
    isClosable: true,
    isMinimizable: true,
    zIndex: 2,
    position: { x: 954, y: 46 },
    size: { width: 438, height: 316 },
    picture: null,
  },
  gallery: {
    id: 'gallery',
    title: 'Pictures',
    isOpen: false,
    isMinimized: false,
    isClosable: true,
    isMinimizable: true,
    zIndex: 2,
    position: { x: 360, y: 64 },
    size: { width: 720, height: 610 },
  },
}

let monitorLockscreenPreloaded = false
let monitorLockscreenPreloadPromise = null

function preloadMonitorLockscreen() {
  if (monitorLockscreenPreloaded) return Promise.resolve()
  if (monitorLockscreenPreloadPromise) return monitorLockscreenPreloadPromise

  monitorLockscreenPreloadPromise = new Promise((resolve) => {
    const image = new Image()
    let decodeStarted = false
    let settled = false
    const markReady = () => {
      if (settled) return
      settled = true
      monitorLockscreenPreloaded = true
      resolve()
    }
    const decodeAndMarkReady = () => {
      if (decodeStarted) return
      decodeStarted = true

      if (typeof image.decode === 'function') {
        image.decode().catch(() => undefined).then(markReady)
      } else {
        markReady()
      }
    }

    image.onload = decodeAndMarkReady
    image.onerror = markReady
    image.src = MONITOR_LOCKSCREEN_URL
    if (image.complete) {
      if (image.naturalWidth > 0) decodeAndMarkReady()
      else markReady()
    }
  })

  return monitorLockscreenPreloadPromise
}

if (typeof Image !== 'undefined') preloadMonitorLockscreen()

const clamp = (value, min, max) => Math.min(Math.max(value, min), max)
const projectWindowId = (project) =>
  `project-${project.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`

function FolderIcon({ compact = false }) {
  return <span className={`desktop-folder-icon ${compact ? 'is-compact' : ''}`} aria-hidden="true" />
}

function TaskIcon({ type }) {
  return <span className={`task-icon is-${type}`} aria-hidden="true" />
}

function WindowControls({ windowData, onClose, onMinimize }) {
  return (
    <div
      className="desktop-window-controls"
      onPointerDown={(event) => event.stopPropagation()}
    >
      <button
        type="button"
        aria-label={`Minimize ${windowData.title}`}
        disabled={!windowData.isMinimizable}
        onClick={(event) => {
          event.stopPropagation()
          onMinimize(windowData.id)
        }}
      >
        <span aria-hidden="true">-</span>
      </button>
      <button
        type="button"
        aria-label={`Close ${windowData.title}`}
        disabled={!windowData.isClosable}
        onClick={(event) => {
          event.stopPropagation()
          onClose(windowData.id)
        }}
      >
        <span aria-hidden="true">x</span>
      </button>
    </div>
  )
}

function WindowTitleIcon({ windowData }) {
  if (windowData.id === 'projects') return <TaskIcon type="file-search" />
  if (windowData.id === 'resume') return <TaskIcon type="resume-me" />
  if (windowData.id === 'picture' || windowData.id === 'gallery') {
    return <TaskIcon type="photo-album" />
  }
  if (windowData.id.startsWith('project-')) return <TaskIcon type="folder" />
  return null
}

function DesktopWindow({
  windowData,
  children,
  onClose,
  onFocus,
  onMinimize,
  onDragStart,
}) {
  if (!windowData.isOpen || windowData.isMinimized) return null

  return (
    <section
      className={`desktop-window desktop-window-${windowData.id}`}
      style={{
        left: windowData.position.x,
        top: windowData.position.y,
        width: windowData.size.width,
        height: windowData.size.height,
        zIndex: windowData.zIndex,
      }}
      aria-label={`${windowData.title} window`}
      onPointerDown={() => onFocus(windowData.id)}
    >
      <header
        className="desktop-window-titlebar"
        onPointerDown={(event) => onDragStart(event, windowData.id)}
      >
        <div className="desktop-window-title">
          <WindowTitleIcon windowData={windowData} />
          <span>{windowData.title}</span>
        </div>
        <WindowControls
          windowData={windowData}
          onClose={onClose}
          onMinimize={onMinimize}
        />
      </header>
      {children}
    </section>
  )
}

function TreeItem({
  children,
  depth = 0,
  selected = false,
  folder = true,
  expanded = false,
  iconType = 'image',
  showCaret = folder,
  onClick,
}) {
  return (
    <button
      type="button"
      className={`desktop-tree-item ${selected ? 'is-selected' : ''}`}
      style={{ '--tree-depth': depth }}
      onClick={onClick}
    >
      {showCaret ? (
        <span className={`tree-caret ${expanded ? 'is-open' : ''}`} aria-hidden="true" />
      ) : (
        <span className="tree-caret-spacer" aria-hidden="true" />
      )}
      {folder ? <FolderIcon compact /> : <TaskIcon type={iconType} />}
      <span>{children}</span>
    </button>
  )
}

function ProjectFolderButton({ project, onOpen }) {
  return (
    <button
      type="button"
      className="project-folder-button"
      onClick={() => onOpen(project)}
      aria-label={`Open ${project.name}`}
    >
      <TaskIcon type="project" />
      <span>{project.name}</span>
    </button>
  )
}

function ExplorerFileButton({ iconType, children, onOpen }) {
  return (
    <button
      type="button"
      className="project-folder-button"
      onClick={onOpen}
    >
      <TaskIcon type={iconType} />
      <span>{children}</span>
    </button>
  )
}

function finishImageDecode(image, onReady) {
  if (typeof image.decode === 'function') {
    image.decode().catch(() => undefined).then(onReady)
  } else {
    onReady()
  }
}

function ImageLoadingIndicator({ label = 'Loading images' }) {
  return (
    <div className="image-loading-indicator" role="status" aria-label={label}>
      <span aria-hidden="true" />
    </div>
  )
}

function PictureAlbumButton({ picture, onOpen, onThumbnailReady }) {
  const markReady = () => onThumbnailReady(picture.thumbnailSrc)

  return (
    <button
      type="button"
      className="picture-album-button"
      onClick={() => onOpen(picture)}
      aria-label={`Open ${picture.name}`}
    >
      <img
        src={picture.thumbnailSrc}
        alt=""
        loading="eager"
        decoding="async"
        onLoad={(event) => finishImageDecode(event.currentTarget, markReady)}
        onError={markReady}
      />
    </button>
  )
}

function PictureGrid({ pictures, onOpenPicture, label = 'Pictures contents' }) {
  const [loadedThumbnails, setLoadedThumbnails] = useState(() => new Set())
  const allThumbnailsReady =
    pictures.length === 0 || loadedThumbnails.size >= pictures.length
  const markThumbnailReady = (src) => {
    setLoadedThumbnails((current) => {
      if (current.has(src)) return current

      const next = new Set(current)
      next.add(src)
      return next
    })
  }

  return (
    <div
      className={`file-main is-pictures picture-grid ${allThumbnailsReady ? 'is-ready' : 'is-loading'}`}
      aria-label={label}
      aria-busy={!allThumbnailsReady}
    >
      {!allThumbnailsReady && <ImageLoadingIndicator label="Loading photo thumbnails" />}
      {pictures.map((picture) => (
        <PictureAlbumButton
          key={picture.name}
          picture={picture}
          onOpen={onOpenPicture}
          onThumbnailReady={markThumbnailReady}
        />
      ))}
    </div>
  )
}

function PicturesWindow({ onOpenPicture }) {
  return (
    <div className="file-explorer pictures-browser">
      <PictureGrid pictures={pictureAlbum} onOpenPicture={onOpenPicture} />
      <footer className="file-status">
        <span>{pictureAlbum.length} Photos</span>
      </footer>
    </div>
  )
}

function ProjectsWindow({ onOpenWindow, onOpenPicture, onOpenProject }) {
  const projects = portfolio.monitorDesktop.projects
  const [selectedFolder, setSelectedFolder] = useState('major')
  const [expandedFolders, setExpandedFolders] = useState({
    root: true,
    major: true,
    minor: true,
  })
  const openMinorProject = (project) => {
    window.open(project.href, '_blank', 'noopener,noreferrer')
  }
  const selectedFolderLabel = explorerFolders[selectedFolder]
  const statusText = {
    root: '4 Categories',
    major: `${projects.length} Projects`,
    minor: `${minorCodingProjects.length} Project Links`,
    pictures: `${pictureAlbum.length} Photos`,
  }[selectedFolder]

  const selectFolder = (folder) => {
    setSelectedFolder(folder)
    if (folder === 'root' || folder === 'major' || folder === 'minor') {
      setExpandedFolders((current) => ({
        ...current,
        [folder]: !current[folder],
      }))
    }
  }

  const openFolder = (folder) => {
    setSelectedFolder(folder)
    if (folder === 'major' || folder === 'minor') {
      setExpandedFolders((current) => ({
        ...current,
        root: true,
        [folder]: true,
      }))
    }
  }

  const renderFileMain = () => {
    if (selectedFolder === 'root') {
      return (
        <>
          <ExplorerFileButton iconType="folder" onOpen={() => openFolder('major')}>
            Major Projects
          </ExplorerFileButton>
          <ExplorerFileButton iconType="folder" onOpen={() => openFolder('minor')}>
            Minor Coding Projects
          </ExplorerFileButton>
          <ExplorerFileButton iconType="resume-me" onOpen={() => onOpenWindow('resume')}>
            Resume
          </ExplorerFileButton>
          <ExplorerFileButton iconType="photo-album" onOpen={() => setSelectedFolder('pictures')}>
            Pictures
          </ExplorerFileButton>
        </>
      )
    }

    if (selectedFolder === 'minor') {
      return minorCodingProjects.map((project) => (
        <ExplorerFileButton
          key={project.name}
          iconType="code-folder"
          onOpen={() => openMinorProject(project)}
        >
          {project.name}
        </ExplorerFileButton>
      ))
    }

    return projects.map((project) => (
      <ProjectFolderButton
        key={project.name}
        project={project}
        onOpen={onOpenProject}
      />
    ))
  }

  return (
    <div className="file-explorer">
      <div className="file-toolbar">
        <div className="file-breadcrumb" aria-label="Current folder">
          <FolderIcon compact />
          <span>Cole&apos;s Files</span>
          {selectedFolder !== 'root' && (
            <>
              <span aria-hidden="true">&gt;</span>
              <span>{selectedFolderLabel}</span>
            </>
          )}
        </div>
      </div>
      <div className="file-body">
        <nav className="file-tree" aria-label="Cole's Files">
          <TreeItem
            selected={selectedFolder === 'root'}
            expanded={expandedFolders.root}
            onClick={() => selectFolder('root')}
          >
            Cole&apos;s Files
          </TreeItem>
          {expandedFolders.root && (
            <>
              <TreeItem
                depth={1}
                selected={selectedFolder === 'major'}
                expanded={expandedFolders.major}
                onClick={() => selectFolder('major')}
              >
                Major Projects
              </TreeItem>
              {expandedFolders.major && projects.map((project) => (
                <TreeItem
                  key={project.name}
                  depth={2}
                  folder={false}
                  iconType="project"
                  showCaret={false}
                  onClick={() => onOpenProject(project)}
                >
                  {project.name}
                </TreeItem>
              ))}
              <TreeItem
                depth={1}
                selected={selectedFolder === 'minor'}
                expanded={expandedFolders.minor}
                onClick={() => selectFolder('minor')}
              >
                Minor Coding Projects
              </TreeItem>
              {expandedFolders.minor && minorCodingProjects.map((project) => (
                <TreeItem
                  key={project.name}
                  depth={2}
                  folder={false}
                  iconType="code-folder"
                  showCaret={false}
                  onClick={() => openMinorProject(project)}
                >
                  {project.name}
                </TreeItem>
              ))}
              <TreeItem
                depth={1}
                folder={false}
                iconType="resume-me"
                showCaret={false}
                onClick={() => onOpenWindow('resume')}
              >
                Resume
              </TreeItem>
              <TreeItem
                depth={1}
                folder={false}
                selected={selectedFolder === 'pictures'}
                iconType="photo-album"
                showCaret={false}
                onClick={() => setSelectedFolder('pictures')}
              >
                Pictures
              </TreeItem>
            </>
          )}
        </nav>
        {selectedFolder === 'pictures' ? (
          <PictureGrid
            pictures={pictureAlbum}
            onOpenPicture={onOpenPicture}
            label={`${selectedFolderLabel} contents`}
          />
        ) : (
          <div
            className={`file-main is-${selectedFolder}`}
            aria-label={`${selectedFolderLabel} contents`}
          >
            {renderFileMain()}
          </div>
        )}
      </div>
      <footer className="file-status">
        <span>{statusText}</span>
      </footer>
    </div>
  )
}

function ProjectGallery({ project, onOpenImage }) {
  const galleryRef = useRef(null)
  const [canScrollBack, setCanScrollBack] = useState(false)
  const [canScrollForward, setCanScrollForward] = useState(false)
  const [loadedThumbnails, setLoadedThumbnails] = useState(() => new Set())
  const images = project.images ?? []
  const thumbnailSources = images.map(
    (src, index) => project.thumbnails?.[index] ?? src,
  )
  const allThumbnailsReady =
    thumbnailSources.length === 0 ||
    loadedThumbnails.size >= thumbnailSources.length
  const markThumbnailReady = (src) => {
    setLoadedThumbnails((current) => {
      if (current.has(src)) return current

      const next = new Set(current)
      next.add(src)
      return next
    })
  }

  const updateScrollControls = () => {
    const gallery = galleryRef.current
    if (!gallery) return

    setCanScrollBack(gallery.scrollLeft > 2)
    setCanScrollForward(
      gallery.scrollLeft + gallery.clientWidth < gallery.scrollWidth - 2,
    )
  }

  useEffect(() => {
    const gallery = galleryRef.current
    if (!gallery) return undefined

    updateScrollControls()
    const resizeObserver = new ResizeObserver(updateScrollControls)
    resizeObserver.observe(gallery)

    return () => resizeObserver.disconnect()
  }, [images.length])

  const scrollGallery = (direction) => {
    galleryRef.current?.scrollBy({
      left: direction * Math.max(260, galleryRef.current.clientWidth * 0.72),
      behavior: 'smooth',
    })
  }

  const handleWheel = (event) => {
    const gallery = galleryRef.current
    if (!gallery || gallery.scrollWidth <= gallery.clientWidth) return

    if (Math.abs(event.deltaY) > Math.abs(event.deltaX)) {
      event.preventDefault()
      gallery.scrollLeft += event.deltaY
    }
  }

  if (project.imageStatus === 'coming-soon' || images.length === 0) {
    return (
      <div className="project-gallery-coming-soon">
        -IMAGES COMING SOON-
      </div>
    )
  }

  return (
    <div
      className={`project-gallery-shell ${allThumbnailsReady ? 'is-ready' : 'is-loading'}`}
      aria-busy={!allThumbnailsReady}
    >
      {!allThumbnailsReady && (
        <ImageLoadingIndicator label={`Loading ${project.name} thumbnails`} />
      )}
      <button
        type="button"
        className="project-gallery-arrow is-back"
        aria-label={`View previous ${project.name} images`}
        disabled={!allThumbnailsReady || !canScrollBack}
        onClick={() => scrollGallery(-1)}
      >
        <span aria-hidden="true">&#8249;</span>
      </button>
      <div
        className="project-gallery"
        ref={galleryRef}
        onScroll={updateScrollControls}
        onWheel={handleWheel}
      >
        {images.map((src, index) => {
          const thumbnailSrc = thumbnailSources[index]
          const picture = {
            name: `${project.name} - Image ${index + 1}`,
            src,
            alt: `${project.name} project image ${index + 1}`,
          }

          return (
            <button
              type="button"
              className="project-gallery-image"
              key={src}
              onClick={() => onOpenImage(picture)}
              aria-label={`Open ${picture.name}`}
            >
              <img
                src={thumbnailSrc}
                alt={picture.alt}
                loading="eager"
                decoding="async"
                onLoad={(event) => finishImageDecode(
                  event.currentTarget,
                  () => markThumbnailReady(thumbnailSrc),
                )}
                onError={() => markThumbnailReady(thumbnailSrc)}
              />
              <span>{String(index + 1).padStart(2, '0')}</span>
            </button>
          )
        })}
      </div>
      <button
        type="button"
        className="project-gallery-arrow is-forward"
        aria-label={`View more ${project.name} images`}
        disabled={!allThumbnailsReady || !canScrollForward}
        onClick={() => scrollGallery(1)}
      >
        <span aria-hidden="true">&#8250;</span>
      </button>
    </div>
  )
}

function ProjectDetailWindow({ project, onOpenImage }) {
  const descriptionParagraphs = Array.isArray(project.description)
    ? project.description
    : [project.description || 'Project description pending.']

  return (
    <article className="project-detail-window">
      <header>
        <TaskIcon type="project" />
        <div>
          <h2>{project.name}</h2>
          <p>{project.technology || 'Project overview pending'}</p>
        </div>
        {project.href ? (
          <a
            className={`project-code-button ${project.linkProvider ? `is-${project.linkProvider}` : ''}`}
            href={project.href}
            target="_blank"
            rel="noopener noreferrer"
          >
            {project.linkLabel || 'View code'}
          </a>
        ) : (
          <button className="project-code-button" type="button" disabled>
            Code pending
          </button>
        )}
      </header>
      <section className="project-detail-section">
        <h3>{project.overview || 'Description'}</h3>
        <div className="project-description-copy">
          {descriptionParagraphs.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </div>
        <ProjectGallery project={project} onOpenImage={onOpenImage} />
      </section>
    </article>
  )
}

function ResumePreviewFallback() {
  return (
    <article className="resume-page-fallback">
      <header>
        <h1>Cole Jacoby Lutz</h1>
        <p>Systems Engineer in Austin, Texas</p>
        <span>colelutzdev@gmail.com | LinkedIn | GitHub | cjlutz.com</span>
      </header>
      <section>
        <h2>Education</h2>
        <p><strong>Bachelor of Science in Electrical and Computer Engineering</strong></p>
        <p>University of Texas at Austin, Software Engineering and Systems</p>
      </section>
      <section>
        <h2>Experience</h2>
        <p><strong>Engineering Intern</strong>, Mooney International</p>
        <p>Maintenance, diagnostics, avionics support, and aircraft systems evaluation.</p>
        <p><strong>Operations and construction experience</strong></p>
        <p>Hands-on coordination, documentation, repair workflows, and field operations.</p>
      </section>
      <section>
        <h2>Projects</h2>
        <p><strong>Interactive 3D Portfolio Platform/Website</strong></p>
        <p><strong>Local-First Marketplace Analytics Platform</strong></p>
        <p><strong>Embedded Space Invaders Game System</strong></p>
        <p><strong>TimerX FPGA Timer System</strong></p>
      </section>
      <section>
        <h2>Skills</h2>
        <p>Python, C, C++, C#, JavaScript, TypeScript, SQL, Java, Verilog</p>
        <p>React, Electron, React Three Fiber, Three.js, Node.js, Redis, FastAPI</p>
      </section>
    </article>
  )
}

function ResumeWindow() {
  const { resumeAsset, resumePdfUrl } = portfolio.monitorDesktop
  const handleResumeDownload = () => {
    if (!resumePdfUrl) return

    const downloadLink = document.createElement('a')
    downloadLink.href = resumePdfUrl
    downloadLink.download = 'Cole_Lutz_Resume.pdf'
    document.body.append(downloadLink)
    downloadLink.click()
    downloadLink.remove()
  }

  return (
    <div className="resume-viewer">
      <div className="pdf-toolbar">
        <span className="pdf-page-indicator">1 / 1</span>
        <span>100%</span>
        {resumePdfUrl && (
          <a
            className="pdf-download-button"
            href={resumePdfUrl}
            target="_blank"
            rel="noopener noreferrer"
            download="Cole_Lutz_Resume.pdf"
            aria-label="Download resume PDF"
            onClick={handleResumeDownload}
          >
            <span className="pdf-download-icon" aria-hidden="true" />
          </a>
        )}
      </div>
      <div className="resume-page-scroll">
        {resumeAsset ? (
          <img src={resumeAsset} alt="Cole Jacoby Lutz resume preview" />
        ) : (
          <ResumePreviewFallback />
        )}
      </div>
    </div>
  )
}

function PictureWindow({ picture, onImageLoad }) {
  const [imageReady, setImageReady] = useState(false)

  return (
    <div className="picture-viewer">
      {picture ? (
        <>
          {!imageReady && <ImageLoadingIndicator label={`Loading ${picture.name}`} />}
          <div className={`picture-image-frame ${imageReady ? 'is-ready' : 'is-loading'}`}>
          <img
            src={picture.src}
            alt={picture.alt}
            decoding="async"
            onLoad={(event) => {
              const image = event.currentTarget
              onImageLoad?.({
                src: picture.src,
                naturalWidth: image.naturalWidth,
                naturalHeight: image.naturalHeight,
              })
              finishImageDecode(image, () => setImageReady(true))
            }}
            onError={() => setImageReady(true)}
          />
          </div>
        </>
      ) : (
        <div className="picture-placeholder-card">
          <span className="picture-placeholder-icon" aria-hidden="true" />
          <p>Put personal image here</p>
        </div>
      )}
    </div>
  )
}

function TaskbarButton({ type, label, active = false, onClick }) {
  return (
    <button
      type="button"
      className={`taskbar-button ${active ? 'is-active' : ''}`}
      aria-label={label}
      onClick={onClick}
    >
      <TaskIcon type={type} />
    </button>
  )
}

function Taskbar({ windows, onOpenWindow, onPower }) {
  const now = useClock(true)
  const time = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })

  return (
    <footer className="desktop-taskbar">
      <button
        type="button"
        className="desktop-launcher desktop-power-button"
        aria-label="Return to desk"
        onClick={onPower}
      >
        <span className="desktop-power-icon" aria-hidden="true" />
      </button>
      <div className="taskbar-divider" />
      <TaskbarButton
        type="folder"
        label="File Navigator"
        active={windows.projects.isOpen && !windows.projects.isMinimized}
        onClick={() => onOpenWindow('projects')}
      />
      <TaskbarButton
        type="photo-album"
        label="Pictures"
        active={windows.gallery.isOpen && !windows.gallery.isMinimized}
        onClick={() => onOpenWindow('gallery')}
      />
      <TaskbarButton
        type="pdf"
        label="Resume"
        active={windows.resume.isOpen && !windows.resume.isMinimized}
        onClick={() => onOpenWindow('resume')}
      />
      <div className="taskbar-spacer" />
      <time>{time}</time>
    </footer>
  )
}

function DesktopLockscreen({ revealed, isReturning, onWallpaperLoad }) {
  const now = useClock(!revealed || isReturning)
  const time = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  const date = now.toLocaleDateString([], {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  })

  return (
    <div
      className={`desktop-lockscreen ${revealed ? 'is-revealed' : ''} ${isReturning ? 'is-returning' : ''}`}
      aria-hidden={revealed && !isReturning}
    >
      <img
        className="desktop-lockscreen-wallpaper"
        src={MONITOR_LOCKSCREEN_URL}
        alt=""
        onLoad={onWallpaperLoad}
        onError={onWallpaperLoad}
      />
      <div className="desktop-lockscreen-center">
        <strong>{time}</strong>
        <span>{date}</span>
      </div>
      <div className="desktop-lockscreen-footer">
        <span>Portfolio workstation</span>
        <span>Click to sign in</span>
      </div>
    </div>
  )
}

export default function MonitorDesktop({ isReturning = false }) {
  const [windows, setWindows] = useState(initialWindows)
  const [revealed, setRevealed] = useState(false)
  const [lockscreenReady, setLockscreenReady] = useState(monitorLockscreenPreloaded)
  const [lockscreenPaintReady, setLockscreenPaintReady] = useState(false)
  const startMonitorReturn = useExperienceStore((state) => state.startMonitorReturn)
  const topZ = useRef(5)
  const desktopRef = useRef(null)
  const dragRef = useRef(null)

  useEffect(() => {
    let cancelled = false

    preloadMonitorLockscreen().then(() => {
      if (!cancelled) setLockscreenReady(true)
    })

    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (isReturning) {
      const frame = window.requestAnimationFrame(() => setRevealed(false))
      return () => window.cancelAnimationFrame(frame)
    }

    if (!lockscreenPaintReady) return undefined

    let secondFrame = 0
    const firstFrame = window.requestAnimationFrame(() => {
      secondFrame = window.requestAnimationFrame(() => setRevealed(true))
    })

    return () => {
      window.cancelAnimationFrame(firstFrame)
      window.cancelAnimationFrame(secondFrame)
    }
  }, [isReturning, lockscreenPaintReady])

  useEffect(() => {
    const handlePointerMove = (event) => {
      const drag = dragRef.current
      if (!drag) return

      const nextX = drag.originX + (event.clientX - drag.startX) * drag.scaleX
      const nextY = drag.originY + (event.clientY - drag.startY) * drag.scaleY

      setWindows((current) => {
        const target = current[drag.id]
        const maxX = DESKTOP_WIDTH - target.size.width
        const maxY = DESKTOP_HEIGHT - TASKBAR_HEIGHT - target.size.height

        return {
          ...current,
          [drag.id]: {
            ...target,
            position: {
              x: clamp(nextX, 0, Math.max(0, maxX)),
              y: clamp(nextY, 0, Math.max(0, maxY)),
            },
          },
        }
      })
    }

    const endDrag = () => {
      dragRef.current = null
    }

    window.addEventListener('pointermove', handlePointerMove)
    window.addEventListener('pointerup', endDrag)

    return () => {
      window.removeEventListener('pointermove', handlePointerMove)
      window.removeEventListener('pointerup', endDrag)
    }
  }, [])

  const focusWindow = (id) => {
    topZ.current += 1
    setWindows((current) => ({
      ...current,
      ...(current[id]
        ? {
            [id]: {
              ...current[id],
              isOpen: true,
              isMinimized: false,
              zIndex: topZ.current,
            },
          }
        : {}),
    }))
  }

  const openWindow = (id) => {
    focusWindow(id)
  }

  const closeWindow = (id) => {
    setWindows((current) => {
      if (!current[id]?.isClosable) return current
      return {
        ...current,
        [id]: {
          ...current[id],
          isOpen: false,
          isMinimized: false,
        },
      }
    })
  }

  const minimizeWindow = (id) => {
    setWindows((current) => {
      if (!current[id]?.isMinimizable) return current
      return {
        ...current,
        [id]: {
          ...current[id],
          isMinimized: true,
        },
      }
    })
  }

  const startWindowDrag = (event, id) => {
    if (event.button !== 0 || !desktopRef.current) return
    const rect = desktopRef.current.getBoundingClientRect()
    const target = windows[id]
    if (!target || rect.width <= 0 || rect.height <= 0) return

    focusWindow(id)
    dragRef.current = {
      id,
      startX: event.clientX,
      startY: event.clientY,
      originX: target.position.x,
      originY: target.position.y,
      scaleX: DESKTOP_WIDTH / rect.width,
      scaleY: DESKTOP_HEIGHT / rect.height,
    }
  }

  const openProject = (project) => {
    const id = projectWindowId(project)
    topZ.current += 1
    setWindows((current) => ({
      ...current,
      [id]: {
        id,
        title: `Cole's Files > Major Projects > ${project.name}`,
        isOpen: true,
        isMinimized: false,
        isClosable: true,
        isMinimizable: true,
        zIndex: topZ.current,
        position: current[id]?.position ?? PROJECT_DETAIL_POSITION,
        size: current[id]?.size ?? PROJECT_DETAIL_SIZE,
        project,
      },
    }))
  }

  const openPicture = (picture) => {
    topZ.current += 1
    setWindows((current) => ({
      ...current,
      picture: {
        ...current.picture,
        title: picture.name,
        isOpen: true,
        isMinimized: false,
        zIndex: topZ.current,
        picture,
      },
    }))
  }

  const fitPictureWindow = ({ src, naturalWidth, naturalHeight }) => {
    if (!naturalWidth || !naturalHeight) return

    const maxContentWidth = 900
    const maxContentHeight = 570
    const minContentWidth = 420
    const minContentHeight = 280
    const scale = Math.min(
      maxContentWidth / naturalWidth,
      maxContentHeight / naturalHeight,
      1,
    )
    const contentWidth = Math.max(minContentWidth, naturalWidth * scale)
    const contentHeight = Math.max(minContentHeight, naturalHeight * scale)
    const nextSize = {
      width: Math.round(contentWidth + 48),
      height: Math.round(contentHeight + 78),
    }

    setWindows((current) => {
      if (current.picture.picture?.src !== src) return current

      return {
        ...current,
        picture: {
          ...current.picture,
          size: nextSize,
          position: {
            x: Math.round((DESKTOP_WIDTH - nextSize.width) / 2),
            y: Math.round(
              (DESKTOP_HEIGHT - TASKBAR_HEIGHT - nextSize.height) / 2,
            ),
          },
        },
      }
    })
  }

  if (!lockscreenReady) return null

  return (
    <div
      className={`monitor-desktop ${lockscreenPaintReady ? 'is-ready' : ''}`}
      ref={desktopRef}
      onClick={(event) => event.stopPropagation()}
      onPointerDown={(event) => event.stopPropagation()}
    >
      <a
        className="desktop-shortcut github-shortcut"
        href={portfolio.monitorDesktop.githubUrl}
        target="_blank"
        rel="noopener noreferrer"
      >
        <span className="github-shortcut-mark" aria-hidden="true">
          <svg viewBox="0 0 19 19">
            <use href="/icons.svg#github-icon" />
          </svg>
        </span>
        <span className="github-shortcut-label">
          <span>My</span>
          <span>GitHub</span>
        </span>
      </a>

      <DesktopWindow
        windowData={windows.projects}
        onClose={closeWindow}
        onFocus={focusWindow}
        onMinimize={minimizeWindow}
        onDragStart={startWindowDrag}
      >
        <ProjectsWindow
          onOpenWindow={openWindow}
          onOpenPicture={openPicture}
          onOpenProject={openProject}
        />
      </DesktopWindow>

      <DesktopWindow
        windowData={windows.picture}
        onClose={closeWindow}
        onFocus={focusWindow}
        onMinimize={minimizeWindow}
        onDragStart={startWindowDrag}
      >
        <PictureWindow
          key={windows.picture.picture?.src ?? 'empty-picture'}
          picture={windows.picture.picture}
          onImageLoad={fitPictureWindow}
        />
      </DesktopWindow>

      <DesktopWindow
        windowData={windows.gallery}
        onClose={closeWindow}
        onFocus={focusWindow}
        onMinimize={minimizeWindow}
        onDragStart={startWindowDrag}
      >
        <PicturesWindow onOpenPicture={openPicture} />
      </DesktopWindow>

      <DesktopWindow
        windowData={windows.resume}
        onClose={closeWindow}
        onFocus={focusWindow}
        onMinimize={minimizeWindow}
        onDragStart={startWindowDrag}
      >
        <ResumeWindow />
      </DesktopWindow>

      {Object.values(windows)
        .filter((windowData) => windowData.project)
        .map((windowData) => (
          <DesktopWindow
            key={windowData.id}
            windowData={windowData}
            onClose={closeWindow}
            onFocus={focusWindow}
            onMinimize={minimizeWindow}
            onDragStart={startWindowDrag}
          >
            <ProjectDetailWindow
              project={windowData.project}
              onOpenImage={openPicture}
            />
          </DesktopWindow>
        ))}

      <Taskbar windows={windows} onOpenWindow={openWindow} onPower={startMonitorReturn} />
      <DesktopLockscreen
        revealed={revealed}
        isReturning={isReturning}
        onWallpaperLoad={() => setLockscreenPaintReady(true)}
      />
    </div>
  )
}
