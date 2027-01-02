"use strict";
/* ---------- stages and weeks: shared bits ---------- */
const cleanName=v=>String(v??'').replace(/[^A-Za-z0-9 _-]/g,'').trim().slice(0,40);
const attr=v=>String(v).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;').replace(/[\r\n]+/g,' ');
const numOr=(v,d)=>v!==''&&v!=null&&Number.isFinite(+v)?+v:d;
const hexOr=(v,d)=>/^#[0-9a-f]{6}$/i.test(v)?v:d;
const stageList=()=>project.stages||(project.stages=[]);
const weekList=()=>project.weeks||(project.weeks=[]);
const CHAR_KINDS={gf:['girlfriend',400,130,'Girlfriend'],dad:['dad',100,100,'Opponent'],bf:['boyfriend',770,100,'Player']};
const extraAttrs=o=>Object.fromEntries(Object.entries(o||{}).filter(([k])=>/^[A-Za-z_][\w.-]*$/.test(k)).map(([k,v])=>[k,String(v)]));

function cleanItem(x){
  const kind=['sprite','box','raw',...Object.keys(CHAR_KINDS)].includes(x?.kind)?x.kind:null;if(!kind)return null;
  if(kind==='raw')return {kind,xml:String(x.xml||'')};
  const d=CHAR_KINDS[kind],o={kind,x:numOr(x.x,d?d[1]:0),y:numOr(x.y,d?d[2]:0),extra:extraAttrs(x.extra),inner:String(x.inner||'')};
  if(d)return o;
  Object.assign(o,{name:String(x.name||kind).slice(0,60),scroll:numOr(x.scroll,1),alpha:numOr(x.alpha,1)});
  if(kind==='box')return Object.assign(o,{w:Math.max(1,numOr(x.w,400)),h:Math.max(1,numOr(x.h,200)),color:String(x.color||'#333355'),tag:x.tag==='box'?'box':'solid'});
  return Object.assign(o,{image:String(x.image||''),scale:numOr(x.scale,1),flip:!!x.flip,hit:x.hit!==false});
}
/* a converted stage or character keeps its original file until you change it in the editor */
const keptXml=o=>typeof o?.orig?.xml==='string'&&typeof o.orig.made==='string'?{orig:{xml:o.orig.xml,made:o.orig.made}}:null;
const outXml=(o,made)=>o.orig?.made===made?o.orig.xml:made;
function validStages(list){
  const names=new Set();
  return (Array.isArray(list)?list:[]).slice(0,30).map(s=>{
    let name=cleanName(s?.name)||'my_stage',n=2;const base=name;while(names.has(name))name=base+n++;names.add(name);
    return {name,zoom:Math.min(5,Math.max(.1,numOr(s?.zoom,.9))),camX:numOr(s?.camX,null),camY:numOr(s?.camY,null),extra:extraAttrs(s?.extra),script:String(s?.script||''),...keptXml(s),items:(Array.isArray(s?.items)?s.items:[]).slice(0,200).map(cleanItem).filter(Boolean)};
  });
}
/* difficulty names become chart file names */
const cleanDiffs=v=>[...new Set((Array.isArray(v)?v:[]).map(d=>String(d).replace(/[^A-Za-z0-9 _-]/g,'').trim().slice(0,30)).filter(Boolean))].slice(0,8);
const STOCK_DIFFS=['easy','normal','hard'];
function validWeeks(list){
  return (Array.isArray(list)?list:[]).slice(0,30).map(w=>({name:String(w?.name||'My Week').slice(0,60),songs:(Array.isArray(w?.songs)?w.songs:[]).map(cleanSong).filter(Boolean).slice(0,30),
    chars:[0,1,2].map(i=>cleanName(w?.chars?.[i])),color:hexOr(w?.color,'#f9cf51'),diffs:cleanDiffs(w?.diffs),picture:/^(auto|week[1-7]|tutorial)$/.test(w?.picture)?w.picture:'auto'}));
}
function stageXml(s){
  const a=o=>Object.entries(o).filter(([,v])=>v!==null&&v!==undefined&&v!=='').map(([k,v])=>` ${k}="${attr(v)}"`).join('');
  const lines=s.items.map(o=>{
    if(o.kind==='raw')return o.xml;
    const d=CHAR_KINDS[o.kind],tag=d?d[0]:o.kind==='box'?o.tag:'sprite';
    const own=d?{x:o.x,y:o.y}:o.kind==='box'?{name:o.name,x:o.x,y:o.y,width:o.w,height:o.h,color:o.color,scroll:o.scroll===1?null:o.scroll,alpha:o.alpha===1?null:o.alpha}
      :{name:o.name,sprite:o.image,x:o.x,y:o.y,scale:o.scale===1?null:o.scale,scroll:o.scroll===1?null:o.scroll,alpha:o.alpha===1?null:o.alpha,flipX:o.flip?'true':null,updateHitbox:o.hit&&o.scale!==1?'true':null};
    const extra=Object.fromEntries(Object.entries(o.extra).filter(([k])=>!(k in own)));
    return `<${tag}${a({...own,...extra})}`+(o.inner?`>${o.inner}</${tag}>`:'/>');
  });
  const head={zoom:s.zoom,name:s.name,startCamPosX:s.camX,startCamPosY:s.camY};
  return `<!DOCTYPE codename-engine-stage>\n<stage${a({...head,...Object.fromEntries(Object.entries(s.extra).filter(([k])=>!(k in head)))})}>\n${lines.map(l=>'\t'+l).join('\n')}\n</stage>\n`;
}
/* a stage drawn in the editor counts as a file of your mod, everywhere a stage file is read */
const stageCache=new Map();
function projectStage(path){
  const m=/^data\/stages\/([^/]+)\.xml$/.exec(path),s=m&&project?.stages?.find(x=>x.name===m[1]);
  if(!s)return;
  const xml=stageXml(s);let c=stageCache.get(s.name);
  if(!c||c.xml!==xml)stageCache.set(s.name,c={xml,doc:parseXml(xml)});
  return c.doc;
}
function stageFromXml(doc,name){
  const root=doc?.querySelector('stage');if(!root)return null;
  let folder=root.getAttribute('folder')||'';if(folder&&!folder.endsWith('/'))folder+='/';
  const attrs=e=>Object.fromEntries([...e.attributes].map(a=>[a.name,a.value]));
  const ser=new XMLSerializer(),take=(o,keys)=>{for(const k of keys)delete o[k];return o;};
  const flat=el=>[...el.children].flatMap(e=>e.tagName==='high-memory'?flat(e):e.tagName==='low-memory'?[]:[e]);
  const items=flat(root).map(e=>{
    const t=e.tagName,x=attrs(e),inner=[...e.childNodes].map(n=>ser.serializeToString(n)).join('').trim();
    const c={girlfriend:'gf',gf:'gf',dad:'dad',opponent:'dad',boyfriend:'bf',bf:'bf',player:'bf'}[t];
    if(c)return {kind:c,x:x.x,y:x.y,inner,extra:take({...x},['x','y'])};
    if(t==='box'||t==='solid')return {...x,kind:'box',tag:t,w:x.width,h:x.height,inner,extra:take({...x},['name','x','y','width','height','color','scroll','alpha'])};
    if((t==='sprite'||t==='spr'||t==='sparrow')&&x.sprite)return {kind:'sprite',name:x.name,image:folder+x.sprite,x:x.x,y:x.y,scale:x.scale,scroll:x.scroll,alpha:x.alpha,flip:x.flipX==='true',hit:x.updateHitbox==='true',inner,extra:take({...x},['name','sprite','x','y','scale','scroll','alpha','flipX','updateHitbox'])};
    return {kind:'raw',xml:ser.serializeToString(e)};
  });
  const extra=take(attrs(root),['zoom','name','folder','startCamPosX','startCamPosY']);
  return validStages([{name,zoom:root.getAttribute('zoom'),camX:root.getAttribute('startCamPosX'),camY:root.getAttribute('startCamPosY'),extra,items}])[0];
}
/* one stage entry → something the preview can draw */
function stageSprite(tag,e){
  const n=(k,d)=>numOr(e.getAttribute(k),d),scroll=n('scroll',n('scrollx',1));
  if(tag==='box'||tag==='solid'){
    const c=(e.getAttribute('color')||'#ffffff').split(',')[0].trim();
    const o=obj('rect',n('x',0),n('y',0),n('width',100),n('height',100),{fill:c.replace(/^0x(ff)?/i,'#'),scroll});o.alpha=n('alpha',1);return o;
  }
  const path=`images/${e.folder||''}${e.getAttribute('sprite')||e.getAttribute('name')}`,img=find(path+'.png');
  if(!img)return null;
  const o=obj('image',n('x',0),n('y',0),100,100,{img,atlas:path+'.xml',scroll,flip:e.getAttribute('flipX')==='true',mid:e.getAttribute('updateHitbox')!=='true'});
  o._s=n('scale',1);o.alpha=n('alpha',1);
  const first=e.querySelector('anim');if(first){o.anims.a={prefix:first.getAttribute('anim'),fps:+first.getAttribute('fps')||24,loop:true};o.anim='a';}
  return o;
}
function boundsOf(o){
  const [w,h]=o.size(),s=o._s;
  return {x:o.x-(o.offX||0)+(o.mid?w*(1-s)/2:0),y:o.y-(o.offY||0)+(o.mid?h*(1-s)/2:0),w:w*s,h:h*s};
}

