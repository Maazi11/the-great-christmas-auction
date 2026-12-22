"""Builds ANTIQUE_COLLECTION_CATALOGUE.xlsx and IMAGE_PROMPTS.md from data/antiques.json
(the same database the game uses), so catalogue and game can never drift apart.
Usage:  python tools/build_catalogue.py"""
import json, pathlib
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter

root = pathlib.Path(__file__).resolve().parent.parent
db = json.loads((root / 'data' / 'antiques.json').read_text(encoding='utf-8'))
items = db['items']

RAR = {1: 'Common', 2: 'Common', 3: 'Rare', 4: 'Very Rare', 5: 'Legendary'}
CON = {1: 'Damaged', 2: 'Restored', 3: 'Vintage', 4: 'Vintage', 5: 'Excellent'}
GAME_CON = {1: 'Heavily worn / Stark abgenutzt', 2: 'Fair / Mäßig', 3: 'Good / Gut', 4: 'Very good / Sehr gut', 5: 'Excellent / Hervorragend'}
COLL = {'antique': 'Traditional Antique', 'football': 'Football Memorabilia'}
def prov(it):
    p = it.get('prov', 'fictional')
    if p == 'inspired' and it.get('legend'): return f"Fictional fan collectible inspired by {it['legend']} – not signed, not match-worn, not owned by the player"
    if p in ('inspired', 'style'): return 'Fictional game object in historical style'
    if p == 'replica': return 'Replica / reproduction'
    if p == 'authentic': return 'Verified historical object (host-supplied)'
    return 'Fictional game collectible (story and valuation invented for the game)'
def special(it):
    f = []
    if it.get('finale'): return 'Legendary Finale – always the last lot (mystery until the hammer)'
    if it.get('mystery'): f.append('Mystery')
    if it['actual'] < 0.6 * it['estimate']: f.append('Hidden Defect')
    return ', '.join(f) or 'Normal'

ARIAL = 'Arial'
hdr_font = Font(name=ARIAL, bold=True, color='FFFFFF', size=10)
hdr_fill = PatternFill('solid', start_color='1B2A4A')
gold_fill = PatternFill('solid', start_color='F3E3B5')
body = Font(name=ARIAL, size=10)
thin = Side(style='thin', color='D0C8B0')
wrap = Alignment(wrap_text=True, vertical='top')
EUR = '#,##0 €;-#,##0 €;-'

wb = Workbook()
ws = wb.active; ws.title = 'Catalogue'
cols = ['Item ID', 'Category', 'Item Name', 'German Name', 'English Description', 'German Description', 'Country of Origin', 'Historical Era',
        'Condition', 'Rarity', 'Estimated Value', 'Hidden Actual Value', 'Image Filename', 'Image Status', 'Auction Type', 'Special Features',
        # additional columns
        'Game ID', 'Collection', 'Inspired By', 'Provenance / Authenticity', 'Game Condition (EN / DE)', 'Profit if bought at estimate', 'Mystery Image Filename', 'Reveal Verdict (EN)', 'Value Class']
widths = [9, 20, 34, 34, 60, 60, 22, 22, 11, 11, 15, 16, 46, 13, 14, 20, 15, 20, 18, 42, 24, 16, 34, 50, 14]
VCLASS = {'bargain': 'Bargain (2–2.5× est.)', 'fair': 'Fair (≈ estimate)', 'trap': 'Trap (below est.)', 'legendary': 'Legendary finale'}

PHOTO_DIR = root / 'assets' / 'images' / 'photos'
def has_photo(it): return (PHOTO_DIR / f"{it['id']}.jpg").exists()
def photo_file(it): return f"assets/images/photos/{it['id']}.jpg" if has_photo(it) else it['img']
def photo_status(it): return 'Photo – AI-generated (ChatGPT), verified; studio render kept as fallback' if has_photo(it) else 'Generated (rendered studio image)'
def used_prompt(it):
    p = ("Generate one photorealistic square (1:1) photograph for a premium antique-auction catalogue. Subject: " + it['appearance'].rstrip('.') + ". "
         "Style: real professional auction-house product photography, the whole object visible and centred on a dark warm-brown charcoal backdrop, warm museum spotlight from above with subtle golden highlights, "
         "soft reflection on a dark polished plinth, realistic materials, authentic historical wear and ageing, sharp detail, correct proportions, no text overlay, no watermark.")
    if it['collection'] == 'football': p += " Generic fan-style design only: no club crests, no sponsor or brand logos, not signed, no recognisable faces."
    return p
