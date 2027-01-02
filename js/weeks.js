"use strict";
/* ---------- week maker (Story Mode) ---------- */
let wkAt=0,wkSeq=0;
const wkNow=()=>weekList()[wkAt];
const WEEK_CHARS=['bf','dad','gf','mom','parents-christmas','pico','pico-player','senpai','spooky','tankman'];
const weekIds=()=>{const used=new Set();return weekList().map(w=>{const base='bn-'+(w.name.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'week');let id=base,n=2;while(used.has(id))id=base+'-'+n++;used.add(id);return id;});};
const songHas=(song,file)=>assets.has(`songs/${song}/${file}`);
function chartNames(song){
  const own=[...assets.keys()].map(p=>p.startsWith(`songs/${song}/charts/`)&&p.slice(`songs/${song}/charts/`.length).replace(/\.json$/,'')).filter(Boolean);
  return own.length?own:['normal'];
}
function weekXml(w,id){
  const own=w.songs.filter(s=>songHas(s,'song/Inst.ogg'));
  let diffs=null;
  if(own.length){diffs=own.map(chartNames).reduce((a,b)=>a.filter(x=>b.includes(x)));if(!diffs.length)diffs=['normal'];const order=['easy','normal','hard'];diffs.sort((a,b)=>order.indexOf(a)-order.indexOf(b));}
  if(w.diffs?.length)diffs=w.diffs;
  const lines=[...w.songs.map(s=>`\t<song>${esc(s)}</song>`),...(diffs||[]).map(d=>`\t<difficulty name="${attr(d)}"/>`)];
  return `<!DOCTYPE codename-engine-week>\n<week name="${attr(w.name)}" chars="${w.chars.map(c=>c||'none').join(',')}" sprite="${w.picture==='auto'?id:w.picture}" bgColor="${w.color.toUpperCase()}">\n${lines.join('\n')}\n</week>\n`;
}
function weekTitle(name){
  const c=document.createElement('canvas'),g=c.getContext('2d'),font='italic 900 64px Impact, "Arial Black", sans-serif';
  g.font=font;const text=name.toUpperCase();c.width=Math.min(900,Math.ceil(g.measureText(text).width)+40);c.height=90;
  g.font=font;g.textBaseline='middle';g.textAlign='center';g.lineJoin='round';g.lineWidth=12;g.strokeStyle='#000';g.strokeText(text,c.width/2,47,c.width-24);g.fillStyle='#fff';g.fillText(text,c.width/2,47,c.width-24);
  return c;
}
function wkDraw(){
  const w=wkNow(),pick=$('wkPick');
  pick.innerHTML='';weekList().forEach((x,i)=>pick.add(new Option(x.name,i,false,i===wkAt)));
  $('wkBody').hidden=!w;$('wkDel').disabled=!w;
  if(!w){return;}
  $('wkName').value=w.name;$('wkSongs').value=w.songs.join('\n');$('wkColor').value=w.color;$('wkDiffs').value=(w.diffs||[]).join(', ');$('wkPicture').value=w.picture;
  const add=$('wkAdd');add.innerHTML='';add.add(new Option('+ Add a song…',''));
  for(const s of [...new Set([project.song.name,...namesIn(/^songs\/([^/]+)\/song\/Inst\.ogg$/)])].filter(Boolean))add.add(new Option(s,s));
  const chars=[...new Set([...WEEK_CHARS,...namesIn(/^data\/weeks\/characters\/([^/]+)\.xml$/)])];
  ['wkDad','wkBf','wkGf'].forEach((id,i)=>fill(id,chars,w.chars[i],'nobody'));
  wkCheck();
}
function wkCheck(){
  const w=wkNow(),id=weekIds()[wkAt];
  const known=new Set(namesIn(/^songs\/([^/]+)\/song\/Inst\.ogg$/)),notes=[];
  if(!w.songs.length)notes.push('Add at least one song. A week with no songs is skipped by the game.');
  const unknown=w.songs.filter(s=>!known.has(s));
  if(unknown.length)notes.push(`Not loaded here: ${unknown.join(', ')}. That is fine for songs the game already has (check the spelling). For your own song, add its Inst.ogg with Music.`);
  const custom=(w.diffs||[]).filter(d=>!STOCK_DIFFS.includes(d.toLowerCase()));
  if(custom.length)notes.push(`Your own song gets a ${custom.join(', ')} chart copied from its normal one if it has none. Songs from the game need to have that chart already.`);
  $('wkNote').textContent=notes.join(' ');
  $('wkXml').textContent=weekXml(w,id);
  const box=$('wkTitle');box.innerHTML='';
  if(w.picture==='auto')box.append(weekTitle(w.name));else box.textContent=`Uses the game's “${w.picture}” title picture.`;
}
function openWeek(){
  stop();$('wked').hidden=false;
  if(!weekList().length){weekList().push(validWeeks([{name:'My Week',songs:project.song.name?[project.song.name]:[],chars:['dad','bf','gf']}])[0]);store();}
  wkAt=Math.min(wkAt,weekList().length-1);wkDraw();$('wkClose').focus();
}
$('bWeek').onclick=openWeek;
$('wkClose').onclick=()=>{$('wked').hidden=true;store();};
$('wkPick').onchange=e=>{wkAt=+e.target.value;wkDraw();};
$('wkNew').onclick=()=>{weekList().push(validWeeks([{name:'New Week',chars:['dad','bf','gf']}])[0]);wkAt=weekList().length-1;store();wkDraw();};
$('wkDel').onclick=()=>{if(!confirm(`Delete the week “${wkNow().name}”?`))return;weekList().splice(wkAt,1);wkAt=0;store();wkDraw();};
$('wkName').onchange=e=>{wkNow().name=e.target.value.trim()||wkNow().name;store();wkDraw();};
$('wkSongs').oninput=e=>{wkNow().songs=e.target.value.split('\n').map(cleanSong).filter(Boolean);store();wkCheck();};
$('wkAdd').onchange=e=>{const s=e.target.value;e.target.value='';if(!s)return;wkNow().songs.push(s);store();wkDraw();};
['wkDad','wkBf','wkGf'].forEach((id,i)=>$(id).onchange=e=>{wkNow().chars[i]=e.target.value;store();wkCheck();});
$('wkDiffs').onchange=e=>{wkNow().diffs=cleanDiffs(e.target.value.split(','));store();wkDraw();};
$('wkColor').oninput=e=>{wkNow().color=e.target.value;store();wkCheck();};
$('wkPicture').onchange=e=>{wkNow().picture=e.target.value;store();wkCheck();};
for(const el of [$('sted'),$('wked')])el.addEventListener('keydown',e=>{if(e.key==='Escape')(el.id==='sted'?closeSted:()=>$('wkClose').click())();});
