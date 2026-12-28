"use strict";
/* ---------- song timeline ---------- */
const tl={t:0,view:0,span:12,audio:null,notes:[],cams:[],changes:[],length:60,wave:null,key:'',markers:[],drag:null};
let tlWanted=false,ac=null,master=null;
const songFile=p=>assets.get(p)||game.get(p);
/* music and vocals start on the same sample of one audio clock, so they cannot drift apart,
   and the playhead is read from that same clock */
function songPlayer(blobs){
  if(!ac){ac=new AudioContext();master=ac.createGain();master.connect(ac.destination);master.gain.value=$('mute').checked?0:1;}
  let buffers=[],sources=[],offset=0,startedAt=null,token=0;
  const player={
    duration:0,first:null,
    ready:Promise.all(blobs.map(b=>b.arrayBuffer().then(a=>ac.decodeAudioData(a)))).then(d=>{buffers=d;player.first=d[0];player.duration=d[0].duration;}),
    play(t){
      this.stop();offset=t;const mine=token;
      Promise.all([ac.resume(),this.ready]).then(()=>{
        if(mine!==token)return;
        startedAt=ac.currentTime+.05;
        sources=buffers.map(buf=>{const src=ac.createBufferSource();src.buffer=buf;src.connect(master);src.start(startedAt,Math.min(offset,buf.duration));return src;});
      }).catch(()=>toast('This browser could not play that audio file.'));
    },
    stop(){token++;startedAt=null;sources.forEach(x=>{try{x.stop();}catch(e){}});sources=[];},
    /* stays put until the sound really starts; allows for the delay to the speakers */
    get currentTime(){return startedAt===null?offset:offset+Math.max(0,ac.currentTime-startedAt-(ac.outputLatency||ac.baseLatency||0));}
  };
  return player;
}
const readJson=async p=>{const b=songFile(p);if(!b)return null;try{return JSON.parse((await b.text()).replace(/^\uFEFF/,''));}catch(e){return null;}};
function tempo(chart){
  const list=[{time:0,step:0,bpm:project.song.bpm}];
  for(const e of [...(chart?.events||[])].sort((a,b)=>a.time-b.time)){
    const bpm=+e.params?.[e.name==='BPM Change'?0:-1];if(!bpm)continue;
    const last=list[list.length-1],time=e.time/1000;
    list.push({time,step:last.step+(time-last.time)*last.bpm/15,bpm});
  }
  tl.changes=list;
}
const changeAt=(k,v)=>{let c=tl.changes[0];for(const x of tl.changes)if(x[k]<=v)c=x;return c;};
const stepAt=t=>{const c=changeAt('time',t);return c?c.step+(t-c.time)*c.bpm/15:0;};
const timeAt=n=>{const c=changeAt('step',n);return c?c.time+(n-c.step)*15/c.bpm:0;};

