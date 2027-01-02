"use strict";
/* ---------- check my mod ---------- */
function checkMod(){
  snapshot();
  const out=[],add=(where,text)=>out.push([where,text]);
  const has=p=>assets.has(p)||game.has(p),loaded=game.size>0;
  const names=project.states.map(fileName);
  project.states.forEach((s,i)=>{
    const where=fileName(s)+'.hx';
    for(const w of withState(i,w=>generate(w,{...s,name:fileName(s)},'hx')).warnings)add(where,w);
    if(names.indexOf(names[i])!==i)add(where,'Two states have this file name. The mod cannot be downloaded until you rename one.');
    if(s.type==='song'&&s.song&&loaded&&!has(`songs/${s.song}/song/Inst.ogg`))add(where,`It only runs in the song “${s.song}”, which was not found. Check the spelling.`);
  });
  for(const c of project.chars||[]){
    const where='Character '+c.name;
    if(!c.sprite)add(where,'No spritesheet picked.');
    else if(!has(`images/characters/${c.sprite}.png`)&&!has(`images/characters/${c.sprite}/Animation.json`))add(where,loaded?`The picture “${c.sprite}” was not found.`:`The picture “${c.sprite}” is not loaded here, so it could not be checked.`);
    const missing=POSES.filter(p=>!c.anims.some(a=>(a.name===p||(p==='idle'&&a.name==='danceLeft'))&&a.anim));
    if(missing.length)add(where,'Missing animations: '+missing.join(', ')+'.');
    if(c.anims.some(a=>!a.anim))add(where,'Some animations have no spritesheet animation picked.');
  }
  for(const [kind,list] of [['stage',project.stages],['character',project.chars]])for(const x of list||[])
    if((x.script||'').trim())for(const text of hxProblems(x.script,kind))add(x.name+'.hx',text);
  for(const s of project.stages||[])for(const o of s.items)if(o.kind==='sprite'&&!has(`images/${o.image}.png`))add('Stage '+s.name,loaded?`The picture “${o.image}” was not found.`:`The picture “${o.image}” is not loaded here, so it could not be checked.`);
  for(const w of project.weeks||[]){
    const where='Week '+w.name;
    if(!w.songs.length)add(where,'It has no songs, so the game will skip it.');
    if(loaded)for(const song of w.songs)if(!has(`songs/${song}/song/Inst.ogg`))add(where,`The song “${song}” was not found.`);
  }
  for(const song of new Set([...assets.keys()].map(p=>/^songs\/([^/]+)\//.exec(p)?.[1]).filter(Boolean)))
    if(assets.has(`songs/${song}/song/Voices.ogg`)&&!has(`songs/${song}/song/Inst.ogg`))add('Song '+song,'It has Voices.ogg but no Inst.ogg.');
  return out;
}
function showNotes(head,list){
  $('chkHead').textContent=head;const box=$('chkList');box.innerHTML='';
  for(const text of list){const li=document.createElement('li');li.textContent=text;box.append(li);}
  $('chk').hidden=false;$('chkClose').focus();
}
$('bCheck').onclick=()=>{
  stop();const out=checkMod(),box=$('chkList');box.innerHTML='';
  $('chkHead').textContent=out.length?`${out.length} thing${out.length>1?'s':''} to look at`:'No problems found';
  for(const [where,text] of out){const li=document.createElement('li'),b=document.createElement('b');b.textContent=where+': ';li.append(b,text);box.append(li);}
  $('chk').hidden=false;$('chkClose').focus();
};
$('chkClose').onclick=()=>{$('chk').hidden=true;};
$('chk').addEventListener('keydown',e=>{if(e.key==='Escape')$('chk').hidden=true;});
