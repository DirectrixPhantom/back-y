import { lazy, Suspense, type Ref } from 'react'
import type { EditorAppProps, EditorHandle } from '@/types/adapter'
import { EditorSkeleton } from './EditorStates'
import { REPO_URL } from '@/lib/links'
import { STATIC_SITE } from '@/lib/staticSite'
import styles from './LazyEditor.module.css'

const EditorApp = lazy(async () => {
  const module = await import('@/editor')
  return { default: module.EditorApp }
})

/** The editor lives in its own chunk; the shell only pays for it on editor routes. */
export function LazyEditor(props: EditorAppProps & { editorRef?: Ref<EditorHandle> }) {
  const { editorRef, ...rest } = props
  return (
    <Suspense fallback={<EditorSkeleton />}>
      <div className={styles.frame}>
        <div className={styles.editor}>
          <EditorApp ref={editorRef} {...rest} />
        </div>
        {/* The attribution the Attribution Assurance License (LICENSE) asks every launch of Doory to display. */}
        {STATIC_SITE ? (
          <p className={styles.legal}>
            Built on Doory by Siam, Creator and maintainer of Doory,{' '}
            <a href={REPO_URL} target="_blank" rel="noopener noreferrer">https://github.com/shaongitbd/doory</a>
          </p>
        ) : null}
      </div>
    </Suspense>
  )
}
