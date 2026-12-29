"use strict";
/* ---------- shader blocks: build a shader like a script ---------- */
const GLB={}; /* type -> code generator */
const glFlt=v=>{const n=Number.isFinite(+v)?+v:0;return Number.isInteger(n)?n+'.0':String(n);};
function glDef(type,json,gen){Blockly.defineBlocksWithJsonArray([{type,inputsInline:true,...json}]);GLB[type]=gen;}
const glInN=name=>({type:'input_value',name,check:'Number'}),glInB=name=>({type:'input_value',name,check:'Boolean'});
const glDrop=(name,options)=>({type:'field_dropdown',name,options});
const glStep=(type,colour,message0,args0,pass,gen)=>glDef(type,{message0,args0,colour,previousStatement:null,nextStatement:null},{pass,gen});
const glValue=(type,colour,check,message0,args0,gen)=>glDef(type,{message0,args0,colour,output:check},{gen});

glDef('gl_main',{message0:'for every pixel on screen %1 %2',args0:[{type:'input_dummy'},{type:'input_statement',name:'DO'}],colour:'#c99400'},{});

/* move: these change where the screen is read from */
const GL_MV='#4c7ddb';
glStep('gl_move',GL_MV,'move picture  right %1  down %2',[glInN('X'),glInN('Y')],0,a=>`uv -= vec2(${a.X}, ${a.Y});`);
glStep('gl_zoom',GL_MV,'zoom picture %1 times',[glInN('A')],0,a=>`uv = (uv - 0.5) / max(${a.A}, 0.01) + 0.5;`);
glStep('gl_turn',GL_MV,'turn picture %1 degrees',[glInN('A')],0,a=>`{\n\tfloat turn = radians(${a.A});\n\tvec2 d = (uv - 0.5) * vec2(1.7778, 1.0);\n\tuv = vec2(d.x * cos(turn) - d.y * sin(turn), d.x * sin(turn) + d.y * cos(turn)) / vec2(1.7778, 1.0) + 0.5;\n}`);
glStep('gl_wobble',GL_MV,'wobble %1  size %2  speed %3  waves %4',[glDrop('D',[['sideways','x'],['up and down','y']]),glInN('A'),glInN('S'),glInN('W')],0,(a,f)=>`uv.${f.D} += sin(uv.${f.D==='x'?'y':'x'} * (${a.W}) * 6.2832 + iTime * (${a.S})) * (${a.A});`);
glStep('gl_pixel',GL_MV,'pixelate, size %1',[glInN('A')],0,a=>`{\n\tvec2 cell = max(${a.A}, 1.0) / vec2(1280.0, 720.0);\n\tuv = (floor(uv / cell) + 0.5) * cell;\n}`);
glStep('gl_mirror',GL_MV,'mirror the %1',[glDrop('D',[['left side onto the right','x'],['top onto the bottom','y']])],0,(a,f)=>`if (uv.${f.D} > 0.5) uv.${f.D} = 1.0 - uv.${f.D};`);
glStep('gl_tile',GL_MV,'repeat picture %1 times',[glInN('A')],0,a=>`uv = fract(uv * max(${a.A}, 1.0));`);
glStep('gl_ripple',GL_MV,'ripple from the middle  size %1  speed %2',[glInN('A'),glInN('S')],0,a=>`{\n\tvec2 d = uv - 0.5;\n\tuv += normalize(d + 0.0001) * sin(length(d) * 40.0 - iTime * (${a.S})) * (${a.A});\n}`);

