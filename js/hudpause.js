"use strict";
/* ---------- HUD, pause menu and the other small extensions ----------
   HUD and pause names (healthBar, iconP1, scoreTxt, onGamePause, canPause…)
   are the ones PlayState has in both Codename 1.0.1 and 1.1.0. */
const GAME_ONLY=(l,code)=>l==='hx'?code:''; /* the preview has no real HUD or pause to change */
cat('HUD','#12a5b8'); cat('Pause menu','#8a5cd6'); cat('Math','#2f8f4e'); cat('Text tools','#a34fb8'); cat('Time','#b8862b');
const HUD_TEXTS=[['score text','scoreTxt'],['misses text','missesTxt'],['accuracy text','accuracyTxt']];
const HUD_PARTS=[['health bar','healthBar'],['health bar back','healthBarBG'],['player icon','iconP1'],['opponent icon','iconP2'],...HUD_TEXTS];

def('HUD','hd_after','after every frame (the HUD is up to date here)',[],'hat',(f,l,g)=>{song(g);return ['postUpdate'];});
def('HUD','hd_move','move %P to x %X y %Y',[D('P',HUD_PARTS),V('X',100),V('Y',100)],'st',(f,l,g)=>{song(g);return GAME_ONLY(l,`${f.P}.x = ${f.X};\n${f.P}.y = ${f.Y};`);});
def('HUD','hd_see','set %P see-through to %V (0 to 1)',[D('P',HUD_PARTS),V('V',0.5)],'st',(f,l,g)=>{song(g);return GAME_ONLY(l,`${f.P}.alpha = ${f.V};`);});
def('HUD','hd_words','set %T words to %V',[D('T',HUD_TEXTS),V('V','hello')],'st',(f,l,g)=>{song(g);return GAME_ONLY(l,`${f.T}.text = "" + ${f.V};`);});
def('HUD','hd_style','set %T size %SZ colour %COL',[D('T',HUD_TEXTS),V('SZ',24),C('COL','#ffffff')],'st',(f,l,g)=>{song(g);return GAME_ONLY(l,`${f.T}.size = Std.int(${f.SZ});\n${f.T}.color = ${g.col(f.COL)};`);});
def('HUD','hd_bar','health bar colours: opponent %A player %B',[C('A','#ff0000'),C('B','#66ff33')],'st',(f,l,g)=>{song(g);return GAME_ONLY(l,`healthBar.createFilledBar(${g.col(f.A)}, ${g.col(f.B)});\nhealthBar.updateBar();`);});
def('HUD','hd_icon','change %W health icon to %I',[D('W',[['player','iconP1'],['opponent','iconP2']]),T('I','bf')],'st',(f,l,g)=>{song(g);return GAME_ONLY(l,`${f.W}.setIcon(${q(f.I)});`);});
def('HUD','hd_label','create HUD text %S saying %TXT size %SZ at x %X y %Y',[T('S','label'),V('TXT','hello'),V('SZ',32),V('X',20),V('Y',20)],'st',(f,l,g)=>{
  song(g);const made=DEFS.tx_new.gen(f,l,g),s=g.spr(f.S);
  return made+(l==='hx'?`\n${s}.cameras = [camHUD];`:`\nR.hud(${s});`);});
def('HUD','hd_add','change %K by %V',[D('K',[['score','songScore'],['misses','misses'],['health limit','maxHealth']]),V('V',100)],'st',(f,l,g)=>{song(g);return GAME_ONLY(l,f.K==='maxHealth'?`maxHealth += ${f.V};`:`${f.K} += Std.int(${f.V});`);});
def('HUD','hd_down','downscroll is on?',[],'value',(f,l,g)=>{song(g);return l==='hx'?'downscroll':'false';});

