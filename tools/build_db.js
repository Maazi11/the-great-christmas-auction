/* Regenerates js/antiques-db.js from the master database data/antiques.json.
   Browsers block reading .json files from file://, so the game loads the same data
   wrapped as JavaScript.   Usage (from the project root):  node tools/build_db.js */
const fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..');
const db = JSON.parse(fs.readFileSync(path.join(root, 'data/antiques.json'), 'utf8'));
const js = '/* GENERATED from data/antiques.json by tools/build_db.js – edit the JSON, not this file. */\n' +
  'window.GAA = window.GAA || {};\nGAA.DB = ' + JSON.stringify(db) + ';\n' +
  "GAA.DEFAULT_ITEMS = GAA.DB.items.filter(i => i.collection !== 'football');\nGAA.FOOTBALL_ITEMS = GAA.DB.items.filter(i => i.collection === 'football');\n";
fs.writeFileSync(path.join(root, 'js/antiques-db.js'), js);
console.log('js/antiques-db.js written:', db.items.length, 'items');
