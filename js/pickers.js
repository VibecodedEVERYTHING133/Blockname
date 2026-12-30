"use strict";
/* ---------- character and background pickers ---------- */
let pickersTimer=0; /* loading many files redraws the lists once, not once per file */
function pickersSoon(){clearTimeout(pickersTimer);pickersTimer=setTimeout(refreshPickers,30);}
const namesIn=(re,filesOnly)=>[...new Set([...assets.keys(),...game.keys(),...(filesOnly?[]:[...(project?.stages||[]).map(x=>`data/stages/${x.name}.xml`),...(project?.chars||[]).map(x=>`data/characters/${x.name}.xml`)])].map(p=>re.exec(p)?.[1]).filter(Boolean))].sort();
function fill(id,list,value,first){
  const el=$(id);el.innerHTML='';el.add(new Option(first,''));
  for(const v of value&&!list.includes(value)?[value,...list]:list)el.add(new Option(v,v));
  el.value=value||'';
}
function refreshPickers(){
  stageReady++;
  const s=project?.states[cur];if(!s)return;
  const chars=namesIn(/^data\/characters\/([^/]+)\.xml$/),song=s.type==='song';
  for(const [id,k] of [['pBf','bf'],['pDad','dad'],['pGf','gf']])fill(id,chars,s.cast?.[k],'from the song');
  $('cast').style.display=song?'contents':'none';
  $('bgLab').hidden=s.type==='override';
  if(song)fill('pBg',namesIn(/^data\/stages\/([^/]+)\.xml$/),s.stage,'from the song');
  else fill('pBg',namesIn(/^images\/(menus\/[^/]+)\.png$/),s.bg,'none');
  for(const id of ['pBf','pDad','pGf','pBg'])$(id).title=chars.length?'':'Load your game assets (Assets tab) to fill this list';
}
for(const [id,k] of [['pBf','bf'],['pDad','dad'],['pGf','gf']])$(id).onchange=e=>{const s=project.states[cur];s.cast={...s.cast,[k]:e.target.value};pickerChanged();};
$('pBg').onchange=e=>{const s=project.states[cur];s[s.type==='song'?'stage':'bg']=e.target.value;pickerChanged();};
function pickerChanged(){const was=!!run;if(was)stop();refresh();if(was)play();}
function arrow(x,dir){return obj('rect',x,40,96,96,{fill:['#ff4fa3','#38d9ff','#3ddc84','#ffd166'][dir],dir,press:0});}
const SING=['singLEFT','singDOWN','singUP','singRIGHT'];
/* like the game: the camera trails a point, and the chart says whose turn it is */
function moveCam(l,dt){
  const R=l.R,c=R.cam,cm=R.camera,k=1-Math.pow(1-Math.min(.999,c.lerp),dt*60);
  if(l.game){
    const who=[l.engine.dad,l.engine.boyfriend,l.engine.gf][l.turn];
    if(!c.locked)c.target=who?c.centre(who):{...R.home};
    const t=c.sprite?c.centre(c.sprite):c.target||R.home;
    cm.x+=(t.x+c.off.x-cm.x)*k;cm.y+=(t.y+c.off.y-cm.y)*k;
  } else if(c.sprite){const t=c.centre(c.sprite);cm.x+=(t.x-cm.x)*k;cm.y+=(t.y-cm.y)*k;}
}
function playStep(l){
  const g=l.game,e=l.engine;
  ['LEFT','DOWN','UP','RIGHT'].forEach((k,d)=>{
    if(!keys.just.has(k))return;
    playerHit(l,d);
  });
  if(keys.just.has('M')){const d=Math.floor(Math.random()*4);g.combo=0;g.misses++;g.health=Math.max(0,g.health-.0475);e.boyfriend.playAnim(SING[d]+'miss');l.s.onPlayerMiss?.(noteEvent(d,null,-.0475));}
  for(const [key,hit] of [['N',true],['B',false]])if(keys.just.has(key))for(const type of l.s.__types||[])specialNote(l,type,hit);
  for(const c of [e.gf,e.dad,e.boyfriend])if(c.hold>0&&(c.hold-=l.R.elapsed)<=0)c.dance(l.R.curBeat);
  for(const a of [...l.arrows.cpu,...l.arrows.player]){a.time+=l.R.elapsed;a.press=Math.max(0,a.press-l.R.elapsed);}
  l.R.camera.zoom+=(g.defaultCamZoom-l.R.camera.zoom)*.08;
}
/* what a script sees when a note is hit or missed */
function noteEvent(d,type,gain){
  return {direction:d,noteType:type,healthGain:gain,anim:true,cancelled:false,note:{strumLine:{deleteNote(){}}},preventAnim(){this.anim=false;},cancel(){this.cancelled=true;}};
}
function specialNote(l,type,hit){
  const g=l.game,d=Math.floor(Math.random()*4),ev=noteEvent(d,type,hit?.023:-.0475);
  l.s[hit?'onPlayerHit':'onPlayerMiss']?.(ev);
  if(ev.cancelled){l.R.log(`${type}: miss ignored`);return;}
  if(ev.anim)l.engine.boyfriend.playAnim(SING[d]+(hit?'':'miss'));
  if(!hit){g.combo=0;g.misses++;}
  g.health=Math.max(0,Math.min(2,g.health+ev.healthGain));l.R.log(`${hit?'hit':'missed'} “${type}” (health ${ev.healthGain>0?'+':''}${ev.healthGain})`);
}
function playerHit(l,d){
  const g=l.game;l.engine.boyfriend.playAnim(SING[d]);l.arrows.player[d].press=.15;g.combo++;g.songScore+=350;g.health=Math.min(2,g.health+.023);
  const ev=noteEvent(d,null,.023);l.s.onPlayerHit?.(ev);
  if(ev.healthGain!==.023)g.health=Math.max(0,Math.min(2,g.health-.023+ev.healthGain));
}
function playBeat(l,beat){
  if(!tl.cams.length)l.turn=Math.floor(beat/8)%2; /* no chart: swap sides every two measures */
  const e=l.engine,d=Math.floor(Math.random()*4);
  if(!tl.notes.length){e.dad.playAnim(SING[d]);l.arrows.cpu[d].press=.15;l.s.onDadHit?.({direction:d});}
  for(const c of [e.gf,e.boyfriend,e.dad])c.dance(beat);
}
/* plain practice markers: a circle with a small pointer showing the direction */
function drawArrow(a){
  cx.save();cx.translate(a.x+48,a.y+48);cx.rotate((a.angle+[-90,180,0,90][a.dir])*Math.PI/180);
  const s=a.press>0?.85:1;cx.scale(s,s);cx.globalAlpha=Math.max(0,Math.min(1,a.alpha));
  cx.fillStyle=a.press>0?a.fill:'#2c2460';cx.strokeStyle=a.fill;cx.lineWidth=6;
  cx.beginPath();cx.arc(0,0,40,0,Math.PI*2);cx.fill();cx.stroke();
  cx.fillStyle='#fff';cx.beginPath();cx.moveTo(0,-26);cx.lineTo(18,8);cx.lineTo(-18,8);cx.closePath();cx.fill();cx.restore();
}
function drawSong(l,sx,sy){
  const z=l.R.camera.zoom,cg=l.engine.camGame,hud=l.engine.camHUD;
  cx.save();cx.globalAlpha=1;cx.translate(640+sx+cg.x,360+sy+cg.y);cx.rotate(cg.angle*Math.PI/180);cx.rotate(l.R.camera.angle*Math.PI/180);cx.scale(z,z);cx.translate(-l.R.camera.x,-l.R.camera.y);
  for(const o of l.objs)if(!o.hud){const a=o.alpha;o.alpha=a*cg.alpha;drawWorld(l,[o]);o.alpha=a;}
  cx.restore();
  postFx('game');
  cx.save();cx.translate(hud.x,hud.y);cx.translate(640,360);cx.rotate(hud.angle*Math.PI/180);cx.translate(-640,-360);
  if(!l.ui.hud){cx.restore();return;}
  for(const o of l.objs)if(o.hud){const a=o.alpha;o.alpha=a*hud.alpha;draw(o);o.alpha=a;}
  if(hud.alpha>0){
    for(const a of [...(l.ui.cpu?l.arrows.cpu:[]),...(l.ui.player?l.arrows.player:[])]){const o=a.alpha;a.alpha=o*hud.alpha;drawArrow(a);a.alpha=o;}
    cx.globalAlpha=Math.min(1,hud.alpha);const g=l.game;
    if(l.ui.health){
    cx.fillStyle='#000';cx.fillRect(336,646,608,22);cx.fillStyle='#f33';cx.fillRect(340,650,600,14);
    cx.fillStyle='#6f3';const w=600*Math.max(0,Math.min(2,g.health))/2;cx.fillRect(940-w,650,w,14);
    }
    if(l.ui.score){cx.fillStyle='#fff';cx.font='20px sans-serif';cx.textAlign='center';cx.fillText(`Score: ${g.songScore}   Misses: ${g.misses}`,640,695);cx.textAlign='start';}
  }
  cx.restore();
}

