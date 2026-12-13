"""Writes src/icons/spectrumIcons.tsx: Adobe Spectrum 2 workflow icons (from @react-spectrum/s2, Apache-2.0) under the
icon names Doory imports from lucide-react. vite.config.ts and tsconfig alias 'lucide-react' to that file.
Run: python scripts/spectrum/buildIcons.py <path to node_modules/@react-spectrum/s2/icons>"""
import io, re, sys, os, json

S2 = sys.argv[1]
MAP = dict(
 AlertCircle='AlertDiamond', AlertTriangle='AlertTriangle', AlignCenter='TextAlignCenter', AlignJustify='TextAlignJustify',
 AlignLeft='TextAlignLeft', AlignRight='TextAlignRight', AppWindow='App', Archive='Archive', ArchiveRestore='Revert',
 ArrowDown='ChevronDown', ArrowDownToLine='Download', ArrowLeft='ChevronLeft', ArrowRight='ChevronRight', ArrowUp='ChevronUp',
 ArrowUpRight='OpenIn', ArrowUpToLine='Upload', Badge='Ribbon', BadgeCheck='BadgeVerified', Blend='Lighten', Bold='TextBold',
 BookOpen='Education', Briefcase='Briefcase', BringToFront='OrderTop', Bug='Bug', Calendar='Calendar', Camera='Camera',
 Check='Checkmark', CheckCircle2='CheckmarkCircle', ChevronDown='ChevronDown', ChevronLeft='ChevronLeft', ChevronRight='ChevronRight',
 ChevronUp='ChevronUp', CircleAlert='AlertDiamond', CircleCheck='CheckmarkCircle', Clapperboard='MovieCamera', ClipboardPaste='Paste',
 Clock='Clock', CloudOff='CloudStateDisconnected', CloudUpload='UploadToCloud', Code='Code', Compass='Discover', Copy='Copy',
 CopyPlus='Duplicate', CreditCard='Wallet', Crop='Crop', Download='Download', Ellipsis='More', ExternalLink='OpenIn', Eye='Visibility',
 EyeOff='VisibilityOff', File='File', FileAudio='AudioWave', FilePlus='FileAdd', FilePlus2='FileAdd', FileQuestion='HelpCircle',
 FileText='FileText', Files='Files', Film='Filmstrip', FlipHorizontal2='FlipHorizontal', FlipVertical2='FlipVertical', Folder='Folder',
 FolderClosed='Folder', FolderInput='FolderMoveTo', FolderPlus='FolderAdd', Frame='Artboard', Gamepad2='Interaction', Gauge='SpeedFast',
 Gift='Gift', GitBranch='Path', Globe='GlobeGrid', Grid3x3='GridTypeLines', GripVertical='Move', Group='Group', Headphones='VolumeTwo',
 HeartHandshake='Community', History='History', Home='Home', Image='Image', ImageIcon='Image', ImagePlus='ImageAdd', Images='Images',
 Info='InfoCircle', Italic='TextItalic', KeyRound='Key', Keyboard='Keyboard', Layers='Layers', Layout='Layout', LayoutDashboard='ViewGrid',
 LayoutGrid='ViewGrid', LayoutTemplate='Template', Lightbulb='Lightbulb', Link2='Link', LinkIcon='Link', List='ViewList', Loader2='Refresh',
 Lock='Lock', LockOpen='LockOpen', LogIn='Import', LogOut='Leave', Mail='Email', MailCheck='Email', MailWarning='Email', MapPin='Location',
 Maximize='FullScreen', Maximize2='Maximize', Megaphone='Promote', Menu='MenuHamburger', MessageCircle='Chat', MessageSquare='Comment',
 MessageSquarePlus='CommentText', Mic='Microphone', Minimize='FullScreenExit', Minus='RemoveCircle', Monitor='DeviceDesktop',
 MonitorOff='MediaOffline', MonitorPlay='Slideshow', Moon='Contrast', MoreHorizontal='More', MousePointer2='Select', MoveHorizontal='Resize',
 Music='MusicNote', Newspaper='WebPage', PaintBucket='ColorFill', Palette='Color', PartyPopper='Star', Pause='Pause', PenLine='Edit',
 PenTool='VectorDraw', Pencil='Edit', PencilLine='Draw', PilcrowLeft='TextParagraph', PilcrowRight='TextParagraph', Pipette='Eyedropper',
 Play='Play', Plus='Add', Presentation='Slideshow', Printer='Print', QrCode='ViewGrid', RectangleHorizontal='OrientationLandscape',
 RectangleVertical='OrientationPortrait', Redo2='Redo', Repeat='Refresh', Replace='Replace', Rocket='RocketQuickActions', RotateCcw='RotateCCW',
 RotateCw='RotateCW', Ruler='Ruler', Save='SaveFloppy', Scissors='Cut', Search='Search', Send='Send', SendToBack='OrderBottom', Server='Data',
 ServerCrash='CloudStateError', Settings='Settings', Shapes='Shapes', Share2='Share', ShieldAlert='AlertTriangle', ShieldCheck='BadgeVerified',
 ShoppingBag='ShoppingCart', SkipBack='StepBackward', SlidersHorizontal='Properties', Smartphone='DevicePhone', Sparkles='MagicWand',
 Square='Polygon4', SquareSplitHorizontal='Compare', Star='Star', Sticker='Emoji', StickyNote='StickyNote', Sun='Lighten', Tablet='DeviceTablet',
 Tag='Tag', Timer='ClockPending', TriangleAlert='AlertTriangle', Trash2='Delete', Tv='DeviceDesktop', Type='Text', Underline='TextUnderline',
 Undo2='Undo', Ungroup='GroupNo', Unlink2='UnLink', Unlock='LockOpen', Upload='Upload', Users='UserGroup', Video='Video', Volume2='VolumeTwo',
 VolumeX='VolumeOff', WifiOff='SlowConnectionCircle', X='Close', Zap='SpeedFast', ZoomIn='ZoomIn', ZoomOut='ZoomOut',
 # BACK-Y's own tools, under Spectrum's names
 S2Select='Select', S2Draw='Draw', S2Brush='Brush', S2TextHighlight='TextHighlight', S2Erase='Erase', S2UserGroup='UserGroup',
 S2Image='Image', S2Tools='Tools', S2Layers='Layers', S2Shapes='Shapes', S2Help='HelpCircle', S2Template='Template', S2Animation='Animation', S2MusicNote='MusicNote', S2Text='Text', S2ViewGrid='ViewGrid', S2ImageAdd='ImageAdd', S2Background='Background',
)

