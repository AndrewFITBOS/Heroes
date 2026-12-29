/* The games in Voltcade, in the order they show.
   To add one: put its folder next to this file (for example "mygame/index.html"),
   put a cover picture in "art", then copy a block below and change it.

   id       short name with no spaces; also the link (…/voltcade/#stormfall)
   name     what the cover says
   blurb    one short line about it
   players  who you can play with
   url      where the game lives
   art      cover picture        spot  which part of the picture to keep in view
   out      true if the game lives on another website, so it opens in its own tab */
window.GAMES = [
  { id: 'stormfall', name: 'Stormfall', blurb: 'Drop in, outlast everyone, stay out of the storm.', players: 'Solo or with friends', url: '/StormFall/', art: 'art/stormfall.jpg', spot: '50% 50%' },
  { id: 'heroes', name: 'Heroes', blurb: 'One neon island. Fight to be last, or run the missions.', players: 'Solo or with friends', url: '../', art: 'art/heroes.jpg', spot: '38% 50%' },
  { id: 'skyhop', name: 'Sky Hop', blurb: 'Jump island to island. Do not touch the lava.', players: 'Solo', url: 'skyhop/', art: 'art/skyhop.jpg', spot: '50% 50%' },
  { id: 'creed', name: 'Creed', blurb: 'Brand new. Be one of the first to play it.', players: 'Opens in a new tab', url: 'https://nimblefox.ai/g/VZVfABiMgU', art: 'art/creed.jpg', spot: '50% 15%', out: true }
];
