"use strict";
/* ---------- hand-written .hx boxes (stage and character editors) ---------- */
function hxTarget(kind){return kind==='stage'?stNow():ceNow();}

/* a variable-friendly sprite name from the stage, so snippets work as they are */
function hxSprite(){
  const s=stNow(),o=s?.items.find(x=>(x.kind==='image'||x.kind==='sprite')&&/^[A-Za-z_]\w*$/.test(x.name));
  return o?o.name:'mySprite';
}
const SNIPPETS={
  stage:[
    ['When the song loads',()=>`function postCreate() {\n\t${hxSprite()}.alpha = 0.8; // use the layer names from your stage\n}`],
    ['Sprite jumps every beat',()=>{const n=hxSprite();return `var jumpY = 0.0;\n\nfunction postCreate() {\n\tjumpY = ${n}.y;\n}\n\nfunction beatHit(curBeat) {\n\tFlxTween.cancelTweensOf(${n});\n\t${n}.y = jumpY - 20;\n\tFlxTween.tween(${n}, {y: jumpY}, 0.3, {ease: FlxEase.quadOut});\n}`;}],
    ['Camera bump every measure',()=>'function measureHit(curMeasure) {\n\tcamGame.zoom += 0.04;\n}'],
    ['Something at one beat',()=>"function beatHit(curBeat) {\n\tif (curBeat == 32) {\n\t\tcamGame.flash(0xFFFFFFFF, 0.5);\n\t}\n}"],
    ['Shake when the opponent sings',()=>'function onDadHit(event) {\n\tcamGame.shake(0.004, 0.1);\n}'],
    ['Every frame',()=>'function update(elapsed) {\n\t\n}'],
    ['3D behind the stage (1.1.0)',()=>'import foxlite.renderer.FoxRenderer;\nimport foxlite.loaders.FoxLoaderUtil;\nimport foxlite.FoxScene;\nimport foxlite.FoxCamera;\n\nvar scene3d;\n\nfunction postCreate() {\n\tFoxRenderer.initLibs();\n\tFoxLoaderUtil.initPathClass(Paths);\n\tscene3d = new FoxScene(FlxG.width, FlxG.height);\n\tscene3d.zoomFactor = 0;\n\tscene3d.scrollFactor.set(0, 0);\n\tinsert(0, scene3d);\n\tvar cam = new FoxCamera();\n\tcam.bgColor = 0xFF1A1A2E;\n\tcam.setPosition(0, 1.5, 6);\n\tscene3d.foxCameras.push(cam);\n}']
  ],
  character:[
    ['When the character loads',()=>'function postCreate() {\n\tcolor = 0xFFFFC0C0; // tint\n}'],
    ['Float up and down',()=>'var floatTime = 0.0;\n\nfunction update(elapsed) {\n\tfloatTime += elapsed;\n\ty += Math.sin(floatTime * 2) * 30 * elapsed;\n}'],
    ['Something every 4 beats',()=>"function beatHit(curBeat) {\n\tif (curBeat % 4 == 0) {\n\t\t// playAnim('hey', true);\n\t}\n}"],
    ['When an animation plays',()=>"function onPlayAnim(event) {\n\tif (event.animName == 'singUP') {\n\t\t\n\t}\n}"],
    ['Move where the camera looks',()=>'function onGetCamPos(event) {\n\tevent.y -= 50;\n}']
  ]
};

/* brackets and quotes, ignoring comments and text */
function hxProblem(code){
  const stack=[],close={')':'(',']':'[','}':'{'};let line=1;
  for(let i=0;i<code.length;i++){
    const c=code[i];
    if(c==='\n')line++;
    else if(c==='/'&&code[i+1]==='/'){while(i+1<code.length&&code[i+1]!=='\n')i++;}
    else if(c==='/'&&code[i+1]==='*'){const end=code.indexOf('*/',i+2);if(end<0)return `Line ${line}: a /* comment is never closed.`;line+=code.slice(i,end).split('\n').length-1;i=end+1;}
    else if(c==='"'||c==="'"){
      const from=line;for(i++;i<code.length&&code[i]!==c;i++){if(code[i]==='\\')i++;else if(code[i]==='\n')line++;}
      if(i>=code.length)return `Line ${from}: a ${c} quote is never closed.`;
    }
    else if(c==='('||c==='['||c==='{')stack.push([c,line]);
    else if(close[c]){const top=stack.pop();if(!top||top[0]!==close[c])return `Line ${line}: there is an extra or wrong “${c}”.`;}
  }
  if(stack.length){const [c,l]=stack[stack.length-1];return `Line ${l}: “${c}” is never closed.`;}
  return '';
}
/* things that would fail in the chosen engine */
function hxProblems(code,kind){
  const out=[],p=hxProblem(code);if(p)out.push(p);
  const bare=code.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm,'');
  if(engineVer()==='1.0.1'){
    if(/\bfoxlite\b|\bFox[A-Z]\w+/.test(bare))out.push('3D (FoxLite) needs engine 1.1.0.');
    if(/\bcameraFocusOffset\b/.test(bare))out.push('cameraFocusOffset does not exist in 1.0.1.');
    if(kind==='character'&&/function\s+(measureHit|postUpdate)\b/.test(bare))out.push('Character scripts in 1.0.1 never call measureHit or postUpdate.');
  }
  return out;
}