/* ---------- stage editor ---------- */
let stAt=0,stSel=null,stRaf=0,stView={x:690,y:470,z:.5},stDrag=null,stObjs=new WeakMap();
const stNow=()=>stageList()[stAt];
const freeStage=base=>{let name=base,n=2;while(stageList().some(s=>s.name===name)||assets.has(`data/stages/${name}.xml`))name=base+n++;return name;};
const newStage=name=>({name,zoom:.9,camX:null,camY:null,extra:{},items:[
  {kind:'box',tag:'solid',name:'sky',x:-600,y:-300,w:2600,h:1500,color:'#2a2450',scroll:.3,alpha:1,extra:{},inner:''},
  {kind:'box',tag:'solid',name:'floor',x:-600,y:760,w:2600,h:500,color:'#5a4a6e',scroll:1,alpha:1,extra:{},inner:''},
  {kind:'gf',x:400,y:130,extra:{},inner:''},{kind:'dad',x:100,y:100,extra:{},inner:''},{kind:'bf',x:770,y:100,extra:{},inner:''}]});
function addStage(s){stageList().push(s);stAt=stageList().length-1;stSel=null;stView={x:s.camX??690,y:s.camY??470,z:.5};store();stDraw();}
const stSave=()=>store();
const itemName=o=>CHAR_KINDS[o.kind]?CHAR_KINDS[o.kind][3]:o.kind==='raw'?`(kept as is) ${(/^<([\w-]+)/.exec(o.xml)||[])[1]||''}`:o.name;
function stObj(o){
  if(o.kind==='raw')return null;
  const sig=JSON.stringify({...o,x:0,y:0})+(CHAR_KINDS[o.kind]?'|'+JSON.stringify(project.states[cur].cast||{}):'');
  let c=stObjs.get(o);
  if(!c||c.sig!==sig||c.ready!==stageReady){
    let obj_;
    if(CHAR_KINDS[o.kind])obj_=character((project.states[cur].cast||{})[o.kind]||o.kind,o.x,o.y,CHAR_KINDS[o.kind][0],o.kind==='bf');
    else{
      const doc=parseXml(stageXml({name:'a',zoom:1,camX:null,camY:null,extra:{},items:[o]})),e=doc.querySelector('stage').firstElementChild;
      obj_=e&&stageSprite(e.tagName,e);
      if(!obj_){obj_=obj('rect',o.x,o.y,400,300,{label:`missing picture: ${o.image}`,fill:'#553344'});}
    }
    stObjs.set(o,c={sig,ready:stageReady,obj:obj_,dx:obj_.x-o.x,dy:obj_.y-o.y});
  }
  c.obj.x=o.x+c.dx;c.obj.y=o.y+c.dy;
  return c.obj;
}
let stageReady=0; /* bumps when files arrive, so missing pictures are looked up again */
function stFrame(){
  if($('sted').hidden)return;
  const c=$('stView'),g=c.getContext('2d'),s=stNow(),v=stView;
  g.setTransform(1,0,0,1,0,0);g.fillStyle='#0d0b1c';g.fillRect(0,0,c.width,c.height);
  if(s){
    g.setTransform(v.z,0,0,v.z,c.width/2-v.x*v.z,c.height/2-v.y*v.z);
    const main=cx;cx=g;
    try{for(const o of s.items){const d=stObj(o);if(d){d.time+=1/60;draw(d);}}}finally{cx=main;}
    const fx=s.camX??690,fy=s.camY??470,w=1280/s.zoom,h=720/s.zoom;
    g.lineWidth=2/v.z;g.strokeStyle='#38d9ff';g.setLineDash([12/v.z,8/v.z]);
    if($('stCam').checked){g.strokeRect(fx-w/2,fy-h/2,w,h);g.fillStyle='#38d9ff';g.font=`${14/v.z}px sans-serif`;g.fillText('camera at start',fx-w/2+6/v.z,fy-h/2+18/v.z);}
    g.setLineDash([]);
    const sel=stSel&&s.items.includes(stSel)&&stObj(stSel);
    if(sel){const b=boundsOf(sel);g.strokeStyle='#ffd166';g.lineWidth=3/v.z;g.strokeRect(b.x,b.y,b.w,b.h);}
  }
  stRaf=requestAnimationFrame(stFrame);
}
function stPictures(){
  const all=map=>[...map.keys()].map(p=>/^images\/(.+)\.png$/.exec(p)?.[1]).filter(Boolean).sort();
  const own=all(assets),theirs=all(game).filter(p=>!/^(icons|characters|game\/(notes|score))\//.test(p)&&!own.includes(p)).sort((a,b)=>b.startsWith('stages/')-a.startsWith('stages/')||a.localeCompare(b));
  const el=$('stPic');el.innerHTML='';el.add(new Option(own.length||theirs.length?'+ Add a picture…':'No pictures yet: upload one',''));
  for(const [title,list] of [['Your pictures',own],['Game pictures',theirs]]){if(!list.length)continue;const gr=document.createElement('optgroup');gr.label=title;for(const p of list)gr.append(new Option(p,p));el.append(gr);}
}
function stDraw(){
  const s=stNow(),pick=$('stPick');
  pick.innerHTML='';stageList().forEach((x,i)=>pick.add(new Option(x.name,i,false,i===stAt)));
  const copy=$('stCopy');copy.innerHTML='';copy.add(new Option('Copy an existing stage…',''));
  for(const n of namesIn(/^data\/stages\/([^/]+)\.xml$/,true))copy.add(new Option(n,n));
  $('stBody').hidden=!s;$('stgName').value=s?.name||'';
  for(const id of ['stDel','stDown','stUse','stgName'])$(id).disabled=!s;
  if(!s)return;
  stPictures();
  $('stZoom').value=s.zoom;$('stCamX').value=s.camX??'';$('stCamY').value=s.camY??'';$('stHx').value=s.script||'';if(typeof hxChecks==='object')hxChecks.stage();
  stLayers();stProps();
}
function stLayers(){
  const s=stNow(),box=$('stLayers');box.innerHTML='';
  [...s.items].reverse().forEach(o=>{
    const i=s.items.indexOf(o),row=document.createElement('div');row.className='stRow'+(o===stSel?' on':'');
    const b=(text,title,fn,off)=>{const e=document.createElement('button');e.textContent=text;e.title=title;e.setAttribute('aria-label',title);e.disabled=!!off;e.onclick=ev=>{ev.stopPropagation();fn();};row.append(e);return e;};
    const name=b(itemName(o),'Select '+itemName(o),()=>{stSel=o;stLayers();stProps();});name.className='n';
    const swap=j=>{[s.items[i],s.items[j]]=[s.items[j],s.items[i]];stSave();stLayers();};
    b('↑','Move in front',()=>swap(i+1),i===s.items.length-1);b('↓','Move behind',()=>swap(i-1),i===0);
    b('✕','Remove',()=>{s.items.splice(i,1);if(stSel===o)stSel=null;stSave();stLayers();stProps();},CHAR_KINDS[o.kind]&&s.items.filter(x=>x.kind===o.kind).length<2);
    box.append(row);
  });
}
function stProps(){
  const box=$('stProps'),o=stSel;box.innerHTML='';
  if(!o||!stNow().items.includes(o)){box.innerHTML='<p class="dim">Click something in the picture to change it.</p>';return;}
  const field=(label,input)=>{const l=document.createElement('label');l.className='stField';const t=document.createElement('span');t.textContent=label;l.append(t,input);box.append(l);return input;};
  const num=(label,key,step=1)=>{const i=document.createElement('input');i.type='number';i.step=step;i.value=o[key];i.dataset.k=key;i.onchange=()=>{o[key]=numOr(i.value,o[key]);if(key==='w'||key==='h')o[key]=Math.max(1,o[key]);i.value=o[key];stSave();};field(label,i);};
  const h=document.createElement('h4');h.textContent=itemName(o);box.append(h);
  if(o.kind==='raw'){box.insertAdjacentHTML('beforeend','<p class="dim">The editor cannot change this entry. It is written back to the file as it was.</p>');return;}
  if(!CHAR_KINDS[o.kind]){const i=document.createElement('input');i.type='text';i.value=o.name;i.onchange=()=>{o.name=i.value.trim()||o.name;stSave();stLayers();};field('Name',i);}
  num('X','x');num('Y','y');
  if(CHAR_KINDS[o.kind]){box.insertAdjacentHTML('beforeend','<p class="dim">Shown with the character picked for this state.</p>');return;}
  if(o.kind==='box'){
    num('Width','w');num('Height','h');
    const i=document.createElement('input');i.type='color';i.value=hexOr(o.color,'#333355');i.oninput=()=>{o.color=i.value;stSave();};field('Colour',i);
  } else {
    num('Size','scale',.05);
    const i=document.createElement('input');i.type='checkbox';i.checked=o.flip;i.onchange=()=>{o.flip=i.checked;stSave();};field('Flip',i);
    const frames_=find(`images/${o.image}.xml`);
    if(frames_?.length){
      const sel=document.createElement('select');sel.add(new Option('none (first frame)',''));
      const now=/<anim\b[^>]*\banim="([^"]*)"/.exec(o.inner)?.[1]||'';
      const list=[...new Set(frames_.map(f=>f.name.replace(/\d{4}$/,'')))];if(now&&!list.includes(now))list.unshift(now);
      for(const p of list)sel.add(new Option(p,p,false,p===now));
      sel.onchange=()=>{o.inner=sel.value?`<anim name="idle" anim="${attr(sel.value)}" fps="24" loop="true"/>`:'';if(sel.value)o.extra.type='loop';else delete o.extra.type;stSave();};
      field('Animation',sel);
    }
  }
  num('Camera follow (scroll)','scroll',.05);num('Opacity (0 to 1)','alpha',.05);
  box.insertAdjacentHTML('beforeend','<p class="dim">Scroll 1 moves with the characters. Lower numbers look further away. 0 stays still.</p>');
}
function stAdd(o){
  const s=stNow(),i=s.items.findIndex(x=>CHAR_KINDS[x.kind]);
  o=cleanItem(o);
  s.items.splice(i<0?s.items.length:i,0,o);stSel=o;stSave();stLayers();stProps();
}
function openSted(){
  stop();$('sted').hidden=false;stObjs=new WeakMap();
  if(!stageList().length)addStage(newStage(freeStage('my_stage')));
  stAt=Math.min(stAt,stageList().length-1);stDraw();
  cancelAnimationFrame(stRaf);stRaf=requestAnimationFrame(stFrame);$('stClose').focus();
}
function closeSted(){cancelAnimationFrame(stRaf);$('sted').hidden=true;snapshot();store();refreshPickers();refresh();}
const stPoint=e=>{const c=$('stView'),r=c.getBoundingClientRect(),k=c.width/r.width;return {px:(e.clientX-r.left)*k,py:(e.clientY-r.top)*k};};
const stWorld=p=>({x:(p.px-640)/stView.z+stView.x,y:(p.py-360)/stView.z+stView.y});
$('stView').onpointerdown=e=>{
  const s=stNow();if(!s)return;
  const p=stPoint(e),w=stWorld(p),inside=o=>{const d=stObj(o);if(!d)return false;const b=boundsOf(d);return w.x>=b.x&&w.x<=b.x+b.w&&w.y>=b.y&&w.y<=b.y+b.h;};
  const hit=stSel&&s.items.includes(stSel)&&e.shiftKey&&inside(stSel)?stSel:[...s.items].reverse().find(inside);
  stSel=hit||null;stDrag={p,o:hit,x:hit?hit.x:stView.x,y:hit?hit.y:stView.y,moved:false};
  e.target.setPointerCapture(e.pointerId);e.target.focus();stLayers();stProps();
};
$('stView').onpointermove=e=>{
  if(!stDrag)return;const p=stPoint(e),dx=(p.px-stDrag.p.px)/stView.z,dy=(p.py-stDrag.p.py)/stView.z;
  if(stDrag.o){if(Math.abs(dx)+Math.abs(dy)>0){stDrag.o.x=Math.round(stDrag.x+dx);stDrag.o.y=Math.round(stDrag.y+dy);stDrag.moved=true;}}
  else{stView.x=stDrag.x-dx;stView.y=stDrag.y-dy;}
};
$('stView').onpointerup=$('stView').onpointercancel=()=>{if(stDrag?.moved){stSave();stProps();}stDrag=null;};
$('stView').addEventListener('wheel',e=>{e.preventDefault();const p=stPoint(e),a=stWorld(p);stView.z=Math.min(3,Math.max(.1,stView.z*(e.deltaY<0?1.15:1/1.15)));const b=stWorld(p);stView.x+=a.x-b.x;stView.y+=a.y-b.y;},{passive:false});
$('stView').onkeydown=e=>{
  const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
  if(!d||!stSel||stSel.kind==='raw')return;e.preventDefault();e.stopPropagation();
  const k=e.shiftKey?10:1;stSel.x+=d[0]*k;stSel.y+=d[1]*k;stSave();stProps();
};
$('stIn').onclick=()=>{stView.z=Math.min(3,stView.z*1.25);};
$('stOut').onclick=()=>{stView.z=Math.max(.1,stView.z/1.25);};
$('bSted').onclick=openSted;$('stClose').onclick=closeSted;
$('stPick').onchange=e=>{stAt=+e.target.value;stSel=null;const s=stNow();stView={x:s.camX??690,y:s.camY??470,z:.5};stDraw();};
$('stNew').onclick=()=>addStage(newStage(freeStage('my_stage')));
$('stCopy').onchange=e=>{
  const n=e.target.value;e.target.value='';if(!n)return;
  const s=stageFromXml(textOf(`data/stages/${n}.xml`),freeStage(n+'_copy'));
  if(s){s.script=textOf(`data/stages/${n}.hx`)||'';addStage(s);}else toast('That stage file could not be read.');
};
$('stOpen').onclick=()=>$('stFile').click();
$('stFile').onchange=async e=>{
  const f=e.target.files[0];e.target.value='';if(!f)return;
  const s=stageFromXml(parseXml(await f.text()),freeStage(cleanName(f.name.replace(/\.xml$/i,''))||'my_stage'));
  if(s)addStage(s);else toast('That is not a stage .xml file.');
};
$('stgName').onchange=e=>{
  const s=stNow(),old=s.name,name=cleanName(e.target.value);
  if(!name||name===old){e.target.value=old;return;}
  s.name='';s.name=freeStage(name);
  for(const x of project.states)if(x.stage===old)x.stage=s.name;
  snapshot();moveScript('stage',old,s.name);
  stSave();stDraw();
};
$('stDel').onclick=()=>{
  const s=stNow();if(!confirm(`Delete the stage “${s.name}”?`))return;
  snapshot();moveScript('stage',s.name);stageList().splice(stAt,1);for(const x of project.states)if(x.stage===s.name)x.stage='';
  stAt=0;stSel=null;stSave();stDraw();
};
$('stPic').onchange=e=>{
  const image=e.target.value;e.target.value='';if(!image)return;
  stAdd({kind:'sprite',name:image.split('/').pop(),image,x:Math.round(stView.x-300),y:Math.round(stView.y-200)});
};
$('stBox').onclick=()=>stAdd({kind:'box',name:'box',x:Math.round(stView.x-200),y:Math.round(stView.y-100)});
$('stUp').onclick=()=>$('stUpFile').click();
$('stUpFile').onchange=e=>{
  const files=[...e.target.files];e.target.value='';const s=stNow(),added=[];
  for(const f of files){
    const m=/^(.*)\.(png|xml)$/i.exec(f.name);if(!m)continue;
    const base=cleanName(m[1])||'picture',path=`images/stages/${s.name}/${base}.${m[2].toLowerCase()}`;
    register(path,f);tx()?.put(f,path);if(/png$/i.test(m[2]))added.push(`stages/${s.name}/${base}`);
  }
  atlases.clear();listAssets();stPictures();
  for(const image of added)stAdd({kind:'sprite',name:image.split('/').pop(),image,x:Math.round(stView.x-300),y:Math.round(stView.y-200)});
};
$('stZoom').onchange=e=>{const s=stNow();s.zoom=Math.min(5,Math.max(.1,numOr(e.target.value,s.zoom)));e.target.value=s.zoom;stSave();};
for(const [id,k] of [['stCamX','camX'],['stCamY','camY']])$(id).onchange=e=>{stNow()[k]=numOr(e.target.value,null);stSave();};
$('stDown').onclick=()=>{const s=stNow();download(s.name+'.xml',new Blob([stageXml(s)],{type:'text/xml'}));};
$('stUse').onclick=()=>{
  const s=stNow();
  const i=project.states[cur].type==='song'?cur:project.states.findIndex(x=>x.type==='song');
  if(i<0){toast('Stages are for songs. Add a state with the type “Gameplay (Play State)” first.');return;}
  closeSted();project.states[i].stage=s.name;if(i!==cur)show(i);else{refreshPickers();refresh();}store();
  toast(`This song now uses “${s.name}”. In game this applies to your own songs; built-in songs keep their stage.`);
};

/* stage script (.hx) */
$('stDownHx')?.addEventListener('click',()=>{
  const s=stNow();if(!s)return;
  const code=(s.script||'').trim()||('// '+s.name+'.hx\nfunction create() {\n}\n');
  download(s.name+'.hx', new Blob([code],{type:'text/plain'}));
});
