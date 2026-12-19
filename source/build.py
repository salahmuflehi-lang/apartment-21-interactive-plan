"""Packs this folder into one HTML file that opens with a double click. Run: python build.py"""
import re, pathlib
src = pathlib.Path(__file__).resolve().parent
here = src.parent
html = (src / 'index.html').read_text(encoding='utf-8')

def inline(m):
    code = (src / m.group(1)).read_text(encoding='utf-8')
    if re.search(r'</script|<!--', code, re.I):
        code = re.sub(r'</(script)', r'<\\/\1', code, flags=re.I).replace('<!--', '<\\!--')
    return '<script>\n' + code + '\n</script>'

out, n = re.subn(r'<script src="([\w.]+)"></script>', inline, html)
assert n == 8, f'expected 8 scripts, packed {n}'
assert 'src="' not in re.sub(r'<script>.*?</script>', '', out, flags=re.S), 'something is still loaded from outside'
target = here / 'Apartment 21 - Interactive Plan.html'
target.write_text(out, encoding='utf-8', newline='\n')
print(target.name, round(target.stat().st_size / 1024), 'KB')