/* colour: these change the colour that was read */
const GL_CO='#b04fd0',GL_CH=[['red','r'],['green','g'],['blue','b']];
glStep('gl_bright',GL_CO,'brighten by %1',[glInN('A')],1,a=>`color.rgb += ${a.A};`);
glStep('gl_contrast',GL_CO,'contrast %1 times',[glInN('A')],1,a=>`color.rgb = (color.rgb - 0.5) * (${a.A}) + 0.5;`);
glStep('gl_chan',GL_CO,'set %1 to %2',[glDrop('C',GL_CH),glInN('A')],1,(a,f)=>`color.${f.C} = ${a.A};`);
glStep('gl_addchan',GL_CO,'add %1 to %2',[glInN('A'),glDrop('C',GL_CH)],1,(a,f)=>`color.${f.C} += ${a.A};`);
glStep('gl_fill',GL_CO,'blend toward %1 by %2',[glInN('C'),glInN('A')],1,a=>`color.rgb = mix(color.rgb, ${a.C}, clamp(${a.A}, 0.0, 1.0));`);
glStep('gl_tint',GL_CO,'tint with %1',[glInN('C')],1,a=>`color.rgb *= ${a.C};`);
glStep('gl_glowc',GL_CO,'add light %1 strength %2',[glInN('C'),glInN('A')],1,a=>`color.rgb += (${a.C}) * (${a.A});`);
glStep('gl_gray',GL_CO,'black and white by %1',[glInN('A')],1,a=>`color.rgb = mix(color.rgb, vec3(dot(color.rgb, vec3(0.299, 0.587, 0.114))), clamp(${a.A}, 0.0, 1.0));`);
glStep('gl_invert',GL_CO,'invert by %1',[glInN('A')],1,a=>`color.rgb = mix(color.rgb, 1.0 - color.rgb, clamp(${a.A}, 0.0, 1.0));`);
glStep('gl_hue',GL_CO,'shift hue by %1 degrees',[glInN('A')],1,a=>`{\n\tfloat turn = radians(${a.A});\n\tvec3 axis = vec3(0.57735);\n\tcolor.rgb = color.rgb * cos(turn) + cross(axis, color.rgb) * sin(turn) + axis * dot(axis, color.rgb) * (1.0 - cos(turn));\n}`);
glStep('gl_levels',GL_CO,'keep only %1 colour levels',[glInN('A')],1,a=>`color.rgb = floor(color.rgb * max(${a.A}, 2.0)) / max(${a.A} - 1.0, 1.0);`);
glStep('gl_edges',GL_CO,'darken the edges by %1',[glInN('A')],1,a=>`color.rgb *= 1.0 - clamp(${a.A}, 0.0, 1.0) * smoothstep(0.25, 0.75, length(uv - 0.5));`);
glStep('gl_blur',GL_CO,'blur, size %1',[glInN('A')],1,a=>`{\n\tvec2 r = (${a.A}) / vec2(1280.0, 720.0);\n\tcolor = (color + textureCam(bitmap, uv + r) + textureCam(bitmap, uv - r) + textureCam(bitmap, uv + vec2(r.x, -r.y)) + textureCam(bitmap, uv + vec2(-r.x, r.y))) / 5.0;\n}`);
glStep('gl_split',GL_CO,'split red and blue by %1',[glInN('A')],1,a=>`color.r = textureCam(bitmap, uv + vec2(${a.A}, 0.0)).r;\ncolor.b = textureCam(bitmap, uv - vec2(${a.A}, 0.0)).b;`);

/* every effect of the effect glStep, as a block */
glDef('gl_fx',{message0:'ready-made effect %1',args0:[glDrop('FX',Object.entries(FX).map(([k,v])=>[v[0],k]))],colour:'#8a5cf6',previousStatement:null,nextStatement:null},{fx:true});