def('Pause menu','pm_when','when the game is paused',[],'hat',(f,l,g)=>{song(g);return ['onGamePause'];});
def('Pause menu','pm_open','use my substate %N as the pause menu',[T('N','MyPause')],'st',(f,l,g)=>{
  if(g.noteCb!=='onGamePause')g.warn('“use my substate as the pause menu” goes inside “when the game is paused”.');
  return GAME_ONLY(l,`event.cancel();\npersistentUpdate = false;\npersistentDraw = true;\npaused = true;\nopenSubState(new ModSubState(${q(f.N)}));`);});
def('Pause menu','pm_allow','pausing is %A',[D('A',[['not allowed','false'],['allowed','true']])],'st',(f,l,g)=>{song(g);return GAME_ONLY(l,`canPause = ${f.A};`);});
const inPause=g=>{if(g.type!=='substate')g.warn('Resume, restart, leave and dim belong in your pause substate (Type: New substate).');};
def('Pause menu','pm_resume','resume the song',[],'st',(f,l,g)=>{inPause(g);return l==='hx'?'close();':'R.close();';});
def('Pause menu','pm_restart','restart the song',[],'st',(f,l,g)=>{inPause(g);return GAME_ONLY(l,'FlxG.resetState();');});
def('Pause menu','pm_quit','leave the song',[],'st',(f,l,g)=>{inPause(g);return GAME_ONLY(l,'CoolUtil.playMenuSong();\nFlxG.switchState(PlayState.isStoryMode ? new StoryMenuState() : new FreeplayState());');});
def('Pause menu','pm_dim','dim the screen behind, darkness %V (0 to 1)',[V('V',0.6)],'st',(f,l,g)=>{
  inPause(g);const s=g.spr('pauseDim',true);
  return (l==='hx'?`${s} = new FunkinSprite().makeGraphic(FlxG.width, FlxG.height, 0xFF000000);\n${s}.scrollFactor.set();`:`${s} = R.rect(0,0,R.width,R.height,"#000000");`)+`\n${s}.alpha = ${f.V};\nadd(${s});`;});
def('Pause menu','pm_info','paused song %A',[D('A',[['name','PlayState.SONG.meta.displayName'],['difficulty','PlayState.difficulty'],['deaths','PlayState.deathCounter']])],'value',(f,l)=>l==='hx'?f.A:'""');

def('Math','mp_one','%A of %V',[D('A',[['size without minus','abs'],['square root','sqrt'],['sine','sin'],['cosine','cos']]),V('V',9)],'value',(f)=>`Math.${f.A}(${f.V})`);
def('Math','mp_two','%A of %X and %Y',[D('A',[['smallest','min'],['biggest','max']]),V('X',1),V('Y',10)],'value',f=>`Math.${f.A}(${f.X}, ${f.Y})`);
def('Math','mp_clamp','keep %V between %L and %H',[V('V',5),V('L',0),V('H',10)],'value',f=>`Math.max(${f.L}, Math.min(${f.V}, ${f.H}))`);
def('Math','mp_dist','distance from sprite %S to %T',[T('S','boyfriend'),T('T','box')],'value',(f,l,g)=>{const a=g.spr(f.S),b=g.spr(f.T);return `Math.sqrt((${a}.x - ${b}.x) * (${a}.x - ${b}.x) + (${a}.y - ${b}.y) * (${a}.y - ${b}.y))`;});
def('Math','mp_random','random decimal from %L to %H',[V('L',0),V('H',1)],'value',(f,l)=>l==='hx'?`FlxG.random.float(${f.L}, ${f.H})`:`(${f.L} + Math.random() * (${f.H} - ${f.L}))`);

