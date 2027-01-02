"use strict";
/* ---------- code generation ---------- */
const MATH_OPS={ADD:'+',MINUS:'-',MULTIPLY:'*',DIVIDE:'/'}, CMP={EQ:'==',NEQ:'!=',LT:'<',LTE:'<=',GT:'>',GTE:'>='};
const ENGINE={boyfriend:'boyfriend',bf:'boyfriend',dad:'dad',opponent:'dad',girlfriend:'gf',gf:'gf',camhud:'camHUD',camgame:'camGame'};
const indent=s=>s?s.replace(/^(?=.)/gm,'\t'):'';

const CALLBACKS=['onCameraMove','create','postCreate','onSongStart','update','beatHit','stepHit','measureHit','onPlayerHit','onDadHit','onPlayerMiss','postUpdate','onGamePause','destroy'];
function generate(ws,st,lang,mark){
  if(lang==='hx'&&st.type!=='file'&&engineVer()==='vslice')return vsGenerate(ws,st,mark);
  const g={type:st.type,sprites:new Map(),made:new Set(),lists:new Set(),helpers:new Map(),shaders:new Set(),userShaders:new Map(),dialogue:false,bopAll:false,noteTypes:new Set(),noteCb:'',swap:false,block:null,imports:new Set(),mouse:false,
    gltf:new Set(ws.getAllBlocks(false).filter(b=>/^(fl|fox)_(gltf|glb)$/.test(b.type)).map(b=>ident(b.getFieldValue('S'),'s_'))),warnings:new Set(),where:new Map(),used:new Map(),loops:0,
    spr(n,make){
      if(st.type==='song'){const e=ENGINE[String(n).toLowerCase()];if(e){if(make)g.warn(`“${n}” already exists in a song. Use another sprite name.`);else return hx?e:`R.engine(${q(e)})`;}}
      const id=ident(n,'s_');g.sprites.set(id,n);if(g.block&&!g.used.has(id))g.used.set(id,g.block.id);if(make)g.made.add(id);return id;},
    col(c){const m=/^#?([0-9a-f]{6})$/i.exec(c.trim());if(!m){g.warn(`“${c}” is not a colour. Use a code like #ff4fa3.`);return '0xFFFFFFFF';}return '0xFF'+m[1].toUpperCase();},
    warn(m,at){g.warnings.add(m);const id=at||g.block?.id;if(id&&!g.where.has(m))g.where.set(m,id);}};
  /* a converted script: names stay exactly as written, nothing is renamed or moved */
  const isFile=st.type==='file';
  if(isFile)g.spr=(n,make)=>{const id=/^[A-Za-z_]\w*$/.test(n)?n:ident(n,'s_');g.sprites.set(id,n);if(make)g.made.add(id);return id;};
  const tag=(b,c)=>mark&&c?`\x01${b.id}\x02${c}\x03`:c;
  const hx=lang==='hx';
  const vname=id=>{const v=ws.getVariableMap().getVariableById(id);return ident(v?v.getName():id,'v_');};
  const fname=n=>ident(n,'f_');
  const val=(b,n,d='0')=>{const t=b.getInputTargetBlock(n);return t?expr(t):d;};
  const stmts=(b,n)=>chain(b.getInputTargetBlock(n));
  function chain(b){let out='';for(;b;b=b.getNextBlock()){if(!b.isEnabled())continue;const c=stmt(b);if(c)out+=tag(b,c)+'\n';}return out;}
  function custom(b){
    const d=DEFS[b.type],f={};
    for(const a of d.args){
      if(a.t==='input_value')f[a.n]=val(b,a.n,typeof a.shadow==='string'?'""':'0');
      else if(a.t==='input_statement')f[a.n]=indent(stmts(b,a.n));
      else if(a.t==='field_number')f[a.n]=Number(b.getFieldValue(a.n))||0;
      else f[a.n]=String(b.getFieldValue(a.n));
    }
    g.block=b;
    if(lang==='js'&&b.type.startsWith('hx_')){g.warn('“Code” blocks only run in the game, not in the preview.');return d.kind==='value'?'0':'';}
    if(lang==='hx'&&/^(fl|fox)_/.test(b.type)&&typeof engineVer==='function'&&engineVer()!=='1.1.0'){
      g.warn('3D blocks need Codename Engine 1.1.0. They are left out of the code while “Engine” (top bar) is set to 1.0.1.');
      return '/* 3D block left out: needs Codename 1.1.0 */';
    }
    return d.gen(f,lang,g);
  }
  function call(b){
    const name=fname(b.getFieldValue('NAME')),args=[];
    for(let i=0;b.getInput('ARG'+i);i++)args.push(val(b,'ARG'+i,'null'));
    return `${name}(${args.join(', ')})`;
  }
  function expr(b){
    const t=b.type,F=n=>b.getFieldValue(n),A=val(b,'A'),B=val(b,'B');
    if(DEFS[t])return custom(b);
    switch(t){
      case 'math_number':{const n=Number(F('NUM'));return Number.isFinite(n)?(n<0?`(${n})`:String(n)):'0';}
      case 'math_arithmetic':return F('OP')==='POWER'?`Math.pow(${A}, ${B})`:`(${A} ${MATH_OPS[F('OP')]} ${B})`;
      case 'math_random_int':{const a=val(b,'FROM'),z=val(b,'TO');return hx?`FlxG.random.int(Std.int(${a}), Std.int(${z}))`:`R.random(${a}, ${z})`;}
      case 'math_modulo':return `(${val(b,'DIVIDEND')} % ${val(b,'DIVISOR')})`;
      case 'math_round':{const op={ROUND:'round',ROUNDUP:'ceil',ROUNDDOWN:'floor'}[F('OP')];return `Math.${op}(${val(b,'NUM')})`;}
      case 'text':return q(F('TEXT'));
      case 'text_join':{const p=[];for(let i=0;b.getInput('ADD'+i);i++)p.push(val(b,'ADD'+i,'""'));return `("" + ${p.join(' + ')||'""'})`;}
      case 'logic_boolean':return F('BOOL')==='TRUE'?'true':'false';
      case 'logic_compare':return `(${A} ${CMP[F('OP')]} ${B})`;
      case 'logic_operation':return `(${val(b,'A','false')} ${F('OP')==='AND'?'&&':'||'} ${val(b,'B','false')})`;
      case 'logic_negate':return `!(${val(b,'BOOL','false')})`;
      case 'variables_get':return vname(F('VAR'));
      case 'procedures_callreturn':return call(b);
    }
    g.warn('A block could not be turned into code: '+t);return '0';
  }
  function stmt(b){
    const t=b.type;
    if(DEFS[t])return custom(b);
    switch(t){
      case 'controls_if':{
        let s='';for(let i=0;b.getInput('IF'+i);i++)s+=`${i?' else ':''}if (${val(b,'IF'+i,'false')}) {\n${indent(stmts(b,'DO'+i))}}`;
        if(b.getInput('ELSE'))s+=` else {\n${indent(stmts(b,'ELSE'))}}`;return s;
      }
      case 'controls_repeat_ext':{
        const i='i'+(++g.loops),n=val(b,'TIMES');
        return hx?`for (${i} in 0...Std.int(${n})) {\n${indent(stmts(b,'DO'))}}`:`for (let ${i} = 0; ${i} < Math.min(${n}, 10000); ${i}++) {\n${indent(stmts(b,'DO'))}}`;
      }
      case 'variables_set':return `${vname(b.getFieldValue('VAR'))} = ${val(b,'VALUE')};`;
      case 'math_change':return `${vname(b.getFieldValue('VAR'))} += ${val(b,'DELTA')};`;
      case 'procedures_callnoreturn':return call(b)+';';
      case 'procedures_ifreturn':{
        const c=val(b,'CONDITION','false');
        return `if (${c}) return${b.getInput('VALUE')&&b.getInputTargetBlock('VALUE')?' '+val(b,'VALUE'):''};`;
      }
    }
    g.warn('A block could not be turned into code: '+t);return '';
  }

  const events={},funcs=[],script=[];
  let loose=0,looseAt;
  const sig={update:'elapsed',beatHit:'curBeat',stepHit:'curStep',measureHit:'curMeasure',onPlayerHit:'event',onDadHit:'event',onPlayerMiss:'event',onCameraMove:'event',postUpdate:'elapsed',onGamePause:'event'};
  let tops=ws.getTopBlocks(true);
  if(isFile){
    /* event blocks first, so a function of the same name can take their lines */
    tops=[...tops].sort((a,b)=>(DEFS[b.type]?.kind==='hat')-(DEFS[a.type]?.kind==='hat'));
    g.file={declared:new Set(),take:n=>{const x=events[n];delete events[n];return x?x.join(''):'';}};
  }
  for(const b of tops){
    if(!b.isEnabled())continue;
    if(isFile&&DEFS[b.type]?.kind!=='hat'&&!b.outputConnection&&!b.type.startsWith('procedures_def')){script.push(chain(b));continue;}
    if(DEFS[b.type]?.kind==='hat'){
      let [cb,guard]=custom_hat(b);
      /* engine states build their own objects after "create", so additions go in postCreate */
      if((st.type==='override'||st.type==='song')&&cb==='create')cb='postCreate';
      g.note=['onPlayerHit','onDadHit','onPlayerMiss'].includes(cb);g.noteCb=cb;
      let body=stmts(b,'DO');
      if(!body)continue;
      g.note=false;
      if(guard)body=`if (${guard}) {\n${indent(body)}}\n`;
      (events[cb]=events[cb]||[]).push(tag(b,body.replace(/\n$/,''))+'\n');
    } else if(b.type==='procedures_defnoreturn'||b.type==='procedures_defreturn'){
      const args=b.getVarModels().map(v=>ident(v.getName(),'v_'));
      let body=stmts(b,'STACK');
      if(b.type==='procedures_defreturn')body+=`return ${val(b,'RETURN','null')};\n`;
      funcs.push(`function ${fname(b.getFieldValue('NAME'))}(${args.join(', ')}) {\n${indent(body)}}`);
    } else {loose++;looseAt=looseAt||b.id;}
  }
  function custom_hat(b){
    const d=DEFS[b.type],f={};
    for(const a of d.args)f[a.n]=a.t==='field_number'?Number(b.getFieldValue(a.n))||0:String(b.getFieldValue(a.n));
    return d.gen(f,lang,g);
  }
  if(g.camLock&&hx){(events.onCameraMove=events.onCameraMove||[]).push('if (camLock) event.cancel();\n');}
  /* the lean is added to wherever the game wants the camera: this works on engine 1.0.1 and newer */
  if(g.camLean&&hx){(events.onCameraMove=events.onCameraMove||[]).push('event.position.x += leanX;\nevent.position.y += leanY;\n');}
  if(loose)g.warn(`${loose} block stack(s) are not under an Events block, so they never run.`,looseAt);
  g.block=null;
  for(const [id,name] of g.sprites)if(!isFile&&!g.made.has(id))g.warn(`Sprite “${name}” is used but this state never creates it.`,g.used.get(id));

  if(st.type==='substate'){
    const open=hx?'subCam = new FlxCamera();\nsubCam.bgColor = 0;\nFlxG.cameras.add(subCam, false);\ncameras = [subCam];\n':'';
    if(hx){(events.create=events.create||[]).unshift(open);(events.destroy=events.destroy||[]).push('FlxG.cameras.remove(subCam);\n');}
  }
  if(g.mouse&&hx)(events.create=events.create||[]).unshift('FlxG.mouse.visible = true;\n');

  /* the pickers */
  const picks=st.type==='song'&&hx?[[1,st.cast?.bf],[0,st.cast?.dad],[2,st.cast?.gf]].filter(x=>x[1]):[];
  if(picks.length||g.swap){
    funcs.push(`/* swap one side's character. 0 = opponent, 1 = player, 2 = girlfriend */
function useCharacter(kind, id) {
\tfor (line in strumLines.members) {
\t\tif (line.data.type != kind || line.characters.length == 0) continue;
\t\tvar old = line.characters[0];
\t\tvar spot = line.data.position != null ? line.data.position : ["dad", "boyfriend", "girlfriend"][kind];
\t\tvar next = new Character(0, 0, id, stage.isCharFlipped(spot, kind == 1));
\t\tstage.applyCharStuff(next, spot, 0);
\t\tremove(old);
\t\tline.characters[0] = next;
\t\tvar icon = kind == 1 ? iconP1 : (kind == 0 ? iconP2 : null);
\t\tif (icon != null) icon.setIcon(next.icon != null ? next.icon : next.curCharacter);
\t}
}`);
    if(picks.length)(events.postCreate=events.postCreate||[]).unshift(picks.map(([k,id])=>`useCharacter(${k}, ${q(id)});\n`).join(''));
  }
  if(st.bg&&(st.type==='state'||st.type==='substate')){
    const bg=hx?`var pickedBg = new FunkinSprite().loadGraphic(Paths.image(${q(st.bg)}));\nadd(pickedBg);\n`:'';
    if(bg)(events.create=events.create||[]).splice(st.type==='substate'?1:0,0,bg);
  }

  const vars=ws.getVariableMap().getAllVariables().map(v=>ident(v.getName(),'v_'));
  const timed=[...g.userShaders].filter(([,sh])=>usesTime(shCode(sh)));
  if(timed.length&&hx){
    (events.update=events.update||[]).unshift('shaderTime += elapsed;\n'+timed.map(([n])=>`if (sh_${n} != null) sh_${n}.iTime = shaderTime;\n`).join(''));
    g.helpers.set('shaderTime',{vars:['shaderTime = 0'],code:''});
  }
  if(g.bopAll&&hx){
    const all=[...[...g.userShaders.keys()].map(n=>'sh_'+n),...[...g.shaders].map(k=>'fx_'+k)];
    if(!all.length)g.warn('“bop every shader” has nothing to bop: turn a shader on in this same script.');
    g.helpers.set('bopShaders',{vars:['bopAll'],code:`/* strength 1 = the full effect, 0 = no effect */
function bopShaders(from, to, secs) {
\tif (bopAll != null) bopAll.cancel();
\tfadeShaders(1 - from);
\tbopAll = FlxTween.num(1 - from, 1 - to, secs, {ease: FlxEase.quadOut}, fadeShaders);
}

function fadeShaders(v) {
${all.map(x=>`\tif (${x} != null) ${x}.bn_fade = v;\n`).join('')}}`});
  }
  if(g.dialogue)(events.update=events.update||[]).unshift(hx?'updateDialogue();\n':'R.dialogueTick();\n');
  const decl=[];
  if(g.camLock&&hx)decl.push('var camLock = false;');
  if(g.camLean&&hx)decl.push('var leanX = 0;','var leanY = 0;');
  if(st.type==='substate'&&hx)decl.push('var subCam;');
  for(const h of g.helpers.values()){for(const v of h.vars)decl.push(`var ${v};`);if(h.code)funcs.push(h.code);}
  for(const x of g.lists)decl.push(`${hx?'var':'let'} ${x} = [];`);
  for(const v of vars)decl.push(`${hx?'var':'let'} ${v} = 0;`);
  for(const s of isFile?[...g.made].filter(x=>!g.file.declared.has(x)):g.sprites.keys())decl.push(`${hx?'var':'let'} ${s};`);
  const fns=CALLBACKS.filter(k=>events[k]).map(k=>`function ${k}(${sig[k]||''}) {\n${indent(events[k].join(''))}}`);
  const eng=(typeof engineVer==='function'?engineVer():'1.0.1');const head=hx?[...(isFile?[]:[`// ${st.name}.hx  (made with Blockname · Codename ${eng})`]),...[...g.imports].map(i=>`import ${i};`)].join('\n'):'"use strict";';
  let code=[head,decl.join('\n'),script.join('').replace(/\n$/,''),...funcs,...fns].filter(Boolean).join('\n\n')+'\n';
  if(!hx){
    const watch=[...ws.getVariableMap().getAllVariables().map(v=>[v.getName(),ident(v.getName(),'v_')]),...[...g.lists].map(x=>['list '+x.slice(2),x])];
    code+=`return {${[...CALLBACKS.filter(k=>events[k]),`__types:${JSON.stringify([...g.noteTypes])}`,`__vars:()=>[${watch.map(([n,id])=>`[${q(n)},${id}]`).join(',')}]`].join(',')}};`;
  }
  return {code,warnings:[...g.warnings],where:g.where,shaders:g.shaders};
}
