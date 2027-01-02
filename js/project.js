"use strict";
const engineVer=()=>['1.1.0','vslice'].includes(project?.engine)?project.engine:'1.0.1';
function syncEngine(){
  $('engVer').value=engineVer();
  const c=toolbox.contents.find(x=>x.name==='FoxLite (3D)');
  c.contents=engineVer()==='1.1.0'?CATS.FoxLite.items
    :[{kind:'label',text:'3D only works in Codename 1.1.0.'},{kind:'button',text:'Switch engine to 1.1.0',callbackKey:'use110'},...CATS.FoxLite.items];
  ws.updateToolbox(shownToolbox());
}
function setEngine(v){
  if(!project)return;project.engine=v;syncEngine();store();refresh();
  toast(v==='vslice'?'V-Slice (the base game). Download mod now makes a V-Slice mod.':v==='1.1.0'?'Engine 1.1.0 (pre-release). 3D blocks are now included.':'Engine 1.0.1. 3D blocks are left out of the code.');
}
/* ---------- workspace ---------- */
const bl=(type,extra)=>({kind:'block',type,...extra});
const num=n=>({shadow:{type:'math_number',fields:{NUM:n}}});
const custom=(name,c,extra=[])=>({kind:'category',name,colour:c,contents:[...CATS[name].items,...extra]});
const toolbox={kind:'categoryToolbox',contents:[
  custom('Events',CATS.Events.c),
  custom('Control',CATS.Control.c,[bl('controls_if'),bl('controls_if',{extraState:{hasElse:true}}),bl('controls_repeat_ext',{inputs:{TIMES:num(5)}})]),
  custom('Sprites',CATS.Sprites.c),custom('Motion',CATS.Motion.c),custom('Camera',CATS.Camera.c),{...custom('PlayState',CATS.PlayState.c),name:'Play State'},custom('Text',CATS.Text.c),custom('Shaders',CATS.Shaders.c),custom('Effects',CATS.Effects.c),custom('Sound',CATS.Sound.c),custom('Video',CATS.Video.c),
  custom('Game',CATS.Game.c),custom('Sensing',CATS.Sensing.c),
  {kind:'category',name:'Operators',colour:'#3d9a3d',contents:[bl('math_number'),bl('math_arithmetic',{inputs:{A:num(1),B:num(1)}}),bl('math_random_int',{inputs:{FROM:num(1),TO:num(10)}}),bl('math_modulo'),bl('math_round'),bl('logic_compare'),bl('logic_operation'),bl('logic_negate'),bl('logic_boolean'),...CATS.Chance.items,bl('text'),bl('text_join')]},
  {kind:'category',name:'Variables',colour:'#e06a2c',custom:'VARIABLE'},
  custom('Lists',CATS.Lists.c),
  {kind:'category',name:'My Blocks',colour:'#e0506e',custom:'PROCEDURE'},
  custom('Advanced',CATS.Advanced.c),
  {kind:'category',name:'Code',colour:'#3b6ea5',contents:[]},
  {...custom('FoxLite',CATS.FoxLite.c),name:'FoxLite (3D)'}
]};
const theme=Blockly.Theme.defineTheme('fnf',{name:'fnf',base:Blockly.Themes.Zelos,componentStyles:{workspaceBackgroundColour:'#191433',toolboxBackgroundColour:'#1e1940',toolboxForegroundColour:'#f3f0ff',flyoutBackgroundColour:'#252050',flyoutOpacity:.97,scrollbarColour:'#5b52a0'}});
const ws=Blockly.inject('blockly',{media:'https://unpkg.com/blockly@13.5.1/media/',toolbox,theme,renderer:'zelos',grid:{spacing:28,length:2,colour:'#342d66'},zoom:{controls:true,wheel:true,startScale:.65},trashcan:true,move:{scrollbars:true,drag:true,wheel:false}});

/* ---------- project ---------- */
const OVERRIDES=['MainMenuState','TitleState','FreeplayState','StoryMenuState','PauseSubState','OptionsMenu','GameOverSubstate'];
$('stOver').innerHTML=OVERRIDES.map(o=>`<option>${o}</option>`).join('');
const clean=s=>String(s||'').replace(/[^A-Za-z0-9_]/g,'').slice(0,40)||'MyState';
let project,cur=0,loading=false;
const assetName=v=>String(v||'').replace(/[^A-Za-z0-9 _\-\/]/g,'').replace(/\.\./g,'').slice(0,80);
const fileName=s=>s.type==='file'?s.path.replace(/\.hx$/i,''):s.type==='override'?s.over:s.name;
const cleanSong=v=>String(v||'').toLowerCase().replace(/[^a-z0-9 _-]/g,'').trim().slice(0,60);
const modPath=s=>s.type==='file'?s.path:s.type!=='song'?`data/states/${fileName(s)}.hx`:s.song?`songs/${s.song}/scripts/${s.name}.hx`:`songs/${s.name}.hx`;
const blank=name=>({name,type:'state',over:'MainMenuState',redirect:'',song:'',blocks:{}});