def('Text tools','ts_case','%V in %A',[V('V','hello'),D('A',[['CAPITALS','toUpperCase'],['small letters','toLowerCase']])],'value',f=>`("" + ${f.V}).${f.A}()`);
def('Text tools','ts_len','length of %V',[V('V','hello')],'value',f=>`("" + ${f.V}).length`);
def('Text tools','ts_has','%V contains %P ?',[V('V','hello'),V('P','ell')],'value',f=>`(("" + ${f.V}).indexOf(${f.P}) >= 0)`);
def('Text tools','ts_letter','letter %N of %V',[V('N',1),V('V','hello')],'value',f=>`("" + ${f.V}).charAt(Std.int(${f.N}) - 1)`);
def('Text tools','ts_num','number written in %V',[V('V','42')],'value',(f,l)=>l==='hx'?`Std.parseFloat("" + ${f.V})`:`parseFloat("" + ${f.V})`);

const NOW=[['hour','getHours'],['minute','getMinutes'],['second','getSeconds'],['day of the month','getDate'],['year','getFullYear']];
def('Time','tm_now','current %A',[D('A',NOW)],'value',(f,l)=>l==='hx'?`Date.now().${f.A}()`:`new Date().${f.A}()`);
def('Time','tm_since','seconds since the game opened',[],'value',(f,l)=>l==='hx'?'(FlxG.game.ticks / 1000)':'(performance.now() / 1000)');

def('Touch','to_drag','let me drag %S (use in every frame)',[T('S','box')],'st',(f,l,g)=>{
  g.mouse=true;const s=g.spr(f.S),M=l==='hx'?'FlxG.mouse':'R.mouse';
  return `if (${M}.${l==='hx'?'pressed':'down'} && ${l==='hx'?`FlxG.mouse.overlaps(${s})`:`R.over(${s})`}) {\n\t${s}.x = ${M}.x - ${s}.width / 2;\n\t${s}.y = ${M}.y - ${s}.height / 2;\n}`;});

for(const name of ['HUD','Pause menu','Math','Text tools','Time'])
  toolbox.contents.splice(toolbox.contents.findIndex(c=>c.name==='Advanced'),0,{kind:'category',name,colour:CATS[name].c,contents:CATS[name].items});
EXTENSIONS.push(
  ['hud','HUD','Health bar, icons, score text and your own on-screen text, for songs.',/^hd_/,['HUD']],
  ['pause','Pause menu','Make your own pause screen, or stop players pausing.',/^pm_/,['Pause menu']],
  ['math','More math','Smallest, biggest, keep between, distance and random decimals.',/^mp_/,['Math']],
  ['texttools','Text tools','Capitals, length, single letters and more.',/^ts_/,['Text tools']],
  ['time','Time and date','The clock and calendar of the player.',/^tm_/,['Time']]
);

/* ---------- a whole pause menu in one click ---------- */
READY.pausemenu=['My own pause menu (gameplay)',()=>{
  const inside=(type,list,fields={},y=0)=>({...hat(type,20,y,list,fields)});
  if(!project.states.some(s=>fileName(s)==='MyPause'))project.states.push({...blank('MyPause'),type:'substate',blocks:{blocks:{languageVersion:0,blocks:[
    inside('ev_create',[blk('pm_dim',{},{V:nb(.6)}),
      blk('tx_new',{S:'title'},{TXT:str('PAUSED'),SZ:nb(72),X:nb(480),Y:nb(180)}),
      blk('tx_new',{S:'help'},{TXT:str('Enter: resume    R: restart    Esc: leave'),SZ:nb(32),X:nb(300),Y:nb(380)})],{},20),
    inside('ev_control',[blk('pm_resume')],{C:'ACCEPT'},420),
    inside('ev_key',[blk('pm_restart')],{K:'R',H:'justPressed'},540),
    inside('ev_control',[blk('pm_quit')],{C:'BACK'},660)
  ]}}});
  setTimeout(()=>{$('stateSel').innerHTML='';project.states.forEach((x,n)=>$('stateSel').add(new Option(fileName(x)+'.hx',n,false,n===cur)));syncEngine();store();});
  return [stack('pm_when',[blk('pm_open',{N:'MyPause'})])];
},true];
$('ready').add(new Option(READY.pausemenu[0],'pausemenu'));
