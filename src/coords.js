import proj4 from 'proj4'

// Irish Transverse Mercator (EPSG:2157)
// WGS84 ≈ ETRS89 for this purpose — no datum shift needed
proj4.defs(
  'ITM',
  '+proj=tmerc +lat_0=53.5 +lon_0=-8 +k=0.99982 +x_0=600000 +y_0=750000 +ellps=GRS80 +units=m +no_defs',
)

function utmDef(zone, northern) {
  return `+proj=utm +zone=${zone} +${northern ? 'north' : 'south'} +datum=WGS84 +units=m +no_defs`
}

/**
 * Format a WGS84 lat/lon pair according to the chosen coordinate system.
 * Returns null if either coordinate is null.
 */
export function formatCoords(lat, lon, system = 'wgs84') {
  if (lat == null || lon == null) return null

  try {
    switch (system) {
      case 'itm': {
        const [e, n] = proj4('WGS84', 'ITM', [lon, lat])
        return `${Math.round(e)}E  ${Math.round(n)}N`
      }
      case 'utm': {
        const zone = Math.floor((lon + 180) / 6) + 1
        const [e, n] = proj4('WGS84', utmDef(zone, lat >= 0), [lon, lat])
        return `${zone}${lat >= 0 ? 'N' : 'S'}  ${Math.round(e)}E  ${Math.round(n)}N`
      }
      default: {
        // WGS84 decimal degrees
        const latDir = lat >= 0 ? 'N' : 'S'
        const lonDir = lon >= 0 ? 'E' : 'W'
        return `${Math.abs(lat).toFixed(6)}°${latDir}, ${Math.abs(lon).toFixed(6)}°${lonDir}`
      }
    }
  } catch {
    // Out-of-bounds or unexpected projection error — fall back to WGS84
    const latDir = lat >= 0 ? 'N' : 'S'
    const lonDir = lon >= 0 ? 'E' : 'W'
    return `${Math.abs(lat).toFixed(6)}°${latDir}, ${Math.abs(lon).toFixed(6)}°${lonDir}`
  }
}
