"use strict";
/* ---------- block definitions ---------- */
const DEFS={}, CATS={};
const q=s=>JSON.stringify(String(s));
const ident=(s,p)=>p+String(s).replace(/[^A-Za-z0-9_]/g,'_');
const opts=a=>a.map(v=>Array.isArray(v)?v:[v,v]);
const T=(n,d)=>({t:'field_input',n,d});
const N=(n,d)=>({t:'field_number',n,d});
const D=(n,o)=>({t:'field_dropdown',n,o:opts(o)});
const C=(n,d)=>({t:'field_input',n,d:d||'#ff4fa3'});
const V=(n,d,check)=>({t:'input_value',n,shadow:d,check});
const S=n=>({t:'input_statement',n});

/* msg uses %name for each argument */
function def(cat,type,msg,args,kind,gen){
  const list=[]; const order={}; let i=0;
  const message=msg.replace(/%([A-Za-z]+)/g,(m,n)=>{const a=args.find(x=>x.n===n);list.push(a);order[n]=++i;return '%'+i;});
  const json={type,message0:message,colour:CATS[cat].c,inputsInline:true};
  if(list.length) json.args0=list.map(a=>{
    if(a.t==='field_input') return {type:a.t,name:a.n,text:a.d};
    if(a.t==='field_number') return {type:a.t,name:a.n,value:a.d};
    if(a.t==='field_dropdown') return {type:a.t,name:a.n,options:a.o};
    return {type:a.t,name:a.n,check:a.check};
  });
  if(kind==='hat'){
    const st={type:'input_statement',name:'DO'};
    json.message1='%1'; json.args1=[st];
  } else if(kind==='value'){json.output=null;}
  else {json.previousStatement=null; json.nextStatement=null;}
  Blockly.Blocks[type]={init(){this.jsonInit(json);if(kind==='hat')this.hat='cap';}};
  DEFS[type]={kind,args,gen};
  const inputs={};
  args.filter(a=>a.t==='input_value'&&a.shadow!==undefined).forEach(a=>{
    inputs[a.n]={shadow:typeof a.shadow==='number'?{type:'math_number',fields:{NUM:a.shadow}}:{type:'text',fields:{TEXT:a.shadow}}};
  });
  CATS[cat].items.push({kind:'block',type,inputs});
}
function cat(name,c){CATS[name]={c,items:[]};}
cat('Events','#c99400'); cat('Control','#d9822b'); cat('Sprites','#7a5cff'); cat('Text','#b04fd0');
cat('Motion','#e85d4c'); cat('Camera','#0f9d9a'); cat('PlayState','#d6336c'); cat('Effects','#3b7ddd'); cat('Sound','#c4489b'); cat('Game','#17a374'); cat('Sensing','#2496b5'); cat('Advanced','#666a7a'); cat('Lists','#cc5b22'); cat('Video','#5661c9'); cat('Chance','#3d9a3d');
cat('FoxLite','#ff7a18');
cat('FoxLite Legacy','#a85a20');

/* ----- events: gen returns [callback, guard] ----- */
const KEYS=['SPACE','ENTER','ESCAPE','SHIFT','UP','DOWN','LEFT','RIGHT',...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split(''),'ZERO','ONE','TWO','THREE','FOUR','FIVE','SIX','SEVEN','EIGHT','NINE'];
const CONTROLS=[['accept','ACCEPT'],['back','BACK'],['up','UP_P'],['down','DOWN_P'],['left','LEFT_P'],['right','RIGHT_P']];
def('Events','ev_create','when this state opens',[],'hat',()=>['create']);
def('Events','ev_post','after the state has loaded',[],'hat',()=>['postCreate']);
def('Events','ev_update','every frame',[],'hat',()=>['update']);
def('Events','ev_control','when menu control %C is pressed',[D('C',CONTROLS)],'hat',(f,l)=>['update',l==='hx'?`controls.${f.C}`:`R.control(${q(f.C)})`]);
def('Events','ev_key','when key %K is %H',[D('K',KEYS),D('H',[['pressed','justPressed'],['held','pressed'],['released','justReleased']])],'hat',(f,l)=>['update',l==='hx'?`FlxG.keys.${f.H}.${f.K}`:`R.key(${q(f.K)},${q(f.H)})`]);
def('Events','ev_click','when sprite %S is clicked',[T('S','logo')],'hat',(f,l,g)=>{const s=g.spr(f.S);g.mouse=true;return ['update',l==='hx'?`FlxG.mouse.justPressed && ${s} != null && FlxG.mouse.overlaps(${s})`:`R.mouse.just && R.over(${s})`];});
def('Events','ev_beat','on every beat',[],'hat',()=>['beatHit']);
def('Events','ev_nbeat','every %N beats',[N('N',4)],'hat',f=>['beatHit',`curBeat % ${Math.max(1,Math.round(f.N))} == 0`]);
def('Events','ev_step','on every step',[],'hat',()=>['stepHit']);
def('Events','ev_atbeat','at beat %N',[N('N',8)],'hat',f=>['beatHit',`curBeat == ${Math.max(0,Math.round(f.N))}`]);
def('Events','ev_atstep','at step %N',[N('N',32)],'hat',f=>['stepHit',`curStep == ${Math.max(0,Math.round(f.N))}`]);
def('Events','ev_between','on every step from %A to %B',[N('A',64),N('B',96)],'hat',f=>['stepHit',`curStep >= ${Math.round(f.A)} && curStep <= ${Math.round(f.B)}`]);
def('Events','ev_nstep','every %N steps',[N('N',2)],'hat',f=>['stepHit',`curStep % ${Math.max(1,Math.round(f.N))} == 0`]);
def('Events','ev_measure','on every measure (4 beats)',[],'hat',()=>['measureHit']);
def('Events','ev_destroy','when this state closes',[],'hat',()=>['destroy']);

/* ----- control ----- */
def('Control','ct_wait','after %SEC seconds %DO',[V('SEC',1),S('DO')],'st',(f,l,g)=>`new FlxTimer().start(${f.SEC}, function(tmr) {\n${f.DO}});`.replace('new FlxTimer().start',l==='hx'?'new FlxTimer().start':'R.timer'));
def('Control','ct_loop','every %SEC seconds, %N times (0 = forever) %DO',[V('SEC',1),N('N',0),S('DO')],'st',(f,l)=>`${l==='hx'?'new FlxTimer().start':'R.timer'}(${f.SEC}, function(tmr) {\n${f.DO}}, ${Math.max(0,Math.round(f.N))});`);

/* ----- sprites ----- */
const NEW=(l,g,name,expr)=>{const s=g.spr(name,true);return `${s} = ${expr};\nadd(${s});`;};
def('Sprites','sp_image','create sprite %S image %I at x %X y %Y',[T('S','bg'),T('I','menus/menuBG'),V('X',0),V('Y',0)],'st',(f,l,g)=>NEW(l,g,f.S,l==='hx'?`new FunkinSprite(${f.X}, ${f.Y}).loadGraphic(Paths.image(${q(f.I)}))`:`R.image(${f.X},${f.Y},${q(f.I)})`));
def('Sprites','sp_rect','create box %S width %W height %H colour %COL at x %X y %Y',[T('S','box'),V('W',400),V('H',100),C('COL','#7a5cff'),V('X',100),V('Y',100)],'st',(f,l,g)=>NEW(l,g,f.S,l==='hx'?`new FunkinSprite(${f.X}, ${f.Y}).makeGraphic(Std.int(${f.W}), Std.int(${f.H}), ${g.col(f.COL)})`:`R.rect(${f.X},${f.Y},${f.W},${f.H},${q(f.COL)})`));
def('Sprites','sp_atlas','create animated sprite %S spritesheet %I at x %X y %Y',[T('S','logo'),T('I','menus/titlescreen/logo'),V('X',0),V('Y',0)],'st',(f,l,g)=>{const s=g.spr(f.S,true);return (l==='hx'?`${s} = new FunkinSprite(${f.X}, ${f.Y});\n${s}.frames = Paths.getFrames(${q(f.I)});`:`${s} = R.image(${f.X},${f.Y},${q(f.I)});`)+`\nadd(${s});`;});
def('Sprites','sp_addanim','sprite %S add animation %A from prefix %P at %F fps loop %L',[T('S','logo'),T('A','idle'),T('P','logo bumpin'),N('F',24),D('L',[['yes','true'],['no','false']])],'st',(f,l,g)=>`${g.spr(f.S)}.animation.addByPrefix(${q(f.A)}, ${q(f.P)}, ${f.F}, ${f.L});`);
def('Sprites','sp_play','sprite %S play animation %A',[T('S','logo'),T('A','idle')],'st',(f,l,g)=>`${g.spr(f.S)}.animation.play(${q(f.A)}, true);`);
def('Sprites','sp_char','create character %S id %I at x %X y %Y facing as %P',[T('S','boyfriend'),T('I','bf'),V('X',700),V('Y',300),D('P',[['player','true'],['opponent','false']])],'st',(f,l,g)=>NEW(l,g,f.S,l==='hx'?`new Character(${f.X}, ${f.Y}, ${q(f.I)}, ${f.P})`:`R.char(${f.X},${f.Y},${q(f.I)},${f.P})`));
def('Sprites','sp_icon','create health icon %S character %I at x %X y %Y',[T('S','icon'),T('I','bf'),V('X',100),V('Y',500)],'st',(f,l,g)=>{const s=g.spr(f.S,true);return (l==='hx'?`${s} = new HealthIcon(${q(f.I)});`:`${s} = R.icon(${q(f.I)});`)+`\n${s}.x = ${f.X};\n${s}.y = ${f.Y};\nadd(${s});`;});
const PROPS=[['x','x'],['y','y'],['see-through (0 to 1)','alpha'],['angle','angle'],['visible','visible']];
def('Sprites','sp_set','set %S %P to %V',[T('S','box'),D('P',PROPS),V('V',0)],'st',(f,l,g)=>`${g.spr(f.S)}.${f.P} = ${f.V};`);
def('Sprites','sp_change','change %S %P by %V',[T('S','box'),D('P',PROPS.slice(0,4)),V('V',10)],'st',(f,l,g)=>`${g.spr(f.S)}.${f.P} += ${f.V};`);
def('Sprites','sp_get','%P of %S',[D('P',[...PROPS,['width','width'],['height','height']]),T('S','box')],'value',(f,l,g)=>`${g.spr(f.S)}.${f.P}`);
def('Sprites','sp_scale','set %S size to %V times',[T('S','logo'),V('V',1)],'st',(f,l,g)=>{const s=g.spr(f.S);return `${s}.scale.set(${f.V}, ${f.V});\n${s}.updateHitbox();`;});
def('Sprites','sp_color','tint %S with %COL',[T('S','box'),C('COL')],'st',(f,l,g)=>`${g.spr(f.S)}.color = ${l==='hx'?g.col(f.COL):q(f.COL)};`);
def('Sprites','sp_center','centre %S on screen %A',[T('S','box'),D('A',[['both ways','XY'],['left to right','X'],['up and down','Y']])],'st',(f,l,g)=>`${g.spr(f.S)}.screenCenter(${f.A==='XY'?'':l==='hx'?'FlxAxes.'+f.A:q(f.A)});`);
def('Sprites','sp_scroll','set %S camera scroll amount %V (0 = stays put)',[T('S','bg'),V('V',0)],'st',(f,l,g)=>`${g.spr(f.S)}.scrollFactor.set(${f.V}, ${f.V});`);
def('Sprites','sp_remove','remove %S',[T('S','box')],'st',(f,l,g)=>`remove(${g.spr(f.S)});`);

/* ----- text ----- */
def('Text','tx_new','create text %S saying %TXT size %SZ at x %X y %Y',[T('S','label'),V('TXT','Hello!'),V('SZ',32),V('X',50),V('Y',50)],'st',(f,l,g)=>NEW(l,g,f.S,l==='hx'?`new FunkinText(${f.X}, ${f.Y}, 0, Std.string(${f.TXT}), Std.int(${f.SZ}))`:`R.text(${f.X},${f.Y},${f.TXT},${f.SZ})`));
def('Text','tx_alpha','create FNF letters %S saying %TXT style %F at x %X y %Y',[T('S','title'),V('TXT','MY MENU'),D('F',['bold','normal']),V('X',100),V('Y',60)],'st',(f,l,g)=>NEW(l,g,f.S,l==='hx'?`new Alphabet(${f.X}, ${f.Y}, Std.string(${f.TXT}), ${q(f.F)})`:`R.alphabet(${f.X},${f.Y},${f.TXT},${q(f.F)})`));
def('Text','tx_set','set words of %S to %TXT',[T('S','label'),V('TXT','New words')],'st',(f,l,g)=>`${g.spr(f.S)}.text = Std.string(${f.TXT});`);

