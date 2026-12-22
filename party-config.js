/* ==========================================================================
   PARTY CONFIG – make the game yours
   --------------------------------------------------------------------------
   This is the ONLY file you need to edit. Open it with any text editor
   (Notepad, TextEdit, VS Code …), change the values between the quotes,
   save, and reload index.html in the browser.

   Rules of thumb:
   • Keep the quotes "…" and the commas at the end of lines.
   • If the game shows a blank page after an edit, a quote or comma is
     missing – undo your last change and try again.
   • Everything here can still be changed during the party in ⚙ Settings.
   ========================================================================== */
window.PARTY_CONFIG = {

  /* ---------- 1. WHO IS PLAYING ---------------------------------------- */
  // Your club, family, company or friends group. Shown on the menu, the
  // trophy, the awards and spoken in the film ("Merry Christmas, …!").
  groupName: "Christmas United",
  // Short form (2–5 letters) for the scoreboard in the classic intro.
  groupShort: "XMU",
  // Optional founding year shown next to the name (e.g. "1928"). Leave "" to hide.
  foundedYear: "",
  // Optional: where you are, used in the film's first line
  // ("In the heart of <place> …"). Leave "" for a neutral opening.
  place: { de: "", en: "" },

  /* ---------- 2. THE EVENT --------------------------------------------- */
  eventTitle: { de: "Die große Weihnachtsauktion", en: "The Great Christmas Auction" },
  // Year shown on titles and trophies. Leave "" to use the current year.
  year: "",

  /* ---------- 3. YOUR HOSTS -------------------------------------------- */
  // Names of the two presenters in the film and in the subtitles.
  // "auctioneer" swings the gavel, "assistant" collects the bid cards.
  hosts: { auctioneer: "Max", assistant: "Alex" },

  /* ---------- 4. TEAMS ------------------------------------------------- */
  // Pre-filled on the "New game" screen (2–10 teams). You can still add,
  // rename or remove teams there. Leave [] to start with an empty list.
  teams: ["The Bargain Hunters", "Team Tinsel", "The Golden Gavels", "Snowball Rovers"],

  /* ---------- 5. GAME DEFAULTS ----------------------------------------- */
  game: {
    language: "en",          // "en" = English, "de" = Deutsch
    budget: 1000000,         // starting money per team in euros
    lots: 14,                // how many items are auctioned (8–30 works well)
    biddingMode: "sealed",   // "sealed" = secret bid cards, "live" = open shouting, "hybrid" = mix of both
    timer: 60,               // seconds per lot for sealed bids
    mysteryLots: 2,          // covered "mystery" lots (0 to switch off)
    antiques: true,          // include the 37 antiques
    football: true,          // include the 28 football collectibles
    film: true,              // play the 3D intro & outro film (Chrome / Edge)
    dualScreen: false        // true = host laptop + projector/TV mode (see README)
  },

  /* ---------- 6. PICTURES ---------------------------------------------- */
  // Your logo / crest (PNG with transparent background looks best).
  logo: "assets/brand/emblem.png",
  // Background pictures. Replace the files or point to your own, e.g.
  // "assets/my-photos/family.jpg". Only use photos everyone in them agreed to.
  photos: {
    menu:   "assets/images/cinema/hall.jpg",     // main menu background
    final:  "assets/images/cinema/stage.jpg",    // final standings background
    awards: "assets/images/cinema/trophy.jpg",   // award ceremony background
    group:  ""                                   // optional group photo on the final screen ("" = none)
  }
  // Lot photos: put a JPG named after the item's ID into
  // assets/images/photos/ to replace the built-in picture (see README).
};