function api(layer){
  function nextLine(){
    const t=layer.talk,full=t.lines[++t.at],o=t.parts[2];let n=0;o.text='';
    layer.timers=layer.timers.filter(x=>x!==t.timer);
    if(full)layer.timers.push(t.timer={left:.04,sec:.04,loops:full.length,fn:()=>{o.text=full.slice(0,++n);}});
  }
  const R={width:1280,height:720,mouse,camera:{zoom:1,angle:0,x:640,y:360},curBeat:0,curStep:0,curMeasure:0,home:{x:640,y:360},data:layer.data,save:run.save,
    key:(k,m)=>m==='pressed'?keys.down.has(k):m==='justReleased'?keys.up.has(k):keys.just.has(k),
    control:c=>keys.just.has({ACCEPT:'ENTER',BACK:'ESCAPE',UP_P:'UP',DOWN_P:'DOWN',LEFT_P:'LEFT',RIGHT_P:'RIGHT'}[c]),
    over:o=>{if(!o||!o.visible)return false;const c=R.camera,k=o.hud?0:(o.scroll??1),x=o.hud?mouse.x:(mouse.x-640)/c.zoom+640+(c.x-R.home.x)*k,y=o.hud?mouse.y:(mouse.y-360)/c.zoom+360+(c.y-R.home.y)*k;return x>=o.x&&x<=o.x+o.width&&y>=o.y&&y<=o.y+o.height;},
    rect:(x,y,w,h,fill)=>obj('rect',x,y,w,h,{fill}),
    image(x,y,name){const p=`images/${name}`,img=find(p+'.png');return img?obj('image',x,y,400,250,{img,atlas:p+'.xml'}):obj('rect',x,y,name==='menus/menuBG'?1280:400,name==='menus/menuBG'?720:250,{label:name});},
    char:(x,y,n,p)=>character(n,x,y,'character',p),
    icon:n=>obj('rect',0,0,150,150,{label:'icon: '+n,fill:'#8c5a1f'}),
    text:(x,y,t,sz)=>obj('text',x,y,0,sz,{text:t}),
    alphabet:(x,y,t,style)=>obj('text',x,y,0,70,{text:t,style}),
    random:(a,b)=>Math.floor(Math.random()*(Math.floor(b)-Math.floor(a)+1))+Math.floor(a),
    timer(sec,fn,loops=1){layer.timers.push({left:+sec,sec:Math.max(.02,+sec),fn,loops});},
    tween(o,p,to,sec,ease,done,loop){if(!o)return;layer.tweens=layer.tweens.filter(t=>!(t.o===o&&t.p===p));layer.tweens.push({o,p,from:o[p],to,t:0,sec:Math.max(.001,sec),ease:EASE[ease]||EASE.linear,done,loop});},
    tweenScale(o,to,sec,ease){if(!o)return;R.tween(o,'_s',to,sec,ease);},
    pulse(o,a,b,sec){if(!o)return;o._s=a;layer.tweens=layer.tweens.filter(t=>!(t.o===o&&t.p==='_s'));layer.tweens.push({o,p:'_s',from:a,to:b,t:0,sec:Math.max(.05,sec),ease:EASE.sineInOut,loop:true});},
    bounceIn(o,p,from,sec){if(!o)return;const dest=o[p];o[p]=from;R.tween(o,p,dest,sec,'backOut');},
    shakeObj(o,v,sec){if(!o)return;const ox=o.x,oy=o.y;layer.tweens.push({o,p:'__shake',from:0,to:1,t:0,sec:Math.max(.05,sec),ease:EASE.linear,ox,oy,v});},
    stopTweens(o){if(!o)return;layer.tweens=layer.tweens.filter(t=>t.o!==o);},
    cancel(o){layer.tweens=layer.tweens.filter(t=>t.o!==o);},
    jiggle(o,v,sec){if(o)o.jig={v,left:sec};},
    pop(o,v){if(!o)return;const b=o._s;o._s=b+v;R.tween(o,'_s',b,.3,'quadOut');},

    /* FoxLite — WebGL preview (Three.js) */
    foxLog(m){log('[FoxLite] '+m);},
    _foxGL:null,
    _foxEnsure(w,h){
      if(typeof THREE==='undefined'){this.foxLog('Three.js missing');return null;}
      if(!this._foxGL){
        const ren=new THREE.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});
        ren.setPixelRatio(Math.min(2,window.devicePixelRatio||1));
        ren.setClearColor(0x000000,0);
        this._foxGL={renderer:ren};
      }
      this._foxGL.renderer.setSize(w,h,false);
      if(typeof window!=='undefined'){
        window.__foxGL=this._foxGL;
        window.__foxEnsure=(ww,hh)=>{
          this._foxGL.renderer.setSize(ww,hh,false);
          return this._foxGL;
        };
      }
      return this._foxGL;
    },
    _foxUrl(path){
      if(!path)return null;
      try{
        if(typeof assets!=='undefined'&&assets.has(path))return URL.createObjectURL(assets.get(path));
        if(typeof game!=='undefined'&&game.has(path))return URL.createObjectURL(game.get(path));
      }catch(e){}
      return null;
    },
    _foxLoad(group,path){
      if(typeof THREE==='undefined')return;
      const url=this._foxUrl(path);
      const box=()=>{group.add(new THREE.Mesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshStandardMaterial({color:0xff7a18})));};
      if(!url){box();this.foxLog('missing '+path);return;}
      const fit=root=>{
        while(group.children.length)group.remove(group.children[0]);
        group.add(root);
        const b=new THREE.Box3().setFromObject(root),s=b.getSize(new THREE.Vector3()),m=Math.max(s.x,s.y,s.z)||1;
        root.scale.setScalar(2/m);b.setFromObject(root);root.position.sub(b.getCenter(new THREE.Vector3()));
      };
      const low=path.toLowerCase();
      try{
        if(low.endsWith('.obj')&&THREE.OBJLoader) new THREE.OBJLoader().load(url,o=>{o.traverse(c=>{if(c.isMesh)c.material=c.material||new THREE.MeshStandardMaterial({color:0xccc});});fit(o);},undefined,box);
        else if((low.endsWith('.gltf')||low.endsWith('.glb'))&&THREE.GLTFLoader) new THREE.GLTFLoader().load(url,g=>fit(g.scene||g.scenes[0]),undefined,box);
        else box();
      }catch(e){box();}
    },
    foxSetup(name,camName,col,x,y,z){
      if(typeof THREE==='undefined'){
        const scene=obj('rect',40,40,1200,640,{fill:col||'#1a1a2e',fox:true,foxName:name||'scene',models:[]});
        scene.hud=true;scene.scroll=0;scene._w=1200;scene._h=640;layer.objs.push(scene);return scene;
      }
      this._foxEnsure(1200,640);
      const scene=obj('rect',40,40,1200,640,{fill:col||'#1a1a2e',fox:true,foxName:name||'scene',models:[]});
      scene.hud=true;scene.scroll=0;scene._w=1200;scene._h=640;
      const tScene=new THREE.Scene();
      tScene.background=new THREE.Color(col||'#1a1a2e');
      const camera=new THREE.PerspectiveCamera(60,1200/640,0.05,500);
      camera.position.set(+x||0,+y||1.5,+z||6);camera.lookAt(0,0,0);
      tScene.add(new THREE.HemisphereLight(0xffffff,0x444466,0.85));
      const dir=new THREE.DirectionalLight(0xffffff,0.9);dir.position.set(5,8,3);tScene.add(dir);
      tScene.add(new THREE.GridHelper(20,20,0xff7a18,0x333344));
      scene.three={scene:tScene,camera};
      scene._foxEnsure=(w,h)=>this._foxEnsure(w,h);
      scene.cam={x:+x||0,y:+y||1.5,z:+z||6,name:camName||'cam'};
      layer.objs.push(scene);this.foxLog('WebGL scene ready');return scene;
    },
    foxSetupFull(name,camName){return this.foxSetup(name,camName,'#1a1a2e',0,1.5,6);},
    foxCam(scene,name,col){
      if(scene&&scene.three){scene.cam=scene.cam||{x:0,y:1.5,z:6};scene.cam.name=name||'cam';
        if(col){scene.fill=col;scene.three.scene.background=new THREE.Color(col);}}
      return scene&&scene.cam;
    },
    foxModel(name,path){
      if(typeof THREE==='undefined')return {kind:'foxModel',name,path,x:0,y:0,z:0,color:'#ff7a18'};
      const g=new THREE.Group();g.name=name||'model';this._foxLoad(g,path);return g;
    },
    foxPic(name,image,px){
      if(typeof THREE==='undefined')return {kind:'foxPic',name,image,x:0,y:0,z:0,color:'#7a5cff',px};
      const g=new THREE.Group();g.name=name||'plane';
      const mesh=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.MeshBasicMaterial({color:0x7a5cff,side:THREE.DoubleSide}));
      g.add(mesh);
      const url=this._foxUrl(image)||this._foxUrl('images/'+String(image||'').replace(/^images\//,''));
      if(url) new THREE.TextureLoader().load(url,tex=>{mesh.material=new THREE.MeshBasicMaterial({map:tex,side:THREE.DoubleSide,transparent:true});});
      return g;
    },
    foxAdd(scene,model){
      if(!scene||!model)return;
      if(scene.three&&model.isObject3D){scene.three.scene.add(model);scene.models=scene.models||[];scene.models.push(model);}
      else if(scene.fox){scene.models=scene.models||[];scene.models.push(model);}
    },
    foxPos(m,x,y,z){if(!m)return;if(m.isObject3D)m.position.set(+x||0,+y||0,+z||0);else{m.x=+x;m.y=+y;m.z=+z;}},
    foxDestroy(scene){
      if(!scene)return;
      if(scene.three){scene.three.scene.traverse(o=>{o.geometry?.dispose?.();const m=o.material;if(m){(Array.isArray(m)?m:[m]).forEach(x=>x.dispose?.());}});scene.three=null;}
      layer.objs=layer.objs.filter(o=>o!==scene);this.foxLog('scene destroyed');
    },

    elapsed:0,
    cam:{locked:false,target:null,lerp:.04,off:{x:0,y:0},sprite:null,
      centre:o=>({x:o.x+o.width/2+(o.camX||0),y:o.y+o.height/2+(o.camY||0)}),
      take(){this.locked=true;this.sprite=null;R.cancel(this.aim());},
      /* songs glide an aim point the camera trails; menus move the camera itself */
      aim(){return layer.game?(this.target=this.target||{x:R.camera.x,y:R.camera.y}):R.camera;},
      to(x,y){this.take();Object.assign(this.aim(),{x:+x,y:+y});},
      by(x,y){const a=this.aim();this.to(a.x+ +x,a.y+ +y);},
      glide(x,y,sec,ease){this.take();const a=this.aim();R.tween(a,'x',+x,sec,ease);R.tween(a,'y',+y,sec,ease);},
      look(o){if(!o)return;const p=this.centre(o);this.to(p.x,p.y);},
      glideTo(o,sec,ease){if(!o)return;const p=this.centre(o);this.glide(p.x,p.y,sec,ease);},
      zoom(v,sec,ease){if(layer.game)R.tween(layer.game,'defaultCamZoom',+v,sec,ease);else R.tween(R.camera,'zoom',+v,sec,ease);},
      rotate(v,sec,ease){R.tween(R.camera,'angle',+v,sec,ease);},
      speed(v){this.lerp=Math.min(1,Math.max(.001,+v));},
      lean(d,v){this.off={x:[-1,0,0,1][d]*v,y:[0,1,-1,0][d]*v};},
            follow(o){this.release();this.sprite=o;},
      release(){this.locked=false;this.sprite=null;this.off={x:0,y:0};},
      reset(){this.release();R.cancel(R.camera);R.camera.angle=0;if(!layer.game)Object.assign(R.camera,{x:640,y:360,zoom:1});}
    },
    engine:n=>layer.engine?.[n],
    get game(){return layer.game||{};},
    hud(o){if(o)o.hud=true;},
    behind(o){const i=layer.objs.indexOf(o),j=layer.objs.indexOf(layer.engine?.gf);if(i<0||j<0)return;layer.objs.splice(i,1);layer.objs.splice(j,0,o);},
    strums(who,x,y,angle,sec,ease){for(const a of layer.arrows?.[who]||[]){if(x)R.tween(a,'x',a.x+x,sec,ease);if(y)R.tween(a,'y',a.y+y,sec,ease);if(angle)R.tween(a,'angle',a.angle+angle,sec,ease);}},
    flicker(o,sec){layer.flickers.push({o,left:sec});},
    flash(c,s){run.fx.push({c,t:0,s:Math.max(.01,s),out:false});},
    fade(c,s){run.fx.push({c,t:0,s:Math.max(.01,s),out:true});},
    shake(v,s){run.shake={v,s};},
    sound(n){const u=find(`sounds/${n}.ogg`);log('♪ '+n);if(u){const a=new Audio(u);a.muted=$('mute').checked;a.play().catch(()=>{});}},
    music(n,bpm){R.stopMusic();run.bpm=bpm>0?bpm:100;run.clock=0;run.step=-1;const u=find(`music/${n}.ogg`);if(u){music=new Audio(u);music.loop=true;music.muted=$('mute').checked;music.play().catch(()=>{});}log(`♫ music: ${n} (${run.bpm} BPM)`);},
    stopMusic(){if(music){music.pause();music=null;}},
    screen(n){run.next={message:n};},
    goto(n,data){run.next={state:n,data};},
    reload(){run.next={state:layer.name,data:layer.data};},
    open(n){run.open=n;},
    close(){run.closing=layer;},
    effect(k,v){v=Math.max(0,Math.min(1,+v||0));if(v)run.effects.set(k,v);else run.effects.delete(k);},
    shaderOn(n,cams){
      const sh=myShader(n);if(!sh||run.shaders.has(n))return;
      run.shaders.set(n,{cams,values:Object.fromEntries(uniforms(shCode(sh)).map(u=>[u.name,shValue(sh,u)]))});
    },
    shaderOff(n){run.shaders.delete(n);},
    shaderSet(n,u,v){const x=run.shaders.get(n);if(x)x.values[u]=+v;else log(`Turn on shader “${n}” before changing it.`);},
    dialogue(words,who,done){
      R.closeDialogue();
      const parts=[obj('rect',60,500,1160,180,{fill:'#000',alpha:.87,hud:true,scroll:0}),obj('text',90,512,0,28,{text:who,color:'#ffd166',hud:true,scroll:0}),obj('text',90,565,0,32,{text:'',hud:true,scroll:0})];
      layer.objs.push(...parts);layer.talk={parts,lines:String(words).split('|'),at:-1,done};nextLine();
    },
    talking(){return !!layer.talk;},
    closeDialogue(){const t=layer.talk;if(!t)return;layer.objs=layer.objs.filter(o=>!t.parts.includes(o));layer.timers=layer.timers.filter(x=>x!==t.timer);layer.talk=null;},
    dialogueTick(){
      const t=layer.talk;if(!t)return;
      if(t.ending){R.closeDialogue();t.done?.();return;}
      if(layer.game?R.key('SPACE','justPressed'):R.control('ACCEPT')){if(t.at+1>=t.lines.length)t.ending=true;else nextLine();}
    },
    fill(o,v){if(!o)return;if(o.full===undefined)o.full=o._w;o._w=o.full*Math.max(0,Math.min(100,+v||0))/100;},
    countDown(o,secs,done){
      let left=Math.floor(Math.max(1,+secs||1));o.text=String(left);
      layer.timers.push({left:1,sec:1,loops:left,fn:()=>{o.text=String(--left);if(left<=0){o.visible=false;done();}}});
    },
    shaderBopAll(from,to,sec){
      if(!run.shaders.size&&!run.effects.size)log('“bop every shader”: no shader is on yet.');
      const total=Math.max(.02,+sec),steps=Math.ceil(total/.02);let done=0;
      layer.timers=layer.timers.filter(t=>t!==run.fadeTimer);run.fade=1-from;
      layer.timers.push(run.fadeTimer={left:.02,sec:.02,loops:steps,fn:()=>{const k=Math.min(1,++done/steps);run.fade=1-(+from+(to-from)*k*(2-k));}});
    },
    shaderBop(n,u,from,to,sec){
      const x=run.shaders.get(n);if(!x){log(`Turn on shader “${n}” before changing it.`);return;}
      const bops=x.bops||(x.bops={}),total=Math.max(.02,+sec),steps=Math.ceil(total/.02);let done=0;
      layer.timers=layer.timers.filter(t=>t!==bops[u]);x.values[u]=+from;
      layer.timers.push(bops[u]={left:.02,sec:.02,loops:steps,fn:()=>{const k=Math.min(1,++done/steps);x.values[u]=+from+(to-from)*k*(2-k);}});
    },
    shaderTween(n,u,v,sec){
      const x=run.shaders.get(n);if(!x){log(`Turn on shader “${n}” before changing it.`);return;}
      const from=x.values[u]||0,steps=Math.ceil(Math.max(.02,+sec)/.02);let done=0;
      layer.timers.push({left:.02,sec:.02,loops:steps,fn:()=>{x.values[u]=from+(v-from)*Math.min(1,++done/steps);}});
    },
    burst(x,y,col,amount){
      for(let i=0;i<Math.min(200,amount);i++){
        const o=obj('rect',+x,+y,12,12,{fill:col,hud:true,scroll:0});layer.objs.push(o);
        R.tween(o,'x',+x+R.random(-260,260),.7,'quadOut');R.tween(o,'y',+y+R.random(-260,260),.7,'quadOut');R.tween(o,'alpha',0,.7,'quadOut',()=>{layer.objs=layer.objs.filter(b=>b!==o);});
      }
    },
    winShake(v,s){run.win={v:+v,s:+s};},
    video(name,x,y,w,h){
      const u=['mp4','webm','mkv','mov'].map(e=>find(`videos/${name}.${e}`)).find(Boolean);
      const o=obj('rect',x,y,w,h,{fill:'#1c2150',label:`video: ${name}`,ends:[]});
      const done=()=>{o.over=true;o.ends.forEach(f=>{try{f();}catch(e){fail(e);}});};
      if(!u){log(`Video "${name}" is not added. Add it in Assets under videos/. The preview pretends it ends after 3 seconds.`);layer.timers.push({left:3,sec:3,fn:done,loops:1});return o;}
      const v=document.createElement('video'),mine=run;
      v.src=u;v.playsInline=true;v.muted=$('mute').checked;v.onended=()=>{if(run===mine)done();};
      v.onerror=()=>log(`This browser cannot play "${name}". Try .mp4.`);
      /* browsers may refuse sound that was not started by a click */
      v.play().catch(()=>{if(run!==mine)return;v.muted=true;v.play().catch(()=>{});});
      run.videos.push(v);Object.assign(o,{kind:'video',vid:v});return o;
    },
    videoEnd(o,fn){o?.ends?.push(fn);},
    videoDo(o,a){if(!o)return;if(a==='stop'){o.vid?.pause();o.visible=false;o.stopped=true;}else if(a==='pause')o.vid?.pause();else o.vid?.play().catch(()=>{});},
    bars(size,sec){
      if(!layer.bars){layer.bars=[-460,720].map(y=>obj('rect',-160,y,1600,460,{fill:'#000',hud:true,scroll:0}));
        if(layer.game)layer.objs.unshift(...layer.bars);else layer.objs.push(...layer.bars);}
      R.tween(layer.bars[0],'y',size-460,sec,'quadOut');R.tween(layer.bars[1],'y',720-size,sec,'quadOut');
    },
    lyric(words,sec){
      let o=layer.lyric;
      if(!o){o=layer.lyric=obj('text',0,540,0,36,{text:'',style:'bold',hud:true,scroll:0});layer.objs.push(o);}
      o.text=String(words);o.visible=true;o.x=(1280-o.width)/2;
      layer.timers=layer.timers.filter(t=>t!==o.timer);layer.timers.push(o.timer={left:+sec,sec:Math.max(.02,+sec),loops:1,fn:()=>{o.visible=false;}});
    },
    typeText(x,y,t,sz,delay){
      const full=String(t),o=obj('text',x,y,0,sz,{text:''});let n=0;
      if(full)layer.timers.push({left:+delay,sec:Math.max(.02,+delay),loops:full.length,fn:()=>{o.text=full.slice(0,++n);}});
      return o;
    },
    swap(who,id){
      const key=who==='girlfriend'?'gf':who,old=layer.engine?.[key];if(!old)return;
      const next=character(id,...layer.spots[who],who,who==='boyfriend');
      layer.objs=layer.objs.map(o=>o===old?next:o);layer.engine[key]=next;
    },
    ui(part,on){if(layer.ui)layer.ui[part]=on;},
    log
  };
  return R;
}
function makeLayer(name,data,index){
  const i=project.states.findIndex(s=>s.type==='song'?false:fileName(s)===name);
  if(i<0&&index===undefined){log(`No state called "${name}" in this project.`);return null;}
  const at=index===undefined?i:index;
  const s=project.states[at];
  const layer={name,data,objs:[],timers:[],tweens:[],flickers:[]};
  layer.R=api(layer);
  const js=withState(at,w=>generate(w,s,'js').code);
  if(s.type==='song')setupSong(layer,s);
  layer.s=new Function('R','add','remove','Std',js)(layer.R,o=>{if(o&&!layer.objs.includes(o))layer.objs.push(o);},o=>{o?.vid?.pause();layer.objs=layer.objs.filter(x=>x!==o);},{string:String,int:Math.trunc});
  layer.type=s.type;
  if(s.bg&&(s.type==='state'||s.type==='substate'))layer.objs.push(layer.R.image(0,0,s.bg));
  return layer;
}
function start(layer){layer.s.create?.();layer.s.postCreate?.();layer.s.onSongStart?.();}
function stop(){
  pauseSong();setTimeout(drawTimeline);
  cancelAnimationFrame(raf);for(const v of run?.videos||[])v.pause();cv.style.translate='';run=null;if(music){music.pause();music=null;}
  keys.down.clear();keys.just.clear();keys.up.clear();mouse.just=false;
}
function fail(e){log('Preview error: '+e.message);stop();}
function play(){
  stop();snapshot();$('log').innerHTML='';
  $('watch').hidden=true;run={layers:[],videos:[],effects:new Map(),shaders:new Map(),fade:0,fx:[],shake:null,bpm:102,clock:0,step:-1,last:performance.now(),save:{},next:null,open:null,closing:null};
  try{
    const l=makeLayer(fileName(project.states[cur]),null,cur);
    run.layers.push(l);
    if(l.type==='song')log('Practice mode: arrow keys hit notes, M misses. The opponent hits on each beat.');
    if(l.type==='override')log(`Your additions to ${l.name} are shown on a blank screen.`);
    if(l.type==='song')cueSong();
    start(l);
  }catch(e){return fail(e);}
  cv.focus();raf=requestAnimationFrame(frame);
}
function frame(now){
  if(!run)return;
  const dt=Math.min(.1,Math.max(0,(now-run.last)/1000));run.last=now;
  try{
    const top=run.layers[run.layers.length-1],R=top.R;
    run.clock+=dt;
    let step=Math.floor(run.clock*run.bpm/15);
    if(run.song){step=songTick(top,dt);if(step===null)return;}
    while(run.step<step){
      run.step++;R.curStep=run.step;R.curBeat=Math.floor(run.step/4);
      top.s.stepHit?.(run.step);
      if(run.step%4===0){if(!top.game)for(const o of top.objs)o.dance?.(R.curBeat);if(run.song&&!tl.audio)click(R.curBeat%4===0);top.s.beatHit?.(R.curBeat);if(top.game)playBeat(top,R.curBeat);}
      if(run.step%16===0){R.curMeasure=run.step/16;top.s.measureHit?.(R.curMeasure);}
    }
    for(const t of [...top.timers]){
      t.left-=dt;if(t.left>0)continue;
      t.left+=t.sec;if(t.loops>0&&--t.loops===0)top.timers.splice(top.timers.indexOf(t),1);
      t.fn();
    }
    for(const t of [...top.tweens]){
      t.t=Math.min(1,t.t+dt/t.sec);
      if(t.p==='__shake'){const d=t.t<1?2*t.v*(1-t.t):0;t.o.x=t.ox+(Math.random()-.5)*d;t.o.y=t.oy+(Math.random()-.5)*d;}
      else t.o[t.p]=t.from+(t.to-t.from)*t.ease(t.t);
      if(t.t<1)continue;
      if(t.loop){[t.from,t.to]=[t.to,t.from];t.t=0;}else{top.tweens.splice(top.tweens.indexOf(t),1);t.done?.();}
    }
    for(const o of top.objs)if(o.jig&&(o.jig.left-=dt)<=0)o.jig=null;
    R.elapsed=dt;
    if(top.game)playStep(top);
    moveCam(top,dt);
    for(const f of top.flickers){f.left-=dt;f.o.flickOff=f.left>0&&Math.floor(f.left/.06)%2===0;}
    top.flickers=top.flickers.filter(f=>f.left>0);
    top.objs.forEach(o=>o.time+=dt);
    top.s.update?.(dt);
    render(dt);
    if(now-(run.watched||0)>150){run.watched=now;watch(top);}
    keys.just.clear();keys.up.clear();mouse.just=false;

    if(run.next){
      const n=run.next;run.next=null;
      run.layers.forEach(l=>{l.s.destroy?.();l.objs.forEach(o=>o.vid?.pause());});run.layers=[];run.fx=[];run.open=run.closing=null;
      const l=n.state!==undefined&&makeLayer(n.state,n.data);
      if(l){run.layers.push(l);start(l);}
      else {cx.fillStyle='#000';cx.fillRect(0,0,1280,720);cx.fillStyle='#fff';cx.font='44px sans-serif';cx.textAlign='center';cx.fillText('The game would now open: '+(n.message||n.state),640,360);cx.textAlign='start';log('left preview: '+(n.message||n.state));stop();return;}
    }
    if(run.closing){const l=run.closing;run.closing=null;if(run.layers.length>1){l.s.destroy?.();l.objs.forEach(o=>o.vid?.pause());run.layers.splice(run.layers.indexOf(l),1);}else log('Nothing to close: this substate was run on its own.');}
    if(run.open){const l=makeLayer(run.open,null);run.open=null;if(l){run.layers.push(l);start(l);}}
  }catch(e){return fail(e);}
  raf=requestAnimationFrame(frame);
}
function watch(l){
  const list=l.s.__vars?.()||[];$('watch').hidden=!list.length;
  const show=v=>Array.isArray(v)?'['+v.slice(0,30).map(show).join(', ')+(v.length>30?', …':'')+']':typeof v==='number'?String(Math.round(v*1000)/1000):String(v).slice(0,80);
  $('watch').innerHTML=list.map(([n,v])=>`<div><b>${esc(n)}</b> = ${esc(show(v))}</div>`).join('');
}
function render(dt){
  cx.setTransform(1,0,0,1,0,0);cx.fillStyle='#000';cx.fillRect(0,0,1280,720);
  let sx=0,sy=0;
  if(run.shake){run.shake.s-=dt;if(run.shake.s>0){sx=(Math.random()-.5)*2*run.shake.v*1280;sy=(Math.random()-.5)*2*run.shake.v*720;}else run.shake=null;}
  for(const l of run.layers){
    if(l.game){drawSong(l,sx,sy);continue;}
    const z=l.R.camera.zoom;
    const cm=l.R.camera;
    cx.save();cx.translate(640+sx,360+sy);cx.rotate(cm.angle*Math.PI/180);cx.scale(z,z);cx.translate(-cm.x,-cm.y);
    drawWorld(l,l.objs);cx.restore();
  }
  for(const f of run.fx){
    f.t=Math.min(1,f.t+dt/f.s);
    cx.globalAlpha=f.out?f.t:1-f.t;cx.fillStyle=f.c;cx.fillRect(0,0,1280,720);cx.globalAlpha=1;
  }
  run.fx=run.fx.filter(f=>f.out||f.t<1);
  postFx('rest');
  if(run.win){run.win.s-=dt;const j=()=>(Math.random()-.5)*2*run.win.v;cv.style.translate=run.win.s>0?`${j()}px ${j()}px`:'';if(run.win.s<=0)run.win=null;}
}
/* the same shader files the mod gets, run with WebGL over the preview picture */
const HEAD=`precision highp float;
uniform sampler2D bitmap;
uniform vec2 openfl_TextureSize;
varying vec2 openfl_TextureCoordv;
#define flixel_texture2D texture2D
vec2 getCamPos(vec2 p){return p;}
vec4 textureCam(sampler2D b,vec2 p){return texture2D(b,p);}
`;
function glRunner(){
  const canvas=document.createElement('canvas'),gl=canvas.getContext('webgl',{premultipliedAlpha:false,preserveDrawingBuffer:true});
  if(!gl)return {compile:()=>({error:'This browser has no WebGL, so shaders cannot be previewed.'}),run:src=>src};
  const make=(type,src)=>{const o=gl.createShader(type);gl.shaderSource(o,src);gl.compileShader(o);return o;};
  const vert=make(gl.VERTEX_SHADER,'attribute vec2 p;varying vec2 openfl_TextureCoordv;void main(){openfl_TextureCoordv=vec2((p.x+1.0)/2.0,(1.0-p.y)/2.0);gl_Position=vec4(p,0.0,1.0);}');
  const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);
  for(const [k,v] of [['WRAP_S','CLAMP_TO_EDGE'],['WRAP_T','CLAMP_TO_EDGE'],['MIN_FILTER','LINEAR'],['MAG_FILTER','LINEAR']])gl.texParameteri(gl.TEXTURE_2D,gl['TEXTURE_'+k],gl[v]);
  const cache=new Map();
  function compile(code){
    let c=cache.get(code);if(c)return c;
    const full=code.includes('#pragma header')?code.replace('#pragma header',HEAD):HEAD+code;
    const fs=make(gl.FRAGMENT_SHADER,full),prog=gl.createProgram();gl.attachShader(prog,vert);gl.attachShader(prog,fs);gl.bindAttribLocation(prog,0,'p');gl.linkProgram(prog);
    if(gl.getProgramParameter(prog,gl.LINK_STATUS))c={prog};
    else{
      const extra=HEAD.split('\n').length-(code.includes('#pragma header')?1:0)-(code.includes('#pragma header')?0:1);
      const log=(gl.getShaderInfoLog(fs)||gl.getProgramInfoLog(prog)||'could not compile').replace(/0:(\d+)/g,(m,n)=>'line '+Math.max(1,n-extra));
      c={error:log.replace(/\0/g,'').trim()};gl.deleteProgram(prog);
    }
    gl.deleteShader(fs);if(cache.size>60){cache.forEach(x=>x.prog&&gl.deleteProgram(x.prog));cache.clear();}
    cache.set(code,c);return c;
  }
  function run(source,code,values){
    const c=compile(code);if(!c.prog)return source;
    if(canvas.width!==source.width||canvas.height!==source.height){canvas.width=source.width;canvas.height=source.height;}
    gl.viewport(0,0,canvas.width,canvas.height);gl.useProgram(c.prog);
    gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
    gl.bindTexture(gl.TEXTURE_2D,tex);
    try{gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source);}catch(e){return source;}
    gl.uniform2f(gl.getUniformLocation(c.prog,'openfl_TextureSize'),source.width,source.height);
    for(const k in values)gl.uniform1f(gl.getUniformLocation(c.prog,k),+values[k]||0);
    gl.drawArrays(gl.TRIANGLES,0,3);return canvas;
  }
  return {compile,run};
}
let glStage=null;
/* where: 'game' runs before the HUD is drawn in a song, 'rest' runs on the finished frame */
function postFx(where){
  const list=[];
  for(const [k,v] of run.effects)if(where==='rest')list.push([SHADERS[k][1],{amount:v}]);
  for(const [n,x] of run.shaders){
    if((x.cams==='game'&&run.song)!==(where==='game'))continue;
    const sh=myShader(n);if(sh)list.push([shCode(sh),{...x.values,iTime:run.clock}]);
  }
  if(!list.length)return;
  glStage=glStage||glRunner();
  for(let [code,values] of list){
    if(run.fade){code=fadable(code);values={...values,bn_fade:run.fade};}
    else if(values.bn_fade)code=fadable(code);
    const c=glStage.compile(code);
    if(c.error){if(!run.badShader){run.badShader=true;log('A shader did not compile. Open the Shader editor to see why.');}continue;}
    const out=glStage.run(cv,code,values);
    cx.save();cx.setTransform(1,0,0,1,0,0);cx.globalAlpha=1;cx.globalCompositeOperation='copy';cx.drawImage(out,0,0);cx.restore();
  }
}

$('bRun').onclick=play;
$('bStop').onclick=()=>{stop();log('stopped');};