ws.append(cols)
for i, it in enumerate(items, start=2):
    row = [it['code'], (it.get('categoryLabel') or {}).get('en') or ('Mystery' if it.get('mystery') else COLL[it['collection']]), it['name']['en'], it['name']['de'],
           f"{it['history']['en']} {it['fact']['en']} Why it might be valuable: {it['desc']['en']}",
           f"{it['history']['de']} {it['fact']['de']} Warum wertvoll: {it['desc']['de']}",
           it['origin']['en'], it['age']['en'], (it.get('conditionLabel') or {}).get('en') or CON[it['condition']], (it.get('rarityLabel') or {}).get('en') or RAR[it['rarity']], it['estimate'], it['actual'],
           photo_file(it), photo_status(it), 'Host Selected', special(it),
           it['id'], COLL[it['collection']], it.get('legend') or '', prov(it), (it['conditionLabel']['en'] + ' / ' + it['conditionLabel']['de']) if it.get('conditionLabel') else GAME_CON[it['condition']], f'=L{i}-K{i}', it['mysteryImg'], it['verdict']['en'], VCLASS.get(it.get('valueClass'), '')]
    ws.append(row)
n = len(items) + 1
for c, w in enumerate(widths, start=1):
    ws.column_dimensions[get_column_letter(c)].width = w
    h = ws.cell(row=1, column=c); h.font = hdr_font; h.fill = hdr_fill; h.alignment = Alignment(wrap_text=True, vertical='center')
for r in range(2, n + 1):
    for c in range(1, len(cols) + 1):
        cell = ws.cell(row=r, column=c); cell.font = body; cell.alignment = wrap; cell.border = Border(bottom=thin)
    for c in (11, 12, 22): ws.cell(row=r, column=c).number_format = EUR
    ws.cell(row=r, column=12).fill = gold_fill
ws.cell(row=1, column=12).fill = PatternFill('solid', start_color='8A6216')
ws.freeze_panes = 'D2'; ws.auto_filter.ref = f'A1:{get_column_letter(len(cols))}{n}'
ws.row_dimensions[1].height = 32
tot = n + 2
ws.cell(row=tot, column=10, value='Totals').font = Font(name=ARIAL, bold=True)
for c in (11, 12, 22):
    L = get_column_letter(c); cell = ws.cell(row=tot, column=c, value=f'=SUM({L}2:{L}{n})'); cell.font = Font(name=ARIAL, bold=True); cell.number_format = EUR
ws.cell(row=tot + 1, column=1, value='All valuations are deliberately exaggerated, FICTIONAL game values for a high-stakes party game with a €1,000,000 budget per team – they are not real-world market prices or appraisals. "Hidden Actual Value" is the secret value revealed in the game.').font = Font(name=ARIAL, italic=True, size=9)

# ---------- Summary ----------
sm = wb.create_sheet('Summary')
sm.append(['Collection summary (live formulas from the Catalogue sheet)', None, None, None, None])
sm.append(['Group', 'Items', 'Sum of estimates', 'Sum of hidden values', 'Average hidden value'])
groups = [('Traditional Antique', 'R'), ('Football Memorabilia', 'R')]
for r, (g, colL) in enumerate(groups, start=3):
    sm.append([g, f'=COUNTIF(Catalogue!R2:R{n},A{r})', f'=SUMIF(Catalogue!R2:R{n},A{r},Catalogue!K2:K{n})', f'=SUMIF(Catalogue!R2:R{n},A{r},Catalogue!L2:L{n})', f'=IF(B{r}=0,0,D{r}/B{r})'])