/* logic */
const GL_LG='#d9822b';
glDef('gl_if',{message0:'if %1 then %2 %3',args0:[glInB('C'),{type:'input_dummy'},{type:'input_statement',name:'DO'}],colour:GL_LG,previousStatement:null,nextStatement:null},{ctl:true});
glDef('gl_ifelse',{message0:'if %1 then %2 %3 else %4 %5',args0:[glInB('C'),{type:'input_dummy'},{type:'input_statement',name:'DO'},{type:'input_dummy'},{type:'input_statement',name:'ELSE'}],colour:GL_LG,previousStatement:null,nextStatement:null},{ctl:true});
glValue('gl_cmp',GL_LG,'Boolean','%1 %2 %3',[glInN('A'),glDrop('O',[['<','<'],['>','>']]),glInN('B')],(a,f)=>`(${a.A} ${f.O==='>'?'>':'<'} ${a.B})`);
glValue('gl_and',GL_LG,'Boolean','%1 %2 %3',[glInB('A'),glDrop('O',[['and','&&'],['or','||']]),glInB('B')],(a,f)=>`(${a.A} ${f.O==='||'?'||':'&&'} ${a.B})`);
glValue('gl_not',GL_LG,'Boolean','not %1',[glInB('A')],a=>`(!${a.A})`);
glValue('gl_checker',GL_LG,'Boolean','on a checkerboard square, %1 across',[glInN('N')],a=>`(mod(floor(uv.x * (${a.N})) + floor(uv.y * (${a.N}) * 0.5625), 2.0) < 1.0)`);
glValue('gl_stripe',GL_LG,'Boolean','on a %1 stripe, %2 stripes',[glDrop('D',[['flat','y'],['upright','x']]),glInN('N')],(a,f)=>`(fract(uv.${f.D} * (${a.N})) < 0.5)`);

/* numbers */
const GL_NU='#3a9d5d';
glValue('gl_num',GL_NU,'Number','%1',[{type:'field_number',name:'N',value:0}],(a,f)=>glFlt(f.N));
glValue('gl_x',GL_NU,'Number','pixel x (0 to 1)',[],()=>'uv.x');
glValue('gl_y',GL_NU,'Number','pixel y (0 to 1)',[],()=>'uv.y');
glValue('gl_time',GL_NU,'Number','seconds',[],()=>'iTime');
glValue('gl_dist',GL_NU,'Number','distance from middle',[],()=>'length((uv - 0.5) * vec2(1.7778, 1.0))');
glValue('gl_angle',GL_NU,'Number','angle around middle',[],()=>'(atan(uv.y - 0.5, uv.x - 0.5) / 6.2832 + 0.5)');
glValue('gl_light',GL_NU,'Number','how bright this pixel is',[],()=>'dot(color.rgb, vec3(0.299, 0.587, 0.114))');
glValue('gl_get',GL_NU,'Number','%1 of this pixel',[glDrop('C',GL_CH)],(a,f)=>`color.${f.C}`);
glValue('gl_noise',GL_NU,'Number','random, grain size %1',[glInN('S')],a=>`fract(sin(dot(floor(uv * vec2(1280.0, 720.0) / max(${a.S}, 1.0)), vec2(12.9898, 78.233)) + floor(iTime * 20.0)) * 43758.5453)`);
glValue('gl_wave',GL_NU,'Number','wave 0 to 1 of %1',[glInN('A')],a=>`(sin((${a.A}) * 6.2832) * 0.5 + 0.5)`);
glValue('gl_beat',GL_NU,'Number','beat flash at %1 BPM',[glInN('A')],a=>`pow(1.0 - fract(iTime * (${a.A}) / 60.0), 4.0)`);
glValue('gl_op',GL_NU,'Number','%1 %2 %3',[glInN('A'),glDrop('O',[['+','+'],['−','-'],['×','*'],['÷','/']]),glInN('B')],(a,f)=>f.O==='/'?`(${a.A} / max(${a.B}, 0.0001))`:`(${a.A} ${['+','-','*'].includes(f.O)?f.O:'+'} ${a.B})`);
glValue('gl_fun',GL_NU,'Number','%1 of %2',[glDrop('F',[['size without minus','abs'],['round down','floor'],['fraction part','fract'],['sine','sin'],['cosine','cos']]),glInN('A')],(a,f)=>`${['abs','floor','fract','sin','cos'].includes(f.F)?f.F:'abs'}(${a.A})`);
glValue('gl_minmax',GL_NU,'Number','%1 of %2 and %3',[glDrop('F',[['smaller','min'],['bigger','max']]),glInN('A'),glInN('B')],(a,f)=>`${f.F==='max'?'max':'min'}(${a.A}, ${a.B})`);
glValue('gl_fade',GL_NU,'Number','fade 0 to 1 as %1 goes from %2 to %3',[glInN('V'),glInN('A'),glInN('B')],a=>`smoothstep(${a.A}, ${a.B}, ${a.V})`);
glValue('gl_slider',GL_NU,'Number','slider %1 from %2 to %3 start %4',[{type:'field_input',name:'N',text:'power'},{type:'field_number',name:'A',value:0},{type:'field_number',name:'B',value:1},{type:'field_number',name:'D',value:.5}],null);

