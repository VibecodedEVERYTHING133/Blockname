"use strict";
/* ---------- assets (kept in IndexedDB) ---------- */
const ownText=new Map();
const parseJson=t=>{try{return JSON.parse(t.replace(/^\uFEFF/,''));}catch(e){return null;}};
const textOf=p=>projectStage(p)||projectChar(p)||ownText.get(p)||gameText.get(p);
const assets=new Map(),media=new Map(),game=new Map(),gameMedia=new Map(),gameText=new Map();
/* your own files win over the game's; game images are only decoded when used */
function find(path){
  if(media.has(path))return media.get(path);
  if(!game.has(path))return;
  if(!gameMedia.has(path)){
    const url=URL.createObjectURL(game.get(path));
    if(path.endsWith('.png')){const img=new Image();img.src=url;gameMedia.set(path,img);}else gameMedia.set(path,url);
  }
  return gameMedia.get(path);
}
const frames=x=>[...x.querySelectorAll('SubTexture')].map(e=>{const a=n=>+e.getAttribute(n)||0;return {name:e.getAttribute('name')||'',x:a('x'),y:a('y'),w:a('width'),h:a('height'),fx:a('frameX'),fy:a('frameY'),fw:a('frameWidth'),fh:a('frameHeight')};});
const parseXml=t=>new DOMParser().parseFromString(t.replace(/^\uFEFF/,''),'text/xml');
const WANTED=/^(songs\/[^/]+\/(song\/(Inst|Voices)\.ogg|meta\.json|charts\/[^/]+\.json)|images\/(?!editors\/).+\.(png|xml|json)|sounds\/(?!editors\/).+\.ogg|music\/.+\.ogg|data\/(characters|stages)\/[^/]+\.(xml|hx)|videos\/.+\.(mp4|webm|mkv|mov))$/;
/* "Codename Engine/assets/images/x.png" or "images/x.png" both become "images/x.png" */
const gamePath=p=>{const m=/(?:^|\/)((?:images|sounds|music|data|songs|videos)\/.*)$/.exec(p.replace(/\\/g,'/'));return m&&WANTED.test(m[1])&&!/(^|\/)mods\//.test(p)?m[1]:null;};
async function addGame(path,blob){
  game.set(path,blob);gameMedia.delete(path);
  if(path.endsWith('.hx'))gameText.set(path,await blob.text());
  else if(path.endsWith('.xml')){const x=parseXml(await blob.text());gameText.set(path,x);if(path.startsWith('images/'))gameMedia.set(path,frames(x));}
  else if(path.startsWith('images/')&&path.endsWith('.json'))gameText.set(path,parseJson(await blob.text()));
}
function gameInfo(){
  const n=k=>[...game.keys()].filter(p=>p.startsWith(k)).length;
  gameGrid();
  $('gInfo').textContent=game.size?`Loaded ${game.size} game files, including ${n('data/characters/')} characters and ${n('data/stages/')} stages.`:'No game assets loaded.';
}
async function importGame(list){
  $('gInfo').textContent='Loading…';let found=0;
  try{
    for(const [name,get] of list){
      const path=gamePath(name);if(!path)continue;
      const blob=await get();found++;await addGame(path,blob);tx()?.put(blob,'game:'+path);
    }
    gameInfo();atlases.clear();refreshPickers();songChanged();toast(found?`Added ${found} game files. Run the preview to see them.`:'No game files found there. Pick the Codename Engine folder or its assets folder.');
  }catch(e){gameInfo();toast('Could not load those files: '+e.message);}
}
$('gDir').onchange=e=>{importGame([...e.target.files].map(f=>[f.webkitRelativePath||f.name,async()=>f]));e.target.value='';};
$('gZip').onchange=async e=>{
  const f=e.target.files[0];e.target.value='';if(!f)return;
  try{const z=await JSZip.loadAsync(f);importGame(Object.values(z.files).filter(x=>!x.dir).map(x=>[x.name,()=>x.async('blob')]));}
  catch(err){toast('That .zip could not be opened.');}
};
$('gClear').onclick=()=>{atlases.clear();for(const p of game.keys())tx()?.delete('game:'+p);game.clear();gameMedia.clear();gameText.clear();gameInfo();};
let db=null;
function idb(){return new Promise(res=>{try{const r=indexedDB.open('stateblocks',1);r.onupgradeneeded=()=>r.result.createObjectStore('a');r.onsuccess=()=>res(r.result);r.onerror=()=>res(null);}catch(e){res(null);}});}
const tx=()=>db&&db.transaction('a','readwrite').objectStore('a');
function register(path,blob){
  assets.set(path,blob);
  const url=URL.createObjectURL(blob);
  if(path.endsWith('.png')){const img=new Image();img.src=url;media.set(path,img);}
  else if(/\.(ogg|mp4|webm|mkv|mov)$/.test(path))media.set(path,url);
  else if(path.endsWith('.json')&&path.startsWith('images/'))blob.text().then(t=>ownText.set(path,parseJson(t)));
  else if(path.endsWith('.hx'))blob.text().then(t=>ownText.set(path,t));
  else if(path.startsWith('data/'))blob.text().then(t=>{ownText.set(path,parseXml(t));pickersSoon();});
  else if(path.endsWith('.xml'))blob.text().then(t=>{
    const x=new DOMParser().parseFromString(t,'text/xml');
    media.set(path,[...x.querySelectorAll('SubTexture')].map(e=>{const a=n=>+e.getAttribute(n)||0;return {name:e.getAttribute('name')||'',x:a('x'),y:a('y'),w:a('width'),h:a('height'),fx:a('frameX'),fy:a('frameY'),fw:a('frameWidth'),fh:a('frameHeight')};}));
  });
}
const urls=new Map(); /* one object URL per file, for the pictures in the Assets tab */
function urlOf(map,path){const key=(map===game?'game:':'')+path,blob=map.get(path);let u=urls.get(key);if(!u||u.blob!==blob){if(u)URL.revokeObjectURL(u.url);urls.set(key,u={blob,url:URL.createObjectURL(blob)});}return u.url;}
/* what you type into a block: no folder for the kind, no ending */
const blockName=p=>p.replace(/^(images|sounds|music|videos|data\/characters|data\/stages)\//,'').replace(/\.\w+$/,'');
async function copyName(n){try{await navigator.clipboard.writeText(n);toast(`Copied “${n}”. Paste it into a block.`);}catch(e){toast(`The name is “${n}”.`);}}
let heard=null;
function hear(url){const same=heard&&heard.url===url&&!heard.a.paused;if(heard)heard.a.pause();heard=null;if(same)return;const a=new Audio(url);a.muted=$('mute').checked;a.play().catch(()=>toast('This browser could not play that file.'));heard={url,a};}
function thumb(path){
  let el;
  if(path.endsWith('.png')){el=document.createElement('img');el.src=urlOf(assets,path);el.alt='';}
  else if(/\.(mp4|webm|mkv|mov)$/.test(path)){
    el=document.createElement('video');el.src=urlOf(assets,path)+'#t=0.1';el.muted=true;el.preload='metadata';el.title='Click to play or pause';el.playsInline=true;
    el.onclick=()=>{if(el.paused){el.muted=$('mute').checked;el.play().catch(()=>toast('This browser cannot play that video. Try .mp4.'));}else el.pause();};
  }else if(path.endsWith('.ogg')){el=document.createElement('button');el.textContent='▶';el.title='Listen';el.onclick=()=>hear(urlOf(assets,path));}
  else{el=document.createElement('span');el.textContent=path.split('.').pop();}
  el.classList.add('thumb');return el;
}
const TEXT_FILE=/\.(hx|hxs|hscript|xml|json|ini|txt|frag|vert|yaml|yml|toml|md|csv)$/i;
function removeAsset(path){
  const u=urls.get(path);if(u){URL.revokeObjectURL(u.url);urls.delete(path);}
  assets.delete(path);media.delete(path);ownText.delete(path);tx()?.delete(path);
}
function listAssets(){
  const ul=$('aList');ul.innerHTML='';
  if(!assets.size){ul.innerHTML='<li>No files added yet. Built-in game files work without adding them.</li>';return;}
  for(const path of [...assets.keys()].sort()){
    const row=document.createElement('li'),span=document.createElement('span'),copy=document.createElement('button'),btn=document.createElement('button');
    span.textContent=path;span.className='name';copy.textContent='Copy name';copy.onclick=()=>copyName(blockName(path));btn.textContent='Remove';
    btn.onclick=()=>{removeAsset(path);atlases.clear();listAssets();refreshPickers();};
    row.append(thumb(path),span,copy,btn);
    if(TEXT_FILE.test(path)){const edit=document.createElement('button');edit.textContent='Edit';edit.onclick=()=>editFile(path);row.insertBefore(edit,copy);}
    if(/\.hx$/i.test(path)){const hx=document.createElement('button');hx.textContent='To blocks';hx.onclick=()=>hxFromAsset(path);row.insertBefore(hx,copy);}
    if(/^models\/.*\.(obj|gltf|glb)$/i.test(path)){const use=document.createElement('button');use.textContent='Use in 3D';use.onclick=()=>fox3dUse(path);row.insertBefore(use,copy);}ul.append(row);
  }
}
let shown=40;
function gameGrid(){
  const all=[...game.keys()].filter(p=>p.startsWith('images/')&&p.endsWith('.png'));
  $('gBrowse').hidden=!all.length;
  const find=$('gFind').value.trim().toLowerCase(),list=all.filter(p=>p.toLowerCase().includes(find)).sort();
  $('gGrid').innerHTML='';
  for(const path of list.slice(0,shown)){
    const b=document.createElement('button'),img=document.createElement('img'),name=document.createElement('span');
    img.loading='lazy';img.alt='';img.src=urlOf(game,path);name.textContent=blockName(path);b.title=path;b.onclick=()=>copyName(blockName(path));
    b.append(img,name);$('gGrid').append(b);
  }
  if(!list.length)$('gGrid').textContent='Nothing matches.';
  $('gMore').hidden=list.length<=shown;
}
$('gFind').oninput=()=>{shown=40;gameGrid();};
$('gMore').onclick=()=>{shown+=40;gameGrid();};
$('aFile').onchange=async e=>{
  const sub=$('aSub').value.split('/').map(p=>p.replace(/[^A-Za-z0-9 _-]/g,'')).filter(Boolean).join('/');
  for(const f of e.target.files){
    const name=f.name.replace(/[^A-Za-z0-9 ._-]/g,'_').replace(/\.(\w+)$/,(m,x)=>'.'+x.toLowerCase());
    const path=[$('aKind').value,sub,name].filter(Boolean).join('/');
    register(path,f);tx()?.put(f,path);
  }
  const models=[...e.target.files].map(f=>[$('aKind').value,sub,f.name.replace(/[^A-Za-z0-9 ._-]/g,'_').replace(/\.(\w+)$/,(m,x)=>'.'+x.toLowerCase())].filter(Boolean).join('/')).filter(p=>/\.(gltf|glb)$/.test(p));
  e.target.value='';listAssets();refreshPickers();
  for(const p of models)fox3dReport(p).then(r=>{if(r.problems.length)alert(p+' may not work in the game:\n\n'+r.problems.join('\n'));});
};