/* ----- effects ----- */
const EASES=['linear','quadOut','quadInOut','cubeOut','expoOut','quintOut','backOut','elasticOut','bounceOut','sineInOut','circOut'];
def('Effects','fx_tween','glide %S %P to %V over %SEC seconds ease %E',[T('S','box'),D('P',PROPS.slice(0,4)),V('V',500),V('SEC',1),D('E',EASES)],'st',(f,l,g)=>l==='hx'?`FlxTween.tween(${g.spr(f.S)}, {${f.P}: ${f.V}}, ${f.SEC}, {ease: FlxEase.${f.E}});`:`R.tween(${g.spr(f.S)},${q(f.P)},${f.V},${f.SEC},${q(f.E)});`);
def('Effects','fx_flash','flash screen %COL for %SEC seconds',[C('COL','#ffffff'),V('SEC',0.5)],'st',(f,l,g)=>l==='hx'?`FlxG.camera.flash(${g.col(f.COL)}, ${f.SEC});`:`R.flash(${q(f.COL)},${f.SEC});`);
def('Effects','fx_fade','fade screen to %COL over %SEC seconds',[C('COL','#000000'),V('SEC',1)],'st',(f,l,g)=>l==='hx'?`FlxG.camera.fade(${g.col(f.COL)}, ${f.SEC});`:`R.fade(${q(f.COL)},${f.SEC});`);
def('Effects','fx_shake','shake screen strength %V for %SEC seconds',[V('V',0.01),V('SEC',0.3)],'st',(f,l)=>`${l==='hx'?'FlxG.camera.shake':'R.shake'}(${f.V}, ${f.SEC});`);
def('Effects','fx_bump','bump camera zoom by %V',[V('V',0.03)],'st',(f,l)=>`${l==='hx'?'FlxG.camera':'R.camera'}.zoom += ${f.V};`);
def('Effects','fx_zoomback','ease camera zoom back to normal (use in every frame)',[],'st',(f,l)=>l==='hx'?'FlxG.camera.zoom = lerp(FlxG.camera.zoom, 1, 0.05);':'R.camera.zoom += (1 - R.camera.zoom) * 0.05;');
def('Effects','fx_flicker','flicker %S for %SEC seconds',[T('S','box'),V('SEC',1)],'st',(f,l,g)=>{if(l==='hx')g.imports.add('flixel.effects.FlxFlicker');return `${l==='hx'?'FlxFlicker.flicker':'R.flicker'}(${g.spr(f.S)}, ${f.SEC}, 0.06);`;});

/* ----- motion (movements & tweens for your stuff) ----- */
const EASES_M=['linear','quadOut','quadInOut','cubeOut','expoOut','quintOut','backOut','elasticOut','bounceOut','sineInOut','circOut'];
def('Motion','mo_goto','move %S to x %X y %Y over %SEC seconds ease %E',[T('S','box'),V('X',640),V('Y',360),V('SEC',0.5),D('E',EASES_M)],'st',(f,l,g)=>{const s=g.spr(f.S);return l==='hx'?`FlxTween.tween(${s}, {x: ${f.X}, y: ${f.Y}}, ${f.SEC}, {ease: FlxEase.${f.E}});`:`R.tween(${s},"x",${f.X},${f.SEC},${q(f.E)});\nR.tween(${s},"y",${f.Y},${f.SEC},${q(f.E)});`;});
def('Motion','mo_moveby','slide %S by x %X y %Y over %SEC seconds ease %E',[T('S','box'),V('X',100),V('Y',0),V('SEC',0.4),D('E',EASES_M)],'st',(f,l,g)=>{const s=g.spr(f.S);return l==='hx'?`FlxTween.tween(${s}, {x: ${s}.x + (${f.X}), y: ${s}.y + (${f.Y})}, ${f.SEC}, {ease: FlxEase.${f.E}});`:`R.tween(${s},"x",${s}.x+(${f.X}),${f.SEC},${q(f.E)});\nR.tween(${s},"y",${s}.y+(${f.Y}),${f.SEC},${q(f.E)});`;});
def('Motion','mo_fade','fade %S %D over %SEC seconds',[T('S','box'),D('D',[['in (appear)','1'],['out (vanish)','0']]),V('SEC',0.5)],'st',(f,l,g)=>{const s=g.spr(f.S);return l==='hx'?`FlxTween.tween(${s}, {alpha: ${f.D}}, ${f.SEC}, {ease: FlxEase.quadOut});`:`R.tween(${s},"alpha",${f.D},${f.SEC},"quadOut");`;});
def('Motion','mo_scale','scale %S to %V times over %SEC seconds ease %E',[T('S','logo'),V('V',1.2),V('SEC',0.3),D('E',EASES_M)],'st',(f,l,g)=>{const s=g.spr(f.S);return l==='hx'?`FlxTween.tween(${s}.scale, {x: ${f.V}, y: ${f.V}}, ${f.SEC}, {ease: FlxEase.${f.E}, onUpdate: function(_) { ${s}.updateHitbox(); }});`:`R.tweenScale(${s},${f.V},${f.SEC},${q(f.E)});`;});
def('Motion','mo_spin','spin %S to angle %A over %SEC seconds ease %E',[T('S','box'),V('A',360),V('SEC',0.6),D('E',EASES_M)],'st',(f,l,g)=>{const s=g.spr(f.S);return l==='hx'?`FlxTween.tween(${s}, {angle: ${f.A}}, ${f.SEC}, {ease: FlxEase.${f.E}});`:`R.tween(${s},"angle",${f.A},${f.SEC},${q(f.E)});`;});
def('Motion','mo_pulse','pulse %S size between %A and %B every %SEC seconds',[T('S','logo'),V('A',1),V('B',1.15),V('SEC',0.4)],'st',(f,l,g)=>{const s=g.spr(f.S);return l==='hx'?`FlxTween.tween(${s}.scale, {x: ${f.B}, y: ${f.B}}, ${f.SEC}, {ease: FlxEase.sineInOut, type: 4 /* ping-pong */});`:`R.pulse(${s},${f.A},${f.B},${f.SEC});`;});
def('Motion','mo_bounce','bounce %S in from %D over %SEC seconds',[T('S','box'),D('D',[['below','up'],['above','down'],['left','right'],['right','left']]),V('SEC',0.55)],'st',(f,l,g)=>{const s=g.spr(f.S);const map={up:['y',720],down:['y',-200],right:['x',-400],left:['x',1680]};const [p,from]=map[f.D]||['y',720];return l==='hx'?`{ var _t = ${s}.${p}; ${s}.${p} = ${from}; FlxTween.tween(${s}, {${p}: _t}, ${f.SEC}, {ease: FlxEase.backOut}); }`:`R.bounceIn(${s},${q(p)},${from},${f.SEC});`;});
def('Motion','mo_shake','shake %S strength %V for %SEC seconds',[T('S','box'),V('V',8),V('SEC',0.35)],'st',(f,l,g)=>{const s=g.spr(f.S);if(g.type==='song'&&/^cam(hud|game)$/i.test(f.S))return l==='hx'?`${s}.shake(${f.V}/1000, ${f.SEC});`:`R.shake(${f.V}/1000,${f.SEC});`;return l==='hx'?`FlxTween.shake(${s}, ${f.V/100}, ${f.SEC});`:`R.shakeObj(${s},${f.V},${f.SEC});`;});
def('Motion','mo_follow','make %S follow the mouse (use in every frame)',[T('S','cursor')],'st',(f,l,g)=>{g.mouse=true;const s=g.spr(f.S);return l==='hx'?`${s}.x = FlxG.mouse.x - ${s}.width / 2;\n${s}.y = FlxG.mouse.y - ${s}.height / 2;`:`${s}.x = R.mouse.x - ${s}.width / 2;\n${s}.y = R.mouse.y - ${s}.height / 2;`;});
def('Motion','mo_stop','stop all tweens on %S',[T('S','box')],'st',(f,l,g)=>{const s=g.spr(f.S);return l==='hx'?`FlxTween.cancelTweensOf(${s});`:`R.stopTweens(${s});`;});

/* ----- sound ----- */
def('Sound','sd_menu','play menu sound %N',[D('N',['scroll','confirm','cancel'])],'st',(f,l)=>l==='hx'?`FlxG.sound.play(Paths.sound(${q('menu/'+f.N)}));`:`R.sound(${q('menu/'+f.N)});`);
def('Sound','sd_play','play sound file %N',[T('N','mySound')],'st',(f,l)=>l==='hx'?`FlxG.sound.play(Paths.sound(${q(f.N)}));`:`R.sound(${q(f.N)});`);
def('Sound','sd_menumusic','play the menu music',[],'st',(f,l)=>l==='hx'?'CoolUtil.playMenuSong();':'R.music("freakyMenu",102);');
def('Sound','sd_music','play music %N at %B BPM',[T('N','breakfast'),N('B',160)],'st',(f,l)=>l==='hx'?`CoolUtil.playMusic(Paths.music(${q(f.N)}), true, 1, true, ${f.B});`:`R.music(${q(f.N)},${f.B});`);
def('Sound','sd_stop','stop the music',[],'st',(f,l)=>l==='hx'?'if (FlxG.sound.music != null) FlxG.sound.music.stop();':'R.stopMusic();');

/* ----- game ----- */
const SCREENS=[['Main Menu','MainMenuState'],['Title Screen','TitleState'],['Freeplay','FreeplayState'],['Story Menu','StoryMenuState'],['Options','OptionsMenu'],['Credits','CreditsMain']];
const IMPORTS={OptionsMenu:'funkin.options.OptionsMenu',CreditsMain:'funkin.menus.credits.CreditsMain'};
def('Game','gm_screen','go to %S',[D('S',SCREENS)],'st',(f,l,g)=>{if(l==='js')return `R.screen(${q(f.S)});`;if(IMPORTS[f.S])g.imports.add(IMPORTS[f.S]);return `FlxG.switchState(new ${f.S}());`;});
def('Game','gm_state','go to my state %N',[T('N','MyMenu')],'st',(f,l)=>l==='hx'?`FlxG.switchState(new ModState(${q(f.N)}));`:`R.goto(${q(f.N)});`);
def('Game','gm_statedata','go to my state %N and send %V',[T('N','Results'),V('V','hi')],'st',(f,l)=>l==='hx'?`FlxG.switchState(new ModState(${q(f.N)}, ${f.V}));`:`R.goto(${q(f.N)},${f.V});`);
def('Game','gm_data','data sent to this state',[],'value',(f,l)=>l==='hx'?'data':'R.data');
def('Game','gm_open','open my substate %N',[T('N','PopUp')],'st',(f,l)=>l==='hx'?`persistentUpdate = false;\npersistentDraw = true;\nopenSubState(new ModSubState(${q(f.N)}));`:`R.open(${q(f.N)});`);
def('Game','gm_close','close this substate',[],'st',(f,l,g)=>{if(g.type!=='substate')g.warn('“close this substate” only works in a substate.');return l==='hx'?'close();':'R.close();';});
def('Game','gm_reload','restart this state',[],'st',(f,l)=>l==='hx'?'FlxG.resetState();':'R.reload();');
def('Game','gm_song','play song %N difficulty %D',[T('N','bopeebo'),T('D','normal')],'st',(f,l)=>l==='hx'?`PlayState.loadSong(${q(f.N)}, ${q(f.D)});\nFlxG.switchState(new PlayState());`:`R.screen(${q('song: '+f.N+' ('+f.D+')')});`);
def('Game','gm_week','play week %W difficulty %D',[T('W','week1'),T('D','normal')],'st',(f,l,g)=>{
  if(l!=='hx')return `R.screen(${q('week: '+f.W+' ('+f.D+')')});`;
  /* you can type the name of your own week, or the file name of any week */
  const own=(project?.weeks||[]).findIndex(w=>w.name.toLowerCase()===f.W.trim().toLowerCase()),id=own>=0?weekIds()[own]:f.W.trim();
  g.imports.add('funkin.backend.week.Week');
  return `var bnWeek = Week.loadWeek(${q(id)});\nif (bnWeek != null) {\n\tPlayState.loadWeek(bnWeek, ${q(f.D)});\n\tFlxG.switchState(new PlayState());\n}`;});
def('Game','gm_url','open website %U',[T('U','https://example.com')],'st',(f,l)=>l==='hx'?`CoolUtil.openURL(${q(f.U)});`:`R.log(${q('would open '+f.U)});`);
def('Game','gm_save','save %V as %K',[V('V',100),T('K','highscore')],'st',(f,l,g)=>{const k=ident(f.K,'sb_');return l==='hx'?`FlxG.save.data.${k} = ${f.V};\nFlxG.save.flush();`:`R.save[${q(k)}] = ${f.V};`;});
def('Game','gm_load','saved value %K',[T('K','highscore')],'value',(f,l)=>{const k=ident(f.K,'sb_');return l==='hx'?`FlxG.save.data.${k}`:`R.save[${q(k)}]`;});

/* ----- sensing ----- */
def('Sensing','sn_key','key %K is held?',[D('K',KEYS)],'value',(f,l)=>l==='hx'?`FlxG.keys.pressed.${f.K}`:`R.key(${q(f.K)},"pressed")`);
def('Sensing','sn_over','mouse is over %S?',[T('S','box')],'value',(f,l,g)=>{g.mouse=true;return l==='hx'?`FlxG.mouse.overlaps(${g.spr(f.S)})`:`R.over(${g.spr(f.S)})`;});
def('Sensing','sn_mouse','mouse %A',[D('A',['x','y'])],'value',(f,l,g)=>{g.mouse=true;return `${l==='hx'?'FlxG.mouse':'R.mouse'}.${f.A}`;});
def('Sensing','sn_click','mouse just clicked?',[],'value',(f,l,g)=>{g.mouse=true;return l==='hx'?'FlxG.mouse.justPressed':'R.mouse.just';});
def('Sensing','sn_screen','screen %A',[D('A',['width','height'])],'value',(f,l)=>`${l==='hx'?'FlxG':'R'}.${f.A}`);
def('Sensing','sn_beat','current %A',[D('A',[['beat','curBeat'],['step','curStep'],['measure','curMeasure']])],'value',(f,l)=>l==='hx'?f.A:`R.${f.A}`);

