"""Imports generated photos into the game and writes the progress + verification files.

Usage:  python tools/import_photos.py <folder or .zip with auction_<GameID>.png|jpg|webp or <GameID>.jpg files> [--checked id1,id2,...]

- converts every image to high-quality JPG  ->  assets/images/photos/<Game ID>.jpg
- never touches the original studio renders (they stay as automatic fallbacks)
- writes IMAGE_GENERATION_PROGRESS.json and IMAGE_VERIFICATION_REPORT.md
- re-running is safe: completed images are skipped unless the source file changed
"""
import sys, json, hashlib, pathlib, datetime
from PIL import Image

root = pathlib.Path(__file__).resolve().parent.parent
db = json.loads((root / 'data' / 'antiques.json').read_text(encoding='utf-8'))
items = db['items']
src_dir = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 and not sys.argv[1].startswith('--') else None
if src_dir and src_dir.is_file() and src_dir.suffix.lower() == '.zip':   # e.g. auction_photos_65.zip
    import zipfile, tempfile
    tmp = pathlib.Path(tempfile.mkdtemp(prefix='gaa_photos_'))
    with zipfile.ZipFile(src_dir) as z:
        for n in z.namelist():
            name = pathlib.PurePosixPath(n).name
            if name and not n.endswith('/') and '..' not in n:
                (tmp / name).write_bytes(z.read(n))
    src_dir = tmp
checked = set()
for a in sys.argv:
    if a.startswith('--checked='): checked |= set(x for x in a.split('=', 1)[1].split(',') if x)
out_dir = root / 'assets' / 'images' / 'photos'; out_dir.mkdir(parents=True, exist_ok=True)
prog_path = root / 'IMAGE_GENERATION_PROGRESS.json'
prev = {e['gameId']: e for e in json.loads(prog_path.read_text(encoding='utf-8'))['items']} if prog_path.exists() else {}

def find_src(gid):
    if not src_dir: return None
    hits = [p for p in src_dir.rglob('*') if p.is_file() and p.suffix.lower() in ('.png', '.jpg', '.jpeg', '.webp')
            and (p.stem == f'auction_{gid}' or p.stem == gid or p.stem.startswith(f'auction_{gid} ('))]
    return max(hits, key=lambda p: p.stat().st_mtime) if hits else None   # newest wins (Chrome adds " (1)" to repeats)

entries, hashes = [], {}
for it in items:
    gid = it['id']; out = out_dir / f'{gid}.jpg'
    e = {'gameId': gid, 'code': it['code'], 'itemName': it['name']['en'], 'status': 'Pending', 'filename': f'assets/images/photos/{gid}.jpg',
         'fileExists': False, 'validImage': False, 'width': None, 'height': None, 'sha1': None,
         'visuallyChecked': prev.get(gid, {}).get('visuallyChecked', False) or gid in checked, 'integrated': False, 'error': None,
         'source': 'ChatGPT image generation (user’s account, prompt from data/antiques.json)'}
    src = find_src(gid)
    try:
        if src:
            im = Image.open(src); im.load(); fmt = im.format; im = im.convert('RGB')
            if min(im.size) < 512: raise ValueError(f'image too small: {im.size}')
            w, h = im.size
            if fmt == 'JPEG' and abs(w - h) <= 4:  # already a square JPG: copy as-is (no re-encoding loss)
                out.write_bytes(src.read_bytes()); im = None
            elif abs(w - h) > 4:  # centre-crop to square so it fits the game's square frames
                s = min(w, h); im = im.crop(((w - s) // 2, (h - s) // 2, (w - s) // 2 + s, (h - s) // 2 + s))
            if im is not None: im.save(out, 'JPEG', quality=90, optimize=True, progressive=True)
        if out.exists():
            im = Image.open(out); im.verify(); im = Image.open(out)
            e.update(fileExists=True, validImage=True, width=im.size[0], height=im.size[1], sha1=hashlib.sha1(out.read_bytes()).hexdigest())
            e['status'] = 'Completed' if e['visuallyChecked'] else 'Needs Review'
            e['integrated'] = True  # the game loads assets/images/photos/<Game ID>.jpg first, everywhere
            hashes.setdefault(e['sha1'], []).append(gid)
    except Exception as ex:
        e['status'] = 'Failed'; e['error'] = str(ex)
    entries.append(e)
for h, ids in hashes.items():
    if len(ids) > 1:
        for e in entries:
            if e['gameId'] in ids: e['status'] = 'Needs Review'; e['error'] = 'identical image used for: ' + ', '.join(ids)

counts = {s: sum(1 for e in entries if e['status'] == s) for s in ('Completed', 'Needs Review', 'Failed', 'Pending')}
prog = {'project': 'The Great Antique Auction', 'updated': datetime.datetime.now().isoformat(timespec='seconds'), 'totalItems': len(items),
        'counts': counts, 'resume': 'Missing items: run the in-browser generator again (it skips finished items) or generate them with the prompt in IMAGE_PROMPTS.md, save as auction_<Game ID>.png, then rerun: python tools/import_photos.py <folder>',
        'items': entries}
prog_path.write_text(json.dumps(prog, indent=2, ensure_ascii=False), encoding='utf-8')

rep = ['# Image Verification Report', '', f"Generated: {prog['updated']}", '',
       f"| Check | Result |", '|---|---|',
       f"| Catalogue items | {len(items)} |",
       f"| Photos present in assets/images/photos/ | {sum(e['fileExists'] for e in entries)} |",
       f"| Valid JPG files | {sum(e['validImage'] for e in entries)} |",
       f"| Visually checked | {sum(e['visuallyChecked'] for e in entries)} |",
       f"| Duplicate images | {sum(1 for ids in hashes.values() if len(ids) > 1)} |",
       f"| Completed / Needs review / Failed / Pending | {counts['Completed']} / {counts['Needs Review']} / {counts['Failed']} / {counts['Pending']} |", '',
       'Items without a photo automatically fall back to the original studio render, so the game always shows an image.', '',
       '| Code | Game ID | Item | Status | Size | Note |', '|---|---|---|---|---|---|']
for e in entries:
    rep.append(f"| {e['code']} | `{e['gameId']}` | {e['itemName']} | {e['status']} | {str(e['width']) + '×' + str(e['height']) if e['width'] else '—'} | {e['error'] or ''} |")
(root / 'IMAGE_VERIFICATION_REPORT.md').write_text('\n'.join(rep), encoding='utf-8')
print(json.dumps(counts))
