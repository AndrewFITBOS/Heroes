// Everything you can tune: skins, prices, guns, horses, missions
export const CUR='Creed Coins';
export const TIERS=[['Common','#a9b0a4'],['Rare','#5f97c9'],['Epic','#a77bd0'],['Legendary','#d9a441']];
const G=['#4a4a2b','#6d6239','#2c3120','#8b7c55'];
/* base: kn = Creed soldier, cp = Creed captain, rv = Rival soldier. camo has four colours: main, second, dark, light */
export const SKINS=[
 {id:'levy',name:'Greywatch Rifleman',role:'Creed infantry',base:'kn',price:0,tier:0,camo:G},
 {id:'ranger',name:'Forest Ranger',role:'Creed scout',base:'kn',price:500,lv:2,tier:0,camo:['#33401f','#4d5a2b','#1d2614','#6a6c3e'],cloth:'#8fae86'},
 {id:'fen',name:'Fen Walker',role:'Creed scout',base:'kn',price:900,lv:3,tier:1,camo:['#5a553f','#77704f','#3a392b','#9a916c'],cloth:'#c9b48c'},
 {id:'winter',name:'Winter Guard',role:'Creed infantry',base:'kn',price:1500,lv:5,tier:1,camo:['#b9bcbb','#d9dbd9','#7d8384','#efefed'],cloth:'#cfd6de',steel:'#e8eef2'},
 {id:'captain',name:'Captain Rowan',role:'Creed commander',base:'cp',price:2600,lv:6,tier:2,camo:['#3c4048','#50555e','#25282e','#6b7078']},
 {id:'night',name:'Night Company',role:'Creed special forces',base:'kn',price:3200,lv:8,tier:2,camo:['#1b1d20','#26292d','#101113','#33373c'],cloth:'#4d5157'},
 {id:'warden',name:'High Warden',role:'Creed commander',base:'cp',price:5200,lv:11,tier:3,camo:['#2a2320','#3a302a','#171312','#574a3e'],steel:'#ffd98a',cloth:'#a08050'},
 {id:'raider',name:'Blackmoor Raider',role:'Captured armor',base:'rv',price:4200,lv:10,tier:2,camo:['#2b2827','#3a3533','#181616','#4d4643']},
 {id:'iron',name:'Iron Vanguard',role:'Captured armor',base:'rv',price:7000,lv:14,tier:3,camo:['#1d2430','#2a3445','#12161d','#3d4a5f'],cloth:'#6f8fc4',steel:'#dfe8ff'},
 {id:'foe',name:'Blackmoor Raider',hidden:1,base:'rv',price:0,tier:0,camo:['#2b2827','#3a3533','#181616','#4d4643']},
 {id:'foe2',name:'Blackmoor Marksman',hidden:1,base:'rv',price:0,tier:0,camo:['#4a4132','#5e5340','#2c261d','#786a50'],cloth:'#b89a7a'},
 {id:'boss',name:'Raid Captain',hidden:1,base:'rv',price:0,tier:0,camo:['#241012','#361518','#140a0b','#4a1d1f'],steel:'#ffcf7a',cloth:'#ff9a8a'}];
