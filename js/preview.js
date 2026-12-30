"use strict";
/* ---------- preview ---------- */
const cv=$('stage');let cx=cv.getContext('2d'); /* the stage editor borrows draw() */
const keys={down:new Set(),just:new Set(),up:new Set()},mouse={x:0,y:0,just:false};
let run=null,raf=0,music=null;
function log(m){const d=document.createElement('div');d.textContent=String(m);$('log').append(d);while($('log').children.length>40)$('log').firstChild.remove();$('log').scrollTop=1e6;}
const keyName=e=>{const c=e.code;if(/^Key[A-Z]$/.test(c))return c[3];if(/^Digit\d$/.test(c))return ['ZERO','ONE','TWO','THREE','FOUR','FIVE','SIX','SEVEN','EIGHT','NINE'][+c[5]];return {Space:'SPACE',Enter:'ENTER',Escape:'ESCAPE',Backspace:'ESCAPE',KeyM:'M',ShiftLeft:'SHIFT',ShiftRight:'SHIFT',ArrowUp:'UP',ArrowDown:'DOWN',ArrowLeft:'LEFT',ArrowRight:'RIGHT'}[c];};
cv.addEventListener('keydown',e=>{const k=keyName(e);if(!k)return;e.preventDefault();if(!e.repeat)keys.just.add(k);keys.down.add(k);});
cv.addEventListener('keyup',e=>{const k=keyName(e);if(!k)return;keys.down.delete(k);keys.up.add(k);});
cv.addEventListener('blur',()=>keys.down.clear());
const point=e=>{const r=cv.getBoundingClientRect();mouse.x=(e.clientX-r.left)*1280/r.width;mouse.y=(e.clientY-r.top)*720/r.height;};
cv.addEventListener('pointermove',point);
cv.addEventListener('pointerdown',e=>{point(e);mouse.just=true;cv.focus();});

const EASE={linear:t=>t,quadOut:t=>t*(2-t),quadInOut:t=>t<.5?2*t*t:1-2*(1-t)**2,cubeOut:t=>1-(1-t)**3,expoOut:t=>t===1?1:1-2**(-10*t),quintOut:t=>1-(1-t)**5,backOut:t=>1+2.7*(t-1)**3+1.7*(t-1)**2,elasticOut:t=>t===0||t===1?t:2**(-10*t)*Math.sin((t*10-.75)*2.094)+1,bounceOut:t=>{const n=7.5625,d=2.75;if(t<1/d)return n*t*t;if(t<2/d)return n*(t-=1.5/d)*t+.75;if(t<2.5/d)return n*(t-=2.25/d)*t+.9375;return n*(t-=2.625/d)*t+.984375;},sineInOut:t=>-(Math.cos(Math.PI*t)-1)/2,circOut:t=>Math.sqrt(1-(t-1)**2)};

