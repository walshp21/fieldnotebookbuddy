import Dexie from 'dexie'

export const db = new Dexie('FieldNotebookBuddy')

// Only indexed columns go in the schema string.
// All other fields (title, textContent, blob, etc.) are stored automatically.
db.version(1).stores({
  projects:   '++id, createdAt',
  entries:    '++id, projectId, createdAt',
  localities: '++id, projectId, entryId, createdAt',
  images:     '++id, entryId, createdAt',
})

// ── Project operations ────────────────────────────────────────────

export const createProject = (title) =>
  db.projects.add({ title, createdAt: new Date().toISOString() })

export const renameProject = (id, title) =>
  db.projects.update(id, { title })

export const deleteProject = async (id) => {
  // Cascade: remove all entries (localities + images handled in future steps)
  const entryIds = await db.entries.where('projectId').equals(id).primaryKeys()
  await db.images.where('entryId').anyOf(entryIds).delete()
  await db.localities.where('projectId').equals(id).delete()
  await db.entries.where('projectId').equals(id).delete()
  await db.projects.delete(id)
}

// ── Entry operations ──────────────────────────────────────────────

export const createEntry = (projectId) =>
  db.entries.add({ projectId, createdAt: new Date().toISOString(), textContent: '' })

export const updateEntryText = (id, textContent) =>
  db.entries.update(id, { textContent })

export const deleteEntry = async (id) => {
  await db.images.where('entryId').equals(id).delete()
  await db.localities.where('entryId').equals(id).delete()
  await db.entries.delete(id)
}

// ── Locality operations ────────────────────────────────────────────

export const createLocality = async (projectId, entryId) => {
  const existing = await db.localities.where('projectId').equals(projectId).toArray()
  const nums = existing.map(l => {
    const m = l.label?.match(/^L(\d+)$/)
    return m ? parseInt(m[1], 10) : 0
  })
  const next = nums.length > 0 ? Math.max(...nums) + 1 : 1
  const label = `L${String(next).padStart(3, '0')}`
  return db.localities.add({
    projectId, entryId, label,
    latitude: null, longitude: null,
    createdAt: new Date().toISOString(),
  })
}

export const updateLocalityCoords = (id, latitude, longitude) =>
  db.localities.update(id, { latitude, longitude })

export const deleteLocality = (id) =>
  db.localities.delete(id)

// ── Image operations ───────────────────────────────────────────────

export const addImage = (entryId, blob) =>
  db.images.add({ entryId, blob, createdAt: new Date().toISOString() })

export const deleteImage = (id) =>
  db.images.delete(id)