export const CAMOS=[{id:'std',name:'Service finish',c:'#ffffff',price:0},{id:'moss',name:'Moss',c:'#86a067',price:300},{id:'sand',name:'Drybrush',c:'#e8c98f',price:450},{id:'oak',name:'Oak and iron',c:'#b98258',price:700,lv:3},{id:'frost',name:'Frost',c:'#dfeaf5',price:900,lv:4},{id:'blood',name:'Oxblood',c:'#b0453c',price:1300,lv:6},{id:'gold',name:'Crown gold',c:'#ffc04a',price:3500,lv:12}];
export const HORSES=[{id:'bay',name:'Bramble',role:'Bay',price:0,coat:'#ffffff'},{id:'chest',name:'Copper',role:'Chestnut',price:600,coat:'#ffc79a',hair:'#ff9a5a'},{id:'dark',name:'Midnight',role:'Dark bay',price:900,lv:3,mono:1,coat:'#3a3230'},{id:'grey',name:'Ash',role:'Dapple grey',price:1600,lv:6,mono:1,coat:'#c3cad2',hair:'#cfd6e0'}];
export const xpFor=l=>250+l*150;
/* dmg per bullet, shots per second, magazine, reload seconds, spread from the hip and aiming (radians), kick, range in metres */
export const GUNS={
 rifle:{name:'Warden AR',cls:'Full-auto rifle',dmg:36,rate:13.5,mag:60,res:480,rl:1.25,spr:.018,ads:.0025,rec:.0034,rng:200,auto:1,zoom:1.55,price:0,slot:1},
 shotgun:{name:'Gatebreaker',cls:'Full-auto shotgun',dmg:19,pel:9,rate:3.4,mag:16,res:96,rl:1.9,spr:.050,ads:.032,rec:.018,rng:46,auto:1,zoom:1.3,price:450,lv:2,slot:1},
 sniper:{name:'Longwatch',cls:'Fast sniper rifle',dmg:170,rate:1.9,mag:12,res:72,rl:1.9,spr:.045,ads:.0003,rec:.024,rng:460,auto:1,zoom:4.6,scope:1,price:900,lv:3,slot:1},
 /* more snipers. m: which model it is built on, mz: how far out the muzzle is, quiet: enemies far away do not hear it */
 ridge:{name:'Ridgeline',cls:'Long range sniper',dmg:240,rate:1.3,mag:8,res:56,rl:1.7,spr:.045,ads:.00015,rec:.028,rng:600,auto:1,zoom:6,scope:1,price:1200,lv:4,slot:1,m:'sniper',mz:1.20},
 hush:{name:'Whisper',cls:'Silent sniper',dmg:150,rate:2.3,mag:15,res:90,rl:1.7,spr:.040,ads:.0003,rec:.016,rng:420,auto:1,zoom:4.2,scope:1,price:1700,lv:6,slot:1,m:'sniper',mz:1.36,quiet:1},
 storm:{name:'Stormpike',cls:'Full-auto sniper',dmg:95,rate:5.5,mag:25,res:150,rl:2.1,spr:.038,ads:.0008,rec:.011,rng:400,auto:1,zoom:3.4,scope:1,price:2200,lv:8,slot:1,m:'sniper',mz:1.10},
 king:{name:'Kingsfall',cls:'Heavy sniper',dmg:520,rate:.9,mag:6,res:36,rl:2.5,spr:.060,ads:.0001,rec:.045,rng:700,auto:1,zoom:8,scope:1,price:3000,lv:10,slot:1,m:'sniper',mz:1.44},
 crown:{name:'Crownbreaker',cls:'Golden sniper',dmg:320,rate:2.4,mag:16,res:96,rl:1.5,spr:.038,ads:.0001,rec:.020,rng:620,auto:1,zoom:6,scope:1,price:5000,lv:13,slot:1,m:'sniper',mz:1.24},
 mg:{name:'Bulwark',cls:'Machine gun',dmg:33,rate:17,mag:200,res:800,rl:2.8,spr:.030,ads:.006,rec:.0036,rng:210,auto:1,zoom:1.4,slow:1,price:1400,lv:5,slot:1},
 pistol:{name:'Sidearm',cls:'Full-auto pistol',dmg:34,rate:10,mag:30,res:240,rl:.95,spr:.020,ads:.006,rec:.0055,rng:95,auto:1,zoom:1.35,price:0,slot:2}};
