import { db } from './db'
import { formatCoords } from './coords'

// ── Helpers ────────────────────────────────────────────────────────

function safeFilename(title) {
  return title.replace(/[^\w\s-]/g, '').replace(/\s+/g, '_').trim().slice(0, 60) || 'export'
}

function longDate(iso) {
  return new Date(iso).toLocaleDateString('en-IE', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  })
}

function shortDate(iso) {
  return new Date(iso).toLocaleDateString('en-IE', {
    day: 'numeric', month: 'short', year: 'numeric',
  })
}

function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = reject
    reader.readAsDataURL(blob)
  })
}

function getImageDimensions(dataUrl) {
  return new Promise((resolve) => {
    const img = new Image()
    img.onload = () => resolve({ w: img.naturalWidth, h: img.naturalHeight })
    img.onerror = () => resolve({ w: 1, h: 1 })
    img.src = dataUrl
  })
}

function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

// ── CSV export ─────────────────────────────────────────────────────

/**
 * One row per locality.
 * Includes raw WGS84 lat/lon columns for GIS import plus the display-format column.
 */
export async function exportProjectCsv(project, coordSystem) {
  const entries = await db.entries
    .where('projectId').equals(project.id)
    .sortBy('createdAt')

  const localities = await db.localities
    .where('projectId').equals(project.id)
    .sortBy('createdAt')

  const entryMap = Object.fromEntries(entries.map(e => [e.id, e]))

  const header = [
    'Entry Date', 'Locality',
    'WGS84 Lat', 'WGS84 Lon', 'Coordinates',
    'Entry Notes',
  ]

  const rows = localities.map(loc => {
    const entry = entryMap[loc.entryId]
    return [
      entry ? shortDate(entry.createdAt) : '',
      loc.label,
      loc.latitude  ?? '',
      loc.longitude ?? '',
      formatCoords(loc.latitude, loc.longitude, coordSystem) ?? '',
      (entry?.textContent ?? '').replace(/\r?\n/g, ' ').trim(),
    ]
  })

  const csv = [header, ...rows]
    .map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
    .join('\r\n')

  triggerDownload(
    new Blob([csv], { type: 'text/csv;charset=utf-8;' }),
    `${safeFilename(project.title)}_localities.csv`,
  )
}

// ── PDF export ─────────────────────────────────────────────────────

export async function exportProjectPdf(project, coordSystem) {
  const { jsPDF } = await import('jspdf')
  const doc  = new jsPDF({ unit: 'mm', format: 'a4' })
  const PW   = doc.internal.pageSize.getWidth()   // 210 mm
  const PH   = doc.internal.pageSize.getHeight()  // 297 mm
  const M    = 20                                  // page margin
  const CW   = PW - 2 * M                         // content width
  let   y    = M

  const C_PRIMARY   = [28,  28,  30]
  const C_SECONDARY = [108, 108, 112]
  const C_BORDER    = [226, 224, 219]

  function breakIfNeeded(h) {
    if (y + h > PH - M) { doc.addPage(); y = M }
  }

  function hRule() {
    doc.setDrawColor(...C_BORDER)
    doc.setLineWidth(0.3)
    doc.line(M, y, PW - M, y)
    y += 7
  }

  // ── Cover line ────────────────────────────────────────────────
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(22)
  doc.setTextColor(...C_PRIMARY)
  doc.text(project.title, M, y + 8)
  y += 14

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(9)
  doc.setTextColor(...C_SECONDARY)
  doc.text(
    `Exported ${new Date().toLocaleDateString('en-IE', { day: 'numeric', month: 'long', year: 'numeric' })}`,
    M, y,
  )
  y += 8
  hRule()

  // ── Entries ───────────────────────────────────────────────────
  const entries = await db.entries
    .where('projectId').equals(project.id)
    .sortBy('createdAt')

  for (const entry of entries) {
    breakIfNeeded(20)

    // Date heading
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(13)
    doc.setTextColor(...C_PRIMARY)
    doc.text(longDate(entry.createdAt), M, y + 5)
    y += 10

    // Notes text
    if (entry.textContent?.trim()) {
      doc.setFont('helvetica', 'normal')
      doc.setFontSize(10)
      doc.setTextColor(...C_PRIMARY)
      for (const line of doc.splitTextToSize(entry.textContent.trim(), CW)) {
        breakIfNeeded(5)
        doc.text(line, M, y + 4)
        y += 5
      }
      y += 3
    }

    // Localities
    const locs = await db.localities.where('entryId').equals(entry.id).sortBy('createdAt')
    if (locs.length > 0) {
      breakIfNeeded(14)
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(8)
      doc.setTextColor(...C_SECONDARY)
      doc.text('LOCALITIES', M, y + 4)
      y += 8

      for (const loc of locs) {
        breakIfNeeded(6)
        doc.setFont('helvetica', 'bold')
        doc.setFontSize(10)
        doc.setTextColor(...C_PRIMARY)
        doc.text(loc.label, M + 2, y + 4)
        doc.setFont('helvetica', 'normal')
        doc.text(
          formatCoords(loc.latitude, loc.longitude, coordSystem) ?? 'No coordinates',
          M + 18, y + 4,
        )
        y += 6
      }
      y += 3
    }

    // Photos
    const imgs = await db.images.where('entryId').equals(entry.id).sortBy('createdAt')
    if (imgs.length > 0) {
      breakIfNeeded(14)
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(8)
      doc.setTextColor(...C_SECONDARY)
      doc.text('PHOTOS', M, y + 4)
      y += 8

      for (const img of imgs) {
        try {
          const dataUrl = await blobToDataUrl(img.blob)
          const { w, h } = await getImageDimensions(dataUrl)

          // Scale to fit within CW wide × 100 mm tall, maintaining aspect ratio
          const maxW = CW, maxH = 100
          let imgW = maxW
          let imgH = (h / w) * maxW
          if (imgH > maxH) { imgH = maxH; imgW = (w / h) * maxH }

          breakIfNeeded(imgH + 4)
          doc.addImage(
            dataUrl,
            img.blob.type === 'image/png' ? 'PNG' : 'JPEG',
            M, y, imgW, imgH,
            undefined, 'MEDIUM',
          )
          y += imgH + 4
        } catch {
          // skip unreadable image
        }
      }
    }

    breakIfNeeded(12)
    y += 2
    hRule()
  }

  doc.save(`${safeFilename(project.title)}.pdf`)
}
