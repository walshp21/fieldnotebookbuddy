import { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import NavBar from '../components/NavBar'
import {
  db, updateEntryText, deleteEntry,
  createLocality, updateLocalityCoords, deleteLocality,
  addImage, deleteImage,
} from '../db'
import { formatCoords } from '../coords'
import { useCoordSystem } from '../useCoordSystem'
import styles from './EntryView.module.css'

const DEBOUNCE_MS = 800

function formatDate(iso) {
  return new Date(iso).toLocaleDateString('en-IE', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  })
}

// Creates its own object URL and revokes it on unmount to prevent memory leaks
function ImageThumb({ img, onTap, onDelete }) {
  const [src, setSrc] = useState(null)

  useEffect(() => {
    const url = URL.createObjectURL(img.blob)
    setSrc(url)
    return () => URL.revokeObjectURL(url)
  }, [img.blob])

  if (!src) return null
  return (
    <div className={styles.thumb}>
      <button className={styles.thumbBtn} onClick={() => onTap(src)} aria-label="View photo">
        <img src={src} alt="" />
      </button>
      <button className={styles.thumbDelete} onClick={onDelete} aria-label="Delete photo">✕</button>
    </div>
  )
}

export default function EntryView() {
  const { projectId, entryId } = useParams()
  const navigate = useNavigate()
  const entryIdNum = Number(entryId)
  const projectIdNum = Number(projectId)

  const entry = useLiveQuery(() => db.entries.get(entryIdNum), [entryIdNum])
  const localities = useLiveQuery(
    () => db.localities.where('entryId').equals(entryIdNum).sortBy('createdAt'),
    [entryIdNum]
  )
  const images = useLiveQuery(
    () => db.images.where('entryId').equals(entryIdNum).sortBy('createdAt'),
    [entryIdNum]
  )

  const coordSystem = useCoordSystem()

  const [text, setText] = useState('')
  const [saveStatus, setSaveStatus] = useState('saved')
  const [gpsLoading, setGpsLoading] = useState(null)
  const [gpsError, setGpsError] = useState(null)
  const [previewSrc, setPreviewSrc] = useState(null)
  const timerRef = useRef(null)
  const fileInputRef = useRef(null)
  const initialised = useRef(false)

  useEffect(() => {
    if (entry && !initialised.current) {
      setText(entry.textContent || '')
      initialised.current = true
    }
  }, [entry])

  useEffect(() => () => clearTimeout(timerRef.current), [])

  const handleChange = (e) => {
    const value = e.target.value
    setText(value)
    setSaveStatus('unsaved')
    clearTimeout(timerRef.current)
    timerRef.current = setTimeout(async () => {
      await updateEntryText(entryIdNum, value)
      setSaveStatus('saved')
    }, DEBOUNCE_MS)
  }

  const handleDelete = async () => {
    if (!window.confirm('Delete this entry? This cannot be undone.')) return
    clearTimeout(timerRef.current)
    await deleteEntry(entryIdNum)
    navigate(`/projects/${projectId}`)
  }

  const handleAddLocality = async () => {
    await createLocality(projectIdNum, entryIdNum)
  }

  const handleGetGps = (localityId) => {
    if (!navigator.geolocation) {
      setGpsError('Geolocation is not supported by this browser.')
      return
    }
    setGpsLoading(localityId)
    setGpsError(null)
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        await updateLocalityCoords(localityId, pos.coords.latitude, pos.coords.longitude)
        setGpsLoading(null)
      },
      (err) => {
        setGpsLoading(null)
        setGpsError(err.code === 1 ? 'Location permission denied.' : 'Could not get location.')
      },
      { enableHighAccuracy: true, timeout: 15000 }
    )
  }

  const handleDeleteLocality = async (id) => {
    if (!window.confirm('Delete this locality?')) return
    await deleteLocality(id)
  }

  const handleAddPhoto = () => {
    fileInputRef.current?.click()
  }

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    await addImage(entryIdNum, file)
    e.target.value = ''
  }

  const handleDeleteImage = async (id) => {
    if (!window.confirm('Delete this photo?')) return
    await deleteImage(id)
  }

  if (entry === undefined) return null
  if (entry === null) return <p className={styles.notFound}>Entry not found.</p>

  return (
    <>
      <NavBar
        title="Entry"
        backTo={`/projects/${projectId}`}
        right={
          <button className={styles.deleteBtn} onClick={handleDelete}>Delete</button>
        }
      />

      {previewSrc && (
        <div className={styles.previewOverlay} onClick={() => setPreviewSrc(null)}>
          <button
            className={styles.previewClose}
            onClick={() => setPreviewSrc(null)}
            aria-label="Close preview"
          >
            ✕
          </button>
          <img
            className={styles.previewImg}
            src={previewSrc}
            alt=""
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}

      <main className={styles.page}>
        <div className={styles.dateHeader}>{formatDate(entry.createdAt)}</div>
        <div className={styles.saveStatus}>
          {saveStatus === 'unsaved' ? 'Saving…' : 'Saved'}
        </div>

        <textarea
          className={styles.notes}
          value={text}
          onChange={handleChange}
          placeholder="Field notes…"
          autoFocus
        />

        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>Localities</h2>
          {gpsError && <p className={styles.gpsError}>{gpsError}</p>}
          {localities && localities.length > 0 && (
            <ul className={styles.localityList}>
              {localities.map((loc) => (
                <li key={loc.id} className={styles.localityCard}>
                  <div className={styles.localityMain}>
                    <span className={styles.localityLabel}>{loc.label}</span>
                    <span className={styles.localityCoords}>
                      {formatCoords(loc.latitude, loc.longitude, coordSystem) ?? 'No coordinates'}
                    </span>
                  </div>
                  <div className={styles.localityActions}>
                    <button
                      className={styles.gpsBtn}
                      onClick={() => handleGetGps(loc.id)}
                      disabled={gpsLoading === loc.id}
                    >
                      {gpsLoading === loc.id ? 'Getting…' : 'Get GPS'}
                    </button>
                    <button
                      className={styles.localityDeleteBtn}
                      onClick={() => handleDeleteLocality(loc.id)}
                      aria-label="Delete locality"
                    >
                      ✕
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <button className={styles.addBtn} onClick={handleAddLocality}>
            + Add Locality
          </button>
        </section>

        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>Photos</h2>
          {images && images.length > 0 && (
            <div className={styles.photoGrid}>
              {images.map((img) => (
                <ImageThumb
                  key={img.id}
                  img={img}
                  onTap={setPreviewSrc}
                  onDelete={() => handleDeleteImage(img.id)}
                />
              ))}
            </div>
          )}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            style={{ display: 'none' }}
            onChange={handleFileChange}
          />
          <button className={styles.addBtn} onClick={handleAddPhoto}>
            + Add Photo
          </button>
        </section>
      </main>
    </>
  )
}
