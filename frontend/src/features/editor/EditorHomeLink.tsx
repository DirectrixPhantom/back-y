import { Link } from 'react-router-dom'
import { Logo } from '@/ui'
import { STATIC_SITE } from '@/lib/staticSite'
import styles from './EditorHomeLink.module.css'

/** Logo mark in the editor top bar: back to the dashboard (signed in) or the landing page. The static site has no landing page, so there it is only the mark. */
export function EditorHomeLink({ to }: { to: '/dashboard' | '/' }) {
  if (STATIC_SITE && to === '/') {
    return (
      <span className={styles.mark} aria-label="BACK-Y" role="img">
        <Logo variant="mark" height={28} />
      </span>
    )
  }
  return (
    <Link to={to} className={styles.link} aria-label={to === '/dashboard' ? 'Back to your dashboard' : 'BACK-Y home'}>
      <Logo variant="mark" height={28} />
    </Link>
  )
}