function hxBox(kind,id){
  const box=$(id),tools=document.createElement('div'),pick=document.createElement('select'),open=document.createElement('button'),file=document.createElement('input'),note=document.createElement('p');
  tools.className='row';note.className='codeNote';note.setAttribute('role','status');
  pick.setAttribute('aria-label','Insert example code');pick.add(new Option('Insert example code…',''));
  SNIPPETS[kind].forEach(([label],i)=>pick.add(new Option(label,i)));
  open.type='button';open.textContent='Open .hx';file.type='file';file.accept='.hx,text/plain';file.hidden=true;
  const blocks=document.createElement('button');blocks.type='button';blocks.textContent='🧩 Edit as blocks';blocks.className='go';
  blocks.onclick=()=>scriptBlocks(kind);
  tools.append(blocks,pick,open,file);box.before(tools);box.after(note);
  box.setAttribute('aria-label',kind+' script');box.wrap='off';
  const check=()=>{
    const t=hxTarget(kind),moved=!!t&&blockScript(kind,t.name)>=0;
    box.disabled=moved;pick.disabled=open.disabled=moved;blocks.textContent=moved?'🧩 Open its blocks':'🧩 Edit as blocks';
    if(moved){note.textContent='This script is in blocks now.';note.classList.remove('bad');return;}
    const list=box.value.trim()?hxProblems(box.value,kind):[];
    note.textContent=list.length?list.join(' '):box.value.trim()?'Brackets and quotes look fine.':'';
    note.classList.toggle('bad',list.length>0);
  };
  const save=()=>{const t=hxTarget(kind);if(!t)return;t.script=box.value;store();check();};
  let timer;
  box.addEventListener('input',()=>{const t=hxTarget(kind);if(t)t.script=box.value;clearTimeout(timer);timer=setTimeout(save,500);});
  box.addEventListener('change',save);
  box.addEventListener('keydown',e=>{
    const a=box.selectionStart,z=box.selectionEnd;
    if(e.key==='Tab'&&!e.shiftKey){e.preventDefault();box.setRangeText('\t',a,z,'end');save();}
    else if(e.key==='Enter'&&!e.isComposing){
      e.preventDefault();
      const before=box.value.slice(box.value.lastIndexOf('\n',a-1)+1,a);
      box.setRangeText('\n'+/^\s*/.exec(before)[0]+(/[{(\[]\s*$/.test(before)?'\t':''),a,z,'end');save();
    }
  });
  pick.onchange=()=>{
    const i=pick.value;pick.value='';if(i===''||!hxTarget(kind))return;
    const code=SNIPPETS[kind][i][1](),have=[...code.matchAll(/^function\s+(\w+)/gm)].map(m=>m[1]).find(n=>new RegExp('function\\s+'+n+'\\b').test(box.value));
    if(have){toast(`This script already has “${have}”. Add the lines inside it instead (a second one would replace the first).`);return;}
    /* imports have to sit at the top of the file */
    const imports=(code.match(/^import .*;\n/gm)||[]).filter(l=>!box.value.includes(l.trim())).join('');
    const body=code.replace(/^import .*;\n/gm,'').trim();
    box.value=imports+(box.value.trim()?box.value.trim()+'\n\n':imports?'\n':'')+body+'\n';
    save();
  };
  open.onclick=()=>file.click();
  file.onchange=async()=>{
    const f=file.files[0];file.value='';if(!f||!hxTarget(kind))return;
    if(box.value.trim()&&!confirm('Replace the script that is here with '+f.name+'?'))return;
    box.value=(await f.text()).slice(0,200000);save();
  };
  return check;
}
const hxChecks={stage:hxBox('stage','stHx'),character:hxBox('character','ceHx')};
