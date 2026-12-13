"""Builds public/kit/: Yacermino's construction-kit pieces for the Characters and All Parts panels, plus the Themes.
Only the sheets in ComicMaker/Livia and ComicMaker/Other Characters for now (Jet 12-13: "let's just do livia stuff now.
and the 'other characters' folders. that's it."). Pieces are ComicApp's cut-outs of those sheets, copied as the
original PNGs (no re-encoding), with ComicApp's small thumbnails for the grids. ComicApp is gone (Jet 12-13): its
list of those pieces is kept in pieces.json and the pictures themselves already sit in public/kit. Names are the sheet's own title and a
number: nothing is named or grouped by guesswork. Yacermino's posts say to assemble the pieces "in photoshop, the gimp,
or any other graphic program", moving, scaling and rotating each (Ctrl+T), so pieces are placed freely, no sockets.
Themes are Yacermino's background pictures whole, with their own backgrounds.
Run: python scripts/kit/buildKit.py <ComicMaker folder>"""
import io, json, os, re, shutil, sys

MAKER = sys.argv[1]
OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'public', 'kit')
SCENES = os.path.join(MAKER, 'Backgrounds and Environments')
FOLDERS = [('Livia', 'Livia'), ('Barbarian Lord', 'Barbarian-Lord'), ('Other Characters', 'Other Characters')]  # (panel name, ComicMaker folder)
# Barbarian Lord (Jet 12-13: "let's use him as a test") was cut fresh from the sheets in his folder, which keep their
# raw deviantArt file names, so his sheet titles are listed here.
FOLDER_SHEETS = {'Barbarian Lord': ['Barbarian Lord 01', 'Barbarian Lord 02', 'Barbarian Lord 03', 'Barbarian Lord 2', 'Barbaric Fur Cape']}
# ComicApp's cutter fused these: several heads in one piece, two bodices, a boot stuck to a sword (checked on a
# contact sheet 12-13). Left out rather than recut.
FUSED = {'livia-barlow-05-006', 'livia-bust-000', 'asian-head-023', 'ninja-girl-kit-030', 'ninja-girl-kit-058',
         'villainess-head-000', 'ninja-girl-kit-032', 'villainess-head-003', 'villainess-head-004', 'villainess-head-007', 'villainess-head-008'}
# Each folder's pieces in body-part order (heads, bodies, arms, legs, then clothes and props), sorted by eye on numbered
# contact sheets 12-13 and kept by piece id in order.json, so leaving a piece out never shifts the others.
ORDER = json.load(io.open(os.path.join(os.path.dirname(__file__), 'order.json'), encoding='utf-8'))
# Yacermino drew each sheet at its own size: Livia sheet 05's legs and arms are about 2.5 times sheet 04's heads.
# Pieces on one sheet match each other, so each sheet gets one factor that brings it to sheet 04's size, measured
# 12-13 on pixel grids. Sheets with heads: head height, crown to chin (sheet 04: 138 px). Sheets without: against a
# whole Livia (figure 01-000 at sheet 04 size): bodices neck to waist, legs crotch to sole, boots knee to sole, capes
# shoulder to calf. Two sheets hold two sizes, so some pieces get their own factor: Livia 01's tall figure, and the
# close-up on Vixen 01 (its head, body, arm and clothes) next to its small whole figure.
SHEET_SCALE = {'Livia Barlow 04': 1.0, 'livia bust': 1.0, "Livia's cape": 1.0, 'Livia Barlow 05': 0.6, 'Livia Barlow 02': 0.68,
               'Livia Barlow 01': 1.45, 'asian head': 1.0, 'Villainess Head': 1.15, 'Ninja girl kit': 1.0, 'Women Torso 2': 1.0,
               'Bare Legs 01': 1.3, 'Bare Legs 02': 1.15, 'Bare Legs 03': 1.25, 'Bare Legs 04': 1.05,
               'Vixen 01': 0.62, 'Waitress': 1.0, 'Clients And Waitress': 1.0,
               # Barbarian Lord: heads crown to chin (sheet 01 344 px, 02 365, 2 169), made 10% bigger than Livia's since
               # he is a man (a guess, nothing Yacermino said). Sheet 03 (legs) and the fur cape matched to sheet 2's legs and cape.
               # Full resolution, as cut from his sheets (Jet 12-13: "no lower res pics").
               'Barbarian Lord 01': 0.44, 'Barbarian Lord 02': 0.42, 'Barbarian Lord 2': 0.9, 'Barbarian Lord 03': 0.46, 'Barbaric Fur Cape': 0.58}