/* colours (they plug into the colour blocks) */
const GL_CL='#d0527f';
const glRgb=h=>`vec3(${[1,3,5].map(i=>glFlt(+(parseInt(h.slice(i,i+2),16)/255).toFixed(3))).join(', ')})`;
glValue('gl_pick',GL_CL,'Number','colour %1',[glDrop('H',[['red','#ff4040'],['orange','#ff9a30'],['yellow','#ffe14d'],['green','#4ade6a'],['cyan','#38d9ff'],['blue','#4a6cff'],['purple','#a855f7'],['pink','#ff4fa3'],['white','#ffffff'],['black','#000000']])],(a,f)=>glRgb(hexOr(f.H,'#ffffff')));
glValue('gl_rgb',GL_CL,'Number','colour  red %1  green %2  blue %3',[glInN('R'),glInN('G'),glInN('B')],a=>`vec3(${a.R}, ${a.G}, ${a.B})`);
glValue('gl_rainbow',GL_CL,'Number','rainbow colour at %1',[glInN('A')],a=>`(0.5 + 0.5 * cos(6.2832 * ((${a.A}) + vec3(0.0, 0.33, 0.67))))`);
/* colours and numbers are different shapes of data: keep them apart */
for(const [type,names] of Object.entries({gl_fill:['C'],gl_tint:['C'],gl_glowc:['C']})){
  const init=Blockly.Blocks[type].init;Blockly.Blocks[type].init=function(){init.call(this);for(const n of names)this.getInput(n).setCheck('Colour');};
}
for(const type of ['gl_pick','gl_rgb','gl_rainbow']){const init=Blockly.Blocks[type].init;Blockly.Blocks[type].init=function(){init.call(this);this.setOutput(true,'Colour');};}

const GL_RESERVED=new Set(['uv','color','iTime','bitmap','bn_fade','bn_effect','main','float','int','bool','vec2','vec3','vec4','uniform','if','else','for','return','in','out','input','output','texture','const','sample','filter','mix','sin','cos','length','fract','floor','min','max','abs']);
const sliderName=v=>{const n=String(v||'').replace(/[^A-Za-z0-9_]/g,'').replace(/__+/g,'_').slice(0,30)||'power';return /^[A-Za-z]/.test(n)&&!GL_RESERVED.has(n)&&!n.startsWith('gl_')?n:'my_'+n.replace(/^_+/,'');};

