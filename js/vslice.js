"use strict";
/* ---------- V-Slice mode: the base game (Friday Night Funkin' 0.8) ----------
   V-Slice is a different game from Codename Engine, with its own files.
   Song blocks become a script module (.hxc); stages, characters, weeks and
   songs are rewritten as the base game's JSON. Menus and screens cannot be
   carried over, and blocks with no V-Slice version are reported. */
const VS_API='0.8.0';
const vsId=s=>String(s||'').replace(/[^A-Za-z0-9_-]/g,'-')||'mod';

function vsGenerate(ws,st,mark){
  const warnings=new Set(),where=new Map(),made=new Map(),vars=new Set();
  let block=null,loops=0;
  const warn=(m,id)=>{warnings.add(m);const at=id||block?.id;if(at&&!where.has(m))where.set(m,at);};
  const PS='PlayState.instance';
  const who={boyfriend:'getBoyfriend',bf:'getBoyfriend',dad:'getDad',opponent:'getDad',girlfriend:'getGirlfriend',gf:'getGirlfriend'};
  const spr=(n,make)=>{
    const key=String(n).toLowerCase();
    if(who[key])return `${PS}.currentStage.${who[key]}()`;
    if(key==='camhud')return `${PS}.camHUD`;
    if(key==='camgame')return `${PS}.camGame`;
    const id=ident(n,'s_');if(make||!made.has(id))made.set(id,make||made.get(id)||false);return id;
  };
  const vname=id=>{const v=ws.getVariableMap().getVariableById(id),n=ident(v?v.getName():id,'v_');vars.add(n);return n;};
  const F=(b,n)=>String(b.getFieldValue(n));
  const Num=(b,n)=>Number(b.getFieldValue(n))||0;
  const val=(b,n,d='0')=>{const t=b.getInputTargetBlock(n);return t?expr(t):d;};
  const body=(b,n)=>indent(chain(b.getInputTargetBlock(n)));
  const colour=c=>{const m=/^#?([0-9a-f]{6})$/i.exec(c.trim());return m?'0xFF'+m[1].toUpperCase():'0xFFFFFFFF';};
  const add=(s,hud)=>`${s}.zIndex = 5000;\n${hud?`${s}.cameras = [${PS}.camHUD];\n`:''}${PS}.add(${s});`;
  function expr(b){
    block=b;const A=()=>val(b,'A'),B=()=>val(b,'B');
    switch(b.type){
      case 'math_number':{const n=Num(b,'NUM');return n<0?`(${n})`:String(n);}
      case 'math_arithmetic':return F(b,'OP')==='POWER'?`Math.pow(${A()}, ${B()})`:`(${A()} ${MATH_OPS[F(b,'OP')]} ${B()})`;
      case 'math_random_int':return `FlxG.random.int(Std.int(${val(b,'FROM')}), Std.int(${val(b,'TO')}))`;
      case 'math_modulo':return `(${val(b,'DIVIDEND')} % ${val(b,'DIVISOR')})`;
      case 'math_round':return `Math.${{ROUND:'round',ROUNDUP:'ceil',ROUNDDOWN:'floor'}[F(b,'OP')]}(${val(b,'NUM')})`;
      case 'text':return q(F(b,'TEXT'));
      case 'text_join':{const p=[];for(let i=0;b.getInput('ADD'+i);i++)p.push(val(b,'ADD'+i,'""'));return `("" + ${p.join(' + ')||'""'})`;}
      case 'logic_boolean':return F(b,'BOOL')==='TRUE'?'true':'false';
      case 'logic_compare':return `(${A()} ${CMP[F(b,'OP')]} ${B()})`;
      case 'logic_operation':return `(${val(b,'A','false')} ${F(b,'OP')==='AND'?'&&':'||'} ${val(b,'B','false')})`;
      case 'logic_negate':return `!(${val(b,'BOOL','false')})`;
      case 'variables_get':return vname(F(b,'VAR'));
      case 'sp_get':return `${spr(F(b,'S'))}.${F(b,'P')}`;
      case 'sn_beat':return {curBeat:'Conductor.instance.currentBeat',curStep:'Conductor.instance.currentStep',curMeasure:'Conductor.instance.currentMeasure'}[F(b,'A')];
      case 'sn_screen':return `FlxG.${F(b,'A')}`;
      case 'op_chance':return `FlxG.random.bool(${val(b,'V')})`;
      case 'op_word':return `FlxG.random.getObject(${q(F(b,'W'))}.split(","))`;
      case 'ps_info':if(F(b,'A')==='health')return `${PS}.health`;break;
      case 'ad_value':return `(${F(b,'C')})`;
      case 'hx_expr':return F(b,'C');
    }
    warn(`“${b.toString().slice(0,50)}” has no V-Slice version yet, so 0 is used instead.`,b.id);return '0';
  }
  const EASE=b=>b.getFieldValue('E')?`, {ease: FlxEase.${F(b,'E')}}`:'';
  const STATEMENTS={
    controls_if:b=>{let s='';for(let i=0;b.getInput('IF'+i);i++)s+=`${i?' else ':''}if (${val(b,'IF'+i,'false')}) {\n${body(b,'DO'+i)}}`;if(b.getInput('ELSE'))s+=` else {\n${body(b,'ELSE')}}`;return s;},
    controls_repeat_ext:b=>{const i='i'+(++loops);return `for (${i} in 0...Std.int(${val(b,'TIMES')})) {\n${body(b,'DO')}}`;},
    variables_set:b=>`${vname(F(b,'VAR'))} = ${val(b,'VALUE')};`,
    math_change:b=>`${vname(F(b,'VAR'))} += ${val(b,'DELTA')};`,
    ct_wait:b=>`new FlxTimer().start(${val(b,'SEC')}, function(tmr) {\n${body(b,'DO')}});`,
    ct_loop:b=>`new FlxTimer().start(${val(b,'SEC')}, function(tmr) {\n${body(b,'DO')}}, ${Math.max(0,Math.round(Num(b,'N')))});`,
    ad_trace:b=>`trace(${val(b,'V')});`,
    ad_note:b=>`// ${oneLine(F(b,'T'))}`,
    ad_code:b=>F(b,'C'),
    sp_image:b=>{const s=spr(F(b,'S'),true);return `${s} = new FlxSprite(${val(b,'X')}, ${val(b,'Y')}).loadGraphic(Paths.image(${q(F(b,'I'))}));\n${add(s)}`;},
    sp_rect:b=>{const s=spr(F(b,'S'),true);return `${s} = new FlxSprite(${val(b,'X')}, ${val(b,'Y')}).makeGraphic(Std.int(${val(b,'W')}), Std.int(${val(b,'H')}), ${colour(F(b,'COL'))});\n${add(s)}`;},
    tx_new:b=>{const s=spr(F(b,'S'),true);return `${s} = new FlxText(${val(b,'X')}, ${val(b,'Y')}, 0, "" + ${val(b,'TXT','""')}, Std.int(${val(b,'SZ','32')}));\n${add(s,true)}`;},
    tx_set:b=>`${spr(F(b,'S'))}.text = "" + ${val(b,'TXT','""')};`,
    sp_set:b=>`${spr(F(b,'S'))}.${F(b,'P')} = ${val(b,'V')};`,
    sp_change:b=>`${spr(F(b,'S'))}.${F(b,'P')} += ${val(b,'V')};`,
    sp_scale:b=>{const s=spr(F(b,'S')),v=val(b,'V','1');return `${s}.scale.set(${v}, ${v});\n${s}.updateHitbox();`;},
    sp_remove:b=>`${PS}.remove(${spr(F(b,'S'))});`,
    sp_play:b=>`${spr(F(b,'S'))}.animation.play(${q(F(b,'A'))}, true);`,
    fx_tween:b=>`FlxTween.tween(${spr(F(b,'S'))}, {${F(b,'P')}: ${val(b,'V')}}, ${val(b,'SEC','1')}${EASE(b)});`,
    ps_hud:b=>`${spr(F(b,'S'))}.cameras = [${PS}.camHUD];`,
    ps_anim:b=>`${spr(F(b,'W'))}.playAnimation(${q(F(b,'A'))}, true, true);`,
    ps_health:b=>`${PS}.health ${F(b,'A')==='='?'=':'+='} ${val(b,'V')};`,
    ps_zoom:b=>`${PS}.currentCameraZoom = ${val(b,'V','1')};`,
    fx_bump:b=>`FlxG.camera.zoom += ${val(b,'V')};\n${PS}.camHUD.zoom += ${val(b,'V')} / 2;`,
    fx_flash:b=>`${PS}.camHUD.flash(${colour(F(b,'COL'))}, ${val(b,'SEC','1')});`,
    fx_fade:b=>`${PS}.camHUD.fade(${colour(F(b,'COL'))}, ${val(b,'SEC','1')});`,
    fx_shake:b=>`${PS}.camGame.shake((${val(b,'V')}) / 1000, ${val(b,'SEC','1')});`,
    sd_play:b=>`FunkinSound.playOnce(Paths.sound(${q(F(b,'N'))}));`
  };
  function stmt(b){
    block=b;const make=STATEMENTS[b.type];
    if(make)return make(b);
    warn(`“${b.toString().slice(0,50)}” has no V-Slice version yet, so it is left out.`,b.id);
    return `// left out: ${oneLine(b.toString()).slice(0,60)}`;
  }
  function chain(b){let out='';for(;b;b=b.getNextBlock()){if(!b.isEnabled())continue;const c=stmt(b);out+=(mark&&c?`\x01${b.id}\x02${c}\x03`:c)+'\n';}return out;}

  const events={},put=(cb,code,guard)=>(events[cb]=events[cb]||[]).push(guard?`if (${guard}) {\n${indent(code)}}\n`:code);
  const hud=()=>'event.note.noteData.getMustHitNote()';
  const lane=(b,mine)=>{const d=F(b,'D');return (mine?hud():'!'+hud())+(d==='-1'?'':` && event.note.noteData.getDirection() == ${d}`);};
  const HATS={
    ev_create:()=>['onCountdownStart'],ev_post:()=>['onCountdownStart'],ps_start:()=>['onSongStart'],
    ev_update:()=>['onUpdate'],
    ev_beat:()=>['onBeatHit'],ev_nbeat:b=>['onBeatHit',`event.beat % ${Math.max(1,Math.round(Num(b,'N')))} == 0`],
    ev_atbeat:b=>['onBeatHit',`event.beat == ${Math.round(Num(b,'N'))}`],
    ev_measure:()=>['onBeatHit','event.beat % 4 == 0'],
    ev_step:()=>['onStepHit'],ev_nstep:b=>['onStepHit',`event.step % ${Math.max(1,Math.round(Num(b,'N')))} == 0`],
    ev_atstep:b=>['onStepHit',`event.step == ${Math.round(Num(b,'N'))}`],
    ev_between:b=>['onStepHit',`event.step >= ${Math.round(Num(b,'A'))} && event.step <= ${Math.round(Num(b,'B'))}`],
    ps_hit:b=>['onNoteHit',lane(b,true)],ps_dadhit:b=>['onNoteHit',lane(b,false)],ps_miss:b=>['onNoteMiss',lane(b,true)]
  };
  let code='';
  if(st.type!=='song'){
    warn(st.type==='file'?`“${fileName(st)}” is a Codename script, which V-Slice cannot run. It is left out.`:'V-Slice mods only get song scripts. Menus and screens are left out: set Type to “Gameplay” for blocks that run in songs.');
  }else{
    for(const b of ws.getTopBlocks(true)){
      if(!b.isEnabled())continue;
      const hat=HATS[b.type];
      if(!hat){if(DEFS[b.type]?.kind==='hat')warn(`“${b.toString().slice(0,40)}” has no V-Slice event, so its blocks are left out.`,b.id);continue;}
      block=b;const [cb,guard]=hat(b),inside=chain(b.getInputTargetBlock('DO'));
      if(inside)put(cb,(mark?`\x01${b.id}\x02${inside.replace(/\n$/,'')}\x03\n`:inside),guard);
    }
  }
  if(Object.keys(events).length){
    const sprites=[...made].filter(x=>x[1]).map(x=>x[0]);
    for(const [id,was] of made)if(!was)warn(`Sprite “${id.slice(2)}” is used but never created.`);
    const name=ident(project.mod,'')+ident(st.name,'_')+'Module';
    /* a restarted song runs the start blocks again: take the old sprites away first */
    if(sprites.length)(events.onCountdownStart=events.onCountdownStart||[]).unshift(sprites.map(s=>`if (${s} != null) ${PS}.remove(${s});\n`).join(''));
    const TYPES={onCountdownStart:'CountdownScriptEvent',onSongStart:'ScriptEvent',onUpdate:'UpdateScriptEvent',onBeatHit:'SongTimeScriptEvent',onStepHit:'SongTimeScriptEvent',onNoteHit:'HitNoteScriptEvent',onNoteMiss:'NoteScriptEvent'};
    const check=st.song?` || ${PS}.currentSong.id != ${q(st.song)}`:'';
    const fns=Object.keys(TYPES).filter(k=>events[k]).map(k=>`  override function ${k}(event:${TYPES[k]}):Void {\n    super.${k}(event);\n    if (PlayState.instance == null${check}) return;\n${events[k].join('').replace(/^(?=.)/gm,'    ')}  }`);
    const fields=[...[...vars].map(v=>`  var ${v}:Dynamic = 0;`),...[...made.keys()].map(s=>`  var ${s}:Dynamic = null;`)];
    const imports=['flixel.FlxG','flixel.FlxSprite','flixel.text.FlxText','flixel.tweens.FlxTween','flixel.tweens.FlxEase','flixel.util.FlxTimer','funkin.Conductor','funkin.Paths','funkin.audio.FunkinSound','funkin.modding.module.Module','funkin.play.PlayState',
      ...new Set(Object.keys(events).map(k=>TYPES[k]).filter(Boolean).map(t=>'funkin.modding.events.ScriptEvent'+(t==='ScriptEvent'?'':'.'+t)))];
    code=`// ${st.name}.hxc  (made with Blockname · V-Slice)\n${imports.map(i=>`import ${i};`).join('\n')}\n\nclass ${name} extends Module {\n${fields.length?fields.join('\n')+'\n\n':''}  public function new() {\n    super("${name}");\n  }\n\n${fns.join('\n\n')}\n}\n`;
  }else code=`// ${st.name}  (V-Slice)\n// Nothing to put in a script yet.\n`;
  return {code:code.replace(/\t/g,'  '),warnings:[...warnings],where,shaders:new Set()};
}

/* ----- the other files, in the base game's formats ----- */
const pair=(a,b)=>[Math.round(a*100)/100,Math.round(b*100)/100];
/* Codename places a character by its top left corner, the base game by its feet */
const VS_SPOTS={bf:{from:[770,100],delta:[219.5,785],cam:[-100,-100],id:'bf'},dad:{from:[100,100],delta:[235,785],cam:[150,-100],id:'dad'},gf:{from:[400,130],delta:[351.5,657],cam:[0,0],id:'gf'}};

function vsStage(s,notes){
  const props=[],characters={};let z=0;
  for(const o of s.items){
    z+=10;
    const spot=VS_SPOTS[o.kind];
    if(spot){characters[spot.id]={zIndex:z,position:pair(numOr(o.x,spot.from[0])+spot.delta[0],numOr(o.y,spot.from[1])+spot.delta[1]),cameraOffsets:spot.cam};continue;}
    if(o.kind==='box')props.push({name:o.name||'box'+z,assetPath:'#'+(/([0-9a-f]{6})\s*(,|$)/i.exec(o.color||'')?.[1]||'FFFFFF'),position:pair(numOr(o.x,0),numOr(o.y,0)),scale:[numOr(o.w,100),numOr(o.h,100)],scroll:[numOr(o.scroll,1),numOr(o.scroll,1)],alpha:numOr(o.alpha,1),zIndex:z});
    else if(o.kind==='sprite'){
      if(o.inner)notes.add(`Stage ${s.name}: animated pictures are shown still.`);
      props.push({name:o.name,assetPath:o.image,position:pair(numOr(o.x,0),numOr(o.y,0)),scale:[numOr(o.scale,1),numOr(o.scale,1)],scroll:[numOr(o.scroll,1),numOr(o.scroll,1)],alpha:numOr(o.alpha,1),flipX:!!o.flip,zIndex:z,animations:[]});
    }else notes.add(`Stage ${s.name}: one item of a special kind is left out.`);
  }
  for(const [k,spot] of Object.entries(VS_SPOTS))if(!characters[k])characters[k]={zIndex:(z+=10),position:pair(spot.from[0]+spot.delta[0],spot.from[1]+spot.delta[1]),cameraOffsets:spot.cam};
  return {version:'1.0.1',name:s.name,directory:'shared',cameraZoom:s.zoom,props,characters};
}
function vsCharacter(c,notes){
  const POSE={danceLeft:'danceLeft',danceRight:'danceRight'};
  const animations=c.anims.filter(a=>a.anim).map(a=>{
    const out={name:POSE[a.name]||a.name,prefix:a.anim,offsets:pair(a.x,a.y),frameRate:Math.round(a.fps)||24,looped:!!a.loop};
    const list=String(a.indices||'').split(',').flatMap(p=>{const m=/^(\d+)\.\.(\d+)$/.exec(p);if(!m)return /^\d+$/.test(p)?[+p]:[];const n=[];for(let i=+m[1];i<=+m[2]&&n.length<500;i++)n.push(i);return n;});
    if(list.length)out.frameIndices=list;return out;
  });
  if(!c.sprite)notes.add(`Character ${c.name}: no spritesheet picked.`);
  return {version:'1.0.0',name:c.name,renderType:'sparrow',assetPath:'characters/'+c.sprite,scale:c.scale,flipX:!!c.flip,singTime:Math.max(1,c.hold)*2,
    offsets:pair(c.x,c.y-(c.player?350:0)),cameraOffsets:pair(c.camx,c.camy),healthIcon:{id:vsId(c.icon)},
    startingAnimation:animations.some(a=>a.name==='danceLeft')?'danceRight':'idle',animations};
}
const vsChar=(id,fallback)=>id||fallback;
/* Codename chart -> base game chart and metadata */
function vsSong(song,charts,meta,bpm,state,notes){
  const diffs=Object.keys(charts),first=charts[diffs[0]]||{},lines=first.strumLines||[];
  const line=(chart,type)=>(chart.strumLines||[]).find(l=>l.type===type);
  const data={version:'2.0.0',scrollSpeed:{},events:[],notes:{},generatedBy:'Blockname'};
  for(const d of diffs){
    const chart=charts[d],out=[];
    data.scrollSpeed[d]=+chart.scrollSpeed||1.5;
    for(const l of chart.strumLines||[]){
      if(l.type!==0&&l.type!==1)continue;
      for(const n of l.notes||[]){
        const note={t:Math.max(0,+n.time||0),d:(((+n.id||0)%4)+4)%4+(l.type===1?0:4),l:Math.max(0,+n.sLen||0)};
        const kind=n.type?chart.noteTypes?.[n.type-1]:'';if(kind)note.k=kind;out.push(note);
      }
    }
    data.notes[d]=out.sort((a,b)=>a.t-b.t);
  }
  const changes=[{t:0,bpm}];
  for(const e of first.events||[]){
    if(e.name==='Camera Movement'){const l=lines[e.params?.[0]];if(l)data.events.push({t:e.time,e:'FocusCamera',v:{char:l.type===1?0:l.type===0?1:2}});}
    else if(e.name==='BPM Change'&&+e.params?.[0])changes.push({t:e.time,bpm:+e.params[0]});
    else notes.add(`Song ${song}: “${e.name}” chart events are left out.`);
  }
  data.events.sort((a,b)=>a.t-b.t);
  const pick=(type,key,fallback)=>vsChar(state?.cast?.[key],line(first,type)?.characters?.[0]||fallback);
  const player=pick(1,'bf','bf'),opponent=pick(0,'dad','dad'),girlfriend=pick(2,'gf','gf');
  /* Codename's default stage is the base game's "mainStage" */
  let stage=state?.stage||first.stage||'stage';
  if(!project.stages?.some(s=>s.name===stage)){
    if(stage!=='stage')notes.add(`Song ${song}: the stage “${stage}” is not one of your stages. Make sure the base game has a stage with that name.`);
    else stage='mainStage';
  }
  for(const id of [player,opponent,girlfriend])if(!['bf','dad','gf'].includes(id)&&!project.chars?.some(c=>c.name===id))notes.add(`Song ${song}: the character “${id}” is not one of your characters. Make sure the base game has it.`);
  const metadata={version:'2.2.4',songName:meta?.displayName||song,artist:'Unknown',charter:'Unknown',generatedBy:'Blockname',timeFormat:'ms',timeChanges:changes,
    playData:{songVariations:[],difficulties:diffs,characters:{player,girlfriend,opponent},stage,noteStyle:'funkin'}};
  return {metadata,chart:data};
}

async function buildVslice(){
  snapshot();
  const zip=new JSZip(),root=zip.folder(safeMod()),notes=new Set(),json=o=>JSON.stringify(o,null,2);
  const info=validInfo(project.info);
  root.file('_polymod_meta.json',json({title:project.mod,description:info.desc||'Made with Blockname',contributors:[{name:info.author||'Unknown'}],api_version:VS_API,mod_version:/^\d+\.\d+\.\d+$/.test(info.version)?info.version:'1.0.0',license:'All rights reserved'}));
  const names=new Set();
  project.states.forEach((s,i)=>{
    const out=withState(i,w=>vsGenerate(w,{...s,name:fileName(s)}));
    const blocks=s.blocks?.blocks?.blocks?.length;
    if(blocks)out.warnings.forEach(w=>notes.add(`${fileName(s)}: ${w}`));
    if(!/extends Module/.test(out.code))return;
    let name=vsId(fileName(s)),n=2;while(names.has(name))name=vsId(fileName(s))+n++;names.add(name);
    root.file(`scripts/songs/${name}.hxc`,out.code);
  });
  /* pictures and sounds keep their folders; icons get the base game's names */
  for(const [path,blob] of assets){
    if(/^(images|sounds|music|videos)\//.test(path)&&!/^images\/(icons|characters|menus\/storymenu)\//.test(path))root.file(path,await blob.arrayBuffer());
    const icon=/^images\/icons\/([^/]+?)(?:\/icon)?\.png$/.exec(path)?.[1];
    if(icon)root.file(`images/icons/icon-${vsId(icon)}.png`,await blob.arrayBuffer());
    if(/^images\/characters\/.*\.(png|xml)$/.test(path))root.file(path,await blob.arrayBuffer());
  }
  for(const s of project.stages||[]){
    root.file(`data/stages/${s.name}.json`,json(vsStage(s,notes)));
    if((s.script||'').trim())notes.add(`Stage ${s.name}: its .hx script is Codename code and is left out.`);
  }
  for(const c of project.chars||[]){
    root.file(`data/characters/${c.name}.json`,json(vsCharacter(c,notes)));
    if((c.script||'').trim())notes.add(`Character ${c.name}: its .hx script is Codename code and is left out.`);
    if(c.sprite&&!assets.has(`images/characters/${c.sprite}.png`))notes.add(`Character ${c.name}: add its spritesheet in Assets, or the base game will not find it.`);
  }
  for(const s of project.stages||[])for(const o of s.items)if(o.kind==='sprite'&&!assets.has(`images/${o.image}.png`))notes.add(`Stage ${s.name}: add the picture “${o.image}” in Assets, or it will be missing.`);

  const songs=[...new Set([...assets.keys()].map(p=>/^songs\/([^/]+)\/song\/Inst\.ogg$/.exec(p)?.[1]).filter(Boolean))];
  for(const song of songs){
    const dir=`songs/${song}/`,id=vsId(song.replace(/ /g,'-')),charts={};
    const files=[...assets.keys()].map(p=>p.startsWith(dir+'charts/')&&p.slice((dir+'charts/').length).replace(/\.json$/,'')).filter(Boolean);
    const wanted=(project.weeks||[]).filter(w=>w.songs.includes(song)).flatMap(w=>w.diffs||[]);
    for(const d of new Set(['easy','normal','hard',...files])){
      const blob=assets.get(`${dir}charts/${d}.json`),chart=blob&&parseJson(await blob.text());
      if(chart)charts[d]=chart;
    }
    if(!Object.keys(charts).length){charts.normal=emptyChart();notes.add(`Song ${song}: it has no easy, normal or hard chart here, so an empty one is made.`);}
    for(const d of wanted)charts[d]=charts[d]||charts.normal||Object.values(charts)[0];
    const own=assets.has(dir+'meta.json')&&parseJson(await assets.get(dir+'meta.json').text());
    const state=project.states.find(x=>x.type==='song'&&x.song===song);
    const made=vsSong(song,charts,own,song===project.song.name?project.song.bpm:+own?.bpm||100,state,notes);
    root.file(`data/songs/${id}/${id}-metadata.json`,json(made.metadata));
    root.file(`data/songs/${id}/${id}-chart.json`,json(made.chart));
    for(const f of ['Inst.ogg','Voices.ogg','Voices-bf.ogg','Voices-dad.ogg']){const blob=assets.get(dir+'song/'+f);if(blob)root.file(`songs/${id}/${f}`,await blob.arrayBuffer());}
  }
  const ids=weekIds();
  for(const [i,w] of (project.weeks||[]).entries()){
    if(!w.songs.length)continue;
    root.file(`data/levels/${ids[i]}.json`,json({version:'1.0.0',name:w.name,titleAsset:'storymenu/titles/'+ids[i],props:[],background:w.color.toUpperCase(),songs:w.songs.map(x=>vsId(x.replace(/ /g,'-')))}));
    root.file(`images/storymenu/titles/${ids[i]}.png`,await (await new Promise(res=>weekTitle(w.name).toBlob(res))).arrayBuffer());
  }
  if((project.shaders||[]).length)notes.add('Shaders made in the shader editor are not carried over to V-Slice.');
  return {blob:await zip.generateAsync({type:'blob'}),notes:[...notes]};
}