def('Chance','op_chance','%V percent chance?',[V('V',50)],'value',(f,l)=>l==='hx'?`FlxG.random.bool(${f.V})`:`(Math.random() * 100 < ${f.V})`);

/* ----- advanced ----- */
def('Advanced','ad_trace','print %V to console',[V('V','hello')],'st',(f,l)=>`${l==='hx'?'trace':'R.log'}(${f.V});`);
def('Advanced','ad_note','note: %T',[T('T','explain your code')],'st',f=>`// ${f.T.replace(/[\r\n\u2028\u2029]+/g,' ')}`);
def('Advanced','ad_code','custom HScript line %C',[T('C','FlxG.mouse.visible = true;')],'st',(f,l)=>l==='hx'?f.C:'R.log("custom HScript is skipped in the preview");');
def('Advanced','ad_value','custom HScript value %C',[T('C','FlxG.random.int(1, 10)')],'value',(f,l)=>l==='hx'?`(${f.C})`:'0');

/* ----- movement and tweens ----- */
const WHO=[['boyfriend','boyfriend'],['opponent','dad'],['girlfriend','girlfriend']];
const DIRS=[['any','-1'],['left','0'],['down','1'],['up','2'],['right','3']];
const tw=(l,o,props,sec,ease,extra='')=>`FlxTween.tween(${o}, {${props}}, ${sec}, {ease: FlxEase.${ease}${extra}});`;
def('Motion','mv_to','move %S to x %X y %Y',[T('S','box'),V('X',100),V('Y',100)],'st',(f,l,g)=>{const s=g.spr(f.S);return `${s}.x = ${f.X};\n${s}.y = ${f.Y};`;});
def('Motion','mv_then','glide %S %P to %V over %SEC seconds, then %DO',[T('S','box'),D('P',PROPS.slice(0,4)),V('V',500),V('SEC',1),S('DO')],'st',(f,l,g)=>{const s=g.spr(f.S);return l==='hx'?tw(l,s,`${f.P}: ${f.V}`,f.SEC,'quadOut',`, onComplete: function(twn) {\n${f.DO}}`):`R.tween(${s},${q(f.P)},${f.V},${f.SEC},"quadOut",function(){\n${f.DO}});`;});
def('Motion','mv_pop','pop %S (grow by %V then shrink back)',[T('S','box'),V('V',0.2)],'st',(f,l,g)=>{const s=g.spr(f.S);return l==='hx'?`${s}.scale.x += ${f.V};\n${s}.scale.y += ${f.V};\n`+tw(l,s+'.scale',`x: ${s}.scale.x - (${f.V}), y: ${s}.scale.y - (${f.V})`,'0.3','quadOut'):`R.pop(${s},${f.V});`;});
def('Motion','mv_float','make %S float up and down %V pixels every %SEC seconds',[T('S','box'),V('V',20),V('SEC',1)],'st',(f,l,g)=>{const s=g.spr(f.S);/* 4 = ping-pong tween */return l==='hx'?tw(l,s,`y: ${s}.y + ${f.V}`,f.SEC,'sineInOut',', type: 4'):`R.tween(${s},"y",${s}.y+${f.V},${f.SEC},"sineInOut",null,true);`;});
def('Motion','mv_keys','move %S with arrow keys, speed %V (use in every frame)',[T('S','box'),V('V',400)],'st',(f,l,g)=>{const s=g.spr(f.S),K=l==='hx'?k=>`FlxG.keys.pressed.${k}`:k=>`R.key(${q(k)},"pressed")`,e=l==='hx'?'FlxG.elapsed':'R.elapsed';return [['LEFT','x','-'],['RIGHT','x','+'],['UP','y','-'],['DOWN','y','+']].map(([k,p,o])=>`if (${K(k)}) ${s}.${p} ${o}= ${f.V} * ${e};`).join('\n');});

/* ----- play state (gameplay scripts) ----- */
function song(g){if(g.type!=='song')g.warn('Play State blocks only work when Type is “Gameplay (Play State)”.');}
const noteHat=cb=>(f,l,g)=>{song(g);return f.D==='-1'?[cb]:[cb,`event.direction == ${f.D}`];};
def('PlayState','ps_hit','when the player hits a %D note',[D('D',DIRS)],'hat',noteHat('onPlayerHit'));
def('PlayState','ps_dadhit','when the opponent hits a %D note',[D('D',DIRS)],'hat',noteHat('onDadHit'));
def('PlayState','ps_miss','when the player misses a %D note',[D('D',DIRS)],'hat',noteHat('onPlayerMiss'));
def('PlayState','ps_start','when the song starts',[],'hat',(f,l,g)=>{song(g);return ['onSongStart'];});
def('PlayState','ps_anim','%W plays animation %A',[D('W',WHO),T('A','hey')],'st',(f,l,g)=>{song(g);return `${g.spr(f.W)}.playAnim(${q(f.A)}, true);`;});
def('PlayState','ps_health','%A health by %V (full is 2)',[D('A',[['change','+='],['set','=']]),V('V',0.1)],'st',(f,l,g)=>{song(g);return `${l==='hx'?'':'R.game.'}health ${f.A} ${f.V};`;});
def('PlayState','ps_zoom','set game camera zoom to %V',[V('V',1.1)],'st',(f,l,g)=>{song(g);return `${l==='hx'?'':'R.game.'}defaultCamZoom = ${f.V};`;});
def('PlayState','ps_speed','set scroll speed to %V',[V('V',2)],'st',(f,l,g)=>{song(g);return `${l==='hx'?'':'R.game.'}scrollSpeed = ${f.V};`;});
def('PlayState','ps_strums','glide %W arrows by x %X y %Y over %SEC seconds ease %E',[D('W',[['player','player'],['opponent','cpu']]),V('X',0),V('Y',50),V('SEC',0.5),D('E',EASES)],'st',(f,l,g)=>{song(g);return l==='hx'?`for (strum in ${f.W}.members) {\n\t`+tw(l,'strum',`x: strum.x + ${f.X}, y: strum.y + ${f.Y}`,f.SEC,f.E)+'\n}':`R.strums(${q(f.W)},${f.X},${f.Y},0,${f.SEC},${q(f.E)});`;});
def('PlayState','ps_strumspin','spin %W arrows over %SEC seconds',[D('W',[['player','player'],['opponent','cpu']]),V('SEC',0.5)],'st',(f,l,g)=>{song(g);return l==='hx'?`for (strum in ${f.W}.members) {\n\t`+tw(l,'strum','angle: strum.angle + 360',f.SEC,'quadOut')+'\n}':`R.strums(${q(f.W)},0,0,360,${f.SEC},"quadOut");`;});
def('PlayState','ps_hud','show sprite %S on the HUD (stays on screen)',[T('S','box')],'st',(f,l,g)=>{song(g);return l==='hx'?`${g.spr(f.S)}.cameras = [camHUD];`:`R.hud(${g.spr(f.S)});`;});
def('PlayState','ps_behind','put sprite %S behind the characters',[T('S','box')],'st',(f,l,g)=>{song(g);const s=g.spr(f.S);return l==='hx'?`remove(${s});\ninsert(members.indexOf(gf != null ? gf : dad), ${s});`:`R.behind(${s});`;});
def('PlayState','ps_info','song %A',[D('A',[['score','songScore'],['misses','misses'],['combo','combo'],['health','health']])],'value',(f,l,g)=>{song(g);return l==='hx'?f.A:`R.game.${f.A}`;});

/* ----- camera ----- */
const isSong=g=>g.type==='song';
const camWho=(g,l,w)=>g.spr(w);
const lockCam=(g,l)=>{if(!isSong(g))return '';g.camLock=true;return l==='hx'?'camLock = true;\n':'';};
const songOnly=(g,what)=>{if(!isSong(g))g.warn(`“${what}” only works when Type is “Gameplay (Play State)”.`);};
/* x, y = the point shown in the middle of the screen */
def('Camera','cam_look','camera look at %W',[D('W',WHO)],'st',(f,l,g)=>{songOnly(g,'camera look at');const w=camWho(g,l,f.W);if(l==='js')return `R.cam.look(${w});`;return lockCam(g,l)+`if (${w} != null) {\n\tvar point = ${w}.getCameraPosition();\n\tcamFollow.setPosition(point.x, point.y);\n}`;});
def('Camera','cam_glidewho','camera glide to %W over %SEC seconds ease %E',[D('W',WHO),V('SEC',0.6),D('E',EASES)],'st',(f,l,g)=>{songOnly(g,'camera glide to');const w=camWho(g,l,f.W);if(l==='js')return `R.cam.glideTo(${w},${f.SEC},${q(f.E)});`;return lockCam(g,l)+`if (${w} != null) {\n\tvar point = ${w}.getCameraPosition();\n\tFlxTween.tween(camFollow, {x: point.x, y: point.y}, ${f.SEC}, {ease: FlxEase.${f.E}});\n}`;});
def('Camera','cam_to','camera move to x %X y %Y',[V('X',640),V('Y',360)],'st',(f,l,g)=>{if(l==='js')return `R.cam.to(${f.X},${f.Y});`;return isSong(g)?lockCam(g,l)+`camFollow.setPosition(${f.X}, ${f.Y});`:`FlxG.camera.scroll.set((${f.X}) - FlxG.width / 2, (${f.Y}) - FlxG.height / 2);`;});
def('Camera','cam_by','camera move by x %X y %Y',[V('X',100),V('Y',0)],'st',(f,l,g)=>{if(l==='js')return `R.cam.by(${f.X},${f.Y});`;return isSong(g)?lockCam(g,l)+`camFollow.setPosition(camFollow.x + (${f.X}), camFollow.y + (${f.Y}));`:`FlxG.camera.scroll.set(FlxG.camera.scroll.x + (${f.X}), FlxG.camera.scroll.y + (${f.Y}));`;});
def('Camera','cam_glide','camera glide to x %X y %Y over %SEC seconds ease %E',[V('X',900),V('Y',360),V('SEC',1),D('E',EASES)],'st',(f,l,g)=>{if(l==='js')return `R.cam.glide(${f.X},${f.Y},${f.SEC},${q(f.E)});`;return isSong(g)?lockCam(g,l)+`FlxTween.tween(camFollow, {x: ${f.X}, y: ${f.Y}}, ${f.SEC}, {ease: FlxEase.${f.E}});`:`FlxTween.tween(FlxG.camera.scroll, {x: (${f.X}) - FlxG.width / 2, y: (${f.Y}) - FlxG.height / 2}, ${f.SEC}, {ease: FlxEase.${f.E}});`;});
def('Camera','cam_zoom','camera zoom to %V over %SEC seconds ease %E',[V('V',1.3),V('SEC',0.5),D('E',EASES)],'st',(f,l,g)=>{if(l==='js')return `R.cam.zoom(${f.V},${f.SEC},${q(f.E)});`;return isSong(g)?`FlxTween.tween(PlayState.instance, {defaultCamZoom: ${f.V}}, ${f.SEC}, {ease: FlxEase.${f.E}, onUpdate: function(twn) { FlxG.camera.zoom = defaultCamZoom; }});`:`FlxTween.tween(FlxG.camera, {zoom: ${f.V}}, ${f.SEC}, {ease: FlxEase.${f.E}});`;});
def('Camera','cam_rotate','camera tilt to %V degrees over %SEC seconds ease %E',[V('V',10),V('SEC',0.5),D('E',EASES)],'st',(f,l)=>l==='js'?`R.cam.rotate(${f.V},${f.SEC},${q(f.E)});`:`FlxTween.tween(FlxG.camera, {angle: ${f.V}}, ${f.SEC}, {ease: FlxEase.${f.E}});`);
def('Camera','cam_speed','camera follow speed %V (small = smooth, 1 = instant)',[V('V',0.04)],'st',(f,l)=>l==='js'?`R.cam.speed(${f.V});`:`FlxG.camera.followLerp = ${f.V};`);
def('Camera','cam_lean','camera lean toward the note by %V pixels (inside a note event)',[V('V',30)],'st',(f,l,g)=>{songOnly(g,'camera lean');if(!g.note)g.warn('“camera lean” must be inside a “hits a note” or “misses a note” event.');if(l==='js')return g.note?`R.cam.lean(event.direction,${f.V});`:'';if(!g.note)return '';g.camLean=true;return `leanX = [-1, 0, 0, 1][event.direction] * (${f.V});\nleanY = [0, 1, -1, 0][event.direction] * (${f.V});`;});
def('Camera','cam_follow','camera follow sprite %S',[T('S','box')],'st',(f,l,g)=>{const s=g.spr(f.S);if(l==='js')return `R.cam.follow(${s});`;return isSong(g)?lockCam(g,l)+`camFollow.setPosition(${s}.x + ${s}.width / 2, ${s}.y + ${s}.height / 2);`:`FlxG.camera.follow(${s});`;});
def('Camera','cam_release','give the camera back (stop controlling it)',[],'st',(f,l,g)=>{if(l==='js')return 'R.cam.release();';if(isSong(g)){g.camLock=true;g.camLean=true;return 'camLock = false;\nleanX = 0;\nleanY = 0;';}return 'FlxG.camera.follow(null);';});
def('Camera','cam_reset','reset the camera (position, tilt, zoom)',[],'st',(f,l,g)=>{if(l==='js')return 'R.cam.reset();';return isSong(g)?(g.camLock=true,g.camLean=true,'camLock = false;\nleanX = 0;\nleanY = 0;\nFlxG.camera.angle = 0;'):'FlxG.camera.follow(null);\nFlxG.camera.scroll.set(0, 0);\nFlxG.camera.angle = 0;\nFlxG.camera.zoom = 1;';});

