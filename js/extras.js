"use strict";
/* ---------- extensions: block groups you add only when you want them ---------- */
cat('Touch','#e0679a');
def('Touch','to_tap','when the screen is tapped',[],'hat',(f,l,g)=>{g.mouse=true;return ['update',l==='hx'?'FlxG.mouse.justPressed':'R.mouse.just'];});
def('Touch','to_swipe','when swiped %D',[D('D',['left','right','up','down'])],'hat',(f,l,g)=>{
  g.mouse=true;
  if(l==='js')return ['update',`R.mouse.swipe === ${q(f.D)}`];
  g.helpers.set('swiped',{vars:['swipeX = 0','swipeY = 0'],code:`function swiped(way) {
\tif (FlxG.mouse.justPressed) {
\t\tswipeX = FlxG.mouse.x;
\t\tswipeY = FlxG.mouse.y;
\t}
\tif (!FlxG.mouse.justReleased) return false;
\tvar dx = FlxG.mouse.x - swipeX;
\tvar dy = FlxG.mouse.y - swipeY;
\tif (Math.abs(dx) < 80 && Math.abs(dy) < 80) return false;
\tif (Math.abs(dx) > Math.abs(dy)) return way == (dx > 0 ? "right" : "left");
\treturn way == (dy > 0 ? "down" : "up");
}`});
  return ['update',`swiped(${q(f.D)})`];
});
def('Sensing','sn_touch','sprite %S is touching %T ?',[T('S','boyfriend'),T('T','box')],'value',(f,l,g)=>{
  const a=g.spr(f.S),b=g.spr(f.T);
  return `(${a}.x < ${b}.x + ${b}.width && ${a}.x + ${a}.width > ${b}.x && ${a}.y < ${b}.y + ${b}.height && ${a}.y + ${a}.height > ${b}.y)`;});
def('Motion','mo_inside','keep %S inside the screen (use in every frame)',[T('S','box')],'st',(f,l,g)=>{
  const s=g.spr(f.S),R=l==='hx'?'FlxG':'R';
  return `${s}.x = Math.max(0, Math.min(${s}.x, ${R}.width - ${s}.width));\n${s}.y = Math.max(0, Math.min(${s}.y, ${R}.height - ${s}.height));`;});
def('Chance','op_word','random one of %W (split by commas)',[T('W','red,green,blue')],'value',(f,l)=>{
  const list=`${q(f.W)}.split(",")`;
  return l==='hx'?`FlxG.random.getObject(${list})`:`((a) => a[Math.floor(Math.random() * a.length)])(${list})`;});
toolbox.contents.find(c=>c.name==='Operators').contents.push({kind:'block',type:'op_word'});
def('Control','ct_until','wait until %C then %DO',[V('C',undefined,'Boolean'),S('DO')],'st',(f,l,g)=>{
  const test=f.C==='0'?'false':f.C;
  if(l==='js')return `{\nlet waited = false;\nR.timer(0.05, function() {\nif (!waited && (${test})) {\nwaited = true;\n${f.DO}}\n}, 0);\n}`;
  g.helpers.set('waitUntil',{vars:[],code:`function waitUntil(test, done) {
\tnew FlxTimer().start(0.05, function(tmr) {
\t\tif (test()) {
\t\t\ttmr.cancel();
\t\t\tdone();
\t\t}
\t}, 0);
}`});
  return `waitUntil(function() {\n\treturn ${test};\n}, function() {\n${f.DO}});`;});
/* the categories were copied into the toolbox before these blocks existed */
for(const name of ['Control','Sensing','Motion']){
  const c=toolbox.contents.find(x=>x.name===name);
  for(const item of CATS[name].items)if(!c.contents.some(x=>x.type===item.type))c.contents.push(item);
}
toolbox.contents.splice(toolbox.contents.findIndex(c=>c.name==='Advanced'),0,{kind:'category',name:'Touch',colour:CATS.Touch.c,contents:CATS.Touch.items});

