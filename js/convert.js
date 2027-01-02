"use strict";
/* ---------- Codename Engine mod .zip -> Blockname project ----------
   Stages and characters open in their editors. Everything else is carried
   along exactly as it was, so a downloaded mod keeps all of it. Scripts turn
   into blocks (hxblocks.js) when that can be done without changing them. */
const MOD_DIRS=/(^|\/)(data|songs|images|sounds|music|videos|models|shaders|fonts)\//;

/* the folder inside the zip that holds the mod: the one with the most files under it */
function modRoot(names){
  const count=new Map();
  for(const n of names){const m=MOD_DIRS.exec(n);if(m){const root=n.slice(0,m.index+m[1].length);count.set(root,(count.get(root)||0)+1);}}
  return [...count].sort((a,b)=>b[1]-a[1]||a[0].length-b[0].length)[0]?.[0];
}
async function readMod(zip,zipName){
  const entries=Object.values(zip.files).filter(x=>!x.dir&&!/(^|\/)(__MACOSX\/|\.DS_Store$|Thumbs\.db$)/.test(x.name));
  const root=modRoot(entries.map(x=>x.name));
  if(root===undefined)throw new Error('no mod folders (data, songs, images…) were found in it');
  const files=new Map();let skipped=0;
  for(const x of entries){
    const path=x.name.startsWith(root)?x.name.slice(root.length):'';
    if(!path||!OWN.test(path)){skipped++;continue;}
    files.set(path,await x.async('blob'));
  }
  const text=async p=>files.has(p)?files.get(p).text():'';
  const ini=await text('data/config/modpack.ini');
  const mod=/^\s*NAME\s*=\s*"?([^"\r\n]+)/mi.exec(ini)?.[1].trim()||root.split('/').filter(Boolean).pop()||zipName.replace(/\.zip$/i,'');

  /* a stage or character becomes editable only if it keeps its exact file name */
  const take=async(folder,read,list,keptAsFile)=>{
    const re=new RegExp(`^data/${folder}/([^/]+)\\.xml$`);
    for(const path of [...files.keys()].sort()){
      const name=re.exec(path)?.[1];if(!name)continue;
      let item=null;const xml=await text(path);
      if(list.length<30&&cleanName(name)===name){try{item=read(parseXml(xml),name);}catch(e){}}
      if(!item){keptAsFile.push(path);continue;}
      item.orig={xml,made:(folder==='stages'?stageXml:charXml)(item)};
      list.push(item);files.delete(path);
    }
  };
  const stages=[],chars=[],plain=[];
  await take('stages',stageFromXml,stages,plain);
  await take('characters',charFromXml,chars,plain);

  const songs=[...new Set([...files.keys()].map(p=>/^songs\/([^/]+)\/song\/Inst\.ogg$/i.exec(p)?.[1]).filter(Boolean))].sort();
  const song=songs.find(s=>cleanSong(s)===s)||'';
  let bpm=120;try{bpm=+JSON.parse(await text(`songs/${song}/meta.json`)).bpm||120;}catch(e){}
  const scripts=[...files.keys()].filter(p=>/\.(hx|hxs|hscript)$/i.test(p));
  let engine=project?.engine==='1.1.0'?'1.1.0':'1.0.1';
  for(const p of scripts)if(/\bfoxlite\./.test(await text(p))){engine='1.1.0';break;}
  /* every script that can be turned into blocks and back again becomes blocks */
  const states=[],asText=[];
  for(const path of scripts.sort()){
    const made=/\.hx$/i.test(path)?hxToState(path,await text(path)):null;
    if(made){states.push(made);files.delete(path);}else asText.push(path);
  }
  const p=valid({keep:true,engine,mod,song:{name:song,bpm},states:states.length?states:[blank('MyState')],stages,chars});
  return {p,files,report:{stages:stages.length,chars:chars.length,songs:songs.length,blocks:states.length,asText,files:files.size,plain,skipped}};
}

async function convertMod(file){
  toast('Reading the mod…');
  const {p,files,report}=await readMod(await JSZip.loadAsync(file),file.name);
  if(!mayReplace())return;
  if(assets.size&&!confirm(`Converting removes the ${assets.size} files you added to the current project, so they do not get mixed into this mod. (Press Save first if you want to keep them.) Continue?`))return;
  stop();
  for(const path of [...assets.keys()])removeAsset(path);
  for(const [path,blob] of files){register(path,blob);tx()?.put(blob,path);}
  atlases.clear();listAssets();use(p,false);refreshPickers();songChanged();store();
  const n=(v,word)=>`${v} ${word}${v===1?'':'s'}`;
  $('convText').textContent=`“${p.mod}” is now a Blockname project. ${n(report.stages,'stage')} and ${n(report.chars,'character')} open in their editors. `+
    (report.blocks?`${n(report.blocks,'script')} turned into blocks: pick one in the file list above the blocks. `:'')+
    (report.asText.length?`Kept as text because they could not be turned into blocks safely: ${report.asText.join(', ')}. `:'')+
    `${n(report.files-report.asText.length,'other file')} kept as they were (Assets, then Edit, changes a text file).`+
    (report.plain.length?` Kept as plain files: ${report.plain.join(', ')}.`:'')+(report.skipped?` ${n(report.skipped,'file')} outside the mod folder ${report.skipped===1?'was':'were'} left out.`:'');
  $('convDlg').showModal();
}
$('hConvert').onclick=()=>$('fConvert').click();
$('fConvert').onchange=async e=>{
  const f=e.target.files[0];e.target.value='';if(!f)return;
  try{await convertMod(f);}catch(err){alert('Could not convert that mod: '+err.message);}
};
$('convSave').onclick=()=>{$('convDlg').close();saveProject().catch(e=>alert(e.message));};
$('convClose').onclick=()=>$('convDlg').close();

/* ---------- edit a text file that came with the project ---------- */
let edPath='';
async function editFile(path){
  const blob=assets.get(path);if(!blob)return;
  if(blob.size>400000){toast('That file is too big to edit here.');return;}
  edPath=path;$('edName').textContent=path;$('edText').value=await blob.text();edCheck();$('fileEd').showModal();
}
function edCheck(){
  const code=$('edText').value;let note='';
  if(/\.(hx|hxs|hscript)$/i.test(edPath))note=hxProblems(code,'state').join(' ');
  else if(/\.json$/i.test(edPath)){try{JSON.parse(code);}catch(e){note='This is not valid JSON: '+e.message;}}
  else if(/\.xml$/i.test(edPath)&&new DOMParser().parseFromString(code,'text/xml').querySelector('parsererror'))note='This XML has a mistake in it (check the tags and quotes).';
  $('edNote').textContent=note;
}
$('edText').oninput=edCheck;
$('edText').onkeydown=e=>{if(e.key==='Tab'&&!e.shiftKey){e.preventDefault();e.target.setRangeText('\t',e.target.selectionStart,e.target.selectionEnd,'end');}};
$('edSave').onclick=()=>{
  const blob=new Blob([$('edText').value],{type:'text/plain'});
  register(edPath,blob);tx()?.put(blob,edPath);atlases.clear();refreshPickers();$('fileEd').close();toast('Saved '+edPath);
};
$('edCancel').onclick=()=>$('fileEd').close();
