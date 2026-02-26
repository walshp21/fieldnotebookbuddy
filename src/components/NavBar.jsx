import { Link } from 'react-router-dom'
import styles from './NavBar.module.css'

export default function NavBar({ title, backTo, right }) {
  return (
    <nav className={styles.nav}>
      <div className={styles.side}>
        {backTo && (
          <Link to={backTo} className={styles.back}>
            ‹ Back
          </Link>
        )}
      </div>
      <span className={styles.title}>{title}</span>
      <div className={`${styles.side} ${styles.sideRight}`}>{right}</div>
    </nav>
  )
}
