"use strict";
/* ---------- shader editor ---------- */
const P01=(name,def,min=0,max=1)=>({name,def,min,max});
/* stage: 0 moves the picture, 1 samples it, 2 changes colours */
const FX={
  wave:['Wave',0,[P01('strength',.3),P01('speed',2,0,8),P01('size',20,2,60)],n=>`uv.x += sin(uv.y * ${n.size} + iTime * ${n.speed}) * ${n.strength} * 0.05;`,true],
  shake:['Shake',0,[P01('strength',.3),P01('speed',30,1,60)],n=>`uv += vec2(sin(iTime * ${n.speed}), cos(iTime * ${n.speed} * 1.3)) * ${n.strength} * 0.02;`,true],
  zoom:['Zoom',0,[P01('amount',1.2,.5,3)],n=>`uv = (uv - 0.5) / max(${n.amount}, 0.01) + 0.5;`],
  swirl:['Swirl',0,[P01('strength',2,-6,6)],n=>`{\n\t\tvec2 d = uv - 0.5;\n\t\tfloat a = ${n.strength} * max(0.0, 0.5 - length(d));\n\t\tuv = 0.5 + vec2(d.x * cos(a) - d.y * sin(a), d.x * sin(a) + d.y * cos(a));\n\t}`],
  fisheye:['Fisheye',0,[P01('strength',.4,-1,1)],n=>`{\n\t\tvec2 d = uv - 0.5;\n\t\tuv = 0.5 + d * (1.0 + ${n.strength} * (dot(d, d) - 0.25));\n\t}`],
  mirror:['Mirror',0,[P01('amount',1)],n=>`if (${n.amount} > 0.5 && uv.x > 0.5) uv.x = 1.0 - uv.x;`],
  pixel:['Pixelate',0,[P01('size',8,1,40)],n=>`{\n\t\tvec2 cell = max(${n.size}, 1.0) / vec2(1280.0, 720.0);\n\t\tuv = (floor(uv / cell) + 0.5) * cell;\n\t}`],
  blur:['Blur',1,[P01('radius',4,0,20)],n=>`{\n\t\tvec2 r = ${n.radius} / vec2(1280.0, 720.0);\n\t\tcolor = (color * 2.0 + textureCam(bitmap, uv + vec2(r.x, 0.0)) + textureCam(bitmap, uv - vec2(r.x, 0.0)) + textureCam(bitmap, uv + vec2(0.0, r.y)) + textureCam(bitmap, uv - vec2(0.0, r.y)) + textureCam(bitmap, uv + r) + textureCam(bitmap, uv - r) + textureCam(bitmap, uv + vec2(r.x, -r.y)) + textureCam(bitmap, uv + vec2(-r.x, r.y))) / 10.0;\n\t}`],
  split:['Colour split',1,[P01('strength',.4)],n=>`color.r = textureCam(bitmap, uv + vec2(${n.strength} * 0.015, 0.0)).r;\n\tcolor.b = textureCam(bitmap, uv - vec2(${n.strength} * 0.015, 0.0)).b;`],
  gray:['Black and white',2,[P01('amount',1)],n=>`color.rgb = mix(color.rgb, vec3(dot(color.rgb, vec3(0.299, 0.587, 0.114))), ${n.amount});`],
  invert:['Invert',2,[P01('amount',1)],n=>`color.rgb = mix(color.rgb, vec3(color.a) - color.rgb, ${n.amount});`],
  tint:['Colour tint',2,[P01('red',1,0,2),P01('green',.7,0,2),P01('blue',1,0,2)],n=>`color.rgb *= vec3(${n.red}, ${n.green}, ${n.blue});`],
  bright:['Brightness and contrast',2,[P01('brightness',0,-1,1),P01('contrast',1.2,0,3)],n=>`color.rgb = (color.rgb - 0.5) * ${n.contrast} + 0.5 + ${n.brightness};`],
  sat:['Saturation',2,[P01('amount',1.8,0,3)],n=>`color.rgb = mix(vec3(dot(color.rgb, vec3(0.299, 0.587, 0.114))), color.rgb, ${n.amount});`],
  hue:['Rainbow shift',2,[P01('shift',0,0,6.283),P01('speed',1,0,6)],n=>`{\n\t\tfloat a = ${n.shift} + iTime * ${n.speed};\n\t\tvec3 k = vec3(0.57735);\n\t\tcolor.rgb = color.rgb * cos(a) + cross(k, color.rgb) * sin(a) + k * dot(k, color.rgb) * (1.0 - cos(a));\n\t}`,true],
  poster:['Posterize',2,[P01('levels',5,2,16)],n=>`color.rgb = floor(color.rgb * ${n.levels}) / max(${n.levels} - 1.0, 1.0);`],
  scan:['Scanlines',2,[P01('strength',.3),P01('lines',240,60,360)],n=>`color.rgb *= 1.0 - ${n.strength} * (0.5 + 0.5 * sin(uv.y * ${n.lines} * 6.2831));`],
  noise:['Static noise',2,[P01('strength',.15)],n=>`color.rgb += (fract(sin(dot(uv + fract(iTime), vec2(12.9898, 78.233))) * 43758.5453) - 0.5) * ${n.strength};`,true],
  vignette:['Dark edges',2,[P01('amount',.8)],n=>`color.rgb *= 1.0 - ${n.amount} * smoothstep(0.3, 0.75, distance(uv, vec2(0.5)));`]
};
/* more effects. A sixth entry is a line that runs right after the picture is read. */
const LUM='dot(color.rgb, vec3(0.299, 0.587, 0.114))';
const at=(x,y)=>`textureCam(bitmap, uv + vec2(${x}, ${y}))`;
Object.assign(FX,{
  ripple:['Ripple',0,[P01('strength',.4),P01('speed',4,0,12),P01('rings',40,5,90)],n=>`{\n\t\tvec2 d = uv - 0.5;\n\t\tuv += d / max(length(d), 0.001) * sin(length(d) * ${n.rings} - iTime * ${n.speed}) * ${n.strength} * 0.025;\n\t}`,true],
  heat:['Heat haze',0,[P01('strength',.4),P01('speed',3,0,10)],n=>`uv += vec2(sin(uv.y * 80.0 + iTime * ${n.speed}), sin(uv.x * 60.0 + iTime * ${n.speed} * 1.4)) * ${n.strength} * 0.006;`,true],
  glitch:['Glitch',0,[P01('strength',.35),P01('speed',8,1,30),P01('rows',24,4,80)],n=>`{\n\t\tfloat t = floor(iTime * ${n.speed});\n\t\tfloat r = fract(sin(dot(vec2(floor(uv.y * ${n.rows}), mod(t, 97.0)), vec2(12.9898, 78.233))) * 43758.5453);\n\t\tif (r > 0.8) uv.x += (r - 0.9) * ${n.strength};\n\t}`,true],
  tilt:['Tilt',0,[P01('degrees',8,-180,180),P01('spin',0,-90,90)],n=>`{\n\t\tfloat a = radians(${n.degrees} + iTime * ${n.spin});\n\t\tvec2 d = (uv - 0.5) * vec2(1.7778, 1.0);\n\t\td = vec2(d.x * cos(a) - d.y * sin(a), d.x * sin(a) + d.y * cos(a));\n\t\tuv = d / vec2(1.7778, 1.0) + 0.5;\n\t}`,true],
  scroll:['Scrolling',0,[P01('across',.1,-1,1),P01('down',0,-1,1)],n=>`uv = fract(uv + vec2(${n.across}, ${n.down}) * iTime);`,true],
  kaleido:['Kaleidoscope',0,[P01('slices',6,2,16),P01('turn',0,-3,3)],n=>`{\n\t\tvec2 d = (uv - 0.5) * vec2(1.7778, 1.0);\n\t\tfloat part = 6.2831853 / floor(max(${n.slices}, 2.0));\n\t\tfloat a = abs(mod(atan(d.y, d.x) + iTime * ${n.turn}, part) - part * 0.5);\n\t\tuv = vec2(cos(a), sin(a)) * length(d) / vec2(1.7778, 1.0) + 0.5;\n\t}`,true],
  tiles:['Repeat in tiles',0,[P01('count',3,1,8)],n=>`uv = fract(uv * floor(max(${n.count}, 1.0)));`],
  flip:['Upside down',0,[P01('amount',1)],n=>`if (${n.amount} > 0.5) uv.y = 1.0 - uv.y;`],
  curve:['Old TV curve',0,[P01('bend',.25,0,1)],n=>`{\n\t\tvec2 d = uv - 0.5;\n\t\tuv = 0.5 + d * (1.0 + ${n.bend} * dot(d, d));\n\t}`,false,n=>`if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) color = vec4(0.0, 0.0, 0.0, 1.0);`],
  zoomblur:['Speed blur',1,[P01('strength',.4)],n=>`{\n\t\tvec4 sum = color;\n\t\tfor (float i = 1.0; i < 9.0; i += 1.0) sum += textureCam(bitmap, uv + (0.5 - uv) * i * ${n.strength} * 0.02);\n\t\tcolor = sum / 9.0;\n\t}`],
  glow:['Glow',1,[P01('strength',.8,0,2),P01('size',6,1,20)],n=>`{\n\t\tvec3 sum = vec3(0.0);\n\t\tfor (float i = 0.0; i < 12.0; i += 1.0) {\n\t\t\tvec2 off = vec2(cos(i * 0.5236), sin(i * 0.5236)) * ${n.size} * (1.0 + mod(i, 2.0)) / vec2(1280.0, 720.0);\n\t\t\tsum += max(textureCam(bitmap, uv + off).rgb - 0.5, 0.0);\n\t\t}\n\t\tcolor.rgb += sum / 6.0 * ${n.strength};\n\t}`],
  double:['Double vision',1,[P01('strength',.4),P01('speed',2,0,8)],n=>`color = mix(color, textureCam(bitmap, uv + vec2(cos(iTime * ${n.speed}), sin(iTime * ${n.speed})) * ${n.strength} * 0.05), 0.45);`,true],
  sharpen:['Sharpen',1,[P01('amount',.8,0,3)],n=>`color.rgb += (color.rgb * 4.0 - ${at('1.0 / 1280.0','0.0')}.rgb - ${at('-1.0 / 1280.0','0.0')}.rgb - ${at('0.0','1.0 / 720.0')}.rgb - ${at('0.0','-1.0 / 720.0')}.rgb) * ${n.amount};`],
  outline:['Neon outlines',1,[P01('amount',1),P01('width',2,1,6)],n=>`{\n\t\tvec3 dx = ${at(`${n.width} / 1280.0`,'0.0')}.rgb - ${at(`-${n.width} / 1280.0`,'0.0')}.rgb;\n\t\tvec3 dy = ${at('0.0',`${n.width} / 720.0`)}.rgb - ${at('0.0',`-${n.width} / 720.0`)}.rgb;\n\t\tcolor.rgb = mix(color.rgb, (abs(dx) + abs(dy)) * 1.5, ${n.amount});\n\t}`],
  emboss:['Emboss',1,[P01('amount',1)],n=>`color.rgb = mix(color.rgb, vec3(0.5) + (${at('2.0 / 1280.0','2.0 / 720.0')}.rgb - ${at('-2.0 / 1280.0','-2.0 / 720.0')}.rgb), ${n.amount});`],
  sepia:['Sepia',2,[P01('amount',1)],n=>`color.rgb = mix(color.rgb, ${LUM} * vec3(1.2, 1.0, 0.75), ${n.amount});`],
  night:['Night vision',2,[P01('amount',1)],n=>`color.rgb = mix(color.rgb, vec3(0.1, 1.0, 0.2) * (${LUM} * 1.6 + 0.04), ${n.amount});`],
  thermal:['Thermal camera',2,[P01('amount',1)],n=>`{\n\t\tfloat h = ${LUM};\n\t\tvec3 hot = clamp(vec3(h * 2.5 - 0.5, h * 2.5 - 1.3, h < 0.4 ? h * 2.5 : 2.2 - h * 3.5), 0.0, 1.0);\n\t\tcolor.rgb = mix(color.rgb, hot, ${n.amount});\n\t}`],
  duo:['Two colours',2,[P01('amount',1),P01('dark_hue',4.2,0,6.283),P01('light_hue',.6,0,6.283)],n=>`{\n\t\tvec3 low = (0.5 + 0.5 * cos(${n.dark_hue} + vec3(0.0, 4.19, 2.09))) * 0.4;\n\t\tvec3 high = 0.5 + 0.5 * cos(${n.light_hue} + vec3(0.0, 4.19, 2.09));\n\t\tcolor.rgb = mix(color.rgb, mix(low, high + 0.2, ${LUM}), ${n.amount});\n\t}`],
  swap:['Swap colours',2,[P01('amount',1)],n=>`color.rgb = mix(color.rgb, color.gbr, ${n.amount});`],
  dots:['Comic dots',2,[P01('amount',.8),P01('size',8,4,24)],n=>`{\n\t\tvec2 p = fract(uv * vec2(1280.0, 720.0) / ${n.size}) - 0.5;\n\t\tfloat ink = step(length(p), 0.15 + ${LUM} * 0.5);\n\t\tcolor.rgb *= mix(1.0, ink, ${n.amount});\n\t}`],
  crt:['TV pixels',2,[P01('strength',.4)],n=>`{\n\t\tfloat col = mod(floor(uv.x * 1280.0 / 2.0), 3.0);\n\t\tvec3 mask = col < 0.5 ? vec3(1.0, 0.0, 0.0) : (col < 1.5 ? vec3(0.0, 1.0, 0.0) : vec3(0.0, 0.0, 1.0));\n\t\tcolor.rgb *= mix(vec3(1.0), mask * 1.8, ${n.strength});\n\t}`],
  bars:['Black bars',2,[P01('height',.12,0,.5)],n=>`if (uv.y < ${n.height} || uv.y > 1.0 - ${n.height}) color.rgb = vec3(0.0);`],
  spot:['Spotlight',2,[P01('x',.5),P01('y',.5),P01('size',.25,.05,1),P01('darkness',.9)],n=>`color.rgb *= 1.0 - ${n.darkness} * smoothstep(${n.size}, ${n.size} + 0.15, length((uv - vec2(${n.x}, ${n.y})) * vec2(1.7778, 1.0)));`]
});