/* ----- lists (numbered from 1, like Scratch) ----- */
const li=(g,n)=>{const id=ident(n,'l_');g.lists.add(id);return id;};
const LIST=T('L','items');
def('Lists','ls_add','add %V to list %L',[V('V','thing'),LIST],'st',(f,l,g)=>`${li(g,f.L)}.push(${f.V});`);
def('Lists','ls_fill','set list %L to the words in %V (split by commas)',[LIST,V('V','play,options,credits')],'st',(f,l,g)=>`${li(g,f.L)} = ("" + ${f.V}).split(",");`);
def('Lists','ls_del','delete item %I of list %L',[V('I',1),LIST],'st',(f,l,g)=>{const x=li(g,f.L);return `if (${f.I} >= 1) ${x}.splice(${l==='hx'?'Std.int':'Math.trunc'}(${f.I}) - 1, 1);`;});
def('Lists','ls_clear','delete all of list %L',[LIST],'st',(f,l,g)=>`${li(g,f.L)} = [];`);
def('Lists','ls_insert','insert %V at %I of list %L',[V('V','thing'),V('I',1),LIST],'st',(f,l,g)=>{const x=li(g,f.L),at=`Math.max(0, ${f.I} - 1)`;return l==='hx'?`${x}.insert(Std.int(${at}), ${f.V});`:`${x}.splice(${at}, 0, ${f.V});`;});
def('Lists','ls_set','replace item %I of list %L with %V',[V('I',1),LIST,V('V','thing')],'st',(f,l,g)=>{const x=li(g,f.L),i=l==='hx'?`Std.int(${f.I})`:`Math.trunc(${f.I})`;return `if (${i} >= 1 && ${i} <= ${x}.length) ${x}[${i} - 1] = ${f.V};`;});
def('Lists','ls_get','item %I of list %L',[V('I',1),LIST],'value',(f,l,g)=>{const x=li(g,f.L);return l==='hx'?`${x}[Std.int(${f.I}) - 1]`:`(${x}[Math.trunc(${f.I}) - 1] ?? "")`;});
def('Lists','ls_len','length of list %L',[LIST],'value',(f,l,g)=>`${li(g,f.L)}.length`);
def('Lists','ls_find','item number of %V in list %L',[V('V','thing'),LIST],'value',(f,l,g)=>`(${li(g,f.L)}.indexOf(${f.V}) + 1)`);
def('Lists','ls_has','list %L contains %V ?',[LIST,V('V','thing')],'value',(f,l,g)=>`(${li(g,f.L)}.indexOf(${f.V}) >= 0)`);
def('Lists','ls_random','random item of list %L',[LIST],'value',(f,l,g)=>{const x=li(g,f.L);return l==='hx'?`${x}[FlxG.random.int(0, ${x}.length - 1)]`:`(${x}[R.random(0, ${x}.length - 1)] ?? "")`;});
def('Lists','ls_join','list %L as text',[LIST],'value',(f,l,g)=>`${li(g,f.L)}.join(", ")`);
def('Lists','ls_each','for each item in list %L %DO',[LIST,S('DO')],'st',(f,l,g)=>l==='hx'?`for (listItem in ${li(g,f.L)}.copy()) {\n${f.DO}}`:`for (const listItem of ${li(g,f.L)}.slice()) {\n${f.DO}}`);
def('Lists','ls_item','current item (inside “for each”)',[],'value',(f,l,g)=>{let b=g.block.getSurroundParent();while(b&&b.type!=='ls_each')b=b.getSurroundParent();if(!b){g.warn('“current item” only works inside “for each item in list”.');return '""';}return 'listItem';});

/* ----- video ----- */
function video(f,l,g,x,y,w,h){
  const s=g.spr(f.S,true),name=assetName(f.F);
  if(l==='js')return `${s} = R.video(${q(name)},${x},${y},${w},${h});\nadd(${s});`+(g.type==='song'?`\nR.hud(${s});`:'');
  g.imports.add('hxvlc.flixel.FlxVideoSprite');
  return `${s} = new FlxVideoSprite(${x}, ${y});
${s}.bitmap.onFormatSetup.add(function() {
\tif (${s}.bitmap != null && ${s}.bitmap.bitmapData != null) {
\t\t${s}.setGraphicSize(Std.int(${w}), Std.int(${h}));
\t\t${s}.updateHitbox();
\t}
});
${g.type==='song'?`${s}.cameras = [camHUD];\n`:''}add(${s});
if (${s}.load(Assets.getPath(Paths.video(${q(name)})))) new FlxTimer().start(0.001, function(tmr) {
\t${s}.play();
});`;
}
def('Video','vd_full','play video %F full screen as %S',[T('F','intro'),T('S','video')],'st',(f,l,g)=>video(f,l,g,0,0,1280,720));
def('Video','vd_play','play video %F as %S at x %X y %Y width %W height %H',[T('F','intro'),T('S','video'),V('X',320),V('Y',180),V('W',640),V('H',360)],'st',(f,l,g)=>video(f,l,g,f.X,f.Y,f.W,f.H));
def('Video','vd_end','when video %S ends %DO',[T('S','video'),S('DO')],'st',(f,l,g)=>{const s=g.spr(f.S);return l==='hx'?`${s}.bitmap.onEndReached.add(function() {\n${f.DO}});`:`R.videoEnd(${s}, function() {\n${f.DO}});`;});
def('Video','vd_ctrl','%A video %S',[D('A',[['pause','pause'],['resume','resume'],['stop and hide','stop']]),T('S','video')],'st',(f,l,g)=>{const s=g.spr(f.S);if(l==='js')return `R.videoDo(${s},${q(f.A)});`;return f.A==='stop'?`${s}.stop();\n${s}.visible = false;`:`${s}.${f.A}();`;});

/* ----- show pieces: helpers written once into the script ----- */
const onHud=(g,x)=>g.type==='song'?`\n\t\t${x}.cameras = [camHUD];`:'';
def('Effects','fx_bars','cinematic bars %V pixels tall over %SEC seconds (0 removes)',[V('V',90),V('SEC',0.6)],'st',(f,l,g)=>{
  if(l==='js')return `R.bars(${f.V},${f.SEC});`;
  g.helpers.set('cinemaBars',{vars:['barTop','barBottom'],code:`function cinemaBars(size, secs) {
\tif (barTop == null) {
\t\tbarTop = new FlxSprite(-160, -460).makeGraphic(1600, 460, 0xFF000000);
\t\tbarBottom = new FlxSprite(-160, 720).makeGraphic(1600, 460, 0xFF000000);
\t\tfor (bar in [barTop, barBottom]) {
\t\t\tbar.scrollFactor.set(0, 0);${g.type==='song'?'\n\t\t\tbar.cameras = [camHUD];\n\t\t\tinsert(0, bar);':'\n\t\t\tadd(bar);'}
\t\t}
\t}
\tFlxTween.cancelTweensOf(barTop);
\tFlxTween.cancelTweensOf(barBottom);
\tFlxTween.tween(barTop, {y: size - 460}, secs, {ease: FlxEase.quadOut});
\tFlxTween.tween(barBottom, {y: 720 - size}, secs, {ease: FlxEase.quadOut});
}`});
  return `cinemaBars(${f.V}, ${f.SEC});`;});
def('Text','tx_lyric','show lyric %TXT for %SEC seconds',[V('TXT','Here we go!'),V('SEC',2)],'st',(f,l,g)=>{
  if(l==='js')return `R.lyric(${f.TXT},${f.SEC});`;
  g.helpers.set('showLyric',{vars:['lyricText','lyricTimer'],code:`function showLyric(words, secs) {
\tif (lyricText == null) {
\t\tlyricText = new FunkinText(0, 540, FlxG.width, "", 36);
\t\tlyricText.alignment = "center";
\t\tlyricText.scrollFactor.set(0, 0);${onHud(g,'lyricText')}
\t\tadd(lyricText);
\t}
\tlyricText.text = words;
\tlyricText.visible = true;
\tif (lyricTimer != null) lyricTimer.cancel();
\tlyricTimer = new FlxTimer().start(secs, function(tmr) {
\t\tlyricText.visible = false;
\t});
}`});
  return `showLyric(Std.string(${f.TXT}), ${f.SEC});`;});
def('Text','tx_type','type out %TXT as %S size %SZ at x %X y %Y, %D seconds per letter',[V('TXT','Hey there.'),T('S','talk'),V('SZ',32),V('X',100),V('Y',500),V('D',0.05)],'st',(f,l,g)=>{
  const x=g.spr(f.S,true),hud=g.type==='song';
  if(l==='js')return `${x} = R.typeText(${f.X},${f.Y},${f.TXT},${f.SZ},${f.D});\nadd(${x});`+(hud?`\nR.hud(${x});`:'');
  return `${x} = new FlxTypeText(${f.X}, ${f.Y}, 0, Std.string(${f.TXT}), Std.int(${f.SZ}));\n${x}.font = Paths.font("vcr.ttf");${hud?`\n${x}.cameras = [camHUD];`:''}\nadd(${x});\n${x}.start(${f.D});`;});
def('PlayState','ps_swap','change %W to character %I',[D('W',WHO),T('I','bf')],'st',(f,l,g)=>{
  song(g);if(g.type!=='song')return '';
  if(l==='js')return `R.swap(${q(f.W)},${q(assetName(f.I))});`;
  g.swap=true;return `useCharacter(${{dad:0,boyfriend:1,girlfriend:2}[f.W]}, ${q(assetName(f.I))});`;});
def('PlayState','ps_ui','%A the %P',[D('A',[['hide','false'],['show','true']]),D('P',[['health bar and icons','health'],['score text','score'],['opponent arrows','cpu'],['player arrows','player'],['whole HUD','hud']])],'st',(f,l,g)=>{
  song(g);if(g.type!=='song')return '';
  if(l==='js')return `R.ui(${q(f.P)},${f.A});`;
  const set=list=>list.map(x=>`if (${x} != null) ${x}.visible = ${f.A};`).join('\n');
  return set({health:['healthBarBG','healthBar','iconP1','iconP2'],score:['scoreTxt','missesTxt','accuracyTxt'],cpu:['cpu'],player:['player'],hud:['camHUD']}[f.P]);});

/* ----- screen effects: small shaders that are saved into the mod ----- */
const frag=body=>`#pragma header\n\nuniform float amount;\n\nvoid main() {\n\tvec2 uv = getCamPos(openfl_TextureCoordv);\n${body}\n}\n`;
const SHADERS={
  gray:['black and white',frag('\tvec4 c = textureCam(bitmap, uv);\n\tfloat g = dot(c.rgb, vec3(0.299, 0.587, 0.114));\n\tgl_FragColor = vec4(mix(c.rgb, vec3(g), amount), c.a);')],
  invert:['inverted colours',frag('\tvec4 c = textureCam(bitmap, uv);\n\tgl_FragColor = vec4(mix(c.rgb, vec3(c.a) - c.rgb, amount), c.a);')],
  pixel:['pixelated',frag('\tvec2 size = vec2(1.0 + amount * 15.0) / vec2(1280.0, 720.0);\n\tgl_FragColor = textureCam(bitmap, (floor(uv / size) + 0.5) * size);')],
  split:['colour split',frag('\tvec2 off = vec2(amount * 0.012, 0.0);\n\tvec4 c = textureCam(bitmap, uv);\n\tc.r = textureCam(bitmap, uv + off).r;\n\tc.b = textureCam(bitmap, uv - off).b;\n\tgl_FragColor = c;')],
  vignette:['dark edges',frag('\tvec4 c = textureCam(bitmap, uv);\n\tc.rgb *= 1.0 - amount * smoothstep(0.3, 0.75, distance(uv, vec2(0.5)));\n\tgl_FragColor = c;')]
};
const FX_LIST=Object.entries(SHADERS).map(([k,v])=>[v[0],k]);
const camsFor=g=>g.type==='song'?['camGame','camHUD']:['FlxG.camera'];
def('Effects','fx_shader','screen effect %E on, strength %V (0 to 1)',[D('E',FX_LIST),V('V',1)],'st',(f,l,g)=>{
  if(l==='js')return `R.effect(${q(f.E)},${f.V});`;
  g.shaders.add(f.E);const v='fx_'+f.E;g.helpers.set(v,{vars:[v],code:''});
  return `if (${v} == null) {\n\t${v} = new CustomShader("blockname_${f.E}");\n${camsFor(g).map(c=>`\t${c}.addShader(${v});\n`).join('')}}\n${v}.amount = ${f.V};`;});
