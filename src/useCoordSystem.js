import { useState, useEffect } from 'react'

const STORAGE_KEY = 'coordSystem'
const CHANGE_EVENT = 'coordSystemChanged'

export const COORD_SYSTEMS = [
  { value: 'wgs84', label: 'WGS84 Lat/Long' },
  { value: 'itm',   label: 'Irish Grid (ITM)' },
  { value: 'utm',   label: 'UTM' },
]

export function getCoordSystem() {
  return localStorage.getItem(STORAGE_KEY) || 'wgs84'
}

/** Persist the selection and notify all listeners in this tab. */
export function setCoordSystem(value) {
  localStorage.setItem(STORAGE_KEY, value)
  window.dispatchEvent(new CustomEvent(CHANGE_EVENT, { detail: value }))
}

/**
 * React hook — returns the current coord system string and re-renders
 * whenever it changes (even if the change originates on another screen).
 */
export function useCoordSystem() {
  const [system, setSystem] = useState(getCoordSystem)

  useEffect(() => {
    const handler = (e) => setSystem(e.detail)
    window.addEventListener(CHANGE_EVENT, handler)
    return () => window.removeEventListener(CHANGE_EVENT, handler)
  }, [])

  return system
}