function hat(type,y,x,list,fields){
  let first=null,prev=null;
  for(const b of list){if(!first)first=b;else prev.next={block:b};prev=b;}
  return {type,x,y,fields,inputs:first?{DO:{block:first}}:{}};
}
const txt=s=>({shadow:{type:'text',fields:{TEXT:s}}});
function example(){
  const b=(type,fields={},inputs={})=>({type,fields,inputs});
  const state={blocks:{languageVersion:0,blocks:[
    hat('ev_create',20,20,[
      b('sd_menumusic'),
      b('sp_rect',{S:'bg',COL:'#2b1d5c'},{W:num(1280),H:num(720),X:num(0),Y:num(0)}),
      b('tx_alpha',{S:'title',F:'bold'},{TXT:txt('MY MENU'),X:num(380),Y:num(70)}),
      b('sp_rect',{S:'cursor',COL:'#ff4fa3'},{W:num(520),H:num(80),X:num(380),Y:num(285)}),
      b('tx_new',{S:'play'},{TXT:txt('PLAY BOPEEBO'),SZ:num(48),X:num(420),Y:num(295)}),
      b('tx_new',{S:'leave'},{TXT:txt('MAIN MENU'),SZ:num(48),X:num(420),Y:num(415)}),
    ]),
    hat('ev_control',20,860,[b('sd_menu',{N:'scroll'}),b('fx_tween',{S:'cursor',P:'y',E:'expoOut'},{V:num(285),SEC:num(.25)})],{C:'UP_P'}),
    hat('ev_control',220,860,[b('sd_menu',{N:'scroll'}),b('fx_tween',{S:'cursor',P:'y',E:'expoOut'},{V:num(405),SEC:num(.25)})],{C:'DOWN_P'}),
    hat('ev_control',420,860,[
      b('sd_menu',{N:'confirm'}),
      {type:'controls_if',extraState:{hasElse:true},inputs:{
        IF0:{block:{type:'logic_compare',fields:{OP:'LT'},inputs:{A:{block:b('sp_get',{P:'y',S:'cursor'})},B:{block:{type:'math_number',fields:{NUM:345}}}}}},
        DO0:{block:b('gm_song',{N:'bopeebo',D:'normal'})},
        ELSE:{block:b('gm_screen',{S:'MainMenuState'})}}}
    ],{C:'ACCEPT'}),
    hat('ev_nbeat',640,20,[b('fx_bump',{},{V:num(.03)})],{N:1}),
    hat('ev_update',640,420,[b('fx_zoomback')]),
  ]}};
  return {mod:'Example Menu',states:[{...blank('MyMenu'),blocks:state}]};
}
function clickerExample(){
  const b=(type,fields={},inputs={})=>({type,fields,inputs});
  const score={type:'variables_get',fields:{VAR:{id:'score'}}};
  return {mod:'Example Clicker',states:[{...blank('Clicker'),blocks:{variables:[{name:'score',id:'score'}],blocks:{languageVersion:0,blocks:[
    hat('ev_create',20,20,[
      b('sp_rect',{S:'button',COL:'#ff4fa3'},{W:num(400),H:num(200),X:num(440),Y:num(300)}),
      b('tx_new',{S:'label'},{TXT:txt('Click the pink box!'),SZ:num(48),X:num(410),Y:num(150)}),
    ]),
    hat('ev_click',260,20,[
      {type:'math_change',fields:{VAR:{id:'score'}},inputs:{DELTA:num(1)}},
      b('tx_set',{S:'label'},{TXT:{block:{type:'text_join',extraState:{itemCount:2},inputs:{ADD0:{block:{type:'text',fields:{TEXT:'Score: '}}},ADD1:{block:score}}}}}),
      b('sd_menu',{N:'scroll'}),
    ],{S:'button'}),
  ]}}}]};
}
function popupExample(){
  const b=(type,fields={},inputs={})=>({type,fields,inputs});
  const screen=list=>({blocks:{languageVersion:0,blocks:list}});
  return {mod:'Example Popup',states:[
    {...blank('Home'),blocks:screen([
      hat('ev_create',20,20,[b('tx_new',{S:'help'},{TXT:txt('Press Enter to open the popup'),SZ:num(48),X:num(250),Y:num(80)})]),
      hat('ev_control',200,20,[b('gm_open',{N:'PopUp'})],{C:'ACCEPT'}),
    ])},
    {...blank('PopUp'),type:'substate',blocks:screen([
      hat('ev_create',20,20,[
        b('sp_rect',{S:'panel',COL:'#7a5cff'},{W:num(700),H:num(300),X:num(290),Y:num(220)}),
        b('tx_new',{S:'msg'},{TXT:txt('Hi! Press Esc to close.'),SZ:num(40),X:num(400),Y:num(345)}),
      ]),
      hat('ev_control',260,20,[b('gm_close')],{C:'BACK'}),
    ])},
  ]};
}