function glslFrom(w){
  const sliders=new Map(),top=w.getTopBlocks(true).find(b=>b.type==='gl_main');
  const val=(b,name)=>{
    const t=b.getInputTargetBlock(name),check=b.getInput(name).connection.getCheck()?.[0];
    if(!t)return check==='Boolean'?'false':check==='Colour'?'vec3(1.0)':'0.0';
    if(t.type==='gl_slider'){
      const n=sliderName(t.getFieldValue('N'));let lo=+t.getFieldValue('A'),hi=+t.getFieldValue('B');if(hi<lo)[lo,hi]=[hi,lo];
      if(!sliders.has(n))sliders.set(n,`uniform float ${n}; // ${lo} ${hi} ${Math.min(hi,Math.max(lo,+t.getFieldValue('D')))}`);
      return n;
    }
    return expr(t);
  };
  const args=b=>{const a={},f={};for(const i of b.inputList){if(i.connection&&i.connection.type===Blockly.INPUT_VALUE)a[i.name]=val(b,i.name);for(const x of i.fieldRow)if(x.name)f[x.name]=x.getValue();}return [a,f];};
  const expr=b=>GLB[b.type].gen(...args(b));
  const indent=t=>t.replace(/^/gm,'\t');
  /* pass 0 moves the picture, pass 1 colours it; "if" blocks are kept in both */
  const body=(first,pass)=>{
    const out=[];
    for(let b=first;b;b=b.getNextBlock()){
      const d=GLB[b.type];if(!d||!b.isEnabled())continue;
      if(d.ctl){
        const c=val(b,'C'),yes=body(b.getInputTargetBlock('DO'),pass),no=b.type==='gl_ifelse'?body(b.getInputTargetBlock('ELSE'),pass):'';
        if(yes||no)out.push(`if (${c}) {\n${indent(yes)}\n}`+(no?` else {\n${indent(no)}\n}`:''));
      }else if(d.fx){
        const k=b.getFieldValue('FX'),fx=Object.hasOwn(FX,k)&&FX[k];if(!fx)continue;
        const n=layerNames([{fx:k}])[0];
        for(const p of fx[2])sliders.set(n[p.name],`uniform float ${n[p.name]}; // ${p.min} ${p.max} ${p.def}`);
        const code=[(fx[1]?1:0)===pass?fx[3](n):'',pass===1&&fx[5]?fx[5](n):''].filter(Boolean).join('\n');
        if(code)out.push(`{\n\t${code}\n}`);
      }else if(d.pass===pass)out.push(d.gen(...args(b)));
    }
    return out.join('\n');
  };
  const first=top?.getInputTargetBlock('DO'),move=body(first,0),paint=body(first,1),all=move+paint;
  const head=(/\biTime\b/.test(all)?'uniform float iTime;\n':'')+[...sliders.values()].map(x=>x+'\n').join('');
  return `#pragma header\n\n${head}\nvoid main() {\n\tvec2 uv = getCamPos(openfl_TextureCoordv);\n\tvec4 color = textureCam(bitmap, uv);\n${move?indent(move)+'\n\tcolor = textureCam(bitmap, uv);\n':''}${paint?indent(paint)+'\n':''}\tgl_FragColor = color;\n}\n`;
}