sm.append(['All items', '=SUM(B3:B4)', '=SUM(C3:C4)', '=SUM(D3:D4)', '=IF(B5=0,0,D5/B5)'])
sm.append([])
sm.append(['Special features', 'Items'])
sm.append(['Mystery-eligible (default)', f'=COUNTIF(Catalogue!P2:P{n},"*Mystery*")'])
sm.append(['Hidden defect (actual < 60 % of estimate)', f'=COUNTIF(Catalogue!P2:P{n},"*Hidden Defect*")'])
sm.append(['Profitable at estimate', f'=COUNTIF(Catalogue!V2:V{n},">0")'])
sm.append(['Loss-making at estimate', f'=COUNTIF(Catalogue!V2:V{n},"<0")'])
sm.append(['Value class: bargain / fair / trap / legendary', f'=COUNTIF(Catalogue!Y2:Y{n},"Bargain*")&" / "&COUNTIF(Catalogue!Y2:Y{n},"Fair*")&" / "&COUNTIF(Catalogue!Y2:Y{n},"Trap*")&" / "&COUNTIF(Catalogue!Y2:Y{n},"Legendary*")'])
sm.append([])
sm.append(['Starting budget per team (game default, editable in the game settings)', 1000000])
sm.append(['Default number of rounds (editable in the game settings)', 14])
for row in sm.iter_rows(min_row=1, max_row=sm.max_row):
    for cell in row: cell.font = body
for c in sm[2] + sm[7]: c.font = hdr_font; c.fill = hdr_fill
sm['A1'].font = Font(name=ARIAL, bold=True, size=12)
for r in range(3, 6):
    for c in 'CDE': sm[f'{c}{r}'].number_format = EUR
for c in 'A' 'B' 'C' 'D' 'E': sm.column_dimensions[c].width = {'A': 62, 'B': 14, 'C': 20, 'D': 22, 'E': 22}[c]
for row in sm.iter_rows(min_row=1, max_row=sm.max_row):
    if row[0].value and str(row[0].value).startswith('Starting budget'): row[1].number_format = EUR; row[1].font = Font(name=ARIAL, size=10, color='0000FF')
    if row[0].value and str(row[0].value).startswith('Default number'): row[1].font = Font(name=ARIAL, size=10, color='0000FF')

# ---------- Image prompts ----------
ip = wb.create_sheet('Image Prompts')
ip.append(['Item ID', 'Item Name (EN)', 'German Name', 'Appearance', 'Historical Era', 'Image Generation Prompt', 'Recommended Filename', 'Mystery Silhouette File', 'Image Status'])
for it in items:
    ip.append([it['code'], it['name']['en'], it['name']['de'], it['appearance'], it['age']['en'], it['imagePrompt'], photo_file(it), it['mysteryImg'].split('/')[-1],
               photo_status(it)])
for c, w in enumerate([9, 34, 34, 60, 20, 90, 46, 22, 40], start=1):
    ip.column_dimensions[get_column_letter(c)].width = w; h = ip.cell(row=1, column=c); h.font = hdr_font; h.fill = hdr_fill
for row in ip.iter_rows(min_row=2):
    for cell in row: cell.font = body; cell.alignment = wrap
ip.freeze_panes = 'C2'; ip.auto_filter.ref = f'A1:I{len(items) + 1}'

