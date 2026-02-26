import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import NavBar from '../components/NavBar'
import { db, createProject, renameProject, deleteProject } from '../db'
import styles from './ProjectsList.module.css'

function formatDate(iso) {
  return new Date(iso).toLocaleDateString('en-IE', {
    day: 'numeric', month: 'short', year: 'numeric',
  })
}

export default function ProjectsList() {
  const navigate = useNavigate()
  const [expanded, setExpanded] = useState(null)

  const projects = useLiveQuery(async () => {
    const all = await db.projects.orderBy('createdAt').reverse().toArray()
    return Promise.all(
      all.map(async (p) => ({
        ...p,
        entryCount: await db.entries.where('projectId').equals(p.id).count(),
      }))
    )
  })

  const handleNew = async () => {
    const title = window.prompt('Project name:')
    if (title?.trim()) {
      const id = await createProject(title.trim())
      navigate(`/projects/${id}`)
    }
  }

  const handleRename = async (p) => {
    const title = window.prompt('Rename project:', p.title)
    if (title?.trim() && title.trim() !== p.title) {
      await renameProject(p.id, title.trim())
    }
    setExpanded(null)
  }

  const handleDelete = async (p) => {
    if (window.confirm(`Delete "${p.title}" and all its entries? This cannot be undone.`)) {
      await deleteProject(p.id)
    }
    setExpanded(null)
  }

  return (
    <>
      <NavBar
        title="Projects"
        right={
          <>
            <Link to="/settings" className={styles.navBtn} aria-label="Settings">⚙</Link>
            <button className={styles.navBtn} onClick={handleNew} aria-label="New project">+</button>
          </>
        }
      />
      <main className={styles.page}>
        {projects?.length === 0 && (
          <p className={styles.empty}>No projects yet. Tap + to create one.</p>
        )}

        {projects && projects.length > 0 && (
          <ul className={styles.list}>
            {projects.map((p) => (
              <li key={p.id} className={styles.cardWrap}>
                <button
                  className={styles.cardMain}
                  onClick={() => { setExpanded(null); navigate(`/projects/${p.id}`) }}
                >
                  <div className={styles.cardBody}>
                    <div className={styles.cardTitle}>{p.title}</div>
                    <div className={styles.cardMeta}>
                      {p.entryCount} {p.entryCount === 1 ? 'entry' : 'entries'}
                      {' · '}Created {formatDate(p.createdAt)}
                    </div>
                  </div>
                  {expanded !== p.id && <span className={styles.chevron}>›</span>}
                </button>

                {expanded === p.id ? (
                  <div className={styles.cardActions}>
                    <button className={styles.actionBtn} onClick={() => handleRename(p)}>Rename</button>
                    <button className={`${styles.actionBtn} ${styles.actionDelete}`} onClick={() => handleDelete(p)}>Delete</button>
                    <button className={styles.closeBtn} onClick={() => setExpanded(null)}>✕</button>
                  </div>
                ) : (
                  <button className={styles.optionsBtn} onClick={() => setExpanded(p.id)} aria-label="Options">⋯</button>
                )}
              </li>
            ))}
          </ul>
        )}
      </main>
    </>
  )
}
