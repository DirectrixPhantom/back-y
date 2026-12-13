import type { AppConfig, BackgroundRemovalModel } from '@/types/api'
import { DEFAULT_CONFIG } from '@/lib/api/config'

/** Built for a static host (GitHub Pages): no server, every design lives in this browser. */
export const STATIC_SITE = import.meta.env.VITE_STATIC === '1'

/** U²-Net small (Apache-2.0), served from this site: background removal runs in the visitor's browser. */
const U2NETP = {
  id: 'u2netp',
  name: 'U²-Net (small)',
  url: `${import.meta.env.BASE_URL}models/u2netp.onnx`,
  bytes: 4574861,
  sha256: '309c8469258dda742793dce0ebea8e6dd393174f89934733ecc8b14c76f4ddd8',
  input: { name: 'input.1', size: 320, mean: [0.485, 0.456, 0.406], std: [0.229, 0.224, 0.225], rescale: 'max' },
  output: '1959',
}

export const STATIC_CONFIG: AppConfig = {
  ...DEFAULT_CONFIG,
  features: { ...DEFAULT_CONFIG.features, signup: false, guest_access: true, background_removal: true },
  assets: { background_removal_model: U2NETP as BackgroundRemovalModel },
}
