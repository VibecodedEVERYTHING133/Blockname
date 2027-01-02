"use strict";
/* ---------- HScript (.hx) -> blocks ----------
   The script is split into statements. A line that a Blockname block writes
   exactly becomes that block; everything else becomes a "Code" block that
   holds the text. A script is only converted when turning the blocks back
   into code gives the same program, otherwise it stays a text file. */
cat('Code','#3b6ea5');
const oneLine=s=>String(s).replace(/[\r\n\u2028\u2029]+/g,' ');
const MODS=[['normal',''],['public','public '],['static','static '],['private','private '],['override','override ']];
def('Code','hx_func','%M function %N ( %A ) %DO',[D('M',MODS),T('N','create'),T('A',''),S('DO')],'st',(f,l,g)=>{
  const extra=g.file?.take(f.N)||'';return `${f.M}function ${f.N}(${f.A}) {\n${f.DO}${indent(extra)}}`;});
def('Code','hx_if','if %C then %DO',[T('C','curBeat % 4 == 0'),S('DO')],'st',f=>`if (${f.C}) {\n${f.DO}}`);
def('Code','hx_ifelse','if %C then %DO else %EL',[T('C','true'),S('DO'),S('EL')],'st',(f,l,g)=>{
  const e=g.block?.getInputTargetBlock?.('EL'),chain=e&&!e.getNextBlock()&&/^hx_if/.test(e.type); /* write "else if", not a block inside else */
  return `if (${f.C}) {\n${f.DO}} else ${chain?f.EL.replace(/^\t/gm,'').replace(/\n$/,''):`{\n${f.EL}}`}`;});
def('Code','hx_for','for %H do %DO',[T('H','i in 0...4'),S('DO')],'st',f=>`for (${f.H}) {\n${f.DO}}`);
def('Code','hx_while','while %C do %DO',[T('C','false'),S('DO')],'st',f=>`while (${f.C}) {\n${f.DO}}`);
def('Code','hx_switch','switch %E %DO',[T('E','curBeat'),S('DO')],'st',f=>`switch (${f.E}) {\n${f.DO}}`);
def('Code','hx_case','case %P : %DO',[T('P','8'),S('DO')],'st',f=>`case ${f.P}:\n${f.DO}`.replace(/\n$/,''));
def('Code','hx_default','any other case : %DO',[S('DO')],'st',f=>`default:\n${f.DO}`.replace(/\n$/,''));
def('Code','hx_try','try %DO if it fails (%E) %EL',[S('DO'),T('E','e'),S('EL')],'st',f=>`try {\n${f.DO}} catch (${f.E}) {\n${f.EL}}`);
def('Code','hx_var','%M %K %N %V',[D('M',MODS),D('K',[['var','var'],['final','final']]),T('N','thing'),T('V','= 0')],'st',(f,l,g)=>{g.file?.declared.add(/^\w+/.exec(f.N)?.[0]);return `${f.M}${f.K} ${f.N}${f.V?(/^[:,]/.test(f.V)?'':' ')+f.V:''};`;});
def('Code','hx_set','%T %O %V',[T('T','boyfriend.x'),D('O',['=','+=','-=','*=','/=','%=','??=','|=','&=']),T('V','0')],'st',f=>`${f.T} ${f.O} ${f.V};`);
def('Code','hx_do','run %C',[T('C','camGame.shake(0.01, 0.2)')],'st',f=>`${f.C};`);
def('Code','hx_callback','%A with %DO %B',[T('A','new FlxTimer().start(1, function(tmr)'),S('DO'),T('B',')')],'st',f=>`${f.A} {\n${f.DO}}${f.B};`);
def('Code','hx_return','return %V',[T('V','')],'st',f=>`return${f.V?' '+f.V:''};`);
def('Code','hx_import','import %P',[T('P','flixel.FlxSprite')],'st',f=>`import ${f.P};`);
def('Code','hx_comment','comment %T',[T('T','')],'st',f=>`// ${oneLine(f.T)}`);
def('Code','hx_expr','code %C',[T('C','health')],'value',f=>f.C);