let trying=false;
function songExample(){
  const b=(type,fields={},inputs={})=>({type,fields,inputs});
  return {mod:'Example Gameplay',song:{name:'',bpm:120},states:[{...blank('MyEffects'),type:'song',blocks:{blocks:{languageVersion:0,blocks:[
    hat('ev_create',20,20,[
      b('sp_rect',{S:'light',COL:'#ff4fa3'},{W:num(220),H:num(60),X:num(30),Y:num(620)}),
      b('ps_hud',{S:'light'}),
      b('mv_float',{S:'light'},{V:num(25),SEC:num(1)}),
    ]),
    hat('ps_hit',240,20,[b('mv_pop',{S:'boyfriend'},{V:num(.08)})],{D:'-1'}),
    hat('ps_hit',360,20,[b('ps_anim',{W:'boyfriend',A:'hey'}),b('ps_strumspin',{W:'player'},{SEC:num(.5)})],{D:'2'}),
    hat('ps_miss',520,20,[b('mo_shake',{S:'camHUD'},{V:num(8),SEC:num(.2)})],{D:'-1'}),
    hat('ev_atbeat',760,20,[b('fx_flash',{COL:'#ffffff'},{SEC:num(.4)})],{N:8}),
    hat('ev_between',860,20,[b('fx_bump',{},{V:num(.02)})],{A:64,B:79}),
    hat('ev_nbeat',640,20,[b('fx_bump',{},{V:num(.04)}),b('mo_spin',{S:'light'},{A:num(360),SEC:num(.5)})],{N:4}),
  ]}}}]};
}
function cameraExample(){
  const b=(type,fields={},inputs={})=>({type,fields,inputs});
  const at=(step,y,list)=>hat('ev_atstep',y,20,list,{N:step});
  return {mod:'Example Camera',song:{name:'',bpm:120},states:[{...blank('CameraMoves'),type:'song',blocks:{blocks:{languageVersion:0,blocks:[
    at(16,20,[b('cam_glidewho',{W:'dad',E:'quadOut'},{SEC:num(.8)}),b('cam_zoom',{E:'quadOut'},{V:num(1.1),SEC:num(.8)})]),
    at(32,180,[b('cam_glidewho',{W:'boyfriend',E:'quadOut'},{SEC:num(.8)}),b('cam_rotate',{E:'quadOut'},{V:num(6),SEC:num(.8)})]),
    at(48,340,[b('cam_rotate',{E:'quadOut'},{V:num(0),SEC:num(.5)}),b('cam_zoom',{E:'quadOut'},{V:num(.75),SEC:num(.5)}),b('cam_release')]),
    hat('ps_hit',500,20,[b('cam_lean',{},{V:num(30)})],{D:'-1'}),
  ]}}}]};
}
function store(){if(trying)return;try{localStorage.setItem('stateblocks',JSON.stringify(project));}catch(e){}if(Date.now()-lastBackup>180000)backup(project);}
/* the last few versions, so a mistake can be undone even after closing the page */
const BACKUPS='stateblocks:backups';
let lastBackup=0;
function backups(){try{const l=JSON.parse(localStorage.getItem(BACKUPS));return Array.isArray(l)?l:[];}catch(e){return [];}}
function backup(p){
  if(!hasWork(p))return;
  const json=JSON.stringify(p),list=backups();lastBackup=Date.now();
  if(list[0]?.json===json)return;
  list.unshift({t:lastBackup,mod:p.mod,json});list.length=Math.min(list.length,8);
  while(list.length){try{localStorage.setItem(BACKUPS,JSON.stringify(list));return;}catch(e){list.pop();}}
}
function restore(entry){
  let p;try{p=valid(JSON.parse(entry.json));}catch(e){alert('That version could not be read.');return;}
  if(!confirm('Go back to this version? Your current one is kept in the list.'))return;
  const now=saved();if(now)backup(now);
  use(p,false);store();toast('Restored.');
}
function listBackups(){
  const list=backups(),box=$('hBack');box.innerHTML='';$('hBackBox').hidden=!list.length;
  for(const x of list){
    const b=document.createElement('button'),title=document.createElement('b'),when=document.createElement('small');
    b.className='card';title.textContent=x.mod;when.textContent=new Date(x.t).toLocaleString([],{dateStyle:'medium',timeStyle:'short'});
    b.append(title,when);b.onclick=()=>restore(x);box.append(b);
  }
}
function snapshot(){if(!loading)project.states[cur].blocks=Blockly.serialization.workspaces.save(ws);}
function withState(i,fn){ /* generate code for a state that may not be on screen */
  if(i===cur)return fn(ws);
  const w=new Blockly.Workspace();
  try{Blockly.serialization.workspaces.load(project.states[i].blocks||{},w);return fn(w);}finally{w.dispose();}
}
function show(i){
  cur=i;const s=project.states[i];
  loading=true;Blockly.Events.disable();
  try{Blockly.serialization.workspaces.load(s.blocks||{},ws);}finally{Blockly.Events.enable();loading=false;}
  ws.clearUndo();ws.scroll(0,0);
  $('stateSel').innerHTML='';project.states.forEach((x,n)=>$('stateSel').add(new Option(fileName(x)+'.hx',n,false,n===i)));
  $('modName').value=project.mod;$('stName').value=s.name;$('stType').value=s.type;$('stOver').value=s.over;$('stRedir').value=s.redirect;
  const script=s.type==='file';
  $('stName').parentElement.hidden=s.type==='override'||script;$('stType').parentElement.hidden=script;$('bDup').hidden=script;
  refreshPickers();syncEngine();
  $('songLab').hidden=s.type!=='song';$('stSong').value=s.song||'';
  $('ovLab').hidden=s.type!=='override';$('rdLab').hidden=s.type!=='state';
  refresh();
  openTimeline(s.type==='song'||tlWanted);
}
function refresh(){
  const s=project.states[cur];
  const out=generate(ws,{...s,name:fileName(s)},'hx',true);
  const marked=out.code;out.code=marked.replace(/\x01[^\x02]*\x02|\x03/g,'');
  const names=project.states.map(fileName);
  if(names.filter(n=>n===fileName(s)).length>1)out.warnings.push('Two states have the same file name. Rename one.');
  if(s.type==='song'&&s.stage&&!(s.song&&assets.has(`songs/${s.song}/song/Inst.ogg`)))out.warnings.push('The background choice shows in the preview. In the game it only changes for your own song.');
  showCode(marked);
  $('hint').hidden=s.type==='file'||/\bfunction /.test(out.code);
  if(s.type==='state'&&out.code.includes('function ')&&!ws.getAllBlocks(false).some(b=>/^(gm_screen|gm_state|gm_statedata|gm_song|ad_code)$/.test(b.type)))
    out.warnings.push('Players cannot leave this screen. Pick “Back to main menu” in Ready-made script.');
  $('warn').innerHTML='';out.warnings.forEach(w=>{
    const li=document.createElement('li'),at=out.where.get(w);li.textContent=w;
    if(at){li.className='go';li.title='Show the block';li.onclick=()=>goTo(at);}
    $('warn').append(li);
  });
  $('stateSel').options[cur].text=fileName(s)+'.hx';
  store();
  drawTimeline();
}
/* ---------- code view: colours, and which block made which line ---------- */
let picked=null;
const esc=t=>t.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const colour=line=>line.split(/(\/\/.*|\/\*.*?\*\/|"(?:\\.|[^"\\])*"|\b(?:import|var|function|new|if|else|for|in|return|true|false|null)\b|\b\d+(?:\.\d+)?\b)/).map((t,i)=>
  i%2===0?esc(t):`<span class="${t[0]==='/'?'cc':t[0]==='"'?'cs':/\d/.test(t[0])?'cn':'ck'}">${esc(t)}</span>`).join('');
