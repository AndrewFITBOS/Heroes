# MAT WARS

A 3D wrestling game that runs in the browser: career, quick match, online with friends, tournaments and practice.

- Rules, scoring, moves and computer wrestlers: `js/sim.js`
- What each hold and move looks like: `js/poses.js`
- Career events, unlocks, abilities and colors: `js/defs.js`
- Tattoo designs: `js/ink.js`
- Rankings and ratings: `js/ranks.js`
- Commentary booth: `js/booth.js` (two announcers who talk to each other and break off when something happens), with the recorded lines in `data/voice2.bin`
- Gyms, arenas and crowds: `js/arena.js`

The save is kept in the browser under `matwars_save_v1`. Do not rename it, or players lose their wrestlers.

The commentators were recorded with the Kokoro voice model (Apache 2.0). Uses three.js and PeerJS (MIT). Wood floor photo from ambientCG (CC0). Fonts: Graduate and Barlow Condensed (OFL).
- Skins and hats: `js/chars.js`. Highlights: `js/hl.js` (saved in `matwars_hl_v1`, cleared each day). Daily tournaments, skill levels: `js/defs.js`