/* the toolbox was built before these blocks existed */
toolbox.contents.find(x=>x.name==='Code').contents=CATS.Code.items;
ws.updateToolbox(toolbox);

/* ----- reading the code ----- */
const HX_TOKEN=/(\s+)|(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|("(?:\\[\s\S]|[^"\\])*"|'(?:\\[\s\S]|[^'\\])*')|(~\/(?:\\.|[^\/\\\n])*\/[a-z]*|0x[0-9a-fA-F]+|\d+(?:\.\d+)?(?:[eE][+-]?\d+)?|\.\d+|[A-Za-z_$][\w$]*|>>>=|\.\.\.|>>>|<<=|>>=|\?\?=|->|=>|==|!=|<=|>=|&&|\|\||\+\+|--|\+=|-=|\*=|\/=|%=|&=|\|=|\^=|\?\?|\?\.|<<|[^\s"'#`])/y;
function hxTokens(src){
  const out=[];let space=false,line=false,at=0;
  while(at<src.length){
    HX_TOKEN.lastIndex=at;const m=HX_TOKEN.exec(src);
    if(!m)throw new Error('unreadable');
    at=HX_TOKEN.lastIndex;
    if(m[1]){space=true;if(m[1].includes('\n'))line=true;continue;}
    const t={v:m[2]||m[3]||m[4],c:!!m[2],space,line:line||!out.length};
    if(m[3])t.v=t.v.replace(/\r?\n/g,'\\n');
    out.push(t);space=line=false;
  }
  return out;
}
const hxText=toks=>toks.filter(t=>!t.c).map((t,i)=>(i&&t.space?' ':'')+t.v).join('');
const OPEN={'(':')','[':']','{':'}'},SHUT=new Set([')',']','}']);
/* index of the bracket that closes the one at i */
function hxClose(t,i){
  const want=[];
  for(let j=i;j<t.length;j++){
    if(t[j].c)continue;
    if(OPEN[t[j].v])want.push(OPEN[t[j].v]);
    else if(SHUT.has(t[j].v)){if(want.pop()!==t[j].v)break;if(!want.length)return j;}
  }
  throw new Error('brackets');
}
/* first position from i where stop(token) is true outside any bracket */
function hxFind(t,i,stop){
  for(;i<t.length;i++){
    if(t[i].c)continue;
    if(stop(t[i].v))return i;
    if(OPEN[t[i].v])i=hxClose(t,i);
    else if(SHUT.has(t[i].v))throw new Error('brackets');
  }
  return t.length;
}
const skip=(t,i)=>{while(t[i]?.c)i++;return i;};
function expect(t,i,v){i=skip(t,i);if(t[i]?.v!==v)throw new Error('expected '+v);return i;}
function group(t,i){i=expect(t,i,'(');const end=hxClose(t,i);return {text:hxText(t.slice(i+1,end)),next:end+1};}
/* a body is { … } or one statement */
function body(t,i){
  i=skip(t,i);
  if(t[i]?.v==='{'){const end=hxClose(t,i);return {list:hxList(t.slice(i+1,end)),next:end+1};}
  const r=hxStatement(t,i);return {list:[r.node],next:r.next};
}
function hxList(t){
  const out=[];
  for(let i=0;i<t.length;){
    if(t[i].v===';'){i++;continue;}
    const r=hxStatement(t,i);out.push(r.node);i=r.next;
  }
  return out;
}
/* a line ends at ";", or after a closing "}" when the next line starts something new */
function hxEnd(t,i){
  for(;i<t.length;i++){
    if(t[i].c)continue;
    if(t[i].v===';')return i;
    if(OPEN[t[i].v]){
      const block=t[i].v==='{';i=hxClose(t,i);
      const n=t[skip(t,i+1)];
      if(block&&n?.line&&/^[A-Za-z_]/.test(n.v)&&!/^(else|catch|in|is)$/.test(n.v))return i+1;
    }else if(SHUT.has(t[i].v))throw new Error('brackets');
  }
  return t.length;
}
const ASSIGN=new Set(['=','+=','-=','*=','/=','%=','??=','|=','&=']);
function hxStatement(t,i){
  const x=t[i];
  if(x.c)return {node:{k:'comment',text:x.v.replace(/^\/\/\s?|^\/\*\s*|\s*\*\/$/g,'')},next:i+1};
  let mod='',j=i;
  if(MODS.some(m=>m[1]===x.v+' ')&&/^(var|final|function)$/.test(t[skip(t,i+1)]?.v)){mod=x.v+' ';j=skip(t,i+1);}
  const word=t[j].v;
  if(word==='function'&&/^[A-Za-z_]/.test(t[skip(t,j+1)]?.v||'')){
    const n=skip(t,j+1),args=group(t,n+1);
    const at=skip(t,args.next);let start=at;
    if(t[at]?.v===':')start=hxFind(t,at+1,v=>v==='{'); /* return type: HScript ignores it */
    const b=body(t,start);
    return {node:{k:'func',mod,name:t[n].v,args:args.text,body:b.list},next:b.next};
  }
  if(word==='if'){
    const c=group(t,j+1),then=body(t,c.next);
    let n=then.next;if(t[n]?.v===';')n++;
    const e=skip(t,n);
    if(t[e]?.v==='else'){const other=body(t,e+1);return {node:{k:'if',c:c.text,body:then.list,other:other.list},next:other.next};}
    return {node:{k:'if',c:c.text,body:then.list},next:then.next};
  }
  if(word==='for'||word==='while'){const h=group(t,j+1),b=body(t,h.next);return {node:{k:word,c:h.text,body:b.list},next:b.next};}
  if(word==='switch'){
    const open=hxFind(t,j+1,v=>v==='{'),end=hxClose(t,open),head=t.slice(j+1,open);
    const real=head.filter(a=>!a.c),wrapped=real[0]?.v==='('&&hxClose(real,0)===real.length-1;
    const inside=t.slice(open+1,end),cases=[];
    for(let p=0;p<inside.length;){
      const q0=inside[p];
      if(q0.c){cases.push({k:'comment',text:q0.v.replace(/^\/\/\s?|^\/\*\s*|\s*\*\/$/g,'')});p++;continue;}
      if(q0.v!=='case'&&q0.v!=='default')throw new Error('switch');
      let depth=0;const colon=hxFind(inside,p+1,v=>{if(v==='?')depth++;else if(v===':'){if(depth)depth--;else return true;}return false;});
      let stop=hxFind(inside,colon+1,v=>v==='case'||v==='default');
      cases.push({k:q0.v,p:hxText(inside.slice(p+1,colon)),body:hxList(inside.slice(colon+1,stop))});p=stop;
    }
    return {node:{k:'switch',c:hxText(wrapped?real.slice(1,-1):head),body:cases},next:end+1};
  }
  if(word==='try'){
    const b=body(t,j+1),c=expect(t,b.next,'catch'),h=group(t,c+1),o=body(t,h.next);
    return {node:{k:'try',body:b.list,e:h.text,other:o.list},next:o.next};
  }
  if(word==='{'){const end=hxClose(t,j);return {node:{k:'do',text:hxText(t.slice(j,end+1))},next:end+1};}
  if(word==='do'||word==='class'||word==='enum'||word==='else')throw new Error('not supported: '+word);

  /* everything else runs to the next ";" */
  const end=hxEnd(t,j),s=t.slice(j,end),next=t[end]?.v===';'?end+1:end;
  const real=s.filter(a=>!a.c);
  if(word==='import')return {node:{k:'import',text:hxText(real.slice(1))},next};
  if(word==='return')return {node:{k:'return',text:hxText(real.slice(1))},next};
  if((word==='var'||word==='final')&&real[1]){
    const eq=hxFind(real,2,v=>v==='='||v===':'||v===',');
    return {node:{k:'var',mod,kind:word,name:hxText(real.slice(1,eq)),value:hxText(real.slice(eq))},next};
  }
  /* a function written inside the line: show its body as blocks */
  for(let p=0;p<real.length;p++){
    const arrow=real[p].v==='->';
    if(!arrow&&(real[p].v!=='function'||real[p+1]?.v!=='('))continue;
    const open=arrow?p+1:hxClose(real,p+1)+1;
    if(real[open]?.v!=='{')break;
    const shut=hxClose(real,open),a=s.indexOf(real[open]),b=s.indexOf(real[shut]);
    return {node:{k:'callback',a:hxText(s.slice(0,a)),body:hxList(s.slice(a+1,b)),b:hxText(s.slice(b+1))},next};
  }
  const eq=hxFind(real,0,v=>ASSIGN.has(v));
  if(eq>0&&eq<real.length)return {node:{k:'set',target:hxText(real.slice(0,eq)),op:real[eq].v,value:hxText(real.slice(eq+1)),toks:real},next};
  return {node:{k:'do',text:hxText(real),toks:real},next};
}

