"""Renders every catalogue item into its studio image (item.img) and a neutral mystery
silhouette (item.mysteryImg) – paths come from data/antiques.json.
Optional tool (needs Python + Playwright + Chrome):  python tools/render_images.py [ids...]"""
import asyncio, sys, pathlib, json
from playwright.async_api import async_playwright
root = pathlib.Path(__file__).resolve().parent.parent
db = json.loads((root / 'data' / 'antiques.json').read_text(encoding='utf-8'))
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(channel='chrome')
        pg = await b.new_page(viewport={'width': 1000, 'height': 1000})
        await pg.goto((root / 'tools' / 'render.html').as_uri())
        want = set(sys.argv[1:])
        for it in db['items']:
            if want and it['id'] not in want: continue
            for path, mys in ((it['img'], False), (it['mysteryImg'], True)):
                out = root / path; out.parent.mkdir(parents=True, exist_ok=True)
                await pg.evaluate('([s, m]) => renderItem(s, m)', [it['art'], mys])
                await pg.wait_for_timeout(100)
                await pg.locator('#studio').screenshot(path=str(out), type='jpeg', quality=86)
            print('rendered', it['code'], it['id'])
        await b.close()
asyncio.run(main())