def shapes(name):
    src = io.open(os.path.join(S2, name + '.mjs'), encoding='utf-8').read()
    out = []
    for m in re.finditer(r'\("(path|circle|rect|ellipse|polygon)",\s*\{(.*?)\}\)', src, re.S):
        attrs = dict(re.findall(r'(\w+):\s*"([^"]*)"', m.group(2)))
        attrs.pop('fill', None)
        out.append([m.group(1), attrs])
    if not out: raise SystemExit('no shapes in ' + name)
    vb = re.search(r'viewBox:\s*"([^"]+)"', src).group(1)
    return vb, out

data = {}
for lucide, s2 in sorted(MAP.items()):
    data.setdefault(s2, shapes(s2))
lines = ["/* Generated by scripts/spectrum/buildIcons.py. Adobe Spectrum 2 workflow icons from @react-spectrum/s2",
 " * (Copyright Adobe, Apache License 2.0), exported under the lucide-react names the app imports. Do not edit by hand. */",
 "import { createElement, forwardRef, type ForwardRefExoticComponent, type RefAttributes, type SVGProps } from 'react'",
 "",
 "export interface LucideProps extends SVGProps<SVGSVGElement> { size?: number | string; strokeWidth?: number | string; absoluteStrokeWidth?: boolean; color?: string }",
 "export type LucideIcon = ForwardRefExoticComponent<Omit<LucideProps, 'ref'> & RefAttributes<SVGSVGElement>>",
 "type Shape = [string, Record<string, string>]",
 "",
 "function icon(name: string, viewBox: string, shapes: Shape[]): LucideIcon {",
 "  const C = forwardRef<SVGSVGElement, LucideProps>(({ size = 24, strokeWidth: _s, absoluteStrokeWidth: _a, color = 'currentColor', children, ...rest }, ref) =>",
 "    createElement('svg', { ref, xmlns: 'http://www.w3.org/2000/svg', width: size, height: size, viewBox, fill: color, 'aria-hidden': rest['aria-label'] ? undefined : true, focusable: false, ...rest },",
 "      ...shapes.map(([tag, attrs], i) => createElement(tag, { key: i, ...attrs })), children))",
 "  C.displayName = name",
 "  return C",
 "}",
 ""]
for s2, (vb, sh) in sorted(data.items()):
    lines.append("const S2_%s = icon('%s', '%s', %s)" % (s2, s2, vb, json.dumps(sh)))
lines.append("")
for lucide, s2 in sorted(MAP.items()):
    lines.append("export const %s = S2_%s" % (lucide, s2))
os.makedirs('src/icons', exist_ok=True)
io.open('src/icons/spectrumIcons.ts', 'w', encoding='utf-8', newline='\n').write('\n'.join(lines) + '\n')
print(len(MAP), 'names ->', len(data), 'Spectrum icons')