/* two scripts are the same program if this matches: layout, comments, ";" and plain quotes do not count */
function hxSame(src){
  const flat=s=>{try{return hxTokens(s).filter(t=>!t.c&&t.v!==';').map(t=>/^'[^'"$\\]*'$/.test(t.v)?'"'+t.v.slice(1,-1)+'"':t.v).join(' ');}catch(e){return s;}};
  const walk=n=>Array.isArray(n)?n.filter(x=>x.k!=='comment').map(walk):Object.fromEntries(Object.entries(n).filter(([k])=>k!=='toks').map(([k,v])=>[k,k==='k'||k==='mod'?v:Array.isArray(v)?walk(v):flat(v)]));
  return JSON.stringify(walk(hxList(hxTokens(src))));
}

/* ----- lines that an ordinary Blockname block writes exactly ----- */
let hxTemplates=null;
const flatTok=v=>/^'[^'"$\\]*'$/.test(v)?'"'+v.slice(1,-1)+'"':v;
/* run a block's generator away from any project; null if it needs more than the lines it returns */
function trial(type,f){
  let side=false;
  const touch=()=>{side=true;};
  const g={type:'file',imports:{add:touch},helpers:{set:touch,get:()=>undefined,has:()=>false},shaders:{add:touch},userShaders:{set:touch,get:()=>undefined,has:()=>false},lists:{add:touch},noteTypes:{add:touch},
    spr:n=>String(n),col:c=>{const m=/^#?([0-9a-f]{6})$/i.exec(c);if(!m)side=true;return m?'0xFF'+m[1].toUpperCase():'0';},warn:touch};
  const keys=Object.keys(g);
  try{
    const code=DEFS[type].gen(f,'hx',g);
    if(side||Object.keys(g).length!==keys.length||typeof code!=='string'||/[{]\n|\/\/|\/\*/.test(code))return null;
    return hxList(hxTokens(code));
  }catch(e){return null;}
}
function makeTemplates(){
  const out=[];
  for(const [type,d] of Object.entries(DEFS)){
    if(d.kind!=='st'||/^(hx_|fl_|fox_|ad_code|ad_note)/.test(type)||d.args.some(a=>a.t==='input_statement'))continue;
    let sets=[{}];
    for(const a of d.args.filter(a=>a.t==='field_dropdown'))sets=sets.flatMap(s=>a.o.slice(0,60).map(o=>({...s,[a.n]:o[1]}))).slice(0,200);
    for(const fixed of sets){
      const f={...fixed},holes={};let n=0;
      for(const a of d.args){
        if(a.t==='field_dropdown')continue;
        const mark=a.t==='field_number'?987000+(++n):`HOLE${++n}x`;f[a.n]=mark;holes[mark]={name:a.n,arg:a};
      }
      const lines=trial(type,f);
      if(!lines?.length||!lines.every(x=>x.toks))continue;
      const weight=lines.reduce((s,x)=>s+x.toks.filter(t=>!/HOLE|^987/.test(t.v)).length,0);
      if(weight<3)continue;
      out.push({type,fixed,holes,lines,weight});
    }
  }
  return out.sort((a,b)=>b.lines.length-a.lines.length||b.weight-a.weight);
}
/* match one template line against one script line, filling in the values */
function matchLine(pat,got,holes,found){
  let j=0;
  for(let i=0;i<pat.length;i++){
    const p=pat[i].v,quoted=/^"(HOLE\d+x)"$/.exec(p)?.[1],hole=holes[quoted||p];
    if(!hole){if(!got[j]||flatTok(got[j].v)!==flatTok(p))return false;j++;continue;}
    let value,a=hole.arg;
    if(a.t==='input_value'){
      const after=pat[i+1]?.v;let end;
      try{end=after===undefined?got.length:hxFind(got,j,v=>v===after||v===',');}catch(e){
        try{ /* stop at the bracket that closes the call around the value */
          let depth=0;for(end=j;end<got.length;end++){const v=got[end].v;if(!depth&&(v===after||v===','))break;if(OPEN[v])depth++;else if(SHUT.has(v))depth--;}
        }catch(x){return false;}
      }
      if(end<=j)return false;value=got.slice(j,end);j=end;
    }else{
      const v=got[j]?.v;j++;
      if(quoted){if(!/^"[^"\\]*"$|^'[^'"$\\]*'$/.test(v||''))return false;value=v.slice(1,-1);}
      else if(a.t==='field_number'){if(!/^\d+(\.\d+)?$/.test(v||''))return false;value=+v;}
      else{if(!/^[A-Za-z_]\w*$/.test(v||''))return false;value=v;}
    }
    const key=hole.name,text=a.t==='input_value'?hxText(value):value;
    if(key in found&&String(a.t==='input_value'?hxText(found[key]):found[key])!==String(text))return false;
    found[key]=value;
  }
  return j===got.length;
}
function friendly(list,i){
  hxTemplates=hxTemplates||makeTemplates();
  for(const tp of hxTemplates){
    const found={};
    if(!tp.lines.every((line,n)=>list[i+n]?.toks&&matchLine(line.toks,list[i+n].toks,tp.holes,found)))continue;
    const d=DEFS[tp.type],f={...tp.fixed},fields={...tp.fixed},inputs={};
    for(const a of d.args){
      if(a.t==='field_dropdown')continue;
      let v=found[a.n];
      if(v===undefined){v=a.d??a.shadow??0;found[a.n]=v;}
      if(a.t!=='input_value'){f[a.n]=fields[a.n]=v;continue;}
      const text=Array.isArray(v)?hxText(v):String(v);f[a.n]=text;
      inputs[a.n]={block:/^\d+(\.\d+)?$/.test(text)&&String(Number(text))===text?{type:'math_number',fields:{NUM:+text}}
        :/^"[^"\\]*"$/.test(text)?{type:'text',fields:{TEXT:text.slice(1,-1)}}:{type:'hx_expr',fields:{C:text}}};
    }
    /* the block has to write these very lines back */
    const again=trial(tp.type,f),norm=a=>a.map(x=>x.toks?.map(t=>flatTok(t.v)).join(' ')).join(';');
    if(!again||norm(again)!==norm(list.slice(i,i+tp.lines.length)))continue;
    return {block:{type:tp.type,fields,inputs},used:tp.lines.length};
  }
  return null;
}

/* ----- statements -> block chain ----- */
function hxChain(list){
  const out=[];
  for(let i=0;i<list.length;){
    const n=list[i],fit=n.toks&&friendly(list,i);
    if(fit){out.push(fit.block);i+=fit.used;continue;}
    out.push(hxBlock(n));i++;
  }
  for(let i=out.length-2;i>=0;i--)out[i].next={block:out[i+1]};
  return out[0];
}
const into=list=>{const b=list&&hxChain(list);return b?{block:b}:undefined;};
function hxBlock(n){
  const b=(type,fields={},st={})=>({type,fields,inputs:Object.fromEntries(Object.entries(st).map(([k,v])=>[k,into(v)]).filter(x=>x[1]))});
  switch(n.k){
    case 'comment':return b('hx_comment',{T:oneLine(n.text)});
    case 'func':return b('hx_func',{M:n.mod,N:n.name,A:n.args},{DO:n.body});
    case 'if':return n.other?b('hx_ifelse',{C:n.c},{DO:n.body,EL:n.other}):b('hx_if',{C:n.c},{DO:n.body});
    case 'for':return b('hx_for',{H:n.c},{DO:n.body});
    case 'while':return b('hx_while',{C:n.c},{DO:n.body});
    case 'switch':return b('hx_switch',{E:n.c},{DO:n.body});
    case 'case':return b('hx_case',{P:n.p},{DO:n.body});
    case 'default':return b('hx_default',{},{DO:n.body});
    case 'try':return b('hx_try',{E:n.e},{DO:n.body,EL:n.other});
    case 'var':return b('hx_var',{M:n.mod,K:n.kind,N:n.name,V:n.value});
    case 'set':return b('hx_set',{T:n.target,O:n.op,V:n.value});
    case 'callback':return b('hx_callback',{A:n.a,B:n.b},{DO:n.body});
    case 'return':return b('hx_return',{V:n.text});
    case 'import':return b('hx_import',{P:n.text});
  }
  return b('hx_do',{C:n.text});
}
/* "To blocks" on a script that is still a text file (Assets tab) */
async function hxFromAsset(path){
  const made=hxToState(path,await assets.get(path).text());
  if(!made){toast('This script could not be turned into blocks without changing it, so it stays as text.');return;}
  if(project.states.some(s=>fileName(s)===fileName(made))){toast('There is already a script or state with this file name.');return;}
  snapshot();project.states.push(made);removeAsset(path);listAssets();show(project.states.length-1);store();toast('Turned into blocks: '+path);
}
/* block mode for the stage and character editors: their script becomes a page of blocks */
const scriptPath=(kind,name)=>`data/${kind==='stage'?'stages':'characters'}/${name}.hx`;
const blockScript=(kind,name)=>project.states.findIndex(s=>s.type==='file'&&s.path===scriptPath(kind,name));
function scriptBlocks(kind){
  const t=hxTarget(kind);if(!t)return;
  let at=blockScript(kind,t.name);
  if(at<0){
    const path=scriptPath(kind,t.name);let made;
    if((t.script||'').trim()){
      made=hxToState(path,t.script);
      if(!made){toast('This script cannot be turned into blocks without changing it, so it stays as text. Check it for mistakes first.');return;}
    }else{
      const starts=kind==='stage'?['ev_post','ev_beat']:['ev_post','ev_update'];
      made={...blank('Script'),type:'file',path,blocks:{blocks:{languageVersion:0,blocks:starts.map((type,i)=>({type,x:30,y:30+i*150}))}}};
    }
    snapshot();project.states.push(made);t.script='';at=project.states.length-1;
  }else snapshot();
  $(kind==='stage'?'stClose':'ceClose').click();
  show(at);store();toast('Blocks for '+fileName(project.states[at])+'. Pick it again in the list above the blocks.');
}
/* the blocks follow their stage or character when it is renamed or deleted */
function moveScript(kind,from,to){
  const i=blockScript(kind,from);if(i<0)return;
  if(to){project.states[i].path=scriptPath(kind,to);delete project.states[i].orig;}
  else if(project.states.length>1){project.states.splice(i,1);if(cur>=i&&cur>0)cur--;}
  else project.states[i]=blank('MyState');
  show(Math.min(cur,project.states.length-1));
}
/* one script file -> a "script" entry of the project, or null to keep it as text */
function hxToState(path,src){
  const w=new Blockly.Workspace();
  try{
    const top=hxChain(hxList(hxTokens(src)));if(!top)return null;
    const blocks={blocks:{languageVersion:0,blocks:[{...top,x:30,y:30}]}};
    Blockly.serialization.workspaces.load(blocks,w);
    const state={...blank('Script'),type:'file',path,blocks:Blockly.serialization.workspaces.save(w)};
    const made=generate(w,state,'hx').code;
    if(hxSame(made)!==hxSame(src))return null;
    state.orig={xml:src,made};return state;
  }catch(e){return null;}
  finally{w.dispose();}
}