function obj(kind,x,y,w,h,extra){
  return {kind,x,y,alpha:1,angle:0,visible:true,color:null,anims:{},anim:null,time:0,_s:1,_w:w,_h:h,...extra,
    get width(){return this.size()[0]*this._s;},get height(){return this.size()[1]*this._s;},
    size(){if(this.img&&this.img.naturalWidth){const f=this.frame();return f?[f.fw||f.w,f.fh||f.h]:[this.img.naturalWidth,this.img.naturalHeight];}
      if(this.kind==='text'){cx.font=this.font();return [cx.measureText(String(this.text)).width,this._h*1.2];}return [this._w,this._h];},
    font(){return this.style?`italic 900 ${this._h}px Impact, "Arial Black", sans-serif`:`${this._h}px Tahoma, sans-serif`;},
    frame(){if(!this.atlas)return null;const fr=find(this.atlas);if(!fr||!fr.length)return null;const a=this.anims[this.anim];if(!a)return fr[0];let l=fr.filter(f=>f.name.startsWith(a.prefix));if(a.indices)l=a.indices.map(i=>l[i]).filter(Boolean);if(!l.length)return fr[0];const i=Math.floor(this.time*a.fps);return l[a.loop?i%l.length:Math.min(i,l.length-1)];},
    get scale(){const o=this;return {set(v){o._s=v;}};},
    get scrollFactor(){const o=this;return {set(v){o.scroll=v;}};},
    get animation(){const o=this;return {addByPrefix(n,prefix,fps,loop){o.anims[n]={prefix,fps,loop};},play(n){if(!o.anims[n])log(`no animation called "${n}"`);o.anim=n;o.time=0;}};},
    updateHitbox(){},
    screenCenter(a){if(a!=='Y')this.x=(1280-this.width)/2;if(a!=='X')this.y=(720-this.height)/2;}
  };
}
function drawWorld(l,list){
  const dx=l.R.camera.x-l.R.home.x,dy=l.R.camera.y-l.R.home.y;
  for(const o of list){const k=1-(o.scroll??1);cx.save();cx.translate(dx*k,dy*k);draw(o);cx.restore();}
}
function draw(o){
  if(!o||!o.visible||o.alpha<=0||o.flickOff)return;
  const [w,h]=o.size();
  cx.save();cx.globalAlpha=Math.min(1,o.alpha);
  const jx=o.jig?(Math.random()-.5)*o.jig.v*w:0;
  cx.translate(o.x-(o.offX||0)+jx+w*(o.mid?1:o._s)/2,o.y-(o.offY||0)+h*(o.mid?1:o._s)/2);cx.rotate(o.angle*Math.PI/180);cx.scale(o._s*(o.flip?-1:1),o._s);cx.translate(-w/2,-h/2);
  if(o.vid){
    if(o.vid.readyState>=2)cx.drawImage(o.vid,0,0,w,h);else{cx.fillStyle='#000';cx.fillRect(0,0,w,h);cx.fillStyle='#fff';cx.font='24px sans-serif';cx.fillText('video…',10,30);}
  }
  else if(o.ani)drawAtlas(o);
  else if(o.img&&o.img.complete&&o.img.naturalWidth){
    const f=o.frame();
    if(f)cx.drawImage(o.img,f.x,f.y,f.w,f.h,-f.fx,-f.fy,f.w,f.h);else cx.drawImage(o.img,0,0);
  } else if(o.kind==='text'){
    cx.font=o.font();cx.textBaseline='top';
    if(o.style==='bold'){cx.lineWidth=o._h/7;cx.strokeStyle='#000';cx.lineJoin='round';cx.strokeText(String(o.text),0,0);}
    cx.fillStyle=o.color||'#fff';cx.fillText(String(o.text),0,0);
  } else if(o.fox){
    /* FoxLite viewport stand-in */
    cx.fillStyle=o.fill||'#1a1a2e';cx.fillRect(0,0,w,h);
    /* floor grid */
    cx.strokeStyle='rgba(255,122,24,0.25)';cx.lineWidth=1;
    const horizon=h*0.55;
    for(let i=0;i<=12;i++){
      const t=i/12, y=horizon+(h-horizon)*t*t;
      cx.beginPath();cx.moveTo(0,y);cx.lineTo(w,y);cx.stroke();
      const x=w/2+(i-6)*(40+t*80);
      cx.beginPath();cx.moveTo(w/2,horizon);cx.lineTo(x,h);cx.stroke();
    }
    if(o.sky){const g=cx.createLinearGradient(0,0,0,horizon);g.addColorStop(0,'#3a4a6a');g.addColorStop(1,'#1a1a2e');cx.fillStyle=g;cx.fillRect(0,0,w,horizon);}
    /* models as boxes in perspective */
    const models=o.models||[];
    for(const m of models){
      const depth=Math.max(0.15, 1/(1+(m.z||0)*0.15));
      const cx3=w/2+(m.x||0)*80*depth, cy3=horizon-(m.y||0)*60*depth-30*depth;
      const sz=Math.max(20, 90*depth);
      cx.fillStyle=m.color||'#ff7a18';cx.globalAlpha=0.9;
      cx.fillRect(cx3-sz/2,cy3-sz/2,sz,sz);
      cx.strokeStyle='#fff';cx.lineWidth=2;cx.strokeRect(cx3-sz/2,cy3-sz/2,sz,sz);
      cx.fillStyle='#fff';cx.font='14px sans-serif';cx.fillText(m.name||m.path||'model',cx3-sz/2,cy3-sz/2-6);
      cx.globalAlpha=1;
    }
    cx.fillStyle='rgba(255,122,24,0.9)';cx.font='bold 22px sans-serif';
    cx.fillText('FoxLite preview (not real 3D)',16,32);
    cx.font='14px sans-serif';cx.fillStyle='#c8c0ff';
    const cam=o.cam||{};
    cx.fillText(`camera ${cam.name||'foxCam'}  x=${(cam.x||0).toFixed?.(1)??cam.x} y=${(cam.y||0).toFixed?.(1)??cam.y} z=${(cam.z||0).toFixed?.(1)??cam.z}`,16,54);
    if(o.light)cx.fillText('directional light on',16,74);
    if(o.sky)cx.fillText('panorama sky on',16,o.light?94:74);
    cx.fillText('Export mod and open in Codename Engine for real FoxLite 3D',16,h-20);
    cx.strokeStyle='#ff7a18';cx.lineWidth=3;cx.strokeRect(2,2,w-4,h-4);
  } else {
    cx.fillStyle=o.color||o.fill||'#4b447f';cx.fillRect(0,0,w,h);
    if(o.label){cx.strokeStyle='#fff';cx.setLineDash([10,8]);cx.strokeRect(0,0,w,h);cx.fillStyle='#fff';cx.font='24px sans-serif';cx.fillText(o.label,10,30);}
  }
  cx.restore();
}