PIECE_SCALE = {'livia-barlow-01-001': 0.73, 'vixen-01-000': 1.1}
SINGULAR = {'Hair': 'Hair', 'Hands': 'Hand', 'Heads': 'Head', 'Bodies': 'Body', 'Arms': 'Arm', 'Sleeves': 'Sleeve', 'Legs': 'Legs', 'Capes': 'Cape', 'Whole Figures': 'Figure',
            'Boots': 'Boot', 'Clothes': 'Clothing', 'Weapons': 'Weapon', 'Blood': 'Blood', 'Props': 'Prop'}
PREFIX = {'Livia': 'Livia ', 'Barbarian Lord': 'Barbarian ', 'Other Characters': ''}
COVERS = {'Barbarian Lord': 'barbarian-lord-2-07', 'Livia': 'livia-barlow-01-000', 'Other Characters': 'waitress-000'}
# Yacermino's own pages made with the kit (deviantArt ids in the names); 'my first' and 'TRY2' have no author, so they stay out.
EXAMPLES = [('Livia Barlow and Team', 'Examplelivia Barlow And Team - examplelivia-barlow-and-team [213842673].jpg'),
            ('Test Page', 'Test Page - test-page [213845961].jpg'), ('Stavos Try 1', 'Stavos/Stavos Try 1 - stavos-try-1 [331561264].png')]
THEMES = [('Castle', ['Castle', 'Castle corridor']), ('Inn', ['Inn']), ('Lake Placid', ['Lake Placid']), ('Remote Ruins', ['Remote Ruins'])]

def slug(s): return re.sub(r'[^a-z0-9]+', '-', s.lower()).strip('-')
def title(s): return ' '.join(w if w.isupper() else w[:1].upper() + w[1:] for w in s.split())

man = {'parts': json.load(io.open(os.path.join(os.path.dirname(__file__), 'pieces.json'), encoding='utf-8'))}
by_sheet = {}
for p in man['parts']: by_sheet.setdefault(p['sheet'], []).append(p)
# Fused cut-outs split by hand into their pieces (12-13), kept in splits/ as "<fused id>-<piece>.png"; each joins its
# sheet in the fused piece's place. The upside-down head from Livia 05 was turned upright.
SPLITS = os.path.join(os.path.dirname(__file__), 'splits')
fused = {p['id']: p for p in man['parts'] if p['id'] in FUSED}
for f in sorted(os.listdir(SPLITS)):
    if not f.endswith('.png'): continue
    sid = f[:-4]
    base = next(k for k in fused if sid.startswith(k + '-'))
    from PIL import Image as _I
    w, h = _I.open(os.path.join(SPLITS, f)).size
    by_sheet[fused[base]['sheet']].append({'id': sid, 'n': fused[base]['n'] + 0.5, 'w': w, 'h': h, 'category': fused[base]['category'], 'split': True})

os.makedirs(os.path.join(OUT, 'thumbs'), exist_ok=True)
parts, characters, themes = {}, [], []
for name, folder in FOLDERS:
    groups = []
    # Sheet titles are the file names before " - "; raw deviantArt download names (no " - ") are duplicates of titled ones.
    sheets = FOLDER_SHEETS.get(name) or sorted({f.split(' - ')[0] for f in os.listdir(os.path.join(MAKER, folder)) if ' - ' in f}, key=str.lower)
    for sheet in sheets:
        cut = sorted((p for p in by_sheet.get(sheet, []) if p['id'] not in FUSED), key=lambda p: p['n'])
        if not cut: continue
        ids = []
        for i, p in enumerate(cut, 1):
            pid = p['id']
            parts[pid] = {'name': f'{title(sheet)} {i}', 'w': p['w'], 'h': p['h'], 'cat': p['category'], 'tags': [slug(name), slug(sheet)], 'thumb': f'thumbs/{pid}.png'}
            # Barbarian Lord's pieces are WebP at quality 95 (Jet's standard), full resolution: as PNGs the site grew to 110 MB
            # and GitHub Pages refused it four times running (12-13); the smaller build went through.
            if p.get('file'): parts[pid]['file'] = p['file']
            k = PIECE_SCALE.get(pid, SHEET_SCALE.get(sheet, 1.0))
            if k != 1.0: parts[pid]['scale'] = k
            if p.get('split'):
                for src, dst in ((os.path.join(SPLITS, pid + '.png'), os.path.join(OUT, pid + '.png')), (os.path.join(SPLITS, 'thumbs', pid + '.png'), os.path.join(OUT, 'thumbs', pid + '.png'))):
                    if not os.path.exists(dst): shutil.copyfile(src, dst)
            assert os.path.exists(os.path.join(OUT, p.get('file') or pid + '.png')) and os.path.exists(os.path.join(OUT, 'thumbs', pid + '.png')), f'{pid}: picture missing from public/kit'
            ids.append(pid)
        groups.append({'name': title(sheet), 'parts': ids})
    flat = {pid for g in groups for pid in g['parts']}
    groups = [{'name': kind, 'parts': [pid for pid in ids if pid in flat]} for kind, ids in ORDER[name]]
    missing = flat - {pid for g in groups for pid in g['parts']}
    assert not missing, f'{name}: pieces missing from order.json: {sorted(missing)}'
    # Names say what a piece is, for Layers: "Livia Head 12", "Boot 3" (Other Characters mixes several people).
    for g in groups:
        kind = g['kind'] = SINGULAR[g['name']]
        for i, pid in enumerate(g['parts'], 1):
            parts[pid]['name'] = f'{PREFIX[name]}{kind} {i}'
    characters.append({'slug': slug(name), 'name': name, 'cover': COVERS[name], 'groups': groups})