# ---------- Notes ----------
nt = wb.create_sheet('Notes')
notes = [
    ('About this catalogue', ''),
    ('Source', 'Generated from data/antiques.json – the exact database used by the game (66 items: 65 auction lots + the legendary finale). Run tools/build_catalogue.py after editing the JSON.'),
    ('Valuations', 'High-stakes economy (v8): all estimates and hidden values are deliberately exaggerated, FICTIONAL game values for €1,000,000 budgets – not real auction prices or appraisals. Estimates €40,000–€350,000 (most €60,000–€180,000). Hidden values: about two thirds 100–150 % above the estimate (bargains), about a fifth around the estimate (fair) and about an eighth well below it (traps).'),
    ('Legendary finale', 'fb_legendary_underwear (F029) – "The Legendary Underwear of [your club]": fictional, humorous club relic, not attributed to any real player or coach. Never part of the normal pool; always scheduled as the last lot and revealed after the hammer.'),
    ('Provenance', 'Lot stories and provenance are fictional. General historical background is real. Football items are fictional fan collectibles inspired by the players – none is claimed to be signed, match-worn or owned by a player. No item in the default catalogue is a verified historical object.'),
    ('Image Status', '"Photo" = photorealistic catalogue photo generated with ChatGPT for this game and checked by eye (assets/images/photos/<Game ID>.jpg); the game shows it first. The earlier studio render (assets/images/antiques|football) stays as automatic fallback. All football photos are fictional fan-style collectibles: no crests, sponsor logos or signatures, never presented as authentic or match-worn.'),
    ('Auction Type', '"Host Selected": Open live auction, Sealed bids, or Hybrid (both in one game, switchable lot by lot).'),
    ('Special Features', 'Mystery = may appear as a mystery lot (default selection; the host can change it). Hidden Defect = the hidden value is below 60 % of the estimate (a planned flop).'),
    ('Condition mapping', 'Game condition 1 → Damaged, 2 → Restored, 3–4 → Vintage, 5 → Excellent. The exact game label is in "Game Condition (EN / DE)".'),
    ('Rarity mapping', 'Game rarity 1–2 → Common, 3 → Rare, 4 → Very Rare, 5 → Legendary.'),
    ('Mystery images', 'Mystery silhouettes use neutral filenames (mystery_<Item ID>.jpg) so the filename never reveals the object during the game.'),
]
for k, v in notes: nt.append([k, v])
nt.column_dimensions['A'].width = 22; nt.column_dimensions['B'].width = 120
for row in nt.iter_rows():
    for cell in row: cell.font = body; cell.alignment = wrap
nt['A1'].font = Font(name=ARIAL, bold=True, size=12)
for r in range(2, len(notes) + 1): nt[f'A{r}'].font = Font(name=ARIAL, bold=True, size=10)

out = root / 'ANTIQUE_COLLECTION_CATALOGUE.xlsx'
wb.save(out)

# ---------- Markdown prompt list ----------
md = ['# Image Generation Preparation List – The Great Antique Auction', '',
      f'{len(items)} items · generated from `data/antiques.json`. Every item has a **photorealistic photo** in `assets/images/photos/<Game ID>.jpg` (generated with ChatGPT using the "Prompt used for the photo" below, checked by eye) and a studio render as fallback.',
      'To replace a photo: generate it with the prompt below, save it as `assets/images/photos/<Game ID>.jpg`, then run `python tools/import_photos.py <folder>` and `python tools/build_standalone.py`.', '',
      '> Football items: generic fan-style designs only – no club crests, sponsor logos or brand marks, and never presented as signed or match-worn.', '']
for it in items:
    md += [f"## {it['code']} · {it['name']['en']}", '',
           f"- **German name:** {it['name']['de']}",
           f"- **Game ID:** `{it['id']}` · **Collection:** {COLL[it['collection']]}" + (f" · **Inspired by:** {it['legend']}" if it.get('legend') else ''),
           f"- **Historical era:** {it['age']['en']} ({it['origin']['en']})",
           f"- **Appearance:** {it['appearance']}",
           f"- **Photo file:** `{photo_file(it)}` · **Fallback render:** `{it['img']}`",
           f"- **Image status:** {photo_status(it)}", '',
           f"**Prompt used for the photo:** {used_prompt(it)}", '',
           f"**Detailed prompt (alternative):** {it['imagePrompt']}", '']
(root / 'IMAGE_PROMPTS.md').write_text('\n'.join(md), encoding='utf-8')
print('written', out.name, 'and IMAGE_PROMPTS.md with', len(items), 'items')