/* toolbox, with numbers already filled in */
const glNum=n=>({shadow:{type:'gl_num',fields:{N:n}}});
const glColourIn=h=>({shadow:{type:'gl_pick',fields:{H:h}}});
const glTb=(type,inputs,fields)=>({kind:'block',type,...(inputs?{inputs}:{}),...(fields?{fields}:{})});
const SH_TOOLBOX={kind:'categoryToolbox',contents:[
  ['Start','#c99400',[glTb('gl_main')]],
  ['Move','#4c7ddb',[glTb('gl_move',{X:glNum(.1),Y:glNum(0)}),glTb('gl_zoom',{A:glNum(1.3)}),glTb('gl_turn',{A:glNum(15)}),glTb('gl_wobble',{A:glNum(.02),S:glNum(3),W:glNum(4)}),glTb('gl_ripple',{A:glNum(.01),S:glNum(5)}),glTb('gl_pixel',{A:glNum(8)}),glTb('gl_mirror'),glTb('gl_tile',{A:glNum(2)})]],
  ['Colour','#b04fd0',[glTb('gl_bright',{A:glNum(.2)}),glTb('gl_contrast',{A:glNum(1.4)}),glTb('gl_tint',{C:glColourIn('#ff4fa3')}),glTb('gl_fill',{C:glColourIn('#4a6cff'),A:glNum(.5)}),glTb('gl_glowc',{C:glColourIn('#ffe14d'),A:glNum(.3)}),glTb('gl_chan',{A:glNum(0)}),glTb('gl_addchan',{A:glNum(.2)}),glTb('gl_gray',{A:glNum(1)}),glTb('gl_invert',{A:glNum(1)}),glTb('gl_hue',{A:glNum(90)}),glTb('gl_levels',{A:glNum(4)}),glTb('gl_edges',{A:glNum(.8)}),glTb('gl_blur',{A:glNum(4)}),glTb('gl_split',{A:glNum(.01)})]],
  ['Effects','#8a5cf6',[glTb('gl_fx')]],
  ['Logic','#d9822b',[glTb('gl_if'),glTb('gl_ifelse'),glTb('gl_cmp',{A:glNum(0),B:glNum(.5)}),glTb('gl_and'),glTb('gl_not'),glTb('gl_checker',{N:glNum(10)}),glTb('gl_stripe',{N:glNum(12)})]],
  ['Numbers','#3a9d5d',[glTb('gl_num'),glTb('gl_slider'),glTb('gl_x'),glTb('gl_y'),glTb('gl_time'),glTb('gl_dist'),glTb('gl_angle'),glTb('gl_light'),glTb('gl_get'),glTb('gl_noise',{S:glNum(2)}),glTb('gl_wave',{A:glNum(0)}),glTb('gl_beat',{A:glNum(120)}),glTb('gl_op',{A:glNum(1),B:glNum(1)}),glTb('gl_fun',{A:glNum(0)}),glTb('gl_minmax',{A:glNum(0),B:glNum(1)}),glTb('gl_fade',{V:glNum(0),A:glNum(0),B:glNum(1)})]],
  ['Colours','#d0527f',[glTb('gl_pick'),glTb('gl_rgb',{R:glNum(1),G:glNum(.5),B:glNum(0)}),glTb('gl_rainbow',{A:glNum(0)})]]
].map(([name,colour,contents])=>({kind:'category',name,colour,contents}))};

/* starting points */
const glB=(type,inputs={},fields={},next)=>({type,inputs,fields,...(next?{next:{block:next}}:{})});
const glPlug=block=>({block});
const glStart=first=>({blocks:{languageVersion:0,blocks:[{type:'gl_main',x:20,y:20,inputs:first?{DO:{block:first}}:{}}]}});
const BLOCK_STARTS={
  blocks:['Build with blocks','my_blocks',()=>glStart()],
  rainbow:['Blocks: rainbow stripes','rainbow',()=>glStart(glB('gl_if',{C:glPlug(glB('gl_stripe',{N:glNum(8)},{D:'y'})),DO:glPlug(glB('gl_fill',{C:glPlug(glB('gl_rainbow',{A:glPlug(glB('gl_op',{A:glPlug(glB('gl_y')),B:glPlug(glB('gl_time'))},{O:'+'}))})),A:glPlug(glB('gl_slider',{},{N:'strength',A:0,B:1,D:.4}))}))}))],
  spot:['Blocks: beat spotlight','beat_light',()=>glStart(glB('gl_zoom',{A:glPlug(glB('gl_op',{A:glNum(1),B:glPlug(glB('gl_op',{A:glPlug(glB('gl_beat',{A:glNum(120)})),B:glNum(.08)},{O:'*'}))},{O:'+'}))},{},glB('gl_edges',{A:glNum(.9)},{},glB('gl_glowc',{C:glColourIn('#ff4fa3'),A:glPlug(glB('gl_beat',{A:glNum(120)}))}))))]
};
for(const [k,[label]] of [...Object.entries(BLOCK_STARTS),...Object.entries(TEMPLATES)])$('shNew').add(new Option(label,k));