def('Effects','fx_shaderoff','screen effect %E off',[D('E',FX_LIST)],'st',(f,l,g)=>{
  if(l==='js')return `R.effect(${q(f.E)},0);`;
  const v='fx_'+f.E;g.helpers.set(v,{vars:[v],code:''});
  return `if (${v} != null) {\n${camsFor(g).map(c=>`\t${c}.removeShader(${v});\n`).join('')}\t${v} = null;\n}`;});

/* ----- particles ----- */
def('Effects','fx_burst','particle burst at x %X y %Y colour %COL amount %V',[V('X',640),V('Y',360),C('COL','#ffd166'),V('V',24)],'st',(f,l,g)=>{
  if(l==='js')return `R.burst(${f.X},${f.Y},${q(f.COL)},${f.V});`;
  g.helpers.set('particleBurst',{vars:[],code:`function particleBurst(x, y, col, amount) {
\tfor (i in 0...Std.int(amount)) {
\t\tvar bit = new FlxSprite(x, y).makeGraphic(12, 12, col);
\t\tbit.scrollFactor.set(0, 0);${onHud(g,'bit')}
\t\tadd(bit);
\t\tFlxTween.tween(bit, {x: x + FlxG.random.float(-260, 260), y: y + FlxG.random.float(-260, 260), alpha: 0, angle: 180}, 0.7, {ease: FlxEase.quadOut, onComplete: function(twn) {
\t\t\tremove(bit);
\t\t\tbit.destroy();
\t\t}});
\t}
}`});
  return `particleBurst(${f.X}, ${f.Y}, ${g.col(f.COL)}, ${f.V});`;});

/* ----- the game window ----- */
def('Game','gm_title','set window title to %TXT',[V('TXT','My cool mod')],'st',(f,l)=>l==='hx'?`window.title = Std.string(${f.TXT});`:`R.log("window title: " + ${f.TXT});`);
def('Game','gm_winshake','shake the game window %V pixels for %SEC seconds',[V('V',12),V('SEC',0.5)],'st',(f,l,g)=>{
  if(l==='js')return `R.winShake(${f.V},${f.SEC});`;
  g.helpers.set('shakeWindow',{vars:['winHome','winTimer'],code:`function shakeWindow(power, secs) {
\tif (winTimer != null) winTimer.cancel();
\tif (winHome == null) winHome = [window.x, window.y];
\twinTimer = new FlxTimer().start(0.02, function(tmr) {
\t\tif (tmr.loopsLeft == 0) {
\t\t\twindow.x = winHome[0];
\t\t\twindow.y = winHome[1];
\t\t\twinHome = null;
\t\t\treturn;
\t\t}
\t\twindow.x = winHome[0] + Std.int(FlxG.random.float(-power, power));
\t\twindow.y = winHome[1] + Std.int(FlxG.random.float(-power, power));
\t}, Std.int(Math.max(1, secs / 0.02)));
}`});
  return `shakeWindow(${f.V}, ${f.SEC});`;});

/* ----- custom note types ----- */
const typeHat=cb=>(f,l,g)=>{song(g);const t=f.T.trim()||'Hurt Note';g.noteTypes.add(t);return [cb,`event.noteType == ${q(t)}`];};
def('PlayState','ps_typehit','when the player hits a special note %T',[T('T','Hurt Note')],'hat',typeHat('onPlayerHit'));
def('PlayState','ps_typemiss','when the player misses a special note %T',[T('T','Hurt Note')],'hat',typeHat('onPlayerMiss'));
const inNote=(g,what,hits)=>{if(!g.note||(hits&&!hits.includes(g.noteCb)))g.warn(`“${what}” must be inside ${hits?'a “misses” note event':'a “hits a note” or “misses a note” event'}.`);return g.note&&(!hits||hits.includes(g.noteCb));};
def('PlayState','ps_notehp','this note changes health by %V instead',[V('V',-0.2)],'st',(f,l,g)=>inNote(g,'this note changes health')?`event.healthGain = ${f.V};`:'');
def('PlayState','ps_noanim','do not play the note animation',[],'st',(f,l,g)=>inNote(g,'do not play the note animation')?'event.preventAnim();':'');
def('PlayState','ps_forgive','ignore this miss (no penalty)',[],'st',(f,l,g)=>inNote(g,'ignore this miss',['onPlayerMiss'])?'event.cancel();\nif (event.note != null) event.note.strumLine.deleteNote(event.note);':'');

/* ----- your own shaders (made in the shader editor) ----- */
cat('Shaders','#8a3ffc');
const shName=n=>String(n??'').replace(/[^A-Za-z0-9_]/g,'_').slice(0,40);
const myShader=n=>(project.shaders||[]).find(x=>x.name===shName(n));
/* "uniform float power; // 0 1 0.5" = a slider from 0 to 1 that starts at 0.5 */
function uniforms(code){
  return [...code.matchAll(/^[ \t]*uniform\s+float\s+([A-Za-z_]\w*)\s*;(?:[ \t]*\/\/[ \t]*(-?[\d.]+)[ \t]+(-?[\d.]+)[ \t]+(-?[\d.]+))?/gm)]
    .filter(m=>m[1]!=='iTime'&&m[1]!=='bn_fade').map(m=>({name:m[1],min:m[2]===undefined?0:+m[2],max:m[3]===undefined?1:+m[3],def:m[4]===undefined?.5:+m[4]}));
}
const usesTime=code=>/uniform\s+float\s+iTime\s*;/.test(code);
const shCams=(g,c)=>g.type!=='song'?['FlxG.camera']:c==='game'?['camGame']:c==='hud'?['camHUD']:['camGame','camHUD'];
function shader(g,name){
  const n=shName(name),sh=myShader(n);
  if(!sh){g.warn(`There is no shader called “${n}”. Make it in the Shader editor.`);return null;}
  const v='sh_'+n;g.helpers.set(v,{vars:[v],code:''});g.userShaders.set(n,sh);return {n,v,sh,code:shCode(sh)};
}
const CAMS=[['everything','all'],['the game only','game'],['the HUD only','hud']];
def('Shaders','sh_on','turn on shader %N on %C',[T('N','my_shader'),D('C',CAMS)],'st',(f,l,g)=>{
  const x=shader(g,f.N);if(!x)return '';
  if(l==='js')return `R.shaderOn(${q(x.n)},${q(f.C)});`;
  const set=uniforms(x.code).map(u=>`\t${x.v}.${u.name} = ${shValue(x.sh,u)};\n`).join('');
  return `if (${x.v} == null) {\n\t${x.v} = new CustomShader("${x.n}");\n${set}${usesTime(x.code)?`\t${x.v}.iTime = 0;\n`:''}${shCams(g,f.C).map(c=>`\t${c}.addShader(${x.v});\n`).join('')}}`;});
def('Shaders','sh_off','turn off shader %N',[T('N','my_shader')],'st',(f,l,g)=>{
  const x=shader(g,f.N);if(!x)return '';
  if(l==='js')return `R.shaderOff(${q(x.n)});`;
  return `if (${x.v} != null) {\n${shCams(g,'all').map(c=>`\t${c}.removeShader(${x.v});\n`).join('')}\t${x.v} = null;\n}`;});
function uniformOf(g,x,name){
  const u=shName(name);if(!uniforms(x.code).some(k=>k.name===u))g.warn(`Shader “${x.n}” has no slider called “${u}”.`);return u;
}
def('Shaders','sh_set','set %U of shader %N to %V',[T('U','strength'),T('N','my_shader'),V('V',1)],'st',(f,l,g)=>{
  const x=shader(g,f.N);if(!x)return '';const u=uniformOf(g,x,f.U);
  return l==='js'?`R.shaderSet(${q(x.n)},${q(u)},${f.V});`:`if (${x.v} != null) ${x.v}.${u} = ${f.V};`;});
def('Shaders','sh_tween','change %U of shader %N to %V over %SEC seconds',[T('U','strength'),T('N','my_shader'),V('V',0),V('SEC',1)],'st',(f,l,g)=>{
  const x=shader(g,f.N);if(!x)return '';const u=uniformOf(g,x,f.U);
  if(l==='js')return `R.shaderTween(${q(x.n)},${q(u)},${f.V},${f.SEC});`;
  return `if (${x.v} != null) FlxTween.num(${x.v}.${u}, ${f.V}, ${f.SEC}, {}, function(v) {\n\tif (${x.v} != null) ${x.v}.${u} = v;\n});`;});

/* a bop jumps to one value and eases back to another; a new bop restarts it, so fast beats never pile up */
def('Shaders','sh_bop','bop %U of shader %N to %V then back to %R over %SEC seconds',[T('U','split_strength'),T('N','my_shader'),V('V',1),V('R',0),V('SEC',0.3)],'st',(f,l,g)=>{
  const x=shader(g,f.N);if(!x)return '';const u=uniformOf(g,x,f.U);
  if(l==='js')return `R.shaderBop(${q(x.n)},${q(u)},${f.V},${f.R},${f.SEC});`;
  const t=`bop_${x.n}_${u}`;g.helpers.set(t,{vars:[t],code:''});
  return `if (${x.v} != null) {
\tif (${t} != null) ${t}.cancel();
\t${x.v}.${u} = ${f.V};
\t${t} = FlxTween.num(${f.V}, ${f.R}, ${f.SEC}, {ease: FlxEase.quadOut}, function(v) {
\t\tif (${x.v} != null) ${x.v}.${u} = v;
\t});
}`;});

/* every shader file gets an outer main() that can fade the whole effect.
   bn_fade starts at 0 (full effect), so nothing changes until a block moves it. */