const RND=v=>`fract(sin(dot(${v}, vec2(12.9898, 78.233))) * 43758.5453)`;
Object.assign(FX,{
  underwater:['Underwater',0,[P01('strength',.5),P01('speed',1.5,0,6)],n=>`uv += vec2(sin(uv.y * 12.0 + iTime * ${n.speed}), cos(uv.x * 10.0 + iTime * ${n.speed})) * ${n.strength} * 0.012;`,true,n=>`color.rgb *= mix(vec3(1.0), vec3(0.45, 0.85, 1.15), ${n.strength});`],
  pulse:['Heartbeat zoom',0,[P01('strength',.4),P01('beats',120,40,240)],n=>`uv = (uv - 0.5) * (1.0 - pow(max(sin(iTime * ${n.beats} / 60.0 * 3.14159265), 0.0), 8.0) * ${n.strength} * 0.12) + 0.5;`,true],
  hex:['Hexagon pixels',0,[P01('size',14,4,60)],n=>`{\n\t\tvec2 p = uv * vec2(1280.0, 720.0) / ${n.size};\n\t\tvec2 r = vec2(1.0, 1.7320508);\n\t\tvec2 a = mod(p, r) - r * 0.5;\n\t\tvec2 b = mod(p - r * 0.5, r) - r * 0.5;\n\t\tvec2 near = dot(a, a) < dot(b, b) ? a : b;\n\t\tuv = (p - near) * ${n.size} / vec2(1280.0, 720.0);\n\t}`],
  spinblur:['Spin blur',1,[P01('strength',.4)],n=>`{\n\t\tvec4 sum = color;\n\t\tvec2 d = (uv - 0.5) * vec2(1.7778, 1.0);\n\t\tfor (float i = 1.0; i < 9.0; i += 1.0) {\n\t\t\tfloat a = (i - 4.0) * ${n.strength} * 0.012;\n\t\t\tsum += textureCam(bitmap, vec2(d.x * cos(a) - d.y * sin(a), d.x * sin(a) + d.y * cos(a)) / vec2(1.7778, 1.0) + 0.5);\n\t\t}\n\t\tcolor = sum / 9.0;\n\t}`],
  sketch:['Pencil sketch',1,[P01('amount',1),P01('darkness',4,1,10)],n=>`{\n\t\tvec3 dx = ${at('1.0 / 1280.0','0.0')}.rgb - ${at('-1.0 / 1280.0','0.0')}.rgb;\n\t\tvec3 dy = ${at('0.0','1.0 / 720.0')}.rgb - ${at('0.0','-1.0 / 720.0')}.rgb;\n\t\tfloat edge = length(abs(dx) + abs(dy));\n\t\tvec3 paper = vec3(clamp(1.0 - edge * ${n.darkness} * 0.5, 0.0, 1.0));\n\t\tcolor.rgb = mix(color.rgb, paper * vec3(0.96, 0.94, 0.88), ${n.amount});\n\t}`],
  rain:['Rain',2,[P01('strength',.6),P01('speed',2,.5,6),P01('slant',.15,-.6,.6)],n=>`{\n\t\tvec2 p = vec2(uv.x + uv.y * ${n.slant}, uv.y);\n\t\tfloat col = floor(p.x * 220.0);\n\t\tfloat seed = ${RND('vec2(col, 1.0)')};\n\t\tfloat fall = fract(p.y * 1.5 - iTime * ${n.speed} * (0.7 + seed * 0.6) + seed);\n\t\tcolor.rgb += vec3(0.6, 0.7, 0.9) * smoothstep(0.85, 1.0, fall) * step(0.6, seed) * ${n.strength};\n\t}`,true],
  snow:['Snow',2,[P01('strength',.9),P01('speed',.6,.1,3)],n=>`for (float k = 1.0; k < 4.0; k += 1.0) {\n\t\tvec2 p = uv * vec2(1.7778, 1.0) * (7.0 * k);\n\t\tp.y -= iTime * ${n.speed} * (4.0 - k);\n\t\tp.x += sin(iTime * 0.7 + p.y * 0.8) * 0.35;\n\t\tvec2 cell = floor(p);\n\t\tvec2 spot = vec2(${RND('cell + k')}, ${RND('cell + k + 7.0')}) * 0.6 + 0.2;\n\t\tcolor.rgb += vec3(1.0 - smoothstep(0.03, 0.12, length(fract(p) - spot))) * ${n.strength} / k;\n\t}`,true],
  stars:['Twinkling sparkles',2,[P01('strength',.8),P01('amount',.25,.02,.6)],n=>`{\n\t\tvec2 p = uv * vec2(32.0, 18.0);\n\t\tvec2 cell = floor(p);\n\t\tfloat seed = ${RND('cell')};\n\t\tvec2 d = abs(fract(p) - 0.5);\n\t\tfloat cross4 = max(0.0, 1.0 - (d.x * d.y * 120.0 + length(d) * 2.0));\n\t\tcolor.rgb += vec3(1.0, 0.95, 0.7) * cross4 * step(1.0 - ${n.amount}, seed) * max(0.0, sin(iTime * 3.0 + seed * 60.0)) * ${n.strength};\n\t}`,true],
  oldfilm:['Old film',2,[P01('amount',.8)],n=>`{\n\t\tfloat t = floor(iTime * 12.0);\n\t\tfloat grey = ${LUM} * (0.9 + 0.1 * ${RND('vec2(t, 3.0)')}) + (${RND('uv + fract(t * 0.13)')} - 0.5) * 0.2;\n\t\tfloat line = step(0.997, ${RND('vec2(floor(uv.x * 640.0), mod(t, 61.0))')});\n\t\tcolor.rgb = mix(color.rgb, vec3(grey) * vec3(1.1, 1.0, 0.82) + line * 0.4, ${n.amount});\n\t}`,true],
  strobe:['Party lights',2,[P01('strength',.35),P01('speed',4,.5,12)],n=>`{\n\t\tfloat t = iTime * ${n.speed};\n\t\tvec3 light = 0.5 + 0.5 * cos(floor(t) * 2.4 + vec3(0.0, 4.19, 2.09));\n\t\tcolor.rgb += light * (1.0 - fract(t)) * ${n.strength};\n\t}`,true]
});

