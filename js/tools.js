"use strict";
/* ---------- full screen, sound, shortcuts ---------- */
const scr=$('screen');
function fullscreen(on){
  if(on){
    const css=()=>scr.classList.add('fs');
    if(scr.requestFullscreen)scr.requestFullscreen().catch(css);else css();
    cv.focus();
  }else{scr.classList.remove('fs');if(document.fullscreenElement)document.exitFullscreen();}
}
$('bFs').onclick=()=>{fullscreen(true);if(!run)play();};
$('bFsExit').onclick=()=>fullscreen(false);
$('mute').onchange=e=>{
  const m=e.target.checked;
  if(music)music.muted=m;if(heard)heard.a.muted=m;for(const v of run?.videos||[])v.muted=m;
  if(master)master.gain.value=m?0:1;
};
document.addEventListener('keydown',e=>{
  if(!(e.ctrlKey||e.metaKey)||!$('home').hidden||!$('shed').hidden)return;
  if(e.key.toLowerCase()==='f'){e.preventDefault();$('find').focus();$('find').select();return;}
  if(e.key.toLowerCase()==='s'){e.preventDefault();saveProject().catch(err=>alert(err.message));}
  else if(e.key==='Enter'){e.preventDefault();play();}
});

/* ---------- block search ---------- */
let index=null;
function buildIndex(){
  const w=new Blockly.Workspace();index=[];
  Blockly.Events.disable();
  try{
    for(const c of toolbox.contents)for(const item of c.contents||[]){
      if(!item.type)continue;
      const b=Blockly.serialization.blocks.append({type:item.type,inputs:item.inputs,extraState:item.extraState},w);
      const label=b.toString().replace(/\s+/g,' ');
      index.push({item,label,colour:b.getColour(),text:(c.name+' '+label+' '+item.type).toLowerCase()});
      b.dispose();
    }
  }finally{Blockly.Events.enable();w.dispose();}
}
function search(){
  if(!index)buildIndex();
  const words=$('find').value.toLowerCase().split(/\s+/).filter(Boolean),box=$('found');
  box.innerHTML='';box.hidden=!words.length;if(!words.length)return;
  const hits=index.filter(x=>words.every(w=>x.text.includes(w))).slice(0,30);
  if(!hits.length)box.textContent='No block matches. Try a word like move, text or sound.';
  for(const h of hits){const b=document.createElement('button');b.textContent=h.label;b.style.borderLeftColor=h.colour;b.onclick=()=>insert(h.item);box.append(b);}
}
/* put the block after the selected one, inside the selected event, or in the middle of the view */
function insert(item){
  const at=picked&&ws.getBlockById(picked);
  Blockly.Events.setGroup(true);
  const b=Blockly.serialization.blocks.append({type:item.type,inputs:item.inputs,extraState:item.extraState},ws,{recordUndo:true});
  let joined=false;
  if(at&&b.previousConnection){
    const into=at.getInput('DO')?.connection,c=DEFS[at.type]?.kind==='hat'?into:at.nextConnection;
    if(c){const after=c.targetBlock();c.connect(b.previousConnection);if(after&&b.nextConnection)b.nextConnection.connect(after.previousConnection);joined=true;}
  }
  if(!joined){const v=ws.getMetricsManager().getViewMetrics(true),xy=b.getRelativeToSurfaceXY();b.moveBy(v.left+v.width*.3-xy.x,v.top+v.height*.3-xy.y);}
  Blockly.Events.setGroup(false);
  $('find').value='';$('found').hidden=true;snapshot();refresh();b.select();picked=b.id;
  if(!joined&&DEFS[item.type]?.kind!=='hat')toast(b.previousConnection?'Block added. Drag it under a yellow event block so it runs.':'Block added. Drag it into a round or pointed hole.');
}
$('find').oninput=search;
$('find').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();$('found').querySelector('button')?.click();}else if(e.key==='Escape'){$('find').value='';search();$('find').blur();}};
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#found,#find'))$('found').hidden=true;});