function fadable(code){
  if(!code.includes('#pragma header')||/\bbn_effect\b/.test(code)||!/void\s+main\s*\(/.test(code))return code;
  return code.replace(/void\s+main\s*\(/,'void bn_effect(')+`
uniform float bn_fade;
void main() {
\tbn_effect();
\tif (bn_fade != 0.0) gl_FragColor = mix(gl_FragColor, textureCam(bitmap, getCamPos(openfl_TextureCoordv)), bn_fade);
}
`;
}
def('Shaders','sh_bopall','bop every shader to strength %V then back to %R over %SEC seconds',[V('V',1),V('R',0),V('SEC',0.3)],'st',(f,l,g)=>{
  if(l==='js')return `R.shaderBopAll(${f.V},${f.R},${f.SEC});`;
  g.bopAll=true;return `bopShaders(${f.V}, ${f.R}, ${f.SEC});`;});

/* bn_fade is "how much is taken away", so strength 1 means bn_fade 0 */
def('Shaders','sh_bopwhole','bop all of shader %N to strength %V then back to %R over %SEC seconds',[T('N','my_shader'),V('V',1),V('R',0),V('SEC',0.3)],'st',(f,l,g)=>{
  const x=shader(g,f.N);if(!x)return '';
  if(l==='js')return `R.shaderBop(${q(x.n)},"bn_fade",1 - (${f.V}),1 - (${f.R}),${f.SEC});`;
  const t=`bop_${x.n}_whole`;g.helpers.set(t,{vars:[t],code:''});
  return `if (${x.v} != null) {
\tif (${t} != null) ${t}.cancel();
\t${x.v}.bn_fade = 1 - (${f.V});
\t${t} = FlxTween.num(1 - (${f.V}), 1 - (${f.R}), ${f.SEC}, {ease: FlxEase.quadOut}, function(v) {
\t\tif (${x.v} != null) ${x.v}.bn_fade = v;
\t});
}`;});
/* the older "every shader" block still loads in saved projects, but is no longer offered */
CATS.Shaders.items=CATS.Shaders.items.filter(i=>i.type!=='sh_bopall');

/* ----- dialogue boxes ----- */
function dialogueHelper(g){
  const song=g.type==='song';g.dialogue=true;
  const hud=x=>song?`\n\t${x}.cameras = [camHUD];`:'';
  g.helpers.set('dialogue',{vars:['dlgBox','dlgName','dlgText','dlgLines','dlgAt = 0','dlgDone','dlgEnding = false'],code:`/* lines are split by | . ${song?'Space':'Enter'} shows the next one */
function startDialogue(who, words, done) {
\tcloseDialogue();
\tdlgLines = ("" + words).split("|");
\tdlgAt = 0;
\tdlgDone = done;
\tdlgBox = new FlxSprite(60, 500).makeGraphic(1160, 180, 0xDD000000);
\tdlgName = new FunkinText(90, 512, 0, "" + who, 28);
\tdlgName.color = 0xFFFFD166;
\tdlgText = new FlxTypeText(90, 560, 1100, "", 32);
\tdlgText.font = Paths.font("vcr.ttf");
\tfor (part in [dlgBox, dlgName, dlgText]) {
\t\tpart.scrollFactor.set(0, 0);${song?'\n\t\tpart.cameras = [camHUD];':''}
\t\tadd(part);
\t}
\tshowDialogueLine();
}

function showDialogueLine() {
\tdlgText.resetText(dlgLines[dlgAt]);
\tdlgText.start(0.04);
}

function closeDialogue() {
\tdlgEnding = false;
\tif (dlgBox == null) return;
\tfor (part in [dlgBox, dlgName, dlgText]) {
\t\tremove(part);
\t\tpart.destroy();
\t}
\tdlgBox = null;
}

function updateDialogue() {
\tif (dlgEnding) {
\t\tcloseDialogue();
\t\tif (dlgDone != null) dlgDone();
\t\treturn;
\t}
\tif (dlgBox != null && ${song?'FlxG.keys.justPressed.SPACE':'controls.ACCEPT'}) {
\t\tdlgAt += 1;
\t\tif (dlgAt >= dlgLines.length) dlgEnding = true;
\t\telse showDialogueLine();
\t}
}`});
}
def('Text','tx_dialogue','dialogue %V said by %N , when finished %DO',[V('V','Hey there.|Ready to sing?'),T('N','Girlfriend'),S('DO')],'st',(f,l,g)=>{
  if(l==='js'){g.dialogue=true;return `R.dialogue(${f.V},${q(f.N)},function(){\n${f.DO}});`;}
  dialogueHelper(g);return `startDialogue(${q(f.N)}, ${f.V}, function() {\n${f.DO}});`;});
def('Text','tx_talking','dialogue is open?',[],'value',(f,l,g)=>{if(l==='js')return 'R.talking()';dialogueHelper(g);return '(dlgBox != null)';});
def('Text','tx_shut','close the dialogue',[],'st',(f,l,g)=>{if(l==='js')return 'R.closeDialogue();';dialogueHelper(g);return 'closeDialogue();';});

/* ----- progress bars ----- */
def('Sprites','sp_bar','create bar %S width %W height %H colour %COL at x %X y %Y',[T('S','bar'),V('W',400),V('H',30),C('COL','#5ee07a'),V('X',440),V('Y',640)],'st',(f,l,g)=>{
  const x=g.spr(f.S,true),hud=g.type==='song';
  if(l==='js')return `{const back = R.rect((${f.X}) - 4,(${f.Y}) - 4,(${f.W}) + 8,(${f.H}) + 8,"#000000");add(back);${hud?'R.hud(back);':''}}\n${x} = R.rect(${f.X},${f.Y},${f.W},${f.H},${q(f.COL)});\nadd(${x});`+(hud?`\nR.hud(${x});`:'');
  g.helpers.set('makeBar',{vars:[],code:`function makeBar(x, y, w, h, col) {
\tvar back = new FlxSprite(x - 4, y - 4).makeGraphic(Std.int(w) + 8, Std.int(h) + 8, 0xFF000000);
\tvar bar = new FlxSprite(x, y).makeGraphic(Std.int(w), Std.int(h), col);
\tbar.origin.set(0, 0);
\tfor (part in [back, bar]) {
\t\tpart.scrollFactor.set(0, 0);${hud?'\n\t\tpart.cameras = [camHUD];':''}
\t\tadd(part);
\t}
\treturn bar;
}`});
  return `${x} = makeBar(${f.X}, ${f.Y}, ${f.W}, ${f.H}, ${g.col(f.COL)});`;});
def('Sprites','sp_fill','fill bar %S to %V percent',[T('S','bar'),V('V',50)],'st',(f,l,g)=>{const x=g.spr(f.S);
  return l==='js'?`R.fill(${x},${f.V});`:`${x}.scale.x = Math.max(0, Math.min(100, ${f.V})) / 100;`;});

/* ----- countdown ----- */
def('Control','ct_count','count down %SEC seconds on text %S at x %X y %Y , then %DO',[V('SEC',3),T('S','countdown'),V('X',600),V('Y',300),S('DO')],'st',(f,l,g)=>{
  const x=g.spr(f.S,true),hud=g.type==='song';
  if(l==='js')return `${x} = R.text(${f.X},${f.Y},"",96);\nadd(${x});${hud?`\nR.hud(${x});`:''}\nR.countDown(${x},${f.SEC},function(){\n${f.DO}});`;
  g.helpers.set('countDown',{vars:[],code:`function countDown(label, secs, done) {
\tvar total = Std.int(Math.max(1, secs));
\tlabel.text = "" + total;
\tnew FlxTimer().start(1, function(tmr) {
\t\tlabel.text = "" + tmr.loopsLeft;
\t\tif (tmr.loopsLeft == 0) {
\t\t\tlabel.visible = false;
\t\t\tdone();
\t\t}
\t}, total);
}`});
  return `${x} = new FunkinText(${f.X}, ${f.Y}, 0, "", 96);\n${x}.scrollFactor.set(0, 0);${hud?`\n${x}.cameras = [camHUD];`:''}\nadd(${x});\ncountDown(${x}, ${f.SEC}, function() {\n${f.DO}});`;});
def('FoxLite Legacy','fox_init','initialize FoxLite (once)',[],'st',(f,l,g)=>{if(l==='js')return 'R.foxLog("FoxLite init (preview only — real 3D runs in Codename)");';g.imports.add('foxlite.renderer.FoxRenderer');g.imports.add('foxlite.loaders.FoxLoaderUtil');return 'FoxRenderer.initLibs();\nFoxLoaderUtil.initPathClass(Paths);';});

def('FoxLite Legacy','fox_scene','create FoxLite scene as %S',[T('S','foxScene')],'st',(f,l,g)=>{const s=g.spr(f.S,true);if(l==='js')return `${s} = R.foxSetup(${q(f.S)},'foxCam','#222222',0,1.5,6);`;g.imports.add('foxlite.FoxScene');return `${s} = new FoxScene(FlxG.width, FlxG.height);\n${s}.zoomFactor = 0;\n${s}.scrollFactor.set(0, 0);\nadd(${s});`;});

def('FoxLite Legacy','fox_cam','add FPS camera to scene %S',[T('S','foxScene')],'st',(f,l,g)=>{const s=g.spr(f.S);if(l==='js')return `R.foxCam(${s},'foxCam','#222222');`;g.imports.add('foxlite.extras.FoxFPSCamera');return `var foxCam = new FoxFPSCamera();\nfoxCam.bgColor = 0xFF222222;\n${s}.foxCameras.push(foxCam);`;});

def('FoxLite Legacy','fox_cam_named','add FPS camera as %C to scene %S (bg %COL)',[T('C','foxCam'),T('S','foxScene'),C('COL','#222222')],'st',(f,l,g)=>{const c=g.spr(f.C,true),s=g.spr(f.S);if(l==='js')return `${c} = R.foxCam(${s},${q(f.C)},${q(f.COL||'#222222')});`;g.imports.add('foxlite.extras.FoxFPSCamera');const col=(f.COL||'#222222').replace('#','0xFF');return `${c} = new FoxFPSCamera();\n${c}.bgColor = ${col};\n${s}.foxCameras.push(${c});`;});

def('FoxLite Legacy','fox_cam_pos','set camera %C position x %X y %Y z %Z',[T('C','foxCam'),V('X',0),V('Y',1),V('Z',5)],'st',(f,l,g)=>{const c=g.spr(f.C);return l==='js'?'':`${c}.setPosition(${f.X}, ${f.Y}, ${f.Z});`;});
def('FoxLite Legacy','fox_look','camera %C look at x %X y %Y z %Z',[T('C','foxCam'),V('X',0),V('Y',0),V('Z',0)],'st',(f,l,g)=>{const c=g.spr(f.C);return l==='js'?'':`if (${c} != null && ${c}.lookAt != null) ${c}.lookAt(${f.X}, ${f.Y}, ${f.Z});`;});
def('FoxLite Legacy','fox_obj','load OBJ %P into model %S',[T('P','models/mesh.obj'),T('S','model')],'st',(f,l,g)=>{const s=g.spr(f.S,true);if(l==='js')return `${s} = R.foxModel(${q(f.S)},${q(f.P)});`;g.imports.add('foxlite.FoxModel');return `${s} = new FoxModel();\n${s}.loadOBJ(${q(f.P)});`;});

def('FoxLite Legacy','fox_gltf','load GLTF %P into %S',[T('P','models/scene.gltf'),T('S','gltf')],'st',(f,l,g)=>{const s=g.spr(f.S,true);if(l==='js')return '';g.imports.add('foxlite.loaders.FoxGLTFLoader');return `${s} = FoxGLTFLoader.load(${q(f.P)});`;});
def('FoxLite Legacy','fox_glb','load GLB %P into %S',[T('P','models/scene.glb'),T('S','gltf')],'st',(f,l,g)=>{const s=g.spr(f.S,true);if(l==='js')return '';g.imports.add('foxlite.loaders.FoxGLTFLoader');return `${s} = FoxGLTFLoader.loadBinary(${q(f.P)});`;});
def('FoxLite Legacy','fox_add','add model %M to scene %S',[T('M','model'),T('S','foxScene')],'st',(f,l,g)=>{const s=g.spr(f.S);if(l==='js')return `R.foxAdd(${s},${g.spr(f.M)});`;const m=flT(g,f.M);return m.line(`${s}.add(${m.t});`);});

def('FoxLite Legacy','fox_addgltf','add GLTF %G scene %I to scene %S',[T('G','gltf'),N('I',0),T('S','foxScene')],'st',(f,l,g)=>{const gtf=g.spr(f.G),s=g.spr(f.S),i=Math.max(0,Math.round(+f.I||0));return l==='js'?'':`${s}.add(${gtf}.scenes[${i}]);`;});
def('FoxLite Legacy','fox_remove','remove %M from scene %S',[T('M','model'),T('S','foxScene')],'st',(f,l,g)=>{const m=g.spr(f.M),s=g.spr(f.S);return l==='js'?'':`${s}.remove(${m});`;});
def('FoxLite Legacy','fox_pos','set %S position x %X y %Y z %Z',[T('S','model'),V('X',0),V('Y',0),V('Z',0)],'st',(f,l,g)=>{const s=g.spr(f.S);return l==='js'?`R.foxPos(${s},${f.X},${f.Y},${f.Z});`:`${s}.setPosition(${f.X}, ${f.Y}, ${f.Z});`;});

def('FoxLite Legacy','fox_rot','set %S rotation (deg) x %X y %Y z %Z',[T('S','model'),V('X',0),V('Y',0),V('Z',0)],'st',(f,l,g)=>{const s=g.spr(f.S);return l==='js'?'':`${s}.setAngle(${f.X}, ${f.Y}, ${f.Z});`;});
def('FoxLite Legacy','fox_scale','set %S scale x %X y %Y z %Z',[T('S','model'),V('X',1),V('Y',1),V('Z',1)],'st',(f,l,g)=>{const s=g.spr(f.S);return l==='js'?'':`${s}.setScale(${f.X}, ${f.Y}, ${f.Z});`;});
def('FoxLite Legacy','fox_dirlight','add directional light to scene %S (angleX %A)',[T('S','foxScene'),V('A',-30)],'st',(f,l,g)=>{const s=g.spr(f.S);if(l==='js')return '';g.imports.add('foxlite.lights.FoxDirectionalLight');return `var foxDirLight = new FoxDirectionalLight();\nfoxDirLight.angleX = ${f.A};\n${s}.add(foxDirLight);`;});
def('FoxLite Legacy','fox_pointlight','add point light %L at x %X y %Y z %Z to scene %S',[T('L','pointLight'),V('X',0),V('Y',2),V('Z',0),T('S','foxScene')],'st',(f,l,g)=>{const s=g.spr(f.S),n=g.spr(f.L,true);if(l==='js')return '';g.imports.add('foxlite.lights.FoxPointLight');return `${n} = new FoxPointLight();\n${n}.setPosition(${f.X}, ${f.Y}, ${f.Z});\n${s}.add(${n});`;});
def('FoxLite Legacy','fox_ambient','set scene %S ambient light color %COL',[T('S','foxScene'),C('COL','#404040')],'st',(f,l,g)=>{const s=g.spr(f.S);if(l==='js')return '';const col=(f.COL||'#404040').replace('#','0xFF');return `${s}.environment.ambientLight = ${col};`;});
def('FoxLite Legacy','fox_anim','play animation %A on GLTF %G scene %I',[T('A','Walk'),T('G','gltf'),N('I',0)],'st',(f,l,g)=>{const gtf=g.spr(f.G),i=Math.max(0,Math.round(+f.I||0));return l==='js'?'':`var foxAnim = ${gtf}.scenes[${i}].animation;\nif (foxAnim != null) foxAnim.play(${q(f.A)});`;});
def('FoxLite Legacy','fox_destroy','destroy FoxLite scene %S',[T('S','foxScene')],'st',(f,l,g)=>{const s=g.spr(f.S);return l==='js'?`R.foxDestroy(${s});`:`if (${s} != null) ${s}.destroy();`;});

def('FoxLite Legacy','fox_metrics','show FoxLite render metrics',[],'st',(f,l,g)=>{if(l==='js')return '';g.imports.add('foxlite.flixel.FoxRenderMetrics');return 'add(new FoxRenderMetrics());';});

def('FoxLite Legacy','fox_sky','add panorama sky as %S to scene %SCENE',[T('S','sky'),T('SCENE','foxScene')],'st',(f,l,g)=>{const s=g.spr(f.S,true),sc=g.spr(f.SCENE);if(l==='js')return '';g.imports.add('foxlite.sky.FoxPanoramaSky');return `${s} = new FoxPanoramaSky();\n${sc}.add(${s});`;});
def('FoxLite Legacy','fox_sky_offset','set sky %S offset x %X y %Y',[T('S','sky'),V('X',0),V('Y',0)],'st',(f,l,g)=>{const s=g.spr(f.S);return l==='js'?'':`${s}.offset.set(${f.X}, ${f.Y});`;});
def('FoxLite Legacy','fox_pic','2D picture %S from image %I pixel size %PX in scene %SCENE',[T('S','plane'),T('I','menus/menuBG'),V('PX',0.01),T('SCENE','foxScene')],'st',(f,l,g)=>{const s=g.spr(f.S,true),sc=g.spr(f.SCENE);if(l==='js')return `${s} = R.foxPic(${q(f.S)},${q(f.I)},${f.PX});\nR.foxAdd(${sc},${s});`;g.imports.add('foxlite.flixel.FoxFlxSprite');const base=g.spr(f.S+'_2d',true);return `${base} = new FunkinSprite().loadGraphic(Paths.image(${q(f.I)}));\n${s} = new FoxFlxSprite(${base}, null, ${f.PX});\n${sc}.add(${s});`;});

def('FoxLite Legacy','fox_pic_from','make 2D plane %S from sprite %SRC pixel size %PX in scene %SCENE',[T('S','plane'),T('SRC','logo'),V('PX',0.01),T('SCENE','foxScene')],'st',(f,l,g)=>{
  const s=g.spr(f.S,true),src=g.spr(f.SRC),sc=g.spr(f.SCENE);
  if(l==='js')return '';
  g.imports.add('foxlite.flixel.FoxFlxSprite');
  return `${s} = new FoxFlxSprite(${src}, null, ${f.PX});\n${sc}.add(${s});`;
});
def('FoxLite Legacy','fox_funkin_plane','FunkinSprite plane %S from sprite %SRC pixel size %PX in scene %SCENE',[T('S','plane'),T('SRC','logo'),V('PX',0.01),T('SCENE','foxScene')],'st',(f,l,g)=>{
  const s=g.spr(f.S,true),src=g.spr(f.SRC),sc=g.spr(f.SCENE);
  if(l==='js')return '';
  g.imports.add('foxlite.funkin.FoxFunkinSprite');
  g.imports.add('flixel.graphics.tile.FlxGraphicsShader');
  return `${src}.useRenderTexture = true;\n${src}.shader = new FlxGraphicsShader();\n${s} = new FoxFunkinSprite(${src}, null, ${f.PX});\n${sc}.add(${s});`;
});
def('FoxLite Legacy','fox_pixel','set 2D plane %S pixel size %PX',[T('S','plane'),V('PX',0.01)],'st',(f,l,g)=>{const s=g.spr(f.S);return l==='js'?'':`${s}.pixelSize = ${f.PX};`;});

def('FoxLite Legacy','fox_setup','setup FoxLite: scene %S camera %C bg %COL at x %X y %Y z %Z',[T('S','foxScene'),T('C','foxCam'),C('COL','#1a1a2e'),V('X',0),V('Y',1.5),V('Z',6)],'st',(f,l,g)=>{
  const s=g.spr(f.S,true),c=g.spr(f.C,true);
  if(l==='js')return `${s} = R.foxSetup(${q(f.S)},${q(f.C)},${q(f.COL||'#1a1a2e')},${f.X},${f.Y},${f.Z});\n${c} = ${s}.cam;`;
  g.imports.add('foxlite.renderer.FoxRenderer');g.imports.add('foxlite.loaders.FoxLoaderUtil');g.imports.add('foxlite.FoxScene');g.imports.add('foxlite.extras.FoxFPSCamera');
  const col=(f.COL||'#1a1a2e').replace('#','0xFF');
  return ['FoxRenderer.initLibs();','FoxLoaderUtil.initPathClass(Paths);',`${s} = new FoxScene(FlxG.width, FlxG.height);`,`${s}.zoomFactor = 0;`,`${s}.scrollFactor.set(0, 0);`,`add(${s});`,`${c} = new FoxFPSCamera();`,`${c}.bgColor = ${col};`,`${c}.setPosition(${f.X}, ${f.Y}, ${f.Z});`,`${s}.foxCameras.push(${c});`].join('\n');
});

def('FoxLite Legacy','fox_setup_full','setup FoxLite full: scene %S camera %C lights + sky',[T('S','foxScene'),T('C','foxCam')],'st',(f,l,g)=>{
  const s=g.spr(f.S,true),c=g.spr(f.C,true);
  if(l==='js')return `${s} = R.foxSetupFull(${q(f.S)},${q(f.C)});\n${c} = ${s}.cam;`;
  g.imports.add('foxlite.renderer.FoxRenderer');g.imports.add('foxlite.loaders.FoxLoaderUtil');g.imports.add('foxlite.FoxScene');g.imports.add('foxlite.extras.FoxFPSCamera');g.imports.add('foxlite.lights.FoxDirectionalLight');g.imports.add('foxlite.sky.FoxPanoramaSky');
  return ['FoxRenderer.initLibs();','FoxLoaderUtil.initPathClass(Paths);',`${s} = new FoxScene(FlxG.width, FlxG.height);`,`${s}.zoomFactor = 0;`,`${s}.scrollFactor.set(0, 0);`,`add(${s});`,`${s}.environment.ambientLight = 0xFF404050;`,'var foxSun = new FoxDirectionalLight();','foxSun.angleX = -35;',`${s}.add(foxSun);`,'var foxSky = new FoxPanoramaSky();',`${s}.add(foxSky);`,`${c} = new FoxFPSCamera();`,`${c}.bgColor = 0xFF1a1a2e;`,`${c}.setPosition(0, 1.5, 6);`,`${s}.foxCameras.push(${c});`].join('\n');
});

def('FoxLite Legacy','fox_cam_bg','set camera %C background %COL',[T('C','foxCam'),C('COL','#222222')],'st',(f,l,g)=>{
  const c=g.spr(f.C);if(l==='js')return '';
  const col=(f.COL||'#222222').replace('#','0xFF');
  return `${c}.bgColor = ${col};`;
});
def('FoxLite Legacy','fox_cam_rot','set camera %C rotation (deg) x %X y %Y z %Z',[T('C','foxCam'),V('X',0),V('Y',0),V('Z',0)],'st',(f,l,g)=>{
  const c=g.spr(f.C);
  return l==='js'?'':`${c}.setAngle(${f.X}, ${f.Y}, ${f.Z});`;
});
def('FoxLite Legacy','fox_cam_move','move camera %C by x %X y %Y z %Z',[T('C','foxCam'),V('X',0),V('Y',0),V('Z',0)],'st',(f,l,g)=>{
  const c=g.spr(f.C);
  return l==='js'?'':`${c}.x += ${f.X};\n${c}.y += ${f.Y};\n${c}.z += ${f.Z};`;
});

/* ----- FoxLite 3D (Codename 1.1.0 only; wiki: codename-engine.com/wiki/expert/3d) ----- */
function fl(type,msg,args,hx,js,imports){
  def('FoxLite',type,msg,args,'st',(f,l,g)=>{
    if(l==='js'){const p=(typeof FOX_PREVIEW==='object'&&FOX_PREVIEW[type])||js;return p?p(f,g):'';}
    for(const i of imports||[])g.imports.add(i);
    if(/^fl_(obj|gltf|glb|objdata)$/.test(type)&&!assets.has(f.P)&&!game.has(f.P))g.warn(`“${f.P}” is not in your Assets, so the game will not find it.`);
    return hx(f,g);
  });
}
const flCol=(c,d)=>'0xFF'+(c||d).slice(1).toUpperCase();
const flInit=['FoxRenderer.initLibs();','FoxLoaderUtil.initPathClass(Paths);'];
const flInitImp=['foxlite.renderer.FoxRenderer','foxlite.loaders.FoxLoaderUtil'];
const flScene=s=>[`${s} = new FoxScene(FlxG.width, FlxG.height);`,`${s}.zoomFactor = 0;`,`${s}.scrollFactor.set(0, 0);`,`add(${s});`];
/* a new camera sits in the middle of the world, so move it back to where it can see things */
const flCamera=(kind,s,c,col)=>[`${c} = new ${kind}();`,`${c}.bgColor = ${col};`,`${c}.setPosition(0, 1.5, 6);`,`${s}.foxCameras.push(${c});`];
const ifSet=(x,line)=>`if (${x} != null) ${line}`;
/* a loaded GLTF/GLB is a bundle: its first part is the thing you add and move */
function flT(g,name){const id=g.spr(name),bundle=g.gltf.has(id);return {t:bundle?id+'.scenes[0]':id,line:x=>bundle?ifSet(id,x):x};}
const xyz=(x,y,z)=>[V('X',x),V('Y',y),V('Z',z)];

fl('fl_setup','setup 3D: scene %S camera %C background %COL',[T('S','scene'),T('C','cam'),C('COL','#4a4a4a')],
  (f,g)=>[...flInit,...flScene(g.spr(f.S,true)),...flCamera('FoxFPSCamera',g.spr(f.S),g.spr(f.C,true),flCol(f.COL,'#4a4a4a'))].join('\n'),
  (f,g)=>{const s=g.spr(f.S,true),c=g.spr(f.C,true);return `${s} = R.foxSetup(${q(f.S)},${q(f.C)},${q(f.COL||'#4a4a4a')},0,1.5,6);\n${c} = ${s}.cam;`;},
  [...flInitImp,'foxlite.FoxScene','foxlite.extras.FoxFPSCamera']);
fl('fl_init','initialize FoxLite (once, before anything 3D)',[],()=>flInit.join('\n'),()=>'R.foxLog("FoxLite init (preview only)");',flInitImp);
fl('fl_scene','create 3D scene %S (covers the screen)',[T('S','scene')],
  (f,g)=>flScene(g.spr(f.S,true)).join('\n'),
  (f,g)=>`${g.spr(f.S,true)} = R.foxSetup(${q(f.S)},'cam','#222222',0,1.5,6);`,['foxlite.FoxScene']);
fl('fl_layer','draw 3D scene %S %W',[T('S','scene'),D('W',[['behind everything','back'],['in front of everything','front'],['on the HUD (songs)','hud']])],
  (f,g)=>{const s=g.spr(f.S);
    if(f.W==='back')return `remove(${s});\ninsert(0, ${s});`;
    if(f.W==='front')return `remove(${s});\nadd(${s});`;
    if(g.type!=='song'){g.warn('“on the HUD” only works in a Gameplay state.');return '';}
    return `${s}.cameras = [camHUD];`;});

/* cameras */
fl('fl_cam','walk-around camera %C on scene %S background %COL',[T('C','cam'),T('S','scene'),C('COL','#7a5cff')],
  (f,g)=>flCamera('FoxFPSCamera',g.spr(f.S),g.spr(f.C,true),flCol(f.COL,'#7a5cff')).join('\n'),
  (f,g)=>`${g.spr(f.C,true)} = R.foxCam(${g.spr(f.S)},${q(f.C)},${q(f.COL||'#7a5cff')});`,['foxlite.extras.FoxFPSCamera']);
fl('fl_cam_still','still camera %C on scene %S background %COL (no controls, good for songs)',[T('C','cam'),T('S','scene'),C('COL','#1a1a2e')],
  (f,g)=>flCamera('FoxCamera',g.spr(f.S),g.spr(f.C,true),flCol(f.COL,'#1a1a2e')).join('\n'),
  (f,g)=>`${g.spr(f.C,true)} = R.foxCam(${g.spr(f.S)},${q(f.C)},${q(f.COL||'#1a1a2e')});`,['foxlite.FoxCamera']);
fl('fl_cam_controls','walk-around camera %C controls %O',[T('C','cam'),D('O',[['off','false'],['on','true']])],(f,g)=>`${g.spr(f.C)}.enableControls = ${f.O};`);
fl('fl_cam_pos','move camera %C to x %X y %Y z %Z',[T('C','cam'),...xyz(0,1.5,6)],(f,g)=>`${g.spr(f.C)}.setPosition(${f.X}, ${f.Y}, ${f.Z});`);
fl('fl_cam_rot','point camera %C: angle x %X y %Y z %Z',[T('C','cam'),...xyz(0,0,0)],(f,g)=>`${g.spr(f.C)}.setAngle(${f.X}, ${f.Y}, ${f.Z});`);
fl('fl_cam_bg','camera %C background %COL',[T('C','cam'),C('COL','#222222')],(f,g)=>`${g.spr(f.C)}.bgColor = ${flCol(f.COL,'#222222')};`);

/* models and pictures */
fl('fl_obj','load OBJ model %P as %S',[T('S','model'),T('P','models/mesh.obj')],
  (f,g)=>{const s=g.spr(f.S,true);return `${s} = new FoxModel();\n${s}.loadOBJ(${q(f.P)});`;},
  (f,g)=>`${g.spr(f.S,true)} = R.foxModel(${q(f.S)},${q(f.P)});`,['foxlite.FoxModel']);
fl('fl_add','add %M to scene %S',[T('M','model'),T('S','scene')],
  (f,g)=>{const m=flT(g,f.M);return m.line(`${g.spr(f.S)}.add(${m.t});`);},(f,g)=>`R.foxAdd(${g.spr(f.S)},${g.spr(f.M)});`);
fl('fl_remove','remove %M from scene %S',[T('M','model'),T('S','scene')],(f,g)=>{const m=flT(g,f.M);return m.line(`${g.spr(f.S)}.remove(${m.t});`);});
fl('fl_pos','put %S at x %X y %Y z %Z',[T('S','model'),...xyz(0,0,0)],
  (f,g)=>{const m=flT(g,f.S);return m.line(`${m.t}.setPosition(${f.X}, ${f.Y}, ${f.Z});`);},(f,g)=>`R.foxPos(${g.spr(f.S)},${f.X},${f.Y},${f.Z});`);
fl('fl_move','move %S by x %X y %Y z %Z',[T('S','model'),...xyz(0,0,0)],
  (f,g)=>{const m=flT(g,f.S);return m.line(`{\n${['x','y','z'].map(k=>`\t${m.t}.${k} = ${m.t}.${k} + ${f[k.toUpperCase()]};`).join('\n')}\n}`);});
fl('fl_rot','turn %S to angle x %X y %Y z %Z (degrees)',[T('S','model'),...xyz(0,0,0)],(f,g)=>{const m=flT(g,f.S);return m.line(`${m.t}.setAngle(${f.X}, ${f.Y}, ${f.Z});`);});
fl('fl_spin','spin %S %V degrees per second around %A (use in every frame)',[T('S','model'),V('V',45),D('A',[['up axis (y)','Y'],['side axis (x)','X'],['front axis (z)','Z']])],
  (f,g)=>{const s=g.spr(f.S),m=flT(g,f.S);return ifSet(s,`${m.t}.angle${f.A} = ${m.t}.angle${f.A} + (${f.V}) * FlxG.elapsed;`);});
fl('fl_scale','size %S x %X y %Y z %Z',[T('S','model'),...xyz(1,1,1)],(f,g)=>{const m=flT(g,f.S);return m.line(`${m.t}.setScale(${f.X}, ${f.Y}, ${f.Z});`);});
fl('fl_pic','2D picture %I as flat plane %S (pixel size %PX) on scene %SC',[T('S','plane'),T('I','menus/menuBG'),V('PX',0.01),T('SC','scene')],
  (f,g)=>{const s=g.spr(f.S,true),sc=g.spr(f.SC),base=g.spr(f.S+'_2d',true);return `${base} = new FunkinSprite().loadGraphic(Paths.image(${q(f.I)}));\n${s} = new FoxFlxSprite(${base}, null, ${f.PX});\n${sc}.add(${s});`;},
  (f,g)=>`${g.spr(f.S,true)} = R.foxPic(${q(f.S)},${q(f.I)},${f.PX});\nR.foxAdd(${g.spr(f.SC)},${g.spr(f.S)});`,['foxlite.flixel.FoxFlxSprite']);
fl('fl_pic_from','sprite %SRC as flat plane %S (pixel size %PX) on scene %SC',[T('SRC','logo'),T('S','plane'),V('PX',0.01),T('SC','scene')],
  (f,g)=>{const src=g.spr(f.SRC),s=g.spr(f.S,true);return `${s} = new FoxFlxSprite(${src}, null, ${f.PX});\n${g.spr(f.SC)}.add(${s});`;},null,['foxlite.flixel.FoxFlxSprite']);

/* GLTF / GLB */
const flGltf=(type,label,path,call)=>fl(type,label,[T('P',path),T('S','gltf')],
  (f,g)=>`${g.spr(f.S,true)} = FoxGLTFLoader.${call}(${q(f.P)});`,
  (f,g)=>`${g.spr(f.S,true)} = R.foxModel(${q(f.S)},${q(f.P)});`,['foxlite.loaders.FoxGLTFLoader']);
flGltf('fl_gltf','load GLTF %P as %S','models/scene.gltf','load');
flGltf('fl_glb','load GLB %P as %S','models/scene.glb','loadBinary');
const flPart=(g,f)=>{const n=g.spr(f.G),i=Math.max(0,Math.round(+f.I||0));return [n,`${n}.scenes[${i}]`];};
fl('fl_gltf_add','add GLTF %G (part %I) to scene %S',[T('G','gltf'),N('I',0),T('S','scene')],
  (f,g)=>{const [n,part]=flPart(g,f);return ifSet(n,`${g.spr(f.S)}.add(${part});`);},(f,g)=>`R.foxAdd(${g.spr(f.S)},${g.spr(f.G)});`);
fl('fl_anim','play animation %A on GLTF %G (part %I)',[T('A','Walk'),T('G','gltf'),N('I',0)],
  (f,g)=>{const [n,part]=flPart(g,f);return `if (${n} != null && ${part}.animation != null) ${part}.animation.play(${q(f.A)});`;},f=>`R.foxLog(${q('play animation '+f.A)});`);

/* light and sky */
fl('fl_ambient','scene %S soft light (from everywhere) %COL',[T('S','scene'),C('COL','#404040')],(f,g)=>`${g.spr(f.S)}.environment.ambientLight = ${flCol(f.COL,'#404040')};`);
fl('fl_sun','add sunlight to scene %S, tilted %A degrees',[T('S','scene'),V('A',-30)],
  (f,g)=>{const s=g.spr(f.S);return `{\n\tvar sun = new FoxDirectionalLight();\n\tsun.angleX = ${f.A};\n\t${s}.add(sun);\n}`;},null,['foxlite.lights.FoxDirectionalLight']);
fl('fl_lamp','lamp %L in scene %S at x %X y %Y z %Z colour %COL brightness %E',[T('L','lamp'),T('S','scene'),...xyz(0,2,0),C('COL','#ffffff'),V('E',1)],
  (f,g)=>{const n=g.spr(f.L,true);return `${n} = new FoxPointLight(${f.X}, ${f.Y}, ${f.Z}, ${flCol(f.COL,'#ffffff')}, ${f.E});\n${g.spr(f.S)}.add(${n});`;},null,['foxlite.lights.FoxPointLight']);
fl('fl_sky','sky %N on scene %S from 360° picture %I',[T('N','sky'),T('S','scene'),T('I','menus/menuBG')],
  (f,g)=>{const n=g.spr(f.N,true);return `${n} = new FoxPanoramaSky(null, FoxTexture.fromImage(${q(f.I)}));\n${g.spr(f.S)}.add(${n});`;},null,['foxlite.sky.FoxPanoramaSky','foxlite.texture.FoxTexture']);

/* many copies, speed, clean up */
fl('fl_objdata','load OBJ shape %P as %S (for many copies)',[T('P','models/pear/pear.obj'),T('S','pearData')],
  (f,g)=>`${g.spr(f.S,true)} = FoxOBJLoader.load(${q(f.P)});`,(f,g)=>`${g.spr(f.S,true)} = {path:${q(f.P)}};`,['foxlite.loaders.FoxOBJLoader']);
fl('fl_instance','make %N copies %S of shape %D on scene %SC',[T('S','instanced'),N('N',100),T('SC','scene'),T('D','pearData')],
  (f,g)=>{const s=g.spr(f.S,true),d=g.spr(f.D),n=Math.max(1,Math.round(+f.N||1));return `${s} = new FoxInstancedModel(${n});\nif (${d} != null) ${s}.meshes = ${d}.meshes;\n${g.spr(f.SC)}.add(${s});`;},
  (f,g)=>`${g.spr(f.S,true)} = R.foxModel(${q(f.S)},'instance');\nR.foxAdd(${g.spr(f.SC)},${g.spr(f.S)});`,['foxlite.FoxInstancedModel']);
fl('fl_instance_scatter','scatter the copies %S within %R',[T('S','instanced'),V('R',5)],
  (f,g)=>{const s=g.spr(f.S);return `for (i in 0...${s}.instanceCount) {\n\tvar spot = new Vector3D((Math.random() * 2 - 1) * ${f.R}, (Math.random() * 2 - 1) * ${f.R}, (Math.random() * 2 - 1) * ${f.R});\n\t${s}.setInstanceTransformSeparate(i, spot, new Vector3D(), new Vector3D(1, 1, 1));\n}`;},null,['openfl.geom.Vector3D']);
fl('fl_optimize','faster 3D: 1 sun, no shadows (put before loading models)',[],
  ()=>'FoxShader.GLOBAL_FLAGS = ["MAX_DIRECTIONAL_LIGHTS=1", "MAX_POINT_LIGHTS=0", "MAX_SPOT_LIGHTS=0", "MAX_AREA_LIGHTS=0", "NO_ALPHA_SCISSOR", "NO_SHADOW_CODE"];',null,['foxlite.FoxShader']);
fl('fl_metrics','show 3D speed numbers',[],()=>'add(new FoxRenderMetrics());',null,['foxlite.flixel.FoxRenderMetrics']);
fl('fl_destroy','destroy 3D scene %S',[T('S','scene')],
  (f,g)=>{const s=g.spr(f.S);return `if (${s} != null) {\n\tremove(${s});\n\t${s}.destroy();\n\t${s} = null;\n}`;},(f,g)=>`R.foxDestroy(${g.spr(f.S)});`);

/* shapes and looks */
fl('fl_shape','make a %K %S size %V colour %COL in scene %SC (no file needed)',[D('K',[['box','box'],['floor','floor']]),T('S','box'),V('V',2),C('COL','#ff3fa4'),T('SC','scene')],
  (f,g)=>{const s=g.spr(f.S,true),floor=f.K==='floor';
    g.imports.add(floor?'foxlite.mesh.FoxQuadMesh':'foxlite.mesh.FoxCubeMesh');
    const mat=`FoxMaterial.create(null).setColor(${flCol(f.COL,'#ff3fa4')})`;
    /* 1 = the quad faces up */
    return `${s} = new FoxModel();\n${s}.meshes = [${floor?`new FoxQuadMesh(${f.V}, ${f.V}, ${mat}, 1)`:`new FoxCubeMesh(${f.V}, ${f.V}, ${f.V}, ${mat})`}];\n${g.spr(f.SC)}.add(${s});`;},null,['foxlite.FoxModel','foxlite.material.FoxMaterial']);
fl('fl_color','colour shape or OBJ %S %COL',[T('S','box'),C('COL','#3fd0ff')],
  (f,g)=>{const s=g.spr(f.S);return `if (${s} != null) for (part in ${s}.meshes) part.material.setColor(${flCol(f.COL,'#3fd0ff')});`;});
fl('fl_show','%O 3D thing %S',[D('O',[['show','true'],['hide','false']]),T('S','model')],(f,g)=>{const s=g.spr(f.S),m=flT(g,f.S);return ifSet(s,`${m.t}.visible = ${f.O};`);});
fl('fl_float','float %S up and down by %H speed %V (use in every frame)',[T('S','model'),V('H',0.5),V('V',2)],
  (f,g)=>{const s=g.spr(f.S),m=flT(g,f.S);return ifSet(s,`${m.t}.y = ${m.t}.y + Math.cos(FlxG.game.ticks / 1000 * (${f.V})) * (${f.H}) * (${f.V}) * FlxG.elapsed;`);});

/* camera moves. 1 = turn left/right first, then up/down, so the picture never leans */
const flOrbit=(c,a,d,h)=>`if (${c} != null) {\n\tvar turn = (${a}) * Math.PI / 180;\n\t${c}.rotationOrder = 1;\n\t${c}.setPosition(Math.sin(turn) * (${d}), ${h}, Math.cos(turn) * (${d}));\n\t${c}.setAngle(-Math.atan2(${h}, ${d}) * 180 / Math.PI, ${a}, 0);\n}`;
fl('fl_orbit','camera %C looks at the middle from angle %A distance %D height %H',[T('C','cam'),V('A',45),V('D',6),V('H',2)],(f,g)=>flOrbit(g.spr(f.C),f.A,f.D,f.H));
fl('fl_orbit_spin','camera %C circles the middle %V degrees per second, distance %D height %H (every frame)',[T('C','cam'),V('V',30),V('D',6),V('H',2)],
  (f,g)=>flOrbit(g.spr(f.C),`FlxG.game.ticks / 1000 * (${f.V})`,f.D,f.H));
fl('fl_fov','camera %C view width %V degrees (90 is normal, smaller zooms in)',[T('C','cam'),V('V',60)],(f,g)=>`${g.spr(f.C)}.fov = ${f.V};`);

/* more light */
fl('fl_light_set','lamp %L brightness %E colour %COL',[T('L','lamp'),V('E',2),C('COL','#ffd166')],(f,g)=>{const l=g.spr(f.L);return `if (${l} != null) {\n\t${l}.energy = ${f.E};\n\t${l}.colorHex = ${flCol(f.COL,'#ffd166')};\n}`;});
fl('fl_spot','spotlight %L in scene %S shining down from x %X y %Y z %Z colour %COL brightness %E',[T('L','spot'),T('S','scene'),...xyz(0,3,0),C('COL','#ffffff'),V('E',2)],
  (f,g)=>{const n=g.spr(f.L,true);return `${n} = new FoxSpotLight(${f.X}, ${f.Y}, ${f.Z}, ${flCol(f.COL,'#ffffff')}, ${f.E}, 10, 1, 45);\n${n}.angleX = -90;\n${g.spr(f.S)}.add(${n});`;},null,['foxlite.lights.FoxSpotLight']);
fl('fl_fog','fog in scene %S colour %COL from distance %A to %B (put before loading models)',[T('S','scene'),C('COL','#8888aa'),V('A',4),V('B',14)],
  (f,g)=>{const s=g.spr(f.S);return `FoxShader.GLOBAL_FLAGS.push("FOG");\n${s}.environment.fogColor = ${flCol(f.COL,'#8888aa')};\n${s}.environment.fogStart = ${f.A};\n${s}.environment.fogEnd = ${f.B};`;},null,['foxlite.FoxShader']);
