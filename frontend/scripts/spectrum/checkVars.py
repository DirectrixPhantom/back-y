"""Lists every var(--spectrum-*) used in the CSS that spectrum.css does not define."""
import glob, io, re
defined = set(re.findall(r'(--spectrum-[\w-]+):', io.open('src/styles/spectrum.css', encoding='utf-8').read()))
for p in glob.glob('src/**/*.css', recursive=True) + glob.glob('src/**/*.tsx', recursive=True):
    for name in set(re.findall(r'var\((--spectrum-[\w-]+)', io.open(p, encoding='utf-8').read())) - defined:
        print(p, name)