/* what soldiers on both sides carry: slower and weaker than yours */
export const ARMS={rifle:{dmg:27,rate:8,mag:30,rl:2.4},shotgun:{dmg:14,rate:1.3,mag:7,rl:3,spr:.055},sniper:{dmg:115,rate:.8,mag:5,rl:3.2},mg:{dmg:24,rate:10,mag:70,rl:4.8},pistol:{dmg:26,rate:4,mag:14,rl:1.8}};
/* name, enemy damage, enemy health, reward, how many enemies, aim help (radians), how well they aim */
export const DIFF=[['Easy',.13,.5,1,.6,.075,.6],['Soldier',.32,.7,1.35,.85,.045,.85],['Veteran',.85,1,1.8,1,.018,1]];
export const DAILY=[{id:'elim',n:12,text:'Defeat 12 raiders',pay:60},{id:'ride',n:2500,text:'Ride 2,500 metres',pay:50},{id:'head',n:5,text:'Land 5 headshots',pay:70},{id:'mission',n:1,text:'Finish a mission',pay:80},{id:'saddle',n:3,text:'Defeat 3 raiders from the saddle',pay:90},{id:'nade',n:2,text:'Defeat 2 raiders with grenades',pay:70}];
/* The campaign. What happens in each one is in js/missions.js. The list after them is the time of day for each */
const DAY=['day','night','day','dusk','day','dawn','day','mist','dawn','day','storm','rain','day','day','dusk','dusk','mist','day','dawn','night','day','day','day','dusk','night','day','dusk','dawn','day','night','night','dawn','dusk','night'];
export const MISSIONS=[
 {id:'m1',name:'Dawn at Greywatch',place:'Greywatch Camp',time:'dawn',pay:250,xp:420,blurb:'The river post has gone quiet. Ride to the beacon, then hold the camp when Blackmoor comes over the bridge.'},
 ...[['Voices in the Mill','Old Mill','Rescue three captured soldiers'],['The Quiet Road','Forest road','Slip past patrols and steal the raiders’ orders'],['Harvest of Smoke','Hollow Farm','Defend the farm and its people'],['Black Powder','Raider Fort','Blow up the supply dump'],['The Alder Bridge','Stone bridge','Hold the bridge against three waves'],['Rowan’s Oath','Aldermere','Protect Captain Rowan as he rides for help'],['Eyes on the Ridge','North ridge','Take out the marksmen'],['Bell Tower','Aldermere','Retake the village house by house'],['Cavalry Morning','East meadows','Lead a mounted charge'],['The Prisoner Wagon','Forest road','Stop a wagon at full gallop'],['Under the Rain','Lake shore','Cross the lake by night in a storm'],['Iron on the Hill','Hill guns','Silence the enemy guns'],['The King’s Letter','Castle Creed','Carry a letter through enemy ground'],['Siege Engines','Castle Creed','Break the siege towers'],['The Long Wall','Castle Creed','Defend the outer wall'],['Winter Stores','North valley','Burn the enemy’s food supply'],['Brothers in Mist','Fog marsh','Find the lost patrol'],['The Double Agent','Aldermere','Unmask a spy'],['Raven Down','Raven Beacon','Take back the beacon'],['Fort Without Sleep','Raider Fort','Capture the fort'],['The Overseer','Mine road','Eliminate the enemy king’s overseer'],['Stone Teeth','Mountain pass','Climb the pass under fire'],['Two Banners','East meadows','Win over a rival lord'],['The Broken Gate','Blackmoor outworks','Open the first gate'],['River of Lanterns','River Alder','Raid by boat at night'],['Commander’s Price','Blackmoor road','Capture an enemy commander'],['Ashes of Aldermere','Aldermere','Save who you can'],['The Last Horse Post','South road','Outrun the hunters'],['Thunder Hill','Hill guns','Turn their guns on them'],['A Seat of Knives','Blackmoor village','End the war council'],['Below the Keep','Blackmoor Keep','Enter through the old tunnels'],['The Red Gate','Blackmoor Keep','Storm the gatehouse'],['Crown of Blackmoor','Blackmoor Keep','Take the keep'],['The Night Before','Greywatch Camp','Prepare the army']].map((m,i)=>({id:'m'+(i+2),name:m[0],place:m[1],blurb:m[2]+'.',time:DAY[i],pay:260+i*14,xp:440+i*22})),
 {id:'m36',final:1,name:'The Last Dawn',place:'Crown Field',time:'war',pay:3000,xp:4000,blurb:'Horns in the dark. Everything Blackmoor has left is marching on Greywatch. Ride out and end the war.'}];
