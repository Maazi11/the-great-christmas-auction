# 🎄 The Great Christmas Auction

**A free, offline Christmas party auction game. Bid on antiques and football treasures with your family, friends or team.**

![The Great Christmas Auction: main menu](linkedin/01-hero.jpg)

Every team starts with **€1,000,000** of play money. Up for auction: a Ming vase, a Viking helmet, a 1970s World Cup ball and more. Some lots are bargains, some are beautiful traps. Only after the hammer falls do you find out what your treasure is really worth. The richest collection at the end takes the trophy.

[**⬇ Download the game (ZIP)**](https://github.com/Maazi11/the-great-christmas-auction/releases/latest/download/the-great-christmas-auction.zip) · [All releases](https://github.com/Maazi11/the-great-christmas-auction/releases) · [Deutsch ↓](#-deutsch)

---

## The story

I built this game for my football club's Christmas night: **FSV Martinroda**, a small club in Thuringia, Germany. Instead of another quiz, our Christmas Eve night becomes an auction championship: a 3D film intro, secret bid cards, mystery lots, a legendary final relic and an award for every team at the end. I'm sharing it before the big night so anyone can run their own auction this Christmas.

This public edition has no club photos and no club crest. It comes with a neutral "Christmas United" setup that you change to your own names in one file.

**How it was made:** I designed and built it with AI tools.
- **AI coding assistant:** helped me write the code and the Blender film scripts.
- **ChatGPT:** generated the catalogue photos (they are AI images, not real photographs).
- **Blender:** rendered the 3D film.
- **Canva:** made two short AI video clips.
- **Code:** all sound effects and music were synthesised.

I tested it end to end before sharing it.

## What's inside

- **65 catalogue items:** 37 antiques and 28 football collectibles, plus one legendary final relic that stays secret until the last lot.
- **Three bidding modes:**
  - *Open Live* (paddles up, the auctioneer calls the bids);
  - *Sealed Bid* (secret bid cards);
  - *Hybrid* (a mix of both, switching between lots).
- **2–10 teams,** €1,000,000 starting budget each (configurable).
- **Mystery lots:** covered items with clues, bought blind.
- **Cinematic 3D intro film (about 3:50)** in a rendered auction hall. Your team names appear on the banners and screens, and the film explains the rules for the mode you picked.
- **Championship outro:** final whistle, highlights, the winner's name and profit on the big screen, a trophy ceremony and **an award for every team**.
- **Two-screen mode:**
  - the host laptop sees the secret bids;
  - the projector or TV only shows "3 of 5 teams ready", never an amount.
- **German / English:** narration and subtitles in both languages, switchable any time.
- **Runs offline** in Chrome or Edge. No install, no account, no server.
- **Printable bid cards** (`BID_CARDS_PRINT.html`, 8 per A4 page).

All values are **fictional**. Football items are **fictional collectibles in the style of an era**: never signed, never match-worn, not affiliated with any player or club.

| | |
|---|---|
| ![3D intro film](linkedin/02-intro-film.jpg) | ![Live auction](linkedin/03-live-auction.jpg) |
| ![Sealed-bid privacy](linkedin/04-sealed-privacy.jpg) | ![Mystery lot](linkedin/05-mystery-lot.jpg) |
| ![Finale and trophy](linkedin/06-finale.jpg) | |

## ⬇ Download & play in 2 minutes

1. **Download** [`the-great-christmas-auction.zip`](https://github.com/Maazi11/the-great-christmas-auction/releases/latest/download/the-great-christmas-auction.zip) (about 215 MB, includes the 3D film).
2. **Unzip** it: right-click → *Extract All…* on Windows, double-click on a Mac.
3. **Open** `index.html` in **Google Chrome** or **Microsoft Edge**: double-click it, or drag it into the browser window.
4. Press **F** for fullscreen, click **⚽ Kick-off – new game**, check the team names and press **Start the auction**.

The film plays first, then the auction begins. Everything you need is explained on screen as you go.

> **Only want a single file?** Download `the-great-christmas-auction-standalone.html` from the same [release page](https://github.com/Maazi11/the-great-christmas-auction/releases/latest). It is one file that you can open anywhere, but it uses the classic animated intro instead of the 3D film.

## ✏️ Make it yours (5 minutes, no coding)

Open **`party-config.js`** in any text editor (Notepad, TextEdit, VS Code). Change the text between the quotes, save, and reload the game.

| What | Where in `party-config.js` | Example |
|---|---|---|
| Your group's name (club, family, company) | `groupName` | `"Familie Müller"`, `"FC Example"`, `"Office Elves"` |
| Event title | `eventTitle` | `{ de: "Müllers Weihnachtsauktion", en: "The Müller Christmas Auction" }` |
| The two hosts' names (film + subtitles) | `hosts` | `{ auctioneer: "Grandpa Karl", assistant: "Lena" }` |
| Team names pre-filled on the setup screen | `teams` | `["Team Mum", "Team Dad", "The Cousins"]` |
| Language | `game.language` | `"en"` or `"de"` |
| Starting budget per team | `game.budget` | `500000` |
| Number of lots | `game.lots` | `10` (shorter night) … `20` (long night) |
| Bidding mode | `game.biddingMode` | `"sealed"`, `"live"` or `"hybrid"` |
| Mystery lots | `game.mysteryLots` | `0` to switch them off |
| Antiques / football items | `game.antiques`, `game.football` | `false` to leave a category out |
| 3D film on/off | `game.film` | `false` = classic intro |
| Your logo | `logo` | replace `assets/brand/emblem.png` or point to your own PNG |
| Background pictures, group photo | `photos` | `"assets/my-photos/family.jpg"` |

**Your own lot photos:** put a JPG named after the item's ID into `assets/images/photos/`, for example `mingvase.jpg` or `fb_messi.jpg`. It replaces the built-in picture. The IDs are listed in `ANTIQUE_COLLECTION_CATALOGUE.xlsx` and `data/antiques.json`. You can also rename items, edit values or switch lots off in the game: **⚙ Settings → Antiques → ✎**.

**Photos of people:** only use photos that everyone in them has agreed to.

Everything in `party-config.js` can still be changed during the party in **⚙ Settings**. When you edit the file, its values win at the next start.

## 🎙 Host tips

- **Keys:** `Space` next step · `F` fullscreen · `P` pause · `L` league table · `M` music · `H` hide the host bar.
- **In the film:** `Space` play/pause · `←/→` 10 s · `C` subtitles · `M` mute · `Esc` skip.
- **Sealed bids:** print `BID_CARDS_PRINT.html`, hand out pens. The host collects the cards and types the amounts in.
- **Two screens (laptop + projector):**
  1. Connect the projector and press `Windows + P` → **Extend**.
  2. Turn on **⚙ Settings → Game → Dual-Screen Presentation Mode** (or set `dualScreen: true` in `party-config.js`).
  3. Start a game and click **📽 Open Audience Display**.
  4. Drag that window to the projector, click into it once and press `F`.
  5. From then on, only use the laptop.
- **Do a test run** the day before on the computer and screen you'll use. That way the film is cached and you hear which voices your computer has.

## 💻 System requirements

- Windows 10/11, macOS or Linux with a recent **Chrome or Edge**. The auction itself also runs in Firefox and Safari, but the 3D film is only tested in Chrome and Edge.
- A 1080p screen, TV or projector and speakers.
- About 300 MB of free disk space.
- No internet needed. Online, Chrome/Edge load nicer fonts, and Edge can use its natural "online" voices.

## Known limitations

- **The 3D film needs Chrome or Edge.** It uses transparent VP9 video so your team names can sit on the banners behind the characters. Browsers that can't play it fall back to the classic intro automatically.
- **The voices are your computer's own text-to-speech voices**, so they sound different on every machine.
  - Edge's natural voices sound best but need internet.
  - Offline, the installed Windows/macOS voices are used. For German, Windows needs the German speech pack (Settings → Time & language → Speech).
  - If no voice is installed, the film runs with subtitles only.
- **Your logo appears on the game screens and on the banners in the film**, but the walls of the 3D hall show the built-in auction-house emblem, because that is part of the rendered video.
- **The 3D characters are stylised** (no lip-sync). The two hosts are fictional figures, whatever names you give them.
- **All prices and values are fictional** game values, and the football items are fictional collectibles (see above).
- Settings and the current game are saved in the browser on that computer. Another browser or computer starts fresh.

## 🗂 What's in the repository

```
index.html             the game – open this
party-config.js        ← your names, teams, settings, pictures
js/ css/               game code
assets/                catalogue photos, mystery covers, sound effects, intro clips, emblem
cinema/                film manifest, music and ambience (the rendered video clips come with the release ZIP)
cinema_sources/        Blender scripts that render the 3D film (see cinema_sources/README.md)
tools/                 build scripts (single-file version, music, sound effects, catalogue)
linkedin/              the screenshots used above
```

The rendered film clips (~165 MB) are not in the git history. They come with the ZIP on the [release page](https://github.com/Maazi11/the-great-christmas-auction/releases). If you clone the repository instead of downloading the ZIP, the game works with the classic intro. Copy `cinema/` from the release ZIP to get the film.

## Credits

- **Idea, design, testing:** Muhammad Maaz Bin Iftikhar ([@Maazi11](https://github.com/Maazi11)).
- **Built with:** AI coding help, ChatGPT image generation (OpenAI), Canva (two AI video clips), Blender.
- **3D characters & animations:** [Quaternius](https://quaternius.com), Universal Base Characters and Universal Animation Library (CC0).
- **Music:** original arrangements of public-domain carols (*Hark! the Herald Angels Sing*, *Jingle Bells*, *Deck the Hall*, *Joy to the World*, *Silent Night*), synthesised with `tools/render_music.py`.
- **Sound effects:** synthesised from scratch with `tools/render_sfx.py`.
- **Fonts:** Cormorant Garamond and Inter via Google Fonts (SIL Open Font License), loaded online only, with system fonts offline.
- Originally made for the Christmas night of **FSV Martinroda**. The club is not affiliated with this public edition, and no club photos or crest are included.

## Licence

- **Code** (HTML, CSS, JavaScript, Python, PowerShell): [MIT](LICENSE).
- **Images, film, music and sound** made for this project: [CC BY 4.0](ASSETS-LICENSE.md). Third-party parts keep their own licences.
- **Disclaimer:** all lot descriptions, provenance stories and values are fictional. Football items are fictional collectibles, not authentic, signed or match-worn items, and are not endorsed by any player, club or federation. The AI-generated images are not photographs of real objects.

---

## 🇩🇪 Deutsch

**Die große Weihnachtsauktion:** ein kostenloses Offline-Partyspiel für Weihnachten.
- Teams bieten mit je 1.000.000 € Spielgeld auf Antiquitäten und Fußball-Schätze.
- Es gibt offene Live-Gebote, verdeckte Gebotskarten oder eine Mischung aus beiden.
- Dazu kommen Mystery-Lose, ein 3D-Kinointro, die Siegerehrung mit Auszeichnung für jedes Team und ein Zwei-Bildschirm-Modus (Laptop + Beamer).
- Alles läuft auf Deutsch und Englisch.

**So geht's:**
1. [ZIP herunterladen](https://github.com/Maazi11/the-great-christmas-auction/releases/latest/download/the-great-christmas-auction.zip) und entpacken.
2. `index.html` in Chrome oder Edge öffnen.
3. **F** für Vollbild drücken, dann **⚽ Anstoß – neues Spiel**.

**Anpassen:** `party-config.js` mit einem Texteditor öffnen. Dort stehen Vereins- oder Familienname, Moderatoren, Teams, Sprache (`language: "de"`), Budget, Anzahl der Lose, Bietmodus und eure Bilder. Speichern und das Spiel neu laden.

Entstanden für die Weihnachtsfeier des **FSV Martinroda**, gebaut mit KI-Werkzeugen (ChatGPT, Blender). Alle Werte sind fiktiv. Die Fußball-Stücke sind fiktive Sammlerstücke, nicht signiert und nicht getragen.
