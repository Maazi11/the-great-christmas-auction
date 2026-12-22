# 3D film – Blender sources

These scripts build the auction hall and the village, place and animate the characters, and render every shot of the intro and outro film. The finished clips come with the [release ZIP](https://github.com/Maazi11/the-great-christmas-auction/releases). You only need this folder if you want to change the film itself (colours, emblem, paintings, camera work) and render it again.

## What you need

- **Blender 4.5 LTS** – https://www.blender.org (free)
- **ffmpeg** with `libvpx-vp9` (for the transparent hall shots) – https://ffmpeg.org
- **Quaternius packs (CC0)**, downloaded from https://quaternius.com and unzipped into one folder:
  - *Universal Base Characters [Standard]* → `Universal_Base_Characters_Standard_/Universal Base Characters[Standard]/…`
  - *Universal Animation Library [Standard]* and *Universal Animation Library 2 [Standard]*.
    Check the folder names at the top of `chars.py`; adjust them there if your download is named differently.
- A GPU helps. On an RTX 3050, the full set (47 clips, ~9,000 frames at 1920×1080) takes about 12 hours.
  The render is **resumable**: run the script again and it continues where it stopped.

## Customise

| What | Where |
|---|---|
| Emblem on banners, podium, facade and flags | `tex/auction_emblem.png` (transparent PNG, 798×896) |
| The three framed pictures on the hall walls | `tex/painting_landscape.jpg`, `tex/painting_map.jpg`, `tex/painting_poster.jpg` |
| House colours | `HOUSE_RED`, `HOUSE_GOLD` at the top of `world.py` |
| Wall and facade lettering | `text(c, 'title_top', …)` and `'ah_title'` in `world.py` |
| Cameras, timing, gestures | `shots.py` (one function per shot) |

Team names, budgets, the live screen and the team banners are **not** rendered into the film. The game draws them on top of the video at runtime, so they always match your party.

## Render

```powershell
$env:BLENDER = "C:\Program Files\Blender Foundation\Blender 4.5\blender.exe"
$env:FFMPEG  = "C:\ffmpeg\bin\ffmpeg.exe"
$env:CINEMA_CHARS = "D:\quaternius"          # folder with the unzipped packs
powershell -ExecutionPolicy Bypass -File render_all.ps1
```

The script builds one base scene per team count (2–8 tables), then renders every clip into `clips\`. Progress goes to `log_render.txt`, and `RENDER_DONE.txt` appears when the render is finished.

Then copy the clips into the game and rebuild the film index:

```bash
python tools/make_film_manifest.py cinema_sources/clips cinema_sources/vo_index.json .
```

`vo_index.json` holds every host line in German and English with its timing. The film speaks these lines with the computer's voices.

## Files

- `world.py`: the hall, the stage, the village, lights and materials
- `chars.py`: characters, clothing, walking, sitting, gestures (applause, paddles, gavel, trophy)
- `shots.py`: one function per film shot
- `render_shot.py`, `render_lib.py`: rendering, transparency (holdout) and per-frame anchors for the live overlays
- `build_base.py`: saves one base scene per team count
- `render_all.ps1`: the full, resumable render (Windows PowerShell)
