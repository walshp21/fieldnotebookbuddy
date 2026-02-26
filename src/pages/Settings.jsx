import NavBar from '../components/NavBar'
import { COORD_SYSTEMS, useCoordSystem, setCoordSystem } from '../useCoordSystem'
import styles from './Settings.module.css'

export default function Settings() {
  const system = useCoordSystem()

  return (
    <>
      <NavBar title="Settings" backTo="/projects" />
      <main className={styles.page}>

        <section className={styles.section}>
          <label className={styles.label} htmlFor="coordSystem">
            Grid Reference System
          </label>
          <select
            id="coordSystem"
            className={styles.select}
            value={system}
            onChange={(e) => setCoordSystem(e.target.value)}
          >
            {COORD_SYSTEMS.map((s) => (
              <option key={s.value} value={s.value}>{s.label}</option>
            ))}
          </select>
          <p className={styles.hint}>
            Sets how GPS coordinates are shown on locality records.
            WGS84 is decimal degrees; ITM and UTM display as metre-based grid references.
          </p>
        </section>

      </main>
    </>
  )
}