function showCode(marked){
  const open=[];
  $('code').innerHTML=marked.replace(/\n$/,'').split('\n').map(line=>{
    const here=[...open];let text='';
    for(const part of line.split(/(\x01[^\x02]*\x02|\x03)/)){
      if(part[0]==='\x01'){open.push(part.slice(1,-1));here.push(open[open.length-1]);}
      else if(part==='\x03')open.pop();else text+=part;
    }
    return `<span class="ln" data-ids="${esc(here.join(' ')).replace(/"/g,'&quot;')}">${colour(text)}\n</span>`;
  }).join('');
  light(false);
}
function light(scroll){
  const lines=[...$('code').children];lines.forEach(l=>l.classList.remove('hl'));
  /* a value block has no line of its own: use the block around it */
  for(let b=picked&&ws.getBlockById(picked);b;b=b.getParent()){
    const hit=lines.filter(l=>l.dataset.ids.split(' ').includes(b.id));
    if(!hit.length)continue;
    hit.forEach(l=>l.classList.add('hl'));if(scroll)hit[0].scrollIntoView({block:'nearest'});return;
  }
}
function goTo(id){const b=ws.getBlockById(id);if(!b)return;ws.centerOnBlock(id);b.select();picked=id;light(false);}
$('code').onclick=e=>{if(String(getSelection()))return;const id=e.target.closest('.ln')?.dataset.ids.split(' ').pop();if(id)goTo(id);};
ws.addChangeListener(e=>{if(e.type===Blockly.Events.SELECTED){if(e.newElementId){picked=e.newElementId;light(true);}return;}if(e.isUiEvent||loading)return;changed();});
let changePending=false;
function changed(){if(changePending)return;changePending=true;queueMicrotask(()=>{changePending=false;snapshot();refresh();});}