from PIL import Image
files = sorted(os.listdir(SCENES))
for name, sheets in THEMES:
    ids = []
    for sheet in sheets:
        f = next(f for f in files if f.startswith(sheet + ' - '))
        ext = os.path.splitext(f)[1].lower()
        pid = 'scene-' + slug(sheet)
        w, h = Image.open(os.path.join(SCENES, f)).size
        parts[pid] = {'name': title(sheet), 'w': w, 'h': h, 'cat': 'Backgrounds', 'tags': [slug(name), 'background'], 'file': pid + ext}
        dst = os.path.join(OUT, pid + ext)
        if not os.path.exists(dst): shutil.copyfile(os.path.join(SCENES, f), dst)
        tname = 'thumbs/' + pid + ext
        if not os.path.exists(os.path.join(OUT, tname)):
            thumb = Image.open(os.path.join(SCENES, f)); thumb.thumbnail((480, 480))
            thumb.save(os.path.join(OUT, tname), **({'quality': 90} if ext == '.jpg' else {'optimize': True}))
        parts[pid]['thumb'] = tname
        ids.append(pid)
    themes.append({'slug': slug(name), 'name': name, 'parts': ids})

examples = []
os.makedirs(os.path.join(OUT, 'examples'), exist_ok=True)
for name, f in EXAMPLES:
    ext = os.path.splitext(f)[1].lower(); eid = 'examples/' + slug(name)
    if not os.path.exists(os.path.join(OUT, eid + ext)): shutil.copyfile(os.path.join(MAKER, f), os.path.join(OUT, eid + ext))
    im = Image.open(os.path.join(MAKER, f)); w, h = im.size
    if not os.path.exists(os.path.join(OUT, eid + '-thumb' + ext)):
        t = im.convert('RGB') if ext == '.jpg' else im.copy(); t.thumbnail((480, 480))
        t.save(os.path.join(OUT, eid + '-thumb' + ext), **({'quality': 90} if ext == '.jpg' else {'optimize': True}))
    examples.append({'name': name, 'file': eid + ext, 'thumb': eid + '-thumb' + ext, 'w': w, 'h': h})

kit = {'characters': characters, 'themes': themes, 'examples': examples, 'parts': parts}
io.open(os.path.join(OUT, 'kit.json'), 'w', encoding='utf-8', newline='\n').write(json.dumps(kit, ensure_ascii=False, separators=(',', ':')))
# Files from an earlier kit that this one no longer uses, for the caller to send to the Recycle Bin.
keep = {'kit.json'} | {e['file'] for e in examples} | {e['thumb'] for e in examples} | {p.get('file', k + '.png') for k, p in parts.items()} | {p['thumb'] for p in parts.values()}
stale = [os.path.join('thumbs', f) if d else f for d in (0, 1) for f in os.listdir(os.path.join(OUT, 'thumbs') if d else OUT)
         if os.path.isfile(os.path.join(OUT, 'thumbs', f) if d else os.path.join(OUT, f)) and (('thumbs/' + f) if d else f) not in keep]
io.open(os.path.join(OUT, '..', '..', 'scripts', 'kit', 'stale.txt'), 'w', encoding='utf-8').write('\n'.join(stale))
print(len(parts), 'parts;', [(c['name'], [(g['name'], len(g['parts'])) for g in c['groups']]) for c in characters], len(stale), 'stale')
