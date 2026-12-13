import type { CSSProperties } from 'react'
import { cx } from '@/lib/cx'
import styles from './Logo.module.css'

export interface LogoProps {
  /** `mark` renders only the icon. */
  variant?: 'full' | 'mark'
  height?: number
  className?: string
  title?: string
}

/** The BACK-Y wordmark (Redaction). `mark` is the same word: the app has no picture logo. */
export function Logo({ variant = 'full', height = 28, className, title = 'BACK-Y' }: LogoProps) {
  return (
    <span
      className={cx(styles.logo, className)}
      style={{ '--logo-h': `${height}px` } as CSSProperties}
      role="img"
      aria-label={title}
    >
      <span className={styles.word} aria-hidden="true" data-variant={variant}>
        BACK-Y
      </span>
    </span>
  )
}
