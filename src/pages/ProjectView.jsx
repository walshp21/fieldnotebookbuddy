import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import NavBar from '../components/NavBar'
import { db, createEntry, deleteEntry } from '../db'
import { useCoordSystem } from '../useCoordSystem'
import { exportProjectPdf, exportProjectCsv } from '../export'
import styles from './ProjectView.module.css'

function formatEntryDate(iso) {
  return new Date(iso).toLocaleDateString('en-IE', {
    weekday: 'short', day: 'numeric', month: 'short', year: 'numeric',
  })
}

function preview(text) {
  if (!text?.trim()) return 'No notes yet.'
  return text.replace(/\s+/g, ' ').trim()
}

export default function ProjectView() {
  const { projectId } = useParams()
  const navigate = useNavigate()
  const id = Number(projectId)
  const coordSystem = useCoordSystem()

  const project = useLiveQuery(() => db.projects.get(id), [id])
  const entries = useLiveQuery(
    () => db.entries.where('projectId').equals(id).reverse().sortBy('createdAt'),
    [id]
  )

  const [showExport, setShowExport] = useState(false)
  const [busy, setBusy] = useState(false)

  // Close the export menu when clicking anywhere outside it
  useEffect(() => {
    if (!showExport) return
    const handler = () => setShowExport(false)
    document.addEventListener('click', handler)
    return () => document.removeEventListener('click', handler)
  }, [showExport])

  const handleAddEntry = async () => {
    const entryId = await createEntry(id)
    navigate(`/projects/${projectId}/entries/${entryId}`)
  }

  const handleDeleteEntry = async (entry) => {
    if (window.confirm('Delete this entry? This cannot be undone.')) {
      await deleteEntry(entry.id)
    }
  }

  const handleExport = async (format) => {
    setShowExport(false)
    setBusy(true)
    try {
      if (format === 'pdf') await exportProjectPdf(project, coordSystem)
      else                   await exportProjectCsv(project, coordSystem)
    } catch (err) {
      console.error('Export failed', err)
      window.alert('Export failed. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  if (project === undefined || entries === undefined) return null
  if (project === null) return <p style={{ padding: 16 }}>Project not found.</p>

  return (
    <>
      <NavBar
        title={project.title}
        backTo="/projects"
        right={
          <div className={styles.rightGroup}>
            <div className={styles.exportWrap}>
              <button
                className={styles.navBtn}
                disabled={busy}
                onClick={(e) => { e.stopPropagation(); setShowExport(v => !v) }}
              >
                {busy ? 'Exporting…' : 'Export'}
              </button>
              {showExport && (
                <div className={styles.exportMenu}>
                  <button className={styles.exportItem} onClick={() => handleExport('pdf')}>
                    PDF
                  </button>
                  <button className={styles.exportItem} onClick={() => handleExport('csv')}>
                    CSV
                  </button>
                </div>
              )}
            </div>
            <button className={styles.navBtn} onClick={handleAddEntry}>
              + Entry
            </button>
          </div>
        }
      />
      <main className={styles.page}>
        {entries.length === 0 ? (
          <p className={styles.empty}>No entries yet. Tap + Entry to start.</p>
        ) : (
          <ul className={styles.list}>
            {entries.map((entry) => (
              <li key={entry.id} className={styles.cardWrap}>
                <button
                  className={styles.cardMain}
                  onClick={() => navigate(`/projects/${projectId}/entries/${entry.id}`)}
                >
                  <div className={styles.cardBody}>
                    <div className={styles.entryDate}>{formatEntryDate(entry.createdAt)}</div>
                    <div className={styles.entryPreview}>{preview(entry.textContent)}</div>
                  </div>
                  <span className={styles.chevron}>›</span>
                </button>
                <button
                  className={styles.deleteBtn}
                  onClick={() => handleDeleteEntry(entry)}
                  aria-label="Delete entry"
                >
                  ✕
                </button>
              </li>
            ))}
          </ul>
        )}
      </main>
    </>
  )
}
