// Ratings, rankings and records. The other wrestlers on the boards are made up by the game; friends are real
import {rng} from './util.js';
export const STATES='Alabama,Alaska,Arizona,Arkansas,California,Colorado,Connecticut,Delaware,Florida,Georgia,Hawaii,Idaho,Illinois,Indiana,Iowa,Kansas,Kentucky,Louisiana,Maine,Maryland,Massachusetts,Michigan,Minnesota,Mississippi,Missouri,Montana,Nebraska,Nevada,New Hampshire,New Jersey,New Mexico,New York,North Carolina,North Dakota,Ohio,Oklahoma,Oregon,Pennsylvania,Rhode Island,South Carolina,South Dakota,Tennessee,Texas,Utah,Vermont,Virginia,Washington,West Virginia,Wisconsin,Wyoming'.split(',');
export const COUNTRIES='United States,Canada,Mexico,Cuba,Brazil,United Kingdom,Ireland,France,Germany,Italy,Spain,Poland,Hungary,Bulgaria,Sweden,Turkey,Georgia,Armenia,Azerbaijan,Ukraine,Kazakhstan,Uzbekistan,Mongolia,Japan,South Korea,India,Iran,Egypt,Nigeria,South Africa,Australia,New Zealand,Philippines,Puerto Rico'.split(',');
const F='Cole,Mason,Dre,Tyson,Luca,Omar,Jett,Rico,Ezra,Kade,Bo,Silas,Marek,Teo,Hank,Zane,Amir,Nico,Colt,Ivo,Roman,Dax,Levi,Otis,Finn,Malik,Gage,Sami,Brock,Anton,Knox,Reid,Abel,Cruz,Emmett,Tariq,Wade,Yuri,Kenji,Boris'.split(','),L='Hargrove,Vance,Okafor,Petrov,Delgado,Stroud,Kimura,Rask,Boone,Mercer,Tanaka,Holloway,Varga,Pike,Santos,Lindqvist,Crowe,Abadi,Whitlock,Moreau,Dunn,Farrow,Ibarra,Kowal,Nash,Sorensen,Tate,Yusuf,Barlow,Quade,Hollis,Banner,Castillo,Drummond,Ferro,Gallo,Hensley,Ivanov,Jarrett,Kozlov,Lomax,Maddox,Novak,Ortega,Prather,Rourke,Slade,Tillman,Underhill,Voss'.split(',');
/* size of each list and the rating it takes to be first */
export const BOARD={state:{n:1240,top:2120},nation:{n:14600,top:2290},world:{n:48210,top:2390}};const LOW=690;
export const rankOf=(rt,b)=>{const q=BOARD[b];if(rt>=q.top)return 1;const k=Math.exp(Math.log(q.n)*Math.pow((q.top-rt)/(q.top-LOW),.8));return Math.max(2,Math.min(q.n,Math.round(k)));};
const ratingAt=(k,b)=>{const q=BOARD[b];return q.top-(q.top-LOW)*Math.pow(Math.log(Math.max(1,k))/Math.log(q.n),1.25);};
export const foeRt=lv=>Math.round(760+lv*1650);
const hash=s=>{let h=7;for(const c of s)h=h*31+c.charCodeAt(0)>>>0;return h;};
/** a wrestler's record, always the same for the same name */
export function recOf(n,rt){const r=rng(hash(n)),g=Math.round(14+Math.max(0,rt-700)*.05+r()*22),p=Math.min(.97,.38+(rt-700)/2900+r()*.14);const w=Math.round(g*p);return{w,l:g-w,pin:Math.round(w*(.2+r()*.35))};}
function made(k,b,place){const r=rng(hash(b+place)+k*7919),n=F[r()*F.length|0]+' '+L[r()*L.length|0],rt=Math.round(ratingAt(k,b));let c=b==='state'?place:b==='nation'?(place==='United States'?STATES[r()*50|0]:place):COUNTRIES[Math.min(COUNTRIES.length-1,(r()*r()*1.4*COUNTRIES.length)|0)];return{k,n,rt,c,...recOf(n+k,rt)};}
/** ten best and the people around you */
export function board(b,place,me){const mk=rankOf(me.rt,b),q=BOARD[b],row=k=>k===mk?{k,me:1,n:me.n,rt:me.rt,c:b==='state'?place:b==='nation'?(me.state||place):me.nation,w:me.w,l:me.l,pin:me.pin}:made(k,b,place);const a=[];for(let k=1;k<=10;k++)a.push(row(k));const near=[];for(let k=Math.max(11,mk-3);k<=Math.min(q.n,mk+3);k++)near.push(row(k));return{top:a,near,mk,n:q.n};}
/** what a result does to a rating */
export const change=(me,foe,win,how)=>{const e=1/(1+Math.pow(10,(foe-me)/400));return Math.round((win?80*(1-e)+(how==='Pin'?8:how==='Tech fall'?5:0):-44*e));};