const EXTENSIONS=[
  ['foxlite','FoxLite (3D)','3D scenes, models, lights and cameras. Needs Codename Engine 1.1.0.',/^(fl|fox)_/,['FoxLite (3D)','FoxLite Legacy']],
  ['video','Video','Play video files from your mod.',/^vd_/,['Video']],
  ['shaders','Shaders','Blocks that turn your shaders on, change them and bop them.',/^sh_/,['Shaders']],
  ['lists','Lists','Keep several things in order, for menus and inventories.',/^ls_/,['Lists']],
  ['touch','Touch and phone','Tap and swipe events for phone and tablet players.',/^to_/,['Touch']],
  ['code','Code (HScript)','Blocks that hold lines of code. Converted scripts use them.',/^hx_/,['Code']]
];
const usesBlocks=(state,re)=>new RegExp('"type":"'+re.source.slice(1)).test(JSON.stringify(state.blocks||{}));
const hasExt=([id,,,re])=>!!project?.ext?.includes(id)||!!project?.states.some(s=>usesBlocks(s,re));
function shownToolbox(){
  const hidden=new Set(EXTENSIONS.filter(x=>!hasExt(x)).flatMap(x=>x[4]));
  return {kind:'categoryToolbox',contents:toolbox.contents.filter(c=>!hidden.has(c.name))};
}
function openExtensions(){
  snapshot();const box=$('extList');box.innerHTML='';
  for(const x of EXTENSIONS){
    const [id,name,about,re]=x,used=project.states.some(s=>usesBlocks(s,re));
    const label=document.createElement('label'),tick=document.createElement('input'),text=document.createElement('span'),b=document.createElement('b'),small=document.createElement('small');
    tick.type='checkbox';tick.checked=hasExt(x);tick.disabled=used;
    b.textContent=name;small.textContent=about+(used?' (in use, so it stays on)':'');text.append(b,small);label.append(tick,text);box.append(label);
    tick.onchange=()=>{project.ext=(project.ext||[]).filter(e=>e!==id);if(tick.checked)project.ext.push(id);syncEngine();store();};
  }
  $('extDlg').showModal();
}
$('bExt').onclick=openExtensions;
$('extClose').onclick=()=>$('extDlg').close();

/* ---------- copy blocks between scripts ---------- */
const PACK='blockname:backpack';
const TOOLS={};
TOOLS.copy=()=>{
  const b=picked&&ws.getBlockById(picked);
  if(!b){toast('Tap a block first. It is copied together with everything under it.');return;}
  try{localStorage.setItem(PACK,JSON.stringify(Blockly.serialization.blocks.save(b,{addCoordinates:false,addNextBlocks:true})));toast('Copied. Open another state or project and press Paste.');}
  catch(e){toast('Could not copy: the browser is out of space.');}
};
TOOLS.paste=()=>{
  let json;try{json=JSON.parse(localStorage.getItem(PACK));}catch(e){}
  if(!json){toast('Nothing copied yet.');return;}
  const v=ws.getMetricsManager().getViewMetrics(true);
  try{
    const b=Blockly.serialization.blocks.append({...json,x:v.left+v.width*.25,y:v.top+v.height*.25},ws,{recordUndo:true});
    snapshot();syncEngine();refresh();b.select();picked=b.id;
  }catch(e){toast('Those blocks could not be pasted here.');}
};
TOOLS.tidy=()=>{ws.cleanUp();snapshot();refresh();};

/* ---------- rename a sprite everywhere in this script ---------- */
const spriteFields=b=>(DEFS[b.type]?.args||[]).filter(a=>a.t==='field_input'&&(a.n==='S'||(b.type==='sn_touch'&&a.n==='T'))).map(a=>a.n);
TOOLS.rename=()=>{
  const at=picked&&ws.getBlockById(picked),first=at&&spriteFields(at)[0];
  const from=prompt('Rename which sprite?',first?at.getFieldValue(first):'');if(!from)return;
  const to=(prompt(`New name for “${from}”:`,from)||'').trim();if(!to||to===from)return;
  let n=0;Blockly.Events.setGroup(true);
  for(const b of ws.getAllBlocks(false))for(const f of spriteFields(b))if(b.getFieldValue(f)===from){b.setFieldValue(to,f);n++;}
  Blockly.Events.setGroup(false);snapshot();refresh();
  toast(n?`Renamed in ${n} block${n===1?'':'s'}.`:`No block here uses a sprite called “${from}”.`);
};

$('more').onchange=e=>{const run=TOOLS[e.target.value];e.target.value='';run?.();};

/* ---------- mod information ---------- */
const validInfo=i=>({desc:String(i?.desc||'').slice(0,300),version:String(i?.version||'').slice(0,20),author:String(i?.author||'').slice(0,60)});
$('bInfo').onclick=()=>{const i=validInfo(project.info);$('infoDesc').value=i.desc;$('infoVer').value=i.version;$('infoAuthor').value=i.author;$('infoDlg').showModal();};
$('infoSave').onclick=()=>{project.info=validInfo({desc:$('infoDesc').value,version:$('infoVer').value,author:$('infoAuthor').value});store();$('infoDlg').close();toast('Saved. It goes into your mod when you download it.');};
$('infoClose').onclick=()=>$('infoDlg').close();