let loadId=0;
async function songChanged(){
  if(!project)return;
  const id=++loadId,name=project.song.name,dir=`songs/${name}/`;
  const meta=await readJson(dir+'meta.json');
  if(id!==loadId)return;
  if(meta&&!assets.has(dir+'song/Inst.ogg')&&+meta.bpm)project.song.bpm=+meta.bpm;
  const chart=name?await readJson(dir+'charts/normal.json')||await readJson(dir+'charts/hard.json'):null;
  if(id!==loadId)return;
  tl.chart=chart;tempo(chart);
  tl.cams=(chart?.events||[]).filter(e=>e.name==='Camera Movement').map(e=>({time:e.time/1000,who:+e.params?.[0]||0})).sort((a,b)=>a.time-b.time);
  tl.notes=(chart?.strumLines||[]).filter(x=>x.type===0||x.type===1).flatMap(x=>(x.notes||[]).map(n=>({time:n.time/1000,len:(n.sLen||0)/1000,dir:((n.id%4)+4)%4,player:x.type===1}))).sort((a,b)=>a.time-b.time);
  const inst=name&&songFile(dir+'song/Inst.ogg'),voices=name&&songFile(dir+'song/Voices.ogg');
  const key=[name,inst?.size,voices?.size].join('|');
  if(key!==tl.key){
    if(run?.song)stop();
    tl.key=key;tl.wave=null;tl.t=0;tl.view=0;tl.length=60;
    tl.audio?.stop();
    tl.audio=inst?songPlayer(voices?[inst,voices]:[inst]):null;
    if(tl.audio){
      const player=tl.audio;
      player.ready.then(()=>{
        if(player!==tl.audio)return;
        const d=player.first,ch=d.getChannelData(0),per=Math.floor(d.sampleRate/50),w=[];
        for(let i=0;i<ch.length;i+=per){let m=0;for(let j=i;j<i+per&&j<ch.length;j+=8)m=Math.max(m,Math.abs(ch[j]));w.push(m);}
        tl.wave=w;tl.length=d.duration;drawTimeline();
      }).catch(()=>{if(player===tl.audio){tl.audio=null;toast('That audio file could not be read. Use an .ogg file.');}});
    }
  }
  if(!tl.audio)tl.length=Math.max(timeAt(512),(tl.notes[tl.notes.length-1]?.time||0)+4);
  $('tSong').value=name;$('tBpm').value=project.song.bpm;
  $('tSongs').innerHTML=[...new Set([...game.keys(),...assets.keys()].filter(p=>p.startsWith('songs/')).map(p=>p.split('/')[1]))].sort().map(n=>`<option value="${cleanSong(n)}">`).join('');
  $('tInfo').textContent=!name?'No song picked: events run in every song, and the preview uses a click track.':
    tl.audio?`${name}: ${assets.has(dir+'song/Inst.ogg')?'your song, added to the mod download':'game song, not copied into your mod'}. ${tl.notes.length?tl.notes.length+' chart notes.':'No chart yet: make one in the engine’s chart editor.'}`:
    `No music for “${name}” yet. Press Music, or load your game assets to use a game song.`;
  drawTimeline();
}
function emptyChart(){
  const line=(type,position,character,visible)=>({type,position,characters:[character],keyCount:4,visible,notes:[]});
  return {codenameChart:true,chartVersion:'1.6.0',stage:'stage',scrollSpeed:2,noteTypes:[],events:[],strumLines:[line(0,'dad','dad',true),line(1,'boyfriend','bf',true),line(2,'girlfriend','gf',false)]};
}
function setSongName(v){
  snapshot();const old=project.song.name,name=cleanSong(v);
  project.song.name=name;project.states.forEach(s=>{if(s.type==='song'&&(s.song===old||!s.song))s.song=name;});
  show(cur);songChanged();
}
/* events live in a gameplay state: go to one, or make one */
function ensureSongState(){
  if(project.states[cur].type==='song')return;
  snapshot();let i=project.states.findIndex(s=>s.type==='song'&&(!s.song||s.song===project.song.name));
  if(i<0){let name='SongEvents',n=2;while(project.states.some(s=>s.name===name))name='SongEvents'+n++;
    project.states.push({...blank(name),type:'song',song:project.song.name});i=project.states.length-1;}
  show(i);
}
function openTimeline(on){
  $('tl').hidden=!on;$('bTl').classList.toggle('on',on);
  if(on){if(tl.changes[0]?.bpm!==project.song.bpm||tl.key.split('|')[0]!==project.song.name)songChanged();else drawTimeline();}
}
function cueSong(){
  if(tl.t>=tl.length-.05)tl.t=0;
  run.song={t:tl.t,note:tl.notes.findIndex(n=>n.time>=tl.t-.02)};if(run.song.note<0)run.song.note=tl.notes.length;
  run.step=Math.ceil(stepAt(tl.t)-.01)-1;
  run.song.from=performance.now()-tl.t*1000;tl.audio?.play(tl.t);
  $('tPlay').textContent='❚❚ Pause';
}
function pauseSong(){tl.audio?.stop();$('tPlay').textContent='▶ Play';}
function songTick(layer,dt){
  const s=run.song;
  s.t=tl.audio?tl.audio.currentTime:(performance.now()-s.from)/1000; /* never add up frame times: slow frames would lose time */
  tl.t=s.t;
  if(s.t>=tl.length){stop();log('song finished');return null;}
  if(layer.game){let turn=-1;for(const c of tl.cams){if(c.time>s.t)break;turn=c.who;}layer.turn=turn;}
  while(s.note<tl.notes.length&&tl.notes[s.note].time<=s.t){
    const n=tl.notes[s.note++];if(!layer.game)continue;
    if(n.player){if($('tAuto').checked)playerHit(layer,n.dir);}
    else{layer.engine.dad.playAnim(SING[n.dir]);layer.arrows.cpu[n.dir].press=.15;layer.s.onDadHit?.({direction:n.dir});}
  }
  if(s.t>tl.view+tl.span*.8||s.t<tl.view)tl.view=Math.max(0,s.t-tl.span*.2);
  drawTimeline();
  return Math.floor(stepAt(s.t)+1e-6);
}
function click(strong){
  try{ac=ac||new AudioContext();const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=strong?1320:880;g.gain.setValueAtTime(.12,ac.currentTime);g.gain.exponentialRampToValueAtTime(.001,ac.currentTime+.06);o.connect(g).connect(ac.destination);o.start();o.stop(ac.currentTime+.07);}catch(e){}
}
const tc=$('tCanvas');
const xOf=t=>(t-tl.view)/tl.span*tc.clientWidth, tOf=x=>tl.view+x/tc.clientWidth*tl.span;
function markers(){
  return ws.getTopBlocks(false).flatMap(b=>{
    const f={ev_atbeat:['N',4],ev_atstep:['N',1],ev_between:['A',1]}[b.type];
    if(!f)return [];
    const step=Number(b.getFieldValue(f[0]))*f[1];
    return [{id:b.id,field:f[0],unit:f[1],step,end:b.type==='ev_between'?Number(b.getFieldValue('B')):null,label:b.getInputTargetBlock('DO')?.type.split('_').slice(1).join(' ')||'empty'}];
  }).sort((a,b)=>a.step-b.step);
}
function drawTimeline(){
  if($('tl').hidden||!tl.changes.length)return;
  const W=tc.clientWidth,H=128,d=window.devicePixelRatio||1;if(!W)return;
  if(tc.width!==Math.round(W*d)){tc.width=Math.round(W*d);tc.height=H*d;}
  const c=tc.getContext('2d');c.setTransform(d,0,0,d,0,0);c.fillStyle='#0a0818';c.fillRect(0,0,W,H);
  if(tl.wave){c.fillStyle='#2c2460';for(let x=0;x<W;x+=2){const v=tl.wave[Math.floor(tOf(x)*50)]||0;c.fillRect(x,58-v*32,1.5,v*64);}}
  const px=W/(stepAt(tl.view+tl.span)-stepAt(tl.view));
  c.font='11px system-ui,sans-serif';
  for(let n=Math.max(0,Math.floor(stepAt(tl.view)));n<=stepAt(tl.view+tl.span);n++){
    const bar=n%16===0,beat=n%4===0;if(!beat&&px<6)continue;if(!bar&&px*4<6)continue;
    const x=Math.round(xOf(timeAt(n)))+.5;
    c.strokeStyle=bar?'#8d80d9':beat?'#3d3470':'#221c45';c.beginPath();c.moveTo(x,bar?0:18);c.lineTo(x,H);c.stroke();
    c.fillStyle='#a9a2d6';if(bar)c.fillText(px*4>110?`beat ${n/4} · step ${n}`:`beat ${n/4}`,x+4,12);else if(beat&&px*4>34)c.fillText(n/4,x+3,12);
  }
  for(const n of tl.notes){
    if(n.time+n.len<tl.view||n.time>tl.view+tl.span)continue;
    const x=xOf(n.time),y=(n.player?48:24)+n.dir*5;
    c.fillStyle=['#ff4fa3','#38d9ff','#3ddc84','#ffd166'][n.dir];c.fillRect(x,y,Math.max(3,n.len/tl.span*W),4);
  }
  tl.markers=markers();
  tl.markers.forEach((m,i)=>{
    const x=xOf(timeAt(m.step)),y=80+(i%2)*23;m.box=null;
    const end=m.end===null?x:xOf(timeAt(m.end+1));
    const text=`${m.step} ${m.label}`,w=Math.max(c.measureText(text).width+10,end-x);
    if(x+w<0||x>W)return;
    m.box={x,y,w,h:20};
    c.fillStyle='#e8b400';c.fillRect(x,y,w,20);c.fillRect(x,18,2,y-18);c.fillStyle='#1b1400';c.fillText(text,x+5,y+14);
  });
  c.fillStyle='#fff';c.fillRect(xOf(tl.t)-1,0,2,H);
  const step=Math.floor(stepAt(tl.t)+1e-6),m=Math.floor(tl.t/60);
  $('tPos').textContent=`${m}:${(tl.t%60).toFixed(1).padStart(4,'0')}  measure ${Math.floor(step/16)}  beat ${Math.floor(step/4)}  step ${step}`;
}
const snapStep=t=>{const n=+$('tSnap').value;return Math.max(0,Math.round(stepAt(t)/n)*n);};
function seek(t){
  const was=!!run?.song;if(was)stop();
  tl.t=Math.min(Math.max(0,t),tl.length);
  if(tl.t<tl.view||tl.t>tl.view+tl.span)tl.view=Math.max(0,tl.t-tl.span*.2);
  if(was)play();else drawTimeline();
}
tc.addEventListener('pointerdown',e=>{
  const r=tc.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
  const m=[...tl.markers].reverse().find(m=>m.box&&x>=m.box.x&&x<=m.box.x+m.box.w&&y>=m.box.y&&y<=m.box.y+m.box.h);
  tc.setPointerCapture(e.pointerId);tc.focus();
  if(m){const b=ws.getBlockById(m.id);ws.centerOnBlock(m.id);b?.select?.();tl.drag={m,x,moved:false};Blockly.Events.setGroup(true); /* one undo per drag */}
  else{tl.drag={seek:true};seek(tOf(x));}
});
tc.addEventListener('pointermove',e=>{
  const g=tl.drag;if(!g)return;const x=e.clientX-tc.getBoundingClientRect().left;
  if(g.seek){if(!run?.song)seek(tOf(x));return;}
  if(!g.moved&&Math.abs(x-g.x)<5)return;g.moved=true;
  const b=ws.getBlockById(g.m.id);if(!b)return;
  const n=Math.round(snapStep(tOf(x))/g.m.unit);
  if(g.m.end!==null)b.setFieldValue(n+(Number(b.getFieldValue('B'))-Number(b.getFieldValue('A'))),'B');
  b.setFieldValue(n,g.m.field);
  snapshot();refresh();
});
for(const n of ['pointerup','pointercancel'])tc.addEventListener(n,()=>{tl.drag=null;Blockly.Events.setGroup(false);});
tc.addEventListener('wheel',e=>{e.preventDefault();tl.view=Math.min(Math.max(0,tl.view+(e.deltaX||e.deltaY)/600*tl.span),Math.max(0,tl.length-tl.span/2));drawTimeline();},{passive:false});
tc.addEventListener('keydown',e=>{const d={ArrowLeft:-1,ArrowRight:1}[e.key];if(!d)return;e.preventDefault();seek(timeAt(snapStep(tl.t)+d*+$('tSnap').value));});
$('bTl').onclick=()=>{tlWanted=$('tl').hidden;openTimeline(tlWanted);};
$('tPlay').onclick=()=>{if(run?.song){stop();return;}ensureSongState();play();};
$('tStart').onclick=()=>{tl.view=0;seek(0);};
$('tIn').onclick=()=>{tl.span=Math.max(3,tl.span/1.6);tl.view=Math.max(0,tl.t-tl.span*.3);drawTimeline();};
$('tOut').onclick=()=>{tl.span=Math.min(120,tl.span*1.6);tl.view=Math.max(0,tl.t-tl.span*.3);drawTimeline();};
const addEvent=(child,what)=>{
  const step=snapStep(tl.t);ensureSongState();
  const low=Math.max(0,...ws.getTopBlocks(false).map(b=>b.getBoundingRectangle().bottom));
  const b=Blockly.serialization.blocks.append({type:'ev_atstep',fields:{N:step},x:20,y:low+40,inputs:{DO:{block:child}}},ws,{recordUndo:true});
  snapshot();refresh();ws.centerOnBlock(b.id);toast(`${what} added at step ${step}.`);
};
const n=v=>({shadow:{type:'math_number',fields:{NUM:v}}});
$('tAdd').onclick=()=>addEvent({type:'fx_bump',inputs:{V:n(.05)}},'Event');
$('tLyr').onclick=()=>addEvent({type:'tx_lyric',inputs:{TXT:txt('Type your lyric'),SEC:n(2)}},'Lyric');
$('tCam').onclick=()=>addEvent({type:'cam_glidewho',fields:{W:'boyfriend',E:'quadOut'},inputs:{SEC:n(.6)}},'Camera move');
$('tSong').onchange=e=>setSongName(e.target.value);
$('tBpm').onchange=e=>{project.song.bpm=Math.min(400,Math.max(20,+e.target.value||120));store();if(run?.song)stop();songChanged();};
let taps=[];
$('tTap').onclick=()=>{
  const now=performance.now();if(taps.length&&now-taps[taps.length-1]>2000)taps=[];
  taps.push(now);taps=taps.slice(-12);
  if(taps.length<4){toast(`Keep tapping on the beat (${4-taps.length} more)`);return;}
  const bpm=Math.round(60000*(taps.length-1)/(now-taps[0]));
  project.song.bpm=Math.min(400,Math.max(20,bpm));$('tBpm').value=project.song.bpm;tempo(tl.chart);store();drawTimeline();
  toast(`BPM set to ${project.song.bpm}. Keep tapping to fine-tune.`);
};
function addSongFile(input,target){
  $(input).onchange=async e=>{
    const f=e.target.files[0];e.target.value='';if(!f)return;
    if(target.endsWith('.json')){
      let ok=false;try{ok=Array.isArray(JSON.parse((await f.text()).replace(/^\uFEFF/,'')).strumLines);}catch(err){}
      if(!ok){toast('That is not a Codename Engine chart. Convert it in the engine’s chart editor first.');return;}
    }
    if(!project.song.name)setSongName(cleanSong(f.name.replace(/\.\w+$/,''))||'mysong');
    if(!project.song.name)setSongName('mysong');
    if(run)stop();
    const path=`songs/${project.song.name}/${target}`;register(path,f);tx()?.put(f,path);listAssets();songChanged();
  };
}
addSongFile('tInst','song/Inst.ogg');addSongFile('tVoices','song/Voices.ogg');addSongFile('tChart','charts/normal.json');
new ResizeObserver(drawTimeline).observe(tc);
