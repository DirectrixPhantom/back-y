"""Writes public/audio/: Canvix's offline sound pack (16 sounds Canvix synthesised itself, CC0, github.com/mir-ashiq/canvix,
public/sfx) as the Audio panel's Library on the static site. Run: python scripts/audio/buildAudio.py <canvix/public/sfx>"""
import io, json, os, shutil, struct, sys, wave

SRC = sys.argv[1]
OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'public', 'audio')
PACK = [  # id, title, Doory category (Canvix's own labels and grouping)
    ('whoosh-soft', 'Whoosh Soft', 'whoosh'), ('whoosh-fast', 'Whoosh Fast', 'whoosh'), ('swoosh-reverse', 'Swoosh Reverse', 'riser'),
    ('slide-in', 'Slide In', 'whoosh'), ('pop', 'Pop', 'fun'), ('thud', 'Thud', 'impact'), ('boom', 'Boom', 'impact'),
    ('impact-hit', 'Impact Hit', 'impact'), ('click', 'Click', 'ui'), ('tick', 'Tick', 'ui'), ('toggle', 'Toggle', 'ui'),
    ('camera', 'Camera', 'ui'), ('chime', 'Chime', 'magic'), ('chime-sparkle', 'Chime Sparkle', 'magic'),
    ('drum-kick', 'Drum Kick', 'music'), ('hat', 'Hat', 'music'),
]

def peaks_of(path, n=64):
    with wave.open(path) as w:
        ch, width, frames = w.getnchannels(), w.getsampwidth(), w.getnframes()
        data = w.readframes(frames)
        rate = w.getframerate()
    fmt = {1: 'b', 2: 'h', 4: 'i'}[width]
    samples = struct.unpack('<%d%s' % (len(data) // width, fmt), data)
    full = float(2 ** (8 * width - 1))
    step = max(1, len(samples) // n)
    peaks = [round(100 * max(abs(s) for s in samples[i:i + step]) / full) for i in range(0, step * n, step) if samples[i:i + step]]
    return peaks, ch, round(frames * 1000 / rate)

os.makedirs(os.path.join(OUT, 'sfx'), exist_ok=True)
tracks = []
for sid, title, cat in PACK:
    src = os.path.join(SRC, sid + '.wav')
    shutil.copyfile(src, os.path.join(OUT, 'sfx', sid + '.wav'))
    peaks, ch, ms = peaks_of(src)
    tracks.append({'id': sid, 'kind': 'sfx', 'title': title, 'category': cat, 'genre': '', 'tags': sid.split('-'), 'loop': False,
                   'channels': 1 if ch == 1 else 2, 'durationMs': max(ms, 20), 'bytes': os.path.getsize(src), 'peaks': peaks,
                   'file': 'sfx/%s.wav' % sid, 'source': 'canvix', 'license': 'CC0-1.0'})
cat = {'schema': 1, 'release': 'canvix-sfx', 'license': {'spdx': 'CC0-1.0'}, 'tracks': tracks,
       'packs': [{'id': 'canvix', 'name': 'Canvix Sound Pack', 'homepage': 'https://github.com/mir-ashiq/canvix', 'license': {'spdx': 'CC0-1.0'}, 'attribution': ''}]}
io.open(os.path.join(OUT, 'index.json'), 'w', encoding='utf-8', newline='\n').write(json.dumps(cat, separators=(',', ':')))
print(len(tracks), 'sounds', sum(t['bytes'] for t in tracks) // 1024, 'KB')