$('stateSel').onchange=e=>{snapshot();show(+e.target.value);};
$('modName').onchange=e=>{project.mod=e.target.value;store();};
$('stName').onchange=e=>{project.states[cur].name=clean(e.target.value);snapshot();show(cur);};
$('stType').onchange=e=>{const s=project.states[cur];s.type=e.target.value;if(s.type!=='state')s.redirect='';snapshot();show(cur);};
$('stOver').onchange=e=>{project.states[cur].over=e.target.value;snapshot();show(cur);};
$('stSong').onchange=e=>{project.states[cur].song=cleanSong(e.target.value);e.target.value=project.states[cur].song;store();};
$('stRedir').onchange=e=>{project.states.forEach(s=>{if(e.target.value&&s.redirect===e.target.value)s.redirect='';});project.states[cur].redirect=e.target.value;store();};
$('bAdd').onclick=()=>{snapshot();let n=2;while(project.states.some(s=>s.name==='State'+n))n++;project.states.push(blank('State'+n));show(project.states.length-1);};
$('bDup').onclick=()=>{
  snapshot();const c=structuredClone(project.states[cur]);let n=2;
  while(project.states.some(x=>x.name===c.name+n))n++;
  c.name+=n;c.redirect='';
  if(c.type==='override'){c.type='state';toast('Copied as a new state, because a state can only be added to once.');}
  project.states.splice(cur+1,0,c);show(cur+1);
};
$('bDel').onclick=()=>{if(project.states.length<2){alert('A project needs at least one state.');return;}if(!confirm('Delete this state and its blocks?'))return;project.states.splice(cur,1);show(0);};

