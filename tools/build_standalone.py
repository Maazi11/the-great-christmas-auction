"""Builds ONE self-contained HTML file: all CSS, JavaScript AND the studio images embedded.
Usage:  python tools/build_standalone.py   ->  antique-auction-standalone.html"""
import re, pathlib, base64, json
root = pathlib.Path(__file__).resolve().parent.parent
html = (root / 'index.html').read_text(encoding='utf-8')
css = (root / 'css/style.css').read_text(encoding='utf-8')
html = html.replace('<link rel="stylesheet" href="css/style.css">', '<style>\n' + css + '\n</style>')
import io
def enc(p):
    data = p.read_bytes()
    if 'photos' in p.parts:  # downscale photos so the single file stays manageable
        try:
            from PIL import Image
            im = Image.open(p).convert('RGB'); im.thumbnail((1000, 1000), Image.LANCZOS)
            b = io.BytesIO(); im.save(b, 'JPEG', quality=86, optimize=True, progressive=True); data = b.getvalue()
        except Exception:
            pass
    mime = {'.png': 'image/png', '.mp4': 'video/mp4'}.get(p.suffix.lower(), 'image/jpeg')
    return f'data:{mime};base64,' + base64.b64encode(data).decode()
db = json.loads((root / 'data' / 'antiques.json').read_text(encoding='utf-8'))['items']
photo_ids = {p.stem for p in (root / 'assets' / 'images' / 'photos').glob('*.jpg')}
replaced = {it['img'] for it in db if it['id'] in photo_ids and '/photos/' not in it['img']}   # studio renders superseded by an embedded photo stay on disk only
imgs = {p.relative_to(root).as_posix(): enc(p) for p in sorted((root / 'assets' / 'images').rglob('*.jpg')) if p.relative_to(root).as_posix() not in replaced}
# your logo / pictures from party-config.js (assets/brand/ and any extra folder you add there)
for p in sorted((root / 'assets' / 'brand').rglob('*')):
    if p.suffix.lower() in ('.jpg', '.jpeg', '.png'): imgs[p.relative_to(root).as_posix()] = enc(p)
# v10 cinematic intro: the two generated video clips + their posters
for p in sorted((root / 'assets' / 'video').glob('*')):
    if p.suffix.lower() in ('.mp4', '.jpg'): imgs[p.relative_to(root).as_posix()] = enc(p)
print('brand assets embedded:', sum(k.startswith('assets/brand/') for k in imgs), '·', 'photos embedded:', sum(k.startswith('assets/images/photos/') for k in imgs), '· mystery covers:', sum('/mystery/' in k for k in imgs), '· renders kept:', sum(('/antiques/' in k or '/football/' in k) for k in imgs))
emb = '<script>window.GAA = window.GAA || {}; GAA.EMBEDDED_IMAGES = ' + json.dumps(imgs) + ';</script>\n'
def inline(m):
    if m.group(1).startswith('cinema/'):   # v11: the 3D film needs the cinema/ folder – the single file keeps the classic intro
        return '<!-- 3D film assets are not embedded in the single-file build -->'
    js = (root / m.group(1)).read_text(encoding='utf-8').replace('</script', '<\\/script')
    return '<script>\n' + js + '\n</script>'
html = re.sub(r'<script src="([^"]+)"></script>', inline, html)
html = html.replace('<script>\n/* =========================================================\n   i18n.js', emb + '<script>\n/* =========================================================\n   i18n.js', 1)
out = root / 'antique-auction-standalone.html'
out.write_text(html, encoding='utf-8')
print('written', out.name, len(html) // 1024, 'KB,', len(imgs), 'images embedded')