/* the block workspace of the shader editor, made the first time it is needed */
let shWs=null,shLoading=false;
function showShBlocks(){
  if($('shed').hidden)return;
  if(!shWs){
    shWs=Blockly.inject('shBlocks',{media:'https://unpkg.com/blockly@13.5.1/media/',toolbox:SH_TOOLBOX,theme,renderer:'zelos',zoom:{controls:true,wheel:true,startScale:.6},trashcan:true,move:{scrollbars:true,drag:true,wheel:false}});
    shWs.addChangeListener(e=>{const sh=shNow();if(shLoading||e.isUiEvent||sh?.mode!=='blocks'||shWs.shader!==sh)return;saveShBlocks(sh);store();codeSliders();});
  }
  const sh=shNow();shWs.shader=null;shLoading=true;Blockly.Events.disable();
  try{shWs.clear();Blockly.serialization.workspaces.load(sh.blocks||{},shWs);}
  catch(err){toast('Some blocks in this shader could not be loaded.');}
  finally{Blockly.Events.enable();shLoading=false;}
  shWs.getToolbox()?.clearSelection();Blockly.hideChaff();
  shWs.clearUndo();Blockly.svgResize(shWs);shWs.scrollCenter();
  shWs.shader=sh;sh.code=glslFrom(shWs);
}
function saveShBlocks(sh){sh.blocks=Blockly.serialization.workspaces.save(shWs);sh.code=glslFrom(shWs);}