/* ---------- ready-made scripts ---------- */
const blk=(type,fields={},inputs={},extra={})=>({type,fields,inputs,...extra});
const vr=name=>({id:(ws.getVariableMap().getVariable(name)||ws.getVariableMap().createVariable(name)).getId()});
const getv=v=>({block:blk('variables_get',{VAR:v})});
const nb=v=>({block:blk('math_number',{NUM:v})});
const str=v=>({block:blk('text',{TEXT:v})});
const join=(a,b)=>({block:blk('text_join',{},{ADD0:a,ADD1:b},{extraState:{itemCount:2}})});
const stack=(type,list,fields={})=>hat(type,0,0,list,fields);
const READY={
  back:['Back to main menu (Esc)',()=>[stack('ev_control',[blk('sd_menu',{N:'cancel'}),blk('gm_screen',{S:'MainMenuState'})],{C:'BACK'})]],
  menu:['Menu from a list (arrows + Enter)',()=>{
    const pick=vr('choice'),item=()=>({block:blk('ls_get',{L:'options'},{I:getv(pick)})});
    const show=()=>blk('tx_set',{S:'menuText'},{TXT:join(str('> '),item())});
    const move=(key,by,edge,to,op)=>stack('ev_control',[blk('math_change',{VAR:pick},{DELTA:nb(by)}),
      blk('controls_if',{},{IF0:{block:blk('logic_compare',{OP:op},{A:getv(pick),B:edge})},DO0:{block:blk('variables_set',{VAR:pick},{VALUE:to})}}),
      show(),blk('sd_menu',{N:'scroll'})],{C:key});
    const count=()=>({block:blk('ls_len',{L:'options'})});
    return [stack('ev_create',[blk('ls_fill',{L:'options'},{V:str('play,options,credits')}),blk('variables_set',{VAR:pick},{VALUE:nb(1)}),
        blk('tx_new',{S:'menuText'},{TXT:str(''),SZ:nb(64),X:nb(420),Y:nb(330)}),show()]),
      move('UP_P',-1,nb(1),count(),'LT'),move('DOWN_P',1,count(),nb(1),'GT'),
      stack('ev_control',[blk('sd_menu',{N:'confirm'}),blk('ad_note',{T:'do something with the picked item here'}),blk('ad_trace',{},{V:item()})],{C:'ACCEPT'})];
  }],
  score:['Score counter (press Space)',()=>{
    const v=vr('score');
    return [stack('ev_create',[blk('variables_set',{VAR:v},{VALUE:nb(0)}),blk('tx_new',{S:'scoreText'},{TXT:str('Score: 0'),SZ:nb(40),X:nb(40),Y:nb(40)})]),
      stack('ev_key',[blk('math_change',{VAR:v},{DELTA:nb(1)}),blk('tx_set',{S:'scoreText'},{TXT:join(str('Score: '),getv(v))})],{K:'SPACE',H:'justPressed'})];
  }],
  beat:['Bump the camera on the beat',()=>[stack('ev_beat',[blk('fx_bump',{},{V:nb(.03)})]),...(project.states[cur].type==='song'?[]:[stack('ev_update',[blk('fx_zoomback')])])]],
  hurt:['Hurt notes (gameplay)',()=>[stack('ps_typehit',[blk('ps_notehp',{},{V:nb(-.3)}),blk('fx_flash',{COL:'#ff0000'},{SEC:nb(.3)})],{T:'Hurt Note'}),
    stack('ps_typemiss',[blk('ps_forgive')],{T:'Hurt Note'})],true],
  drain:['Opponent drains your health (gameplay)',()=>[stack('ps_dadhit',[blk('controls_if',{},{IF0:{block:blk('logic_compare',{OP:'GT'},{A:{block:blk('ps_info',{A:'health'})},B:nb(.2)})},
    DO0:{block:blk('ps_health',{},{V:nb(-.015)})}})],{D:'-1'})],true],
  confetti:['Confetti when you click',()=>[stack('ev_update',[blk('controls_if',{},{IF0:{block:blk('sn_click')},DO0:{block:blk('fx_burst',{COL:'#ffd166'},{X:{block:blk('sn_mouse',{A:'x'})},Y:{block:blk('sn_mouse',{A:'y'})},V:nb(30)})}})])]],
  oldfilm:['Black and white drop (gameplay)',()=>[stack('ev_atstep',[blk('fx_shader',{E:'gray'},{V:nb(1)}),blk('fx_shader',{E:'vignette'},{V:nb(.8)})],{N:32}),
    stack('ev_atstep',[blk('fx_shaderoff',{E:'gray'}),blk('fx_shaderoff',{E:'vignette'}),blk('fx_flash',{COL:'#ffffff'},{SEC:nb(.4)})],{N:64})],true],
  bop:['Shader bop on the beat',()=>{
    if(!shList().some(x=>x.name==='bop'))shList().push({name:'bop',mode:'stack',code:'',values:{},layers:[mkLayer('split',{strength:0})]});
    return [stack('ev_create',[blk('sh_on',{N:'bop',C:'all'})]),
      stack('ev_beat',[blk('sh_bop',{U:'split_strength',N:'bop'},{V:nb(1),R:nb(0),SEC:nb(.3)})])];
  }],
  hey:['Boyfriend says hey (gameplay)',()=>[stack('ev_nbeat',[blk('ps_anim',{W:'boyfriend',A:'hey'})],{N:16})],true],
  foxsetup:['FoxLite setup (scene + camera)',()=>[
    stack('ev_create',[
      blk('fl_setup',{S:'scene',C:'cam',COL:'#4a4a4a'}),
      blk('ad_note',{T:'Add models, pictures and lights here (3D needs Codename 1.1.0)'})
    ]),
    stack('ev_destroy',[blk('fl_destroy',{S:'scene'})])
  ]],
  foxspin:['3D: spinning box on a floor (engine 1.1.0)',()=>[
    stack('ev_create',[
      blk('fl_setup',{S:'scene',C:'cam',COL:'#1a1a2e'}),blk('fl_ambient',{S:'scene',COL:'#606070'}),blk('fl_sun',{S:'scene'},{A:nb(-30)}),
      blk('fl_shape',{K:'floor',S:'floor',COL:'#3a3a5c',SC:'scene'},{V:nb(12)}),blk('fl_shape',{K:'box',S:'model',COL:'#ff3fa4',SC:'scene'},{V:nb(2)}),
      blk('fl_pos',{S:'model'},{X:nb(0),Y:nb(1.2),Z:nb(0)})
    ]),
    stack('ev_update',[blk('fl_spin',{S:'model',A:'Y'},{V:nb(45)})])
  ]],
  foxfull:['FoxLite full (lights + sky)',()=>[
    stack('ev_create',[
      blk('fl_setup',{S:'scene',C:'cam',COL:'#4a4a4a'}),blk('fl_ambient',{S:'scene',COL:'#404050'}),blk('fl_sun',{S:'scene'},{A:nb(-30)}),blk('fl_sky',{S:'scene',N:'sky'}),
      blk('ad_note',{T:'Load an OBJ/GLTF or 2D picture next'})
    ]),
    stack('ev_destroy',[blk('fl_destroy',{S:'scene'})])
  ]]
};
for(const [k,[label]] of Object.entries(READY))$('ready').add(new Option(label,k));
$('ready').onchange=e=>{
  const [label,make,needsSong]=READY[e.target.value]||[];e.target.value='';if(!make)return;
  if(needsSong)ensureSongState();
  Blockly.Events.setGroup(true);
  let y=Math.max(0,...ws.getTopBlocks(false).map(b=>b.getBoundingRectangle().bottom))+40,first=null;
  for(const json of make()){
    const b=Blockly.serialization.blocks.append({...json,x:20,y},ws,{recordUndo:true});
    first=first||b;y=b.getBoundingRectangle().bottom+40;
  }
  Blockly.Events.setGroup(false);
  snapshot();refresh();ws.centerOnBlock(first.id);toast(`Added “${label}”. Change anything you like, or press Undo.`);
};
