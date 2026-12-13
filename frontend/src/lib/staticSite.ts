import type { AppConfig } from '@/types/api'
import { DEFAULT_CONFIG } from '@/lib/api/config'

/** Built for a static host (GitHub Pages): no server, every design lives in this browser. */
export const STATIC_SITE = import.meta.env.VITE_STATIC === '1'

export const STATIC_CONFIG: AppConfig = {
  ...DEFAULT_CONFIG,
  features: { ...DEFAULT_CONFIG.features, signup: false, guest_access: true },
}