/* one slider name per effect setting: wave_strength, then wave2_strength for a second wave */
function layerNames(layers){
  const seen={};return layers.map(x=>{const n=seen[x.fx]=(seen[x.fx]||0)+1;return Object.fromEntries(FX[x.fx][2].map(p=>[p.name,`${x.fx}${n>1?n:''}_${p.name}`]));});
}
function build(layers){
  const names=layerNames(layers),part=stage=>layers.map((x,i)=>FX[x.fx][1]===stage?'\t'+FX[x.fx][3](names[i])+'\n':'').join('');
  const after=layers.map((x,i)=>FX[x.fx][5]?'\t'+FX[x.fx][5](names[i])+'\n':'').join('');
  const vars=layers.flatMap((x,i)=>FX[x.fx][2].map(p=>`uniform float ${names[i][p.name]}; // ${p.min} ${p.max} ${x.v[p.name]??p.def}\n`)).join('');
  return `#pragma header\n\n${layers.some(x=>FX[x.fx][4])?'uniform float iTime;\n':''}${vars}\nvoid main() {\n\tvec2 uv = getCamPos(openfl_TextureCoordv);\n${part(0)}\tvec4 color = textureCam(bitmap, uv);\n${after}${part(1)}${part(2)}\tgl_FragColor = color;\n}\n`;
}
const shCode=sh=>sh.mode==='stack'?build(sh.layers):sh.code; /* block shaders keep their generated code here */
const shValue=(sh,u)=>sh.mode!=='stack'&&Number.isFinite(sh.values?.[u.name])?sh.values[u.name]:u.def;
const mkLayer=(fx,v={})=>({fx,v:{...Object.fromEntries(FX[fx][2].map(p=>[p.name,p.def])),...v}});
const CODE_START=`#pragma header

uniform float iTime;
uniform float power; // 0 1 0.5

void main() {
\tvec2 uv = getCamPos(openfl_TextureCoordv);
\tvec4 color = textureCam(bitmap, uv);
\tcolor.rgb *= 1.0 + sin(iTime * 6.0) * 0.3 * power;
\tgl_FragColor = color;
}
`;
const TEMPLATES={
  blank:['Empty effect stack','my_shader',()=>[]],
  vhs:['VHS tape','vhs',()=>[mkLayer('split'),mkLayer('scan'),mkLayer('noise')]],
  water:['Underwater','underwater',()=>[mkLayer('wave'),mkLayer('tint',{red:.6,green:.9,blue:1.3})]],
  retro:['Retro pixels','retro',()=>[mkLayer('pixel',{size:6}),mkLayer('poster')]],
  dream:['Dream','dream',()=>[mkLayer('blur'),mkLayer('bright',{brightness:.08,contrast:1})]],
  film:['Old film','old_film',()=>[mkLayer('gray'),mkLayer('noise'),mkLayer('vignette')]],
  party:['Party','party',()=>[mkLayer('hue',{speed:3}),mkLayer('zoom',{amount:1.05})]],
  glitch:['Glitch','glitch',()=>[mkLayer('glitch'),mkLayer('split',{strength:.6}),mkLayer('noise',{strength:.1})]],
  crt:['Old TV','old_tv',()=>[mkLayer('curve'),mkLayer('glow',{strength:.5}),mkLayer('crt'),mkLayer('scan'),mkLayer('vignette')]],
  night:['Night vision','night_vision',()=>[mkLayer('night'),mkLayer('noise',{strength:.2}),mkLayer('spot',{size:.45,darkness:1})]],
  comic:['Comic book','comic',()=>[mkLayer('poster',{levels:4}),mkLayer('dots',{amount:.6})]],
  neon:['Neon night','neon',()=>[mkLayer('outline'),mkLayer('glow',{strength:1.4})]],
  code:['Write code yourself','my_code',null]
};
function validShaders(list){
  const names=new Set();
  return (Array.isArray(list)?list:[]).slice(0,60).map(x=>{
    let name=shName(x?.name)||'my_shader',n=2;const base=name;while(names.has(name))name=base+n++;names.add(name);
    const values=Object.fromEntries(Object.entries(x?.values||{}).filter(([,v])=>Number.isFinite(v)));
    if(x?.mode==='code')return {name,mode:'code',code:String(x.code||''),layers:[],values};
    if(x?.mode==='blocks')return {name,mode:'blocks',code:String(x.code||''),blocks:x.blocks&&typeof x.blocks==='object'?x.blocks:{},layers:[],values};
    return {name,mode:'stack',code:'',values,layers:(x?.layers||[]).filter(l=>Object.hasOwn(FX,l?.fx)).map(l=>mkLayer(l.fx,Object.fromEntries(Object.entries(l.v||{}).filter(([k,v])=>FX[l.fx][2].some(p=>p.name===k)&&Number.isFinite(v)))))};
  });
}
let shAt=0,shRaf=0,glEd=null,shPic=null;
const shList=()=>project.shaders||(project.shaders=[]);
const shNow=()=>shList()[shAt];
function freeName(base){let name=base,n=2;while(shList().some(x=>x.name===name))name=base+n++;return name;}
function addShaderTo(sh){shList().push(sh);shAt=shList().length-1;store();shDraw();}
const testPic=document.createElement('canvas');testPic.width=640;testPic.height=360;
{const c=testPic.getContext('2d'),g=c.createLinearGradient(0,0,0,360);g.addColorStop(0,'#2b1a6b');g.addColorStop(1,'#ff5c9a');c.fillStyle=g;c.fillRect(0,0,640,360);
  c.fillStyle='#ffd166';c.beginPath();c.arc(500,90,48,0,7);c.fill();
  c.fillStyle='#14102b';for(let i=0;i<9;i++)c.fillRect(i*76,250-(i*47%90),54,200);
  ['#b04fd0','#37d6e8','#5ee07a','#ff5c5c'].forEach((col,i)=>{c.fillStyle=col;c.fillRect(150+i*90,285,64,44);});
  c.fillStyle='#fff';c.font='bold 54px sans-serif';c.textAlign='center';c.fillText('BLOCKNAME',320,180);}