/* ---------- pretend Play State ---------- */
/* Adobe Animate texture atlases: a folder with Animation.json and spritemap*.json + .png */
const atlases=new Map();
const mul=(a,b)=>[a[0]*b[0]+a[2]*b[1],a[1]*b[0]+a[3]*b[1],a[0]*b[2]+a[2]*b[3],a[1]*b[2]+a[3]*b[3],a[0]*b[4]+a[2]*b[5]+a[4],a[1]*b[4]+a[3]*b[5]+a[5]];
function matrix(e){
  if(e.MX)return e.MX;
  const m=e.M3D||e.Matrix3D||e.Matrix;
  if(!m)return [1,0,0,1,0,0];
  if(Array.isArray(m))return m.length===16?[m[0],m[1],m[4],m[5],m[12],m[13]]:m;
  return 'm00' in m?[m.m00,m.m01,m.m10,m.m11,m.m30,m.m31]:[m.a,m.b,m.c,m.d,m.tx,m.ty];
}
function timeline(t){
  const layers=(t?.L||t?.LAYERS||[]).map(l=>(l.FR||l.Frames||[]).map(f=>({i:f.I??f.index??0,du:f.DU??f.duration??1,label:f.N??f.name,els:(f.E||f.elements||[]).map(e=>{
    const si=e.SI||e.SYMBOL_Instance,asi=e.ASI||e.ATLAS_SPRITE_instance;
    if(asi)return {sprite:String(asi.N??asi.name),m:matrix(asi)};
    if(!si)return null;
    const loop=si.LP||{loop:'LP',playonce:'PO',singleframe:'SF'}[si.loop]||'LP',type=si.ST||si.symbolType;
    return {symbol:si.SN??si.SYMBOL_name,first:si.FF??si.firstFrame??0,loop:type==='G'||type==='graphic'?loop:'SF',m:matrix(si)};
  }).filter(Boolean)})));
  return {layers,length:Math.max(1,...layers.flatMap(l=>l.map(f=>f.i+f.du)))};
}
function atlasFor(folder){
  if(atlases.has(folder))return atlases.get(folder);
  const data=textOf(folder+'/Animation.json'),an=data?.AN||data?.ANIMATION;
  if(!an)return null;
  const sprites=new Map();
  for(let n=1;n<=9;n++){
    const map=textOf(`${folder}/spritemap${n}.json`);if(!map)continue;
    const img=find(`${folder}/spritemap${n}.png`);
    for(const x of map.ATLAS?.SPRITES||[]){const q=x.SPRITE;sprites.set(String(q.name),{...q,img});}
  }
  const symbols=new Map(((data.SD||data.SYMBOL_DICTIONARY)?.S||data.SYMBOL_DICTIONARY?.Symbols||[]).map(q=>[q.SN??q.SYMBOL_name,timeline(q.TL||q.TIMELINE)]));
  const atlas={main:timeline(an.TL||an.TIMELINE),symbols,sprites};
  atlases.set(folder,atlas);return atlas;
}
/* walk one frame, bottom layer first, calling put(sprite, matrix) */
function walk(atlas,tline,frame,m,put,depth=0){
  if(depth>24)return;
  for(let i=tline.layers.length-1;i>=0;i--){
    const f=tline.layers[i].find(f=>frame>=f.i&&frame<f.i+f.du);if(!f)continue;
    for(const e of f.els){
      const mm=mul(m,e.m);
      if(e.sprite!==undefined){const q=atlas.sprites.get(e.sprite);if(q)put(q,mm);continue;}
      const child=atlas.symbols.get(e.symbol);if(!child)continue;
      const t=e.first+(frame-f.i),at=e.loop==='SF'?e.first:e.loop==='PO'?Math.min(t,child.length-1):t%child.length;
      walk(atlas,child,at,mm,put,depth+1);
    }
  }
}
/* an animation name is a symbol, or a labelled stretch of the main timeline */
function clip(atlas,name){
  if(atlas.symbols.has(name))return {tline:atlas.symbols.get(name),from:0,count:atlas.symbols.get(name).length};
  for(const layer of atlas.main.layers)for(const f of layer)if(f.label===name)return {tline:atlas.main,from:f.i,count:f.du};
  return null;
}
function bounds(atlas,tline,frame){
  let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;
  walk(atlas,tline,frame,[1,0,0,1,0,0],(q,m)=>{
    const w=q.rotated?q.h:q.w,h=q.rotated?q.w:q.h;
    for(const [u,v] of [[0,0],[w,0],[0,h],[w,h]]){const x=m[0]*u+m[2]*v+m[4],y=m[1]*u+m[3]*v+m[5];x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);}
  });
  return x1>x0?{x:x0,y:y0,w:x1-x0,h:y1-y0}:{x:0,y:0,w:300,h:400};
}
function drawAtlas(o){
  const a=o.anims[o.anim]||Object.values(o.anims)[0];if(!a)return;
  const count=a.indices?a.indices.length:a.clip.count,i=Math.floor(o.time*a.fps),k=a.loop?i%count:Math.min(i,count-1);
  const frame=a.clip.from+Math.min(a.indices?a.indices[k]:k,a.clip.count-1);
  cx.translate(-o.box.x,-o.box.y);
  walk(o.ani,a.clip.tline,frame,[1,0,0,1,0,0],(q,m)=>{
    if(!q.img?.naturalWidth)return;
    cx.save();cx.transform(...m);
    if(q.rotated){cx.translate(0,q.w);cx.rotate(-Math.PI/2);}
    cx.drawImage(q.img,q.x,q.y,q.w,q.h,0,0,q.w,q.h);cx.restore();
  });
}
function character(id,x,y,label,asPlayer){
  const xml=textOf(`data/characters/${id}.xml`),el=xml&&xml.querySelector('character');
  const name=el&&(el.getAttribute('sprite')||id),sheet=`images/characters/${name}`;
  const img=el&&find(sheet+'.png'),ani=el&&!img&&atlasFor(sheet);
  const player=asPlayer??(label==='boyfriend');
  let o;
  if(img||ani){
    const px=x+(+el.getAttribute('x')||0),py=y+(+el.getAttribute('y')||0),flip=(el.getAttribute('flipX')==='true')!==(player!==(el.getAttribute('isPlayer')==='true'));
    o=img?obj('image',px,py,300,400,{img,atlas:sheet+'.xml',flip}):obj('atlas',px,py,300,400,{ani,flip});
    for(const a of el.querySelectorAll('anim')){
      const idx=a.getAttribute('indices'),c=ani&&clip(ani,a.getAttribute('anim'));
      if(ani&&!c)continue;
      o.anims[a.getAttribute('name')]={prefix:a.getAttribute('anim'),clip:c,fps:+a.getAttribute('fps')||24,loop:a.getAttribute('loop')==='true',ox:+a.getAttribute('x')||0,oy:+a.getAttribute('y')||0,
        indices:idx?idx.split(',').flatMap(p=>{const [from,to]=p.split('..').map(Number);return to===undefined?[from]:Array.from({length:Math.abs(to-from)+1},(_,i)=>from+i*Math.sign(to-from));}):null};
    }
  } else o=obj('rect',x,y+(label==='girlfriend'?0:200),250,label==='girlfriend'?450:400,{label:`${label}: ${id}`,fill:label==='boyfriend'?'#1f7a8c':label==='dad'?'#6b3fa0':'#8c2f4f'});
  if(img)o._s=+el.getAttribute('scale')||1;
  /* Codename getCameraPosition() uses these offsets from the character .xml */
  o.camX=el?(+el.getAttribute('camx')||0):0;
  o.camY=el?(+el.getAttribute('camy')||0):0;
  const set=key=>{const a=o.anims[key];if(!a)return false;o.anim=key;o.time=0;o.offX=a.ox;o.offY=a.oy;return true;};
  o.playAnim=key=>{if(!set(key))log(o.kind==='rect'?`${label} plays ${key}`:`${label} has no animation "${key}"`);o.hold=key==='idle'?0:.6;};
  o.dance=beat=>{if(o.hold>0)return;set('idle')||set(beat%2?'danceRight':'danceLeft');};
  o.dance(0);
  if(o.ani){const a=o.anims[o.anim]||Object.values(o.anims)[0];o.box=a?bounds(o.ani,a.clip.tline,a.clip.from+(a.indices?.[0]??0)):{x:0,y:0,w:300,h:400};o._w=o.box.w;o._h=o.box.h;o.x+=o.box.x;o.y+=o.box.y; /* atlas art is placed from its own origin */}
  return o;
}
function setupSong(layer,state){
  const cast=state.cast||{},doc=textOf(`data/stages/${state.stage||'stage'}.xml`),root=doc?.querySelector('stage');
  let folder=root?.getAttribute('folder')||'';if(folder&&!folder.endsWith('/'))folder+='/';
  if(!root)folder='stages/default/';
  const spots={girlfriend:[400,130],dad:[100,100],boyfriend:[770,100]};
  const back=[],front=[];let list=back;
  for(const e of root?[...root.querySelectorAll(':scope>*:not(high-memory):not(low-memory),:scope>high-memory>*')]:[]){
    const tag={girlfriend:'girlfriend',gf:'girlfriend',dad:'dad',opponent:'dad',boyfriend:'boyfriend',bf:'boyfriend',player:'boyfriend'}[e.tagName];
    if(tag){list=front;spots[tag]=[e.hasAttribute('x')?+e.getAttribute('x'):spots[tag][0],e.hasAttribute('y')?+e.getAttribute('y'):spots[tag][1]];continue;}
    if(!['sprite','spr','sparrow','box','solid'].includes(e.tagName))continue;
    e.folder=folder;const o=stageSprite(e.tagName,e);
    if(o)list.push(o);
  }
  if(!root&&state.stage)log(`Stage "${state.stage}" is not loaded.`);
  const gf=character(cast.gf||'gf',...spots.girlfriend,'girlfriend',false),dad=character(cast.dad||'dad',...spots.dad,'dad',false),boyfriend=character(cast.bf||'bf',...spots.boyfriend,'boyfriend',true);
  const zoom=(+root?.getAttribute('zoom')||0.9)*0.83;
  layer.game={health:1,defaultCamZoom:zoom,scrollSpeed:2,songScore:0,misses:0,combo:0};
  layer.spots=spots;layer.ui={health:true,score:true,cpu:true,player:true,hud:true};
  layer.engine={gf,dad,boyfriend,camHUD:{alpha:1,x:0,y:0,angle:0},camGame:{alpha:1,x:0,y:0,angle:0}};
  layer.arrows={cpu:[0,1,2,3].map(i=>arrow(90+i*112,i)),player:[0,1,2,3].map(i=>arrow(730+i*112,i))};
  layer.objs=[...back,gf,dad,boyfriend,...front];
  layer.turn=-1;Object.assign(layer.R.home,{x:690,y:470});Object.assign(layer.R.camera,{x:690,y:470,zoom});
}
