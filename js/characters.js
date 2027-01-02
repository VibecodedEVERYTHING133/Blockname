"use strict";
/* ---------- character editor ---------- */
const POSES=['idle','singLEFT','singDOWN','singUP','singRIGHT'];
const charList=()=>project.chars||(project.chars=[]);
const fileBase=v=>String(v??'').replace(/[^A-Za-z0-9 _\/-]/g,'').replace(/^\/+|\/+$/g,'').slice(0,60);
function validChars(list){
  const names=new Set();
  return (Array.isArray(list)?list:[]).slice(0,30).map(c=>{
    let name=cleanName(c?.name)||'my_character',n=2;const base=name;while(names.has(name))name=base+n++;names.add(name);
    return {name,sprite:fileBase(c?.sprite),icon:cleanName(c?.icon)||'face',color:hexOr(c?.color,'#a1a1a1'),scale:Math.min(20,Math.max(.05,numOr(c?.scale,1))),flip:!!c?.flip,player:!!c?.player,
      x:numOr(c?.x,0),y:numOr(c?.y,0),camx:numOr(c?.camx,0),camy:numOr(c?.camy,0),hold:numOr(c?.hold,4),extra:extraAttrs(c?.extra),inner:String(c?.inner||''),script:String(c?.script||''),...keptXml(c),
      anims:(Array.isArray(c?.anims)?c.anims:[]).slice(0,100).map(a=>({name:String(a?.name||'idle').slice(0,60),anim:String(a?.anim||''),x:numOr(a?.x,0),y:numOr(a?.y,0),fps:numOr(a?.fps,24),loop:!!a?.loop,indices:String(a?.indices||'').replace(/[^0-9.,-]/g,''),extra:extraAttrs(a?.extra)}))};
  });
}
function charXml(c){
  const a=o=>Object.entries(o).filter(([,v])=>v!==null&&v!=='').map(([k,v])=>` ${k}="${attr(v)}"`).join('');
  const rest=(extra,own)=>({...own,...Object.fromEntries(Object.entries(extra).filter(([k])=>!(k in own)))});
  const head={sprite:c.sprite,icon:c.icon,color:c.color.toUpperCase(),x:c.x||null,y:c.y||null,camx:c.camx||null,camy:c.camy||null,holdTime:c.hold,scale:c.scale===1?null:c.scale,flipX:c.flip?'true':null,isPlayer:c.player?'true':null};
  const lines=c.anims.map(n=>`\t<anim${a(rest(n.extra,{name:n.name,anim:n.anim,x:n.x,y:n.y,fps:n.fps,loop:String(n.loop),indices:n.indices||null}))}/>`);
  return `<!DOCTYPE codename-engine-character>\n<character${a(rest(c.extra,head))}>\n${lines.join('\n')}${c.inner?'\n'+c.inner:''}\n</character>\n`;
}
function charFromXml(doc,name){
  const el=doc?.querySelector('character');if(!el)return null;
  const attrs=e=>Object.fromEntries([...e.attributes].map(a=>[a.name,a.value]));
  const take=(o,keys)=>{for(const k of keys)delete o[k];return o;},ser=new XMLSerializer();
  const x=attrs(el);
  return validChars([{name,sprite:x.sprite||name,icon:x.icon||name,color:x.color,scale:x.scale,flip:x.flipX==='true',player:x.isPlayer==='true',x:x.x,y:x.y,camx:x.camx,camy:x.camy,hold:x.holdTime,
    extra:take({...x},['sprite','icon','color','scale','flipX','isPlayer','x','y','camx','camy','holdTime']),
    inner:[...el.children].filter(e=>e.tagName!=='anim').map(e=>ser.serializeToString(e)).join('\n'),
    anims:[...el.children].filter(e=>e.tagName==='anim').map(e=>{const n=attrs(e);return {...n,loop:n.loop==='true',extra:take({...n},['name','anim','x','y','fps','loop','indices'])};})}])[0];
}
/* like stages: a character made here counts as a file of your mod */
const charCache=new Map();
function projectChar(path){
  const m=/^data\/characters\/([^/]+)\.xml$/.exec(path),c=m&&project?.chars?.find(x=>x.name===m[1]);
  if(!c)return;
  const xml=charXml(c);let k=charCache.get(c.name);
  if(!k||k.xml!==xml)charCache.set(c.name,k={xml,doc:parseXml(xml)});
  return k.doc;
}
let ceAt=0,ceAn=0,ceRaf=0,ceDrag=null,ceObj=null,ceSig='',ceView=.8;
const ceNow=()=>charList()[ceAt];
const freeChar=base=>{let name=base,n=2;while(charList().some(c=>c.name===name)||assets.has(`data/characters/${name}.xml`))name=base+n++;return name;};
const prefixesOf=c=>[...new Set((find(`images/characters/${c.sprite}.xml`)||[]).map(f=>f.name.replace(/\d{4}$/,'')))];
/* match animation names in the spritesheet to the poses the game asks for */
function guessAnims(c){
  const list=prefixesOf(c);let added=0;
  const tests={idle:/idle|dance/i,singLEFT:/left/i,singDOWN:/down/i,singUP:/\bup|_up|UP/i,singRIGHT:/right/i};
  for(const pose of POSES)for(const miss of [false,true]){
    if(miss&&pose==='idle')continue;
    const name=pose+(miss?'miss':'');if(c.anims.some(a=>a.name===name))continue;
    const hit=list.filter(p=>tests[pose].test(p)&&/miss/i.test(p)===miss).sort((a,b)=>a.length-b.length)[0];
    if(hit){c.anims.push({name,anim:hit,x:0,y:0,fps:24,loop:false,indices:'',extra:{}});added++;}
  }
  return added;
}
const newChar=name=>validChars([{name,sprite:'',anims:POSES.map(p=>({name:p,anim:''}))}])[0];
function addChar(c){charList().push(c);ceAt=charList().length-1;ceAn=0;store();ceDraw();}
function ceFrame(){
  if($('ced').hidden)return;
  const cv_=$('ceView'),g=cv_.getContext('2d'),c=ceNow();
  g.setTransform(1,0,0,1,0,0);g.fillStyle='#0d0b1c';g.fillRect(0,0,cv_.width,cv_.height);
  if(c){
    const sig=charXml(c)+stageReady;
    if(sig!==ceSig){ceSig=sig;const t=ceObj?.time||0;ceObj=character(c.name,0,0,'dad',c.player);ceObj.time=t;if(ceObj.kind!=='atlas')ceObj._s=c.scale;}
    const o=ceObj,z=ceView,main=cx;
    g.setTransform(z,0,0,z,240,60);
    g.strokeStyle='#4b447f';g.lineWidth=1/z;g.beginPath();g.moveTo(-600,0);g.lineTo(1400,0);g.moveTo(0,-200);g.lineTo(0,1200);g.stroke();
    g.strokeStyle='#3ddc84';g.lineWidth=2/z;g.beginPath();g.moveTo(-600,750);g.lineTo(1400,750);g.stroke();g.fillStyle='#3ddc84';g.font=`${14/z}px sans-serif`;g.fillText('ground (about where feet go in a stage)',-220,750-6/z);
    cx=g;
    try{
      const keys=Object.keys(o.anims),sel=c.anims[ceAn],show=key=>{const a=o.anims[key];if(!a)return false;o.anim=key;o.offX=a.ox;o.offY=a.oy;return true;};
      const time=o.time;
      if($('ceGhost').checked&&show('idle')){o.time=0;o.alpha=.3;draw(o);o.alpha=1;}
      if(sel&&!show(sel.name)&&keys.length)show(keys[0]);
      if($('cePlay').checked){o.time=time+1/60;const a=o.anims[o.anim];if(a&&!a.loop&&o.time>1.2)o.time=0;}else o.time=0;
      draw(o);
      /* camera target: midpoint + camx/camy (same as the game) */
      if($('ceCam')?.checked!==false){
        const fx=o.x+o.width/2+(c.camx||0),fy=o.y+o.height/2+(c.camy||0);
        const w=1280,h=720;
        g.strokeStyle='#38d9ff';g.lineWidth=2/z;g.setLineDash([8/z,6/z]);
        g.strokeRect(fx-w/2,fy-h/2,w,h);g.setLineDash([]);
        g.beginPath();g.moveTo(fx-18/z,fy);g.lineTo(fx+18/z,fy);g.moveTo(fx,fy-18/z);g.lineTo(fx,fy+18/z);g.stroke();
        g.fillStyle='#38d9ff';g.font=`${13/z}px sans-serif`;
        g.fillText('camera (camx '+Math.round(c.camx||0)+', camy '+Math.round(c.camy||0)+')',fx-w/2+8/z,fy-h/2+16/z);
      }
    }finally{cx=main;}
  }
  ceRaf=requestAnimationFrame(ceFrame);
}
function ceOptions(el,list,value,first){el.innerHTML='';el.add(new Option(first,''));for(const v of value&&!list.includes(value)?[value,...list]:list)el.add(new Option(v,v,false,v===value));el.value=value||'';}
function ceDraw(){
  const c=ceNow(),pick=$('cePick');
  pick.innerHTML='';charList().forEach((x,i)=>pick.add(new Option(x.name,i,false,i===ceAt)));
  const copy=$('ceCopy');copy.innerHTML='';copy.add(new Option('Copy an existing character…',''));
  for(const n of [...new Set([...assets.keys(),...game.keys()].map(p=>/^data\/characters\/([^/]+)\.xml$/.exec(p)?.[1]).filter(Boolean))].sort())copy.add(new Option(n,n));
  $('ceBody').hidden=!c;for(const id of ['ceDel','ceDown','ceName'])$(id).disabled=!c;
  $('ceName').value=c?.name||'';if(!c)return;
  ceOptions($('ceSheet'),namesIn(/^images\/characters\/(.+)\.png$/,true),c.sprite,'no picture yet');
  ceOptions($('ceIcon'),namesIn(/^images\/icons\/([^/]+)\.png$/,true),c.icon,'face');
  for(const k of ['color','scale','x','y','camx','camy','hold'])$('ce_'+k).value=c[k];
$('ceHx').value=c.script||'';if(typeof hxChecks==='object')hxChecks.character();
  $('ce_flip').checked=c.flip;$('ce_player').checked=c.player;
  ceAnims();
}
function ceAnims(){
  const c=ceNow(),box=$('ceList');box.innerHTML='';ceAn=Math.min(ceAn,c.anims.length-1);
  c.anims.forEach((a,i)=>{const b=document.createElement('button');b.textContent=a.name+(a.anim?'':' (empty)');b.className=i===ceAn?'on':'';b.onclick=()=>{ceAn=i;if(ceObj)ceObj.time=0;ceAnims();};box.append(b);});
  const a=c.anims[ceAn];$('ceAnim').hidden=!a;if(!a)return;
  const data=$('cePrefixes');data.innerHTML='';for(const p of prefixesOf(c))data.append(new Option(p,p));
  $('ca_name').value=a.name;$('ca_anim').value=a.anim;for(const k of ['x','y','fps','indices'])$('ca_'+k).value=a[k];$('ca_loop').checked=a.loop;
}
function openCed(){
  stop();$('ced').hidden=false;ceSig='';ceObj=null;
  if(!charList().length)addChar(newChar(freeChar('my_character')));
  ceAt=Math.min(ceAt,charList().length-1);ceDraw();
  cancelAnimationFrame(ceRaf);ceRaf=requestAnimationFrame(ceFrame);$('ceClose').focus();
}
function closeCed(){cancelAnimationFrame(ceRaf);$('ced').hidden=true;snapshot();store();refreshPickers();refresh();}
$('bCed').onclick=openCed;$('ceClose').onclick=closeCed;
$('cePick').onchange=e=>{ceAt=+e.target.value;ceAn=0;ceDraw();};
$('ceNew').onclick=()=>addChar(newChar(freeChar('my_character')));
$('ceCopy').onchange=e=>{
  const n=e.target.value;e.target.value='';if(!n)return;
  const c=charFromXml(textOf(`data/characters/${n}.xml`),freeChar(n+'_copy'));
  if(c){c.script=textOf(`data/characters/${n}.hx`)||'';addChar(c);}else toast('That character file could not be read.');
};
$('ceOpen').onclick=()=>$('ceFile').click();
$('ceFile').onchange=async e=>{
  const f=e.target.files[0];e.target.value='';if(!f)return;
  const c=charFromXml(parseXml(await f.text()),freeChar(cleanName(f.name.replace(/\.xml$/i,''))||'my_character'));
  if(c)addChar(c);else toast('That is not a character .xml file.');
};
$('ceName').onchange=e=>{
  const c=ceNow(),old=c.name,name=cleanName(e.target.value);
  if(!name||name===old){e.target.value=old;return;}
  const was=c.name;c.name='';c.name=freeChar(name);
  snapshot();moveScript('character',was,c.name);
  for(const s of project.states)for(const k in s.cast||{})if(s.cast[k]===old)s.cast[k]=c.name;
  store();ceDraw();
};
$('ceDel').onclick=()=>{
  const c=ceNow();if(!confirm(`Delete the character “${c.name}”?`))return;
  snapshot();moveScript('character',c.name);charList().splice(ceAt,1);for(const s of project.states)for(const k in s.cast||{})if(s.cast[k]===c.name)s.cast[k]='';
  ceAt=0;ceAn=0;store();ceDraw();
};
$('ceDown').onclick=()=>{const c=ceNow();download(c.name+'.xml',new Blob([charXml(c)],{type:'text/xml'}));};
$('ceSheet').onchange=e=>{const c=ceNow();c.sprite=e.target.value;store();ceAnims();};
$('ceIcon').onchange=e=>{ceNow().icon=e.target.value||'face';store();};
$('ceUp').onclick=()=>$('ceUpFile').click();
$('ceUpFile').onchange=e=>{
  const files=[...e.target.files];e.target.value='';const c=ceNow();
  const png=files.find(f=>/\.png$/i.test(f.name)),xml=files.find(f=>/\.xml$/i.test(f.name));
  if(!png||!xml){toast('Pick the spritesheet .png and its .xml together.');return;}
  const base=cleanName(png.name.replace(/\.png$/i,''))||c.name;
  for(const [f,ext] of [[png,'png'],[xml,'xml']]){const path=`images/characters/${base}.${ext}`;register(path,f);tx()?.put(f,path);}
  c.sprite=base;listAssets();store();
  /* the .xml is read in the background */
  setTimeout(()=>{
    const first=find(`images/characters/${base}.xml`)?.[0];
    if(first&&!c.y)c.y=Math.round(750-(first.fh||first.h)*c.scale);
    $('ce_y').value=c.y;c.anims=c.anims.filter(a=>a.anim);const n=guessAnims(c);if(!c.anims.length)c.anims=newChar('a').anims;store();ceDraw();toast(n?`Found ${n} animations. Check them one by one.`:'Now pick the animation for each pose.');},300);
};
$('ceIconUp').onclick=()=>$('ceIconFile').click();
$('ceIconFile').onchange=e=>{
  const f=e.target.files[0];e.target.value='';if(!f)return;
  const base=cleanName(f.name.replace(/\.png$/i,''))||ceNow().name,path=`images/icons/${base}.png`;
  register(path,f);tx()?.put(f,path);ceNow().icon=base;listAssets();store();ceDraw();
};
for(const k of ['color','scale','x','y','camx','camy','hold'])$('ce_'+k).onchange=e=>{const c=ceNow();c[k]=k==='color'?e.target.value:numOr(e.target.value,c[k]);if(k==='scale')c.scale=Math.min(20,Math.max(.05,c.scale));e.target.value=c[k];store();};
for(const [id,k] of [['ce_flip','flip'],['ce_player','player']])$(id).onchange=e=>{ceNow()[k]=e.target.checked;store();};
for(const k of ['name','anim','x','y','fps','indices','loop'])$('ca_'+k).onchange=e=>{
  const a=ceNow().anims[ceAn],v=e.target.value;
  if(k==='loop')a.loop=e.target.checked;
  else if(k==='name')a.name=v.trim()||a.name;
  else if(k==='anim')a.anim=v;
  else if(k==='indices')a.indices=v.replace(/[^0-9.,-]/g,'');
  else a[k]=numOr(v,a[k]);
  store();ceAnims();
};
$('ceAdd').onclick=()=>{const c=ceNow();let name='hey',n=2;while(c.anims.some(a=>a.name===name))name='hey'+n++;c.anims.push({name,anim:'',x:0,y:0,fps:24,loop:false,indices:'',extra:{}});ceAn=c.anims.length-1;store();ceAnims();};
$('ceRemove').onclick=()=>{ceNow().anims.splice(ceAn,1);ceAn=Math.max(0,ceAn-1);store();ceAnims();};
$('ceGuess').onclick=()=>{const c=ceNow();c.anims=c.anims.filter(a=>a.anim);const n=guessAnims(c);if(!c.anims.length)c.anims=newChar('a').anims;store();ceAnims();toast(n?`Added ${n} animations.`:'No new animations matched.');};
/* an offset is taken away from the position, so dragging right makes x smaller */
function ceNudge(dx,dy){const a=ceNow()?.anims[ceAn];if(!a)return;a.x=Math.round(a.x-dx);a.y=Math.round(a.y-dy);$('ca_x').value=a.x;$('ca_y').value=a.y;}
$('ceView').onpointerdown=e=>{ceDrag={x:e.clientX,y:e.clientY,a:{...ceNow()?.anims[ceAn]}};e.target.setPointerCapture(e.pointerId);e.target.focus();};
$('ceView').onpointermove=e=>{
  const a=ceNow()?.anims[ceAn];if(!ceDrag||!a)return;
  const k=$('ceView').width/$('ceView').getBoundingClientRect().width/ceView;
  a.x=ceDrag.a.x;a.y=ceDrag.a.y;ceNudge((e.clientX-ceDrag.x)*k,(e.clientY-ceDrag.y)*k);
};
$('ceView').onpointerup=$('ceView').onpointercancel=()=>{if(ceDrag)store();ceDrag=null;};
$('ceView').onkeydown=e=>{
  const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(!d)return;
  e.preventDefault();e.stopPropagation();const k=e.shiftKey?10:1;ceNudge(d[0]*k,d[1]*k);store();
};
$('ceIn').onclick=()=>{ceView=Math.min(8,ceView*1.25);};$('ceOut').onclick=()=>{ceView=Math.max(.1,ceView/1.25);};
$('ced').addEventListener('keydown',e=>{if(e.key==='Escape')closeCed();});

/* character script (.hx) */
$('ceDownHx')?.addEventListener('click',()=>{
  const c=ceNow();if(!c)return;
  const code=(c.script||'').trim()||('// '+c.name+'.hx\nfunction create() {\n}\n');
  download(c.name+'.hx', new Blob([code],{type:'text/plain'}));
});