function slider(box,label,p,value,set){
  const row=document.createElement('label'),name=document.createElement('span'),input=document.createElement('input'),out=document.createElement('span');
  row.className='sl';name.textContent=label;input.type='range';input.min=p.min;input.max=p.max;input.step=(p.max-p.min)/200||.01;input.value=value;out.textContent=+(+value).toFixed(2);
  input.oninput=()=>{const v=+(+input.value).toFixed(3);out.textContent=+v.toFixed(2);set(v);store();};
  row.append(name,input,out);box.append(row);
}
let sliderKey='';
function codeSliders(){
  const sh=shNow(),box=$('shSliders');if(!sh||sh.mode==='stack'){box.innerHTML='';sliderKey='';return;}
  const list=uniforms(sh.code).filter(u=>u.name!=='iTime'),key=shAt+JSON.stringify(list);if(key===sliderKey)return;sliderKey=key;box.innerHTML='';
  for(const u of list)slider(box,u.name,u,shValue(sh,u),v=>sh.values[u.name]=v);
}
function layerCards(){
  const sh=shNow(),box=$('shLayers');box.innerHTML='';
  if(!sh||sh.mode!=='stack')return;
  const names=layerNames(sh.layers);
  sh.layers.forEach((x,i)=>{
    const card=document.createElement('div'),h=document.createElement('h4'),title=document.createElement('span');card.className='layer';title.textContent=FX[x.fx][0];h.append(title);
    for(const [text,label,go] of [['↑','Move up',()=>{if(i)sh.layers.splice(i-1,0,sh.layers.splice(i,1)[0]);}],['✕','Remove',()=>sh.layers.splice(i,1)]]){
      const b=document.createElement('button');b.textContent=text;b.title=label;b.setAttribute('aria-label',label);b.onclick=()=>{go();store();layerCards();};h.append(b);
    }
    card.append(h);
    for(const p of FX[x.fx][2]){slider(card,p.name,p,x.v[p.name],v=>x.v[p.name]=v);card.lastChild.title=`In blocks this slider is called ${names[i][p.name]}`;card.lastChild.firstChild.textContent=names[i][p.name];}
    box.append(card);
  });
}
function shDraw(){
  shAt=Math.max(0,Math.min(shAt,shList().length-1));
  const sh=shNow(),pick=$('shPick');pick.innerHTML='';shList().forEach((x,i)=>pick.add(new Option(x.name,i,false,i===shAt)));
  $('shBody').hidden=!sh;$('shName').value=sh?.name||'';$('shName').disabled=$('shDel').disabled=pick.disabled=!sh;
  if(!sh)return;
  $('shStack').hidden=sh.mode!=='stack';$('shCodeBox').hidden=sh.mode!=='code';
  if(sh.mode==='code')$('shCode').value=sh.code;
  $('shBlockBox').hidden=sh.mode!=='blocks';$('shBody').classList.toggle('blocks',sh.mode==='blocks');
  if(sh.mode==='blocks')showShBlocks();
  sliderKey='';layerCards();codeSliders();
}
function shFrame(now){
  if($('shed').hidden)return;
  shRaf=requestAnimationFrame(shFrame);
  const sh=shNow();if(!sh)return;
  glEd=glEd||glRunner();
  const code=shCode(sh),c=glEd.compile(code),view=$('shView').getContext('2d');
  $('shErr').hidden=!c.error;$('shErr').textContent=c.error||'';
  const src=$('shSrc').value==='stage'?cv:$('shSrc').value==='file'&&shPic?shPic:testPic;
  if(c.error){view.drawImage(src,0,0,640,360);return;}
  const values=Object.fromEntries(uniforms(code).map(u=>[u.name,shValue(sh,u)]));
  view.drawImage(glEd.run(src,code,{...values,iTime:now/1000}),0,0,640,360);
}
function openShed(){stop();$('shed').hidden=false;if(!shList().length)addShaderTo({name:'my_shader',mode:'stack',code:'',values:{},layers:[mkLayer('wave')]});shDraw();cancelAnimationFrame(shRaf);shRaf=requestAnimationFrame(shFrame);$('shClose').focus();}
function closeShed(){cancelAnimationFrame(shRaf);$('shed').hidden=true;snapshot();refresh();}
$('bShed').onclick=openShed;
$('shClose').onclick=closeShed;
$('shed').addEventListener('keydown',e=>{if(e.key==='Escape'&&!e.target.closest?.('#shBlocks'))closeShed();});
['Move the picture','Blur, glow and edges','Colour and style'].forEach((title,stage)=>{
  const group=document.createElement('optgroup');group.label=title;
  for(const [k,v] of Object.entries(FX))if(v[1]===stage)group.append(new Option(v[0],k));
  $('shAdd').append(group);
});
$('shNew').onchange=e=>{
  const bs=BLOCK_STARTS[e.target.value];
  if(bs){e.target.value='';addShaderTo({name:freeName(bs[1]),mode:'blocks',code:'',blocks:bs[2](),values:{},layers:[]});return;}
  const t=TEMPLATES[e.target.value];e.target.value='';if(!t)return;
  addShaderTo({name:freeName(t[1]),mode:t[2]?'stack':'code',code:t[2]?'':CODE_START,values:{},layers:t[2]?t[2]():[]});
};
$('shPick').onchange=e=>{shAt=+e.target.value;shDraw();};
$('shName').onchange=e=>{
  const sh=shNow(),old=sh.name,name=shName(e.target.value.trim());
  if(!name||name===old){e.target.value=old;return;}
  sh.name='';sh.name=freeName(name);
  /* blocks in every state follow the new name */
  snapshot();
  const walk=o=>{if(!o||typeof o!=='object')return;if(/^sh_/.test(o.type)&&shName(o.fields?.N)===old)o.fields.N=sh.name;Object.values(o).forEach(walk);};
  project.states.forEach(x=>walk(x.blocks));show(cur);store();shDraw();
};
$('shDel').onclick=()=>{if(!confirm(`Delete the shader “${shNow().name}”?`))return;shList().splice(shAt,1);store();shDraw();};
$('shAdd').onchange=e=>{const k=e.target.value;e.target.value='';if(!k)return;shNow().layers.push(mkLayer(k));store();layerCards();};
$('shToCode').onclick=()=>{
  if(!confirm('Turn this into code? You can then edit anything, but the effect list cannot be brought back.'))return;
  const sh=shNow();sh.code=build(sh.layers);sh.mode='code';sh.layers=[];sh.values={};store();shDraw();
};
$('shBlocksToCode').onclick=()=>{
  if(!confirm('Turn this into code? You can then edit anything, but the blocks cannot be brought back.'))return;
  const sh=shNow();sh.mode='code';delete sh.blocks;store();shDraw();
};
$('shCode').oninput=e=>{shNow().code=e.target.value;store();codeSliders();};
$('shCode').onkeydown=e=>{if(e.key!=='Tab'||e.shiftKey)return;e.preventDefault();e.target.setRangeText('\t',e.target.selectionStart,e.target.selectionEnd,'end');e.target.dispatchEvent(new Event('input'));};
$('shSrc').onchange=e=>{if(e.target.value==='file')$('shImg').click();if(e.target.value==='stage'&&!project.states.length)e.target.value='test';};
$('shImg').onchange=async e=>{
  const file=e.target.files[0];e.target.value='';if(!file)return;
  try{const img=await createImageBitmap(file),c=document.createElement('canvas');c.width=640;c.height=360;c.getContext('2d').drawImage(img,0,0,640,360);shPic=c;}catch(err){toast('That picture could not be opened.');}
};
$('shImport').onclick=()=>$('shFile').click();
$('shFile').onchange=async e=>{
  const file=e.target.files[0];e.target.value='';if(!file)return;
  addShaderTo({name:freeName(shName(file.name.replace(/\.\w+$/,''))||'my_shader'),mode:'code',code:(await file.text()).replace(/\r/g,''),values:{},layers:[]});
};
$('shDown').onclick=()=>{const sh=shNow();if(sh)download(sh.name+'.frag',new Blob([fadable(shCode(sh))],{type:'text/plain'}));};
$('shCopy').onclick=async()=>{const sh=shNow();if(!sh)return;try{await navigator.clipboard.writeText(fadable(shCode(sh)));toast('Copied.');}catch(e){toast('Could not copy. Use Download .frag.');}};
$('shUse').onclick=()=>{
  const sh=shNow();if(!sh)return;closeShed();
  let top=ws.getTopBlocks(false).find(b=>b.type==='ev_create');
  Blockly.Events.setGroup(true);
  if(!top){const y=Math.max(0,...ws.getTopBlocks(false).map(b=>b.getBoundingRectangle().bottom))+40;top=Blockly.serialization.blocks.append({type:'ev_create',x:20,y},ws,{recordUndo:true});}
  if(!ws.getAllBlocks(false).some(b=>b.type==='sh_on'&&shName(b.getFieldValue('N'))===sh.name)){
    const b=Blockly.serialization.blocks.append({type:'sh_on',fields:{N:sh.name,C:'all'}},ws,{recordUndo:true}),into=top.getInput('DO').connection,after=into.targetBlock();
    into.connect(b.previousConnection);if(after)b.nextConnection.connect(after.previousConnection);
  }
  Blockly.Events.setGroup(false);snapshot();refresh();ws.centerOnBlock(top.id);toast(`“${sh.name}” turns on when this state opens. Press Run preview.`);
};