/* ---------- home, new project, examples ---------- */
function showExample(){
  const b=(type,fields={},inputs={})=>({type,fields,inputs});
  const at=(step,y,list)=>hat('ev_atstep',y,20,list,{N:step});
  const say=(t,sec)=>b('tx_lyric',{},{TXT:txt(t),SEC:num(sec)});
  return {mod:'Example Show',song:{name:'',bpm:120},states:[{...blank('BigMoment'),type:'song',blocks:{blocks:{languageVersion:0,blocks:[
    at(8,20,[say('Ready?',1.5)]),
    at(16,160,[b('fx_bars',{},{V:num(90),SEC:num(.6)}),b('ps_ui',{A:'false',P:'score'}),say('Here we go!',2)]),
    at(48,340,[b('fx_flash',{COL:'#ffffff'},{SEC:num(.4)}),b('ps_swap',{W:'dad',I:'bf'}),say('Surprise!',2)]),
    at(80,540,[b('fx_bars',{},{V:num(0),SEC:num(.6)}),b('ps_ui',{A:'true',P:'score'})]),
  ]}}}]};
}
const EXAMPLES={show:showExample,camera:cameraExample,song:songExample,menu:example,clicker:clickerExample,popup:popupExample};
const starter=()=>({mod:'My Mod',song:{name:'',bpm:120},states:[{...blank('MyMenu'),blocks:{blocks:{languageVersion:0,blocks:[{type:'ev_create',x:40,y:40}]}}}]});
function saved(){try{return valid(JSON.parse(localStorage.getItem('stateblocks')));}catch(e){return null;}}
/* "has work" = anything beyond the empty starter, so we only ask before real loss */
const hasWork=p=>!!p&&(p.shaders?.length||p.chars?.length||p.stages?.length||p.weeks?.length||p.states.length>1||(p.states[0].blocks.blocks?.blocks||[]).some(b=>b.type!=='ev_create'||b.inputs));
const mayReplace=()=>!hasWork(saved())||confirm('This replaces your current project. Press “Save” first if you want to keep a copy. Continue?');
function use(p,isExample){const was=saved();if(was)backup(was);stop();trying=isExample;p.song=p.song||{name:'',bpm:120};tlWanted=false;tl.key='';tl.changes=[];project=p;$('banner').hidden=!isExample;$('home').hidden=true;show(0);}
let toastTimer;
function toast(m){$('toast').textContent=m;$('toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,6000);}
function home(){
  stop();const p=saved();
  $('hContinue').hidden=!p;if(p)$('hName').textContent=p.mod;
  listBackups();
  $('home').hidden=false;$(p?'hContinue':'hNew').focus();
}
$('bHome').onclick=home;
$('hContinue').onclick=()=>use(saved(),false);
$('hNew').onclick=()=>{if(mayReplace())use(starter(),false);};
$('hOpen').onclick=()=>$('fOpen').click();
document.querySelectorAll('[data-ex]').forEach(b=>b.onclick=()=>use(EXAMPLES[b.dataset.ex](),true));
$('bBack').onclick=()=>{const p=saved();if(p)use(p,false);else home();};
$('bKeep').onclick=()=>{if(!mayReplace())return;snapshot();trying=false;$('banner').hidden=true;store();toast('Saved as your project.');};
$('home').addEventListener('keydown',e=>{if(e.key==='Escape'&&saved())use(saved(),false);});
$('bUndo').onclick=()=>ws.undo(false);
$('bRedo').onclick=()=>ws.undo(true);

/* ---------- files ---------- */
function download(name,blob){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);}
const safeMod=()=>project.mod.replace(/[^A-Za-z0-9 _-]/g,'').trim()||'MyMod';
async function saveProject(){
  snapshot();const json=JSON.stringify(project,null,1);
  if(!assets.size){download(safeMod()+'.blockname.json',new Blob([json],{type:'application/json'}));return;}
  const zip=new JSZip();zip.file('project.json',json);
  for(const [path,blob] of assets)zip.file('files/'+path,await blob.arrayBuffer());
  download(safeMod()+'.blockname.zip',await zip.generateAsync({type:'blob'}));toast('Saved your blocks and your files together.');
}
$('bSave').onclick=()=>saveProject().catch(e=>alert(e.message));
const OWN=/^(?!\/)(?!(?:.*\/)?\.\.(?:\/|$))[^\\\0]+$/; /* any path that stays inside the mod */
async function openProject(file){
  if(!/\.zip$/i.test(file.name))return {p:valid(JSON.parse(await file.text())),files:[]};
  const z=await JSZip.loadAsync(file),main=z.file('project.json');
  if(!main)return {mod:true};
  const p=valid(JSON.parse(await main.async('string'))),files=[];
  for(const x of Object.values(z.files)){const path=x.name.replace(/^files\//,'');if(!x.dir&&x.name.startsWith('files/')&&OWN.test(path))files.push([path,await x.async('blob')]);}
  return {p,files};
}
$('bOpen').onclick=()=>$('fOpen').click();
function valid(p){
  if(!p||!Array.isArray(p.states)||!p.states.length)throw new Error('not a Blockname project');
  return {keep:p.keep===true,engine:['1.0.1','1.1.0','vslice'].includes(p.engine)?p.engine:'1.0.1',ext:Array.isArray(p.ext)?p.ext.filter(x=>typeof x==='string').slice(0,20):[],info:validInfo(p.info),shaders:validShaders(p.shaders),stages:validStages(p.stages),chars:validChars(p.chars),weeks:validWeeks(p.weeks),mod:String(p.mod||'My Mod'),song:{name:cleanSong(p.song?.name),bpm:Math.min(400,Math.max(20,+p.song?.bpm||120))},states:p.states.map(s=>({cast:{bf:assetName(s.cast?.bf),dad:assetName(s.cast?.dad),gf:assetName(s.cast?.gf)},stage:assetName(s.stage),bg:assetName(s.bg),name:clean(s.name),song:cleanSong(s.song),type:s.over==='PlayState'&&s.type==='override'?'song':s.type==='file'&&OWN.test(s.path||'')&&/\.hx$/i.test(s.path)?'file':['state','substate','override','song'].includes(s.type)?s.type:'state',over:OVERRIDES.includes(s.over)?s.over:'MainMenuState',redirect:['TitleState','MainMenuState','FreeplayState','StoryMenuState'].includes(s.redirect)?s.redirect:'',blocks:s.blocks||{},...(s.type==='file'?{path:String(s.path),...keptXml(s)}:null)}))};
}
$('fOpen').onchange=async e=>{
  const file=e.target.files[0];e.target.value='';if(!file)return;
  try{
    const {p,files,mod}=await openProject(file);
    if(mod){await convertMod(file);return;}
    if(!mayReplace())return;
    for(const [path,blob] of files){register(path,blob);tx()?.put(blob,path);}
    atlases.clear();listAssets();use(p,false);songChanged();
  }
  catch(err){alert('Could not open that file: '+err.message);}
};
$('bCopy').onclick=async()=>{try{snapshot();const s=project.states[cur];const out=generate(ws,{...s,name:fileName(s)},'hx');await navigator.clipboard.writeText(out.code);$('bCopy').textContent='Copied';}catch(e){$('bCopy').textContent='Select the code to copy';}setTimeout(()=>$('bCopy').textContent='Copy code',1500);};
function downloadStateHx(){
  snapshot();
  const s=project.states[cur];
  const out=generate(ws,{...s,name:fileName(s)},'hx');
  download(fileName(s)+(engineVer()==='vslice'&&s.type!=='file'?'.hxc':'.hx'),new Blob([out.code],{type:'text/plain'}));
}
$('bHx').onclick=downloadStateHx;
$('bStateHx').onclick=downloadStateHx;
$('engVer').onchange=e=>setEngine(e.target.value);
ws.registerButtonCallback('use110',()=>setEngine('1.1.0'));

async function buildZip(){
  snapshot();
  if(engineVer()==='vslice'){
    const made=await buildVslice();
    if(made.notes.length)showNotes('V-Slice mod made. Some things could not be carried over:',made.notes);
    return made.blob;
  }
  const names=project.states.map(fileName);
  if(new Set(names).size!==names.length)throw new Error('Two states have the same file name. Rename one first.');
  const zip=new JSZip(),root=zip.folder(safeMod());
  project.states.forEach((s,i)=>{
    if(project.keep&&!s.blocks?.blocks?.blocks?.length)return; /* the empty state a conversion starts with */
    const out=withState(i,w=>generate(w,{...s,name:fileName(s)},'hx'));if(s.type!=='file'||out.code.trim())root.file(modPath(s),s.type==='file'?outXml(s,out.code):out.code);
    for(const k of out.shaders)root.file(`shaders/blockname_${k}.frag`,fadable(SHADERS[k][1]));
  });
  for(const sh of project.shaders||[])root.file(`shaders/${sh.name}.frag`,fadable(shCode(sh)));
  const one=v=>v.replace(/["\r\n]/g,"'");
  const info=validInfo(project.info);
  let ini=`[Common]\nNAME="${one(project.mod)}"\nDESCRIPTION="${one(info.desc||'Made with Blockname')}"\n${info.author?`AUTHOR="${one(info.author)}"\n`:''}VERSION="${one(info.version||'1.0')}"\nAPI_VERSION=4\n`;
  const rd=project.states.filter(s=>s.type==='state'&&s.redirect);
  if(rd.length)ini+='\n[StateRedirects]\n'+rd.map(s=>`${s.redirect}="${s.name}"`).join('\n')+'\n';
  root.file('data/config/modpack.ini',ini);
  /* a mod's own modpack.ini is kept; screens you redirect here are added to it */
  const keptIni=assets.get('data/config/modpack.ini');
  /* the song on the timeline, plus every song of yours that a week plays */
  const songs=[...new Set([project.song.name,...(project.weeks||[]).flatMap(w=>w.songs)])].filter(Boolean);
  for(const [path,blob] of assets)if((project.keep||!path.startsWith('songs/')||songs.some(x=>path.startsWith(`songs/${x}/`)))&&!(/\.hx$/.test(path)&&root.file(path)))root.file(path,await (await fox3dForGame(path,blob)).arrayBuffer());
  for(const stage of project.stages||[]){root.file(`data/stages/${stage.name}.xml`,outXml(stage,stageXml(stage)));if((stage.script||'').trim()){const path=`data/stages/${stage.name}.hx`,had=root.file(path);root.file(path,(had?await had.async('string')+'\n':'')+stage.script.trim()+'\n');}}
  for(const c of project.chars||[]){root.file(`data/characters/${c.name}.xml`,outXml(c,charXml(c)));if((c.script||'').trim()){const path=`data/characters/${c.name}.hx`,had=root.file(path);root.file(path,(had?await had.async('string')+'\n':'')+c.script.trim()+'\n');}}
  if(keptIni&&rd.length){
    let text=await keptIni.text();const lines=rd.map(s=>`${s.redirect}="${s.name}"`).join('\n');
    text=/^\[StateRedirects\]/m.test(text)?text.replace(/^\[StateRedirects\][^\n]*\n?/m,m=>m.trim()+'\n'+lines+'\n'):text.trimEnd()+'\n\n[StateRedirects]\n'+lines+'\n';
    root.file('data/config/modpack.ini',text);
  }
  const ids=weekIds();
  for(const [i,w] of (project.weeks||[]).entries()){
    if(!w.songs.length)continue;
    root.file(`data/weeks/weeks/${ids[i]}.xml`,weekXml(w,ids[i]));
    /* the story menu shows a picture for each difficulty: write the custom ones */
    for(const d of w.diffs||[]){
      const path=`images/menus/storymenu/difficulties/${d.toLowerCase()}.png`;
      if(!STOCK_DIFFS.includes(d.toLowerCase())&&!assets.has(path))root.file(path,await (await new Promise(res=>weekTitle(d).toBlob(res))).arrayBuffer());
    }
    if(w.picture==='auto')root.file(`images/menus/storymenu/weeks/${ids[i]}.png`,await (await new Promise(res=>weekTitle(w.name).toBlob(res))).arrayBuffer());
  }
  for(const song of songs){
    const dir=`songs/${song}/`;
    if(!assets.has(dir+'song/Inst.ogg'))continue; /* your own song: make sure the game has all it needs */
    const match=project.states.find(x=>x.type==='song'&&x.song===song),bpm=song===project.song.name?project.song.bpm:null;
    if(project.keep&&!match)continue; /* a converted mod's songs stay exactly as they were until you script one */
    const own=assets.has(dir+'meta.json')&&parseJson(await assets.get(dir+'meta.json').text());
    if(bpm||!own)root.file(dir+'meta.json',JSON.stringify({...own,displayName:own?.displayName||song,bpm:bpm||100,icon:own?.icon||'bf',color:own?.color||'#FF4FA3',needsVoices:assets.has(dir+'song/Voices.ogg')},null,1));
    const chart=(assets.has(dir+'charts/normal.json')&&parseJson(await assets.get(dir+'charts/normal.json').text()))||emptyChart();
    const picked=project.states.find(x=>x.type==='song'&&x.song===song&&(x.stage||Object.values(x.cast||{}).some(Boolean)))||match;
    if(picked){
      if(picked.stage)chart.stage=picked.stage;
      for(const line of chart.strumLines||[]){const id=picked.cast?.[['dad','bf','gf'][line.type]];if(id)line.characters=[id];}
    }
    if(project.keep&&!assets.has(dir+'charts/normal.json')&&[...assets.keys()].some(k=>k.startsWith(dir+'charts/')))continue; /* it has other difficulties only */
    root.file(dir+'charts/normal.json',JSON.stringify(chart));
    /* a week with other difficulties needs a chart of that name */
    for(const d of new Set((project.weeks||[]).filter(w=>w.songs.includes(song)).flatMap(w=>w.diffs||[])))
      if(d!=='normal'&&!assets.has(dir+`charts/${d}.json`))root.file(dir+`charts/${d}.json`,JSON.stringify(chart));
  }
  return zip.generateAsync({type:'blob'});
}
$('bZip').onclick=async()=>{try{download(safeMod()+'.zip',await buildZip());toast(engineVer()==='vslice'?'Downloaded! Unzip it into the mods folder of Friday Night Funkin’.':'Downloaded! Unzip it into your Codename Engine mods folder.');}catch(e){alert(e.message);}};
