import { writableMetadata } from '@/i18n/metadata'
import { S2Animation, S2Background, S2Help, S2Image, S2Layers, S2MusicNote, S2Shapes, S2Text, S2Tools, S2UserGroup, S2ViewGrid } from 'lucide-react'
import { ImageDrawer } from '../drawers/ImageDrawer'
import { TextDrawer } from '../drawers/TextDrawer'
import { CommentsButtonIcon } from '../panels/CommentsButtonIcon'
import { AllPartsPanel, CharactersPanel, ThemesPanel } from '../panels/KitPanels'
import { LayersPanel } from '../panels/LayersPanel'
import { registerPanel } from '../panels/registry'
import { ShapesStickersPanel } from '../panels/ShapesStickersPanel'
import { ToolsPanel } from '../panels/ToolsPanel'
import { t } from '../strings'
import { loadable } from '../ui/loadable'
import { LazyCommentPins } from '../workspace/CommentPinsLoader'

const AnimatePanel = loadable(() => import('../panels/AnimatePanel').then((m) => m.AnimatePanel))
const AudioPanel = loadable(() => import('../panels/AudioPanel').then((m) => m.AudioPanel))
const CoachPanel = loadable(() => import('../panels/CoachPanel').then((m) => m.CoachPanel))
const CommentsPanel = loadable(() => import('../panels/CommentsPanel').then((m) => m.CommentsPanel))

/** Rail icons: Spectrum 2 workflow icons at 20 px. */
const icon = (Glyph: typeof S2Text, size = 20) => <Glyph size={size} aria-hidden="true" />

/**
 * BACK-Y's rail, in Jet's order: the Yacermino kit (Characters, Themes, All Parts), Layers and Tools, then a gap, then
 * Shapes & Stickers, Text, Custom Photos, Animate and Audio.
 */
export function registerBuiltinPanels(): void {
  const editable = ({ state }: { state: { readOnly: boolean } }): boolean => !state.readOnly
  registerPanel({ id: 'characters', label: 'Characters', icon: icon(S2UserGroup), order: 1, placement: 'sidebar', component: CharactersPanel, requires: editable })
  registerPanel({ id: 'themes', label: 'Themes', icon: icon(S2Background), order: 2, placement: 'sidebar', component: ThemesPanel, requires: editable })
  registerPanel({ id: 'parts', label: 'All Parts', icon: icon(S2ViewGrid), order: 3, placement: 'sidebar', component: AllPartsPanel, requires: editable })
  registerPanel(writableMetadata({ id: 'layers', get label() { return t.rail.layers }, icon: icon(S2Layers), order: 4, placement: 'sidebar', component: LayersPanel, readOnly: true }))
  registerPanel({ id: 'tools', label: 'Tools', icon: icon(S2Tools), order: 5, placement: 'sidebar', component: ToolsPanel, requires: editable })
  registerPanel({ id: 'shapes', label: 'Shapes & Stickers', icon: icon(S2Shapes), order: 10, placement: 'sidebar', component: ShapesStickersPanel, requires: editable, gapBefore: true })
  registerPanel(writableMetadata({ id: 'text', get label() { return t.rail.text }, icon: icon(S2Text), order: 11, placement: 'drawer', component: TextDrawer, requires: editable, shortcut: 'T' }))
  registerPanel({ id: 'image', label: 'Custom Photos', icon: icon(S2Image), order: 12, placement: 'drawer', component: ImageDrawer, requires: editable })
  registerPanel(writableMetadata({ id: 'animate', get label() { return t.rail.animate }, get title() { return t.animation.panel.title }, icon: icon(S2Animation), order: 13, placement: 'sidebar', component: AnimatePanel, preload: AnimatePanel.preload, requires: editable }))
  registerPanel(writableMetadata({ id: 'audio', get label() { return t.rail.audio }, get title() { return t.audio.title }, icon: icon(S2MusicNote), order: 14, placement: 'sidebar', component: AudioPanel, preload: AudioPanel.preload, readOnly: true }))
  registerPanel({ id: 'coach', label: 'Something Looks Bad', icon: icon(S2Help, 24), order: 80, placement: 'sidebar', component: CoachPanel, requires: editable, big: true })
  registerPanel(writableMetadata({
    id: 'comments',
    get label() { return t.rail.comments },
    icon: <CommentsButtonIcon />,
    order: 90,
    placement: 'sidebar',
    slot: 'end',
    readOnly: true,
    component: CommentsPanel,
    preload: () => void Promise.all([CommentsPanel.preload(), LazyCommentPins.preload()]),
    requires: ({ editor, state }) => state.mode !== 'shared-view' && (!!editor.adapter.services.comments || state.mode === 'shared-comment'),
  }))
}

registerBuiltinPanels()
