"use strict";
/* ---------- 3D in the preview (Three.js stand-in for FoxLite) ----------
   It follows what FoxLite does where it can: models keep their real size,
   a camera looks straight ahead until you turn it, and a scene starts with
   full white soft light. It is still not the engine. */
let fox3dGL=null,fox3dScenes=[];
const fox3dFile=p=>assets.get(p)||game.get(p);
const fox3dUrls=new WeakMap();
const fox3dUrl=blob=>{let u=fox3dUrls.get(blob);if(!u)fox3dUrls.set(blob,u=URL.createObjectURL(blob));return u;};
const fox3dRad=d=>(+d||0)*Math.PI/180;
const fox3dOk=()=>typeof THREE!=='undefined';

function fox3dRenderer(){
  if(fox3dGL===null){
    try{fox3dGL=new THREE.WebGLRenderer({antialias:true,alpha:true});}
    catch(e){fox3dGL=false;log('3D preview: this device has no WebGL.');}
  }
  return fox3dGL;
}
function fox3dStop(){
  for(const s of fox3dScenes)s.traverse(o=>{o.geometry?.dispose();for(const m of [].concat(o.material||[])){m.map?.dispose();m.dispose();}});
  fox3dScenes=[];
}

/* files named inside a model (textures, .bin) come from the same folder in your Assets */
function fox3dManager(dir){
  const m=new THREE.LoadingManager();
  m.setURLModifier(u=>{
    if(/^(blob:|data:|https?:)/.test(u))return u;
    const f=fox3dFile(dir+decodeURI(u).replace(/^\.\//,''));
    if(!f){log('3D preview: missing '+dir+u);return 'data:,';}
    return fox3dUrl(f);
  });
  return m;
}
async function fox3dRead(path){
  const file=fox3dFile(path),low=path.toLowerCase(),dir=path.slice(0,path.lastIndexOf('/')+1);
  if(!file)throw new Error('not in your Assets');
  const manager=fox3dManager(dir);
  if(low.endsWith('.obj')){
    const text=await file.text(),loader=new THREE.OBJLoader(manager),lib=/^mtllib\s+(.+?)\s*$/m.exec(text)?.[1];
    const mtl=lib&&fox3dFile(dir+lib);
    if(mtl&&THREE.MTLLoader){const mats=new THREE.MTLLoader(manager).parse(await mtl.text(),'');mats.preload();loader.setMaterials(mats);}
    const root=loader.parse(text);
    if(!mtl)root.traverse(c=>{if(c.isMesh){c.material=new THREE.MeshLambertMaterial({color:0xcccccc,side:THREE.DoubleSide});if(!c.geometry.attributes.normal)c.geometry.computeVertexNormals();}});
    return {root,clips:[]};
  }
  if(/\.(gltf|glb)$/.test(low)){
    const data=low.endsWith('.glb')?await file.arrayBuffer():await file.text();
    return new Promise((res,rej)=>new THREE.GLTFLoader(manager).parse(data,'',g=>res({root:g.scene||g.scenes[0],clips:g.animations||[]}),rej));
  }
  throw new Error('use a .obj, .gltf or .glb file');
}
/* a holder you can move straight away; the model appears inside it when read */
function fox3dModel(name,path){
  if(!fox3dOk())return {};
  const g=new THREE.Group();g.name=name;
  g.userData.ready=fox3dRead(path).then(({root,clips})=>{
    const box=new THREE.Box3().setFromObject(root);
    g.add(root);
    root.traverse(c=>{for(const m of [].concat(c.material||[]))if('metalness' in m)m.metalness=0;});
    if(clips.length){const mixer=new THREE.AnimationMixer(root);g.userData.mixer=mixer;g.userData.clips=clips;fox3dPlay(g);}
    const s=box.getSize(new THREE.Vector3()),m=box.getCenter(new THREE.Vector3()),n=v=>+v.toFixed(2);
    let parts=0;root.traverse(c=>{if(c.isMesh)parts++;});
    log(parts?`3D: loaded “${path}”: ${n(s.x)} × ${n(s.y)} × ${n(s.z)} big, middle at ${n(m.x)}, ${n(m.y)}, ${n(m.z)}.`:`3D: “${path}” loaded but has no shapes in it.`);
    const big=Math.max(s.x,s.y,s.z);
    if(big>20||(big&&big<.3))log(`3D: that is ${big>20?'huge':'tiny'} for the camera. In Assets, “Use in 3D” adds it at a good size.`);
    g.userData.check=true;
    fox3dReport(path).then(r=>{for(const t of r.problems)log(`3D, in the game: ${path}: ${t}`);for(const t of r.fixes)log(`3D: the downloaded mod has this fixed: ${t}.`);});
    return root;
  }).catch(e=>{
    log(`3D preview: could not load “${path}” (${e.message||e}). Showing an orange outline box.`);
    const box=new THREE.Mesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshBasicMaterial({color:0xff7a18,wireframe:true}));g.add(box);return box;
  });
  return g;
}
function fox3dPlay(g){
  const {mixer,clips,want}=g.userData;if(!mixer||!want)return;
  const clip=THREE.AnimationClip.findByName(clips,want);
  if(clip){mixer.stopAllAction();mixer.clipAction(clip).play();}
  else log(`3D: no animation “${want}”. This model has: ${clips.map(c=>c.name).join(', ')}`);
}
function fox3dPlane(name,source,w,h,px){
  const g=new THREE.Group();g.name=name;
  const mat=new THREE.MeshBasicMaterial({color:0x7a5cff,side:THREE.DoubleSide,transparent:true});
  const mesh=new THREE.Mesh(new THREE.PlaneGeometry(1,1),mat);mesh.scale.set(w*px,h*px,1);g.add(mesh);
  const use=img=>{const t=new THREE.Texture(img);t.needsUpdate=true;mat.map=t;mat.color.set(0xffffff);mat.needsUpdate=true;mesh.scale.set(img.width*px,img.height*px,1);};
  if(source instanceof Blob){const i=new Image();i.onload=()=>use(i);i.src=fox3dUrl(source);}
  else if(source){if(source.complete)use(source);else source.addEventListener('load',()=>use(source));}
  return g;
}

function fox3dApi(layer,R){
  const bg=(cam,col)=>{if(cam?.userData)cam.userData.bg=col;};
  return {
    foxLog(m){log('[3D] '+m);},
    foxScene(){
      const o=obj('rect',0,0,1280,720,{fox:true,hud:true,scroll:0});
      if(fox3dOk()){
        const scene=new THREE.Scene(),ambient=new THREE.AmbientLight(0xffffff,1);scene.add(ambient);
        o.three={scene,ambient,cams:[],models:[],last:0};fox3dScenes.push(scene);
      }
      layer.objs.push(o);return o;
    },
    foxCam(o,name,col,walk){
      if(!fox3dOk())return {};
      const cam=new THREE.PerspectiveCamera(90,16/9,.05,1000);cam.name=name;cam.rotation.order='YXZ';cam.position.set(0,1.5,6);
      cam.userData={bg:col||'#000000',walk:!!walk};o?.three?.cams.push(cam);return cam;
    },
    foxSetup(name,camName,col,x=0,y=1.5,z=6){
      const o=R.foxScene(name);o.cam=R.foxCam(o,camName,col,true);
      o.cam.position?.set(+x,+y,+z);return o;
    },
    foxSetupFull(name,camName){const o=R.foxSetup(name,camName,'#1a1a2e');R.foxAmbient(o,'#404050');R.foxSun(o,-35);return o;},
    foxLayer(o,where){
      const i=layer.objs.indexOf(o);if(i<0)return;layer.objs.splice(i,1);
      if(where==='back'){o.hud=!layer.game;layer.objs.unshift(o);}else{o.hud=true;layer.objs.push(o);}
    },
    foxBg:bg,
    foxWalk(cam,on){if(cam?.userData)cam.userData.walk=on;},
    foxModel:(name,path)=>fox3dModel(name,path),
    foxPic(name,image,px){
      return fox3dOk()?fox3dPlane(name,fox3dFile(`images/${image}.png`),1280,720,+px):{};
    },
    foxPicFrom(name,sprite,px){
      if(!fox3dOk()||!sprite)return {};
      return fox3dPlane(name,sprite.img,sprite.width||100,sprite.height||100,+px);
    },
    foxAdd(o,m){if(o?.three&&m?.isObject3D){o.three.scene.add(m);if(!o.three.models.includes(m))o.three.models.push(m);}},
    foxRemove(o,m){if(o?.three&&m?.isObject3D){o.three.scene.remove(m);o.three.models=o.three.models.filter(x=>x!==m);}},
    foxPos(m,x,y,z){m?.position?.set(+x,+y,+z);},
    foxMove(m,x,y,z){if(m?.position){m.position.x+=+x;m.position.y+=+y;m.position.z+=+z;}},
    foxRot(m,x,y,z){m?.rotation?.set(fox3dRad(x),fox3dRad(y),fox3dRad(z));},
    foxSpin(m,axis,v){if(m?.rotation)m.rotation[axis.toLowerCase()]+=fox3dRad(v)*R.elapsed;},
    foxScale(m,x,y,z){m?.scale?.set(+x,+y,+z);},
    foxAnim(m,name){if(m?.userData){m.userData.want=name;fox3dPlay(m);}},
    foxAmbient(o,col){o?.three?.ambient.color.set(col);},
    foxSun(o,angle){
      if(!o?.three)return;const sun=new THREE.DirectionalLight(0xffffff,.8),a=fox3dRad(angle);
      sun.position.set(0,-Math.sin(a),Math.cos(a));o.three.scene.add(sun);
    },
    foxLamp(o,x,y,z,col,energy){
      if(!fox3dOk())return {};
      const lamp=new THREE.PointLight(col,+energy,5);lamp.position.set(+x,+y,+z);o?.three?.scene.add(lamp);return lamp;
    },
    foxSky(o,image){
      const file=fox3dFile(`images/${image}.png`);
      if(!file){log(`3D: sky picture “images/${image}.png” is not in your Assets.`);return {};}
      const i=new Image();i.onload=()=>{if(!o?.three)return;const t=new THREE.Texture(i);t.mapping=THREE.EquirectangularReflectionMapping;t.needsUpdate=true;o.three.scene.background=t;};
      i.src=fox3dUrl(file);return {};
    },
    foxShape:(name,path)=>fox3dModel(name,path),
    foxCopies(name,count,shape){
      if(!fox3dOk())return {};
      const g=new THREE.Group(),n=Math.min(300,+count);g.name=name;
      if(count>300)log('3D preview shows 300 copies; the game gets all of them.');
      const copies=Array.from({length:n},()=>{const c=new THREE.Group();g.add(c);return c;});
      g.userData.copies=copies;
      shape?.userData?.ready?.then(root=>{for(const c of copies)c.add(root.clone());});
      return g;
    },
    foxScatter(g,r){for(const c of g?.userData?.copies||[])c.position.set((Math.random()*2-1)*r,(Math.random()*2-1)*r,(Math.random()*2-1)*r);},
    foxSolid(name,kind,size,col){
      if(!fox3dOk())return {};
      const g=new THREE.Group(),s=+size;g.name=name;
      const mesh=new THREE.Mesh(kind==='floor'?new THREE.PlaneGeometry(s,s):new THREE.BoxGeometry(s,s,s),new THREE.MeshLambertMaterial({color:col,side:THREE.DoubleSide}));
      if(kind==='floor')mesh.rotation.x=-Math.PI/2;g.add(mesh);return g;
    },
    foxColor(m,col){m?.userData?.ready?m.userData.ready.then(()=>fox3dTint(m,col)):fox3dTint(m,col);},
    foxShow(m,on){if(m?.isObject3D)m.visible=on;},
    foxFov(cam,v){if(cam?.isCamera)cam.fov=+v;},
    foxOrbit(cam,angle,dist,height){
      if(!cam?.isCamera)return;const a=fox3dRad(angle);
      cam.position.set(Math.sin(a)*dist,+height,Math.cos(a)*dist);cam.rotation.set(-Math.atan2(height,dist),a,0);
    },
    foxLightSet(l,energy,col){if(l?.isLight){l.intensity=+energy;l.color.set(col);}},
    foxSpot(o,x,y,z,col,energy){
      if(!fox3dOk())return {};
      const l=new THREE.SpotLight(col,+energy,10,Math.PI/4,.3);l.position.set(+x,+y,+z);l.target.position.set(+x,+y-1,+z);o?.three?.scene.add(l,l.target);return l;
    },
    foxFog(o,col,from,to){if(o?.three)o.three.scene.fog=new THREE.Fog(col,+from,+to);},
    foxDestroy(o){if(!o)return;o.three=null;layer.objs=layer.objs.filter(x=>x!==o);}
  };
}

function fox3dTint(m,col){m?.traverse?.(c=>{for(const x of [].concat(c.material||[]))x.color?.set(col);});}

/* walk-around camera: W A S D, and Shift to go faster */
function fox3dWalk(cam,dt){
  const x=keys.down.has('D')-keys.down.has('A'),z=keys.down.has('S')-keys.down.has('W');
  if(!x&&!z)return;
  const step=5*dt*(keys.down.has('SHIFT')?2:1);cam.translateX(x*step);cam.translateZ(z*step);
}

/* draws one scene over the whole screen, whatever the 2D camera is doing */
function fox3dDraw(o){
  const t=o.three,screen=cx.canvas;
  cx.save();cx.setTransform(1,0,0,1,0,0);
  const gl=t&&t.cams.length?fox3dRenderer():null;
  if(gl){
    const now=performance.now(),dt=t.last?Math.min(.1,(now-t.last)/1000):0;t.last=now;
    for(const m of t.models)m.userData.mixer?.update(dt);
    if(gl.domElement.width!==screen.width||gl.domElement.height!==screen.height)gl.setSize(screen.width,screen.height,false);
    const sky=t.scene.background;
    /* like the engine, each camera draws over the one before it */
    for(const cam of t.cams){
      if(cam.userData.walk)fox3dWalk(cam,dt);
      cam.aspect=screen.width/screen.height;cam.updateProjectionMatrix();
      if(!sky)gl.setClearColor(cam.userData.bg,1);
      for(const m of t.models)if(m.userData.check){
        m.userData.check=false;m.updateMatrixWorld(true);cam.updateMatrixWorld(true);
        const box=new THREE.Box3().setFromObject(m),view=new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
        if(box.containsPoint(cam.position))log(`3D: the camera is inside “${m.name}”. Move the camera back or make the model smaller.`);
        else if(!box.isEmpty()&&!view.intersectsBox(box))log(`3D: “${m.name}” is outside what the camera sees.`);
      }
      gl.render(t.scene,cam);cx.drawImage(gl.domElement,0,0);
    }
  }else if(!t){
    cx.fillStyle='#fff';cx.font='20px sans-serif';cx.fillText('3D preview could not load. Check your connection and reload.',20,40);
  }
  cx.restore();
}

/* what each 3D block does in the preview (the .hx side is in blocks.js) */
const FOX_PREVIEW=(()=>{
  const xyz=f=>`${f.X},${f.Y},${f.Z}`;
  const on=(call,key,args)=>(f,g)=>`R.${call}(${g.spr(f[key])}${args?','+args(f,g):''});`;
  const make=(f,g,kind)=>`${g.spr(f.C,true)} = R.foxCam(${g.spr(f.S)},${q(f.C)},${q(f.COL)},${kind});`;
  return {
    fl_scene:(f,g)=>`${g.spr(f.S,true)} = R.foxScene(${q(f.S)});`,
    fl_layer:on('foxLayer','S',f=>q(f.W)),
    fl_cam:(f,g)=>make(f,g,true),
    fl_cam_still:(f,g)=>make(f,g,false),
    fl_cam_controls:on('foxWalk','C',f=>f.O),
    fl_cam_pos:on('foxPos','C',xyz),
    fl_cam_rot:on('foxRot','C',xyz),
    fl_cam_bg:on('foxBg','C',f=>q(f.COL)),
    fl_move:on('foxMove','S',xyz),
    fl_rot:on('foxRot','S',xyz),
    fl_scale:on('foxScale','S',xyz),
    fl_spin:on('foxSpin','S',f=>`${q(f.A)},${f.V}`),
    fl_remove:(f,g)=>`R.foxRemove(${g.spr(f.S)},${g.spr(f.M)});`,
    fl_pic_from:(f,g)=>{const src=g.spr(f.SRC),s=g.spr(f.S,true);return `${s} = R.foxPicFrom(${q(f.S)},${src},${f.PX});\nR.foxAdd(${g.spr(f.SC)},${s});`;},
    fl_anim:on('foxAnim','G',f=>q(f.A)),
    fl_ambient:on('foxAmbient','S',f=>q(f.COL)),
    fl_sun:on('foxSun','S',f=>f.A),
    fl_lamp:(f,g)=>`${g.spr(f.L,true)} = R.foxLamp(${g.spr(f.S)},${xyz(f)},${q(f.COL)},${f.E});`,
    fl_sky:(f,g)=>`${g.spr(f.N,true)} = R.foxSky(${g.spr(f.S)},${q(f.I)});`,
    fl_objdata:(f,g)=>`${g.spr(f.S,true)} = R.foxShape(${q(f.S)},${q(f.P)});`,
    fl_instance:(f,g)=>{const s=g.spr(f.S,true);return `${s} = R.foxCopies(${q(f.S)},${Math.max(1,Math.round(+f.N||1))},${g.spr(f.D)});\nR.foxAdd(${g.spr(f.SC)},${s});`;},
    fl_instance_scatter:on('foxScatter','S',f=>f.R),
    fl_optimize:()=>'',
    fl_shape:(f,g)=>{const s=g.spr(f.S,true);return `${s} = R.foxSolid(${q(f.S)},${q(f.K)},${f.V},${q(f.COL)});\nR.foxAdd(${g.spr(f.SC)},${s});`;},
    fl_color:on('foxColor','S',f=>q(f.COL)),
    fl_show:on('foxShow','S',f=>f.O),
    fl_fov:on('foxFov','C',f=>f.V),
    fl_orbit:on('foxOrbit','C',f=>`${f.A},${f.D},${f.H}`),
    fl_orbit_spin:on('foxOrbit','C',f=>`(performance.now()/1000)*(${f.V}),${f.D},${f.H}`),
    fl_float:on('foxMove','S',f=>`0,Math.cos((performance.now()/1000)*(${f.V}))*(${f.H})*(${f.V})*R.elapsed,0`),
    fl_light_set:on('foxLightSet','L',f=>`${f.E},${q(f.COL)}`),
    fl_spot:(f,g)=>`${g.spr(f.L,true)} = R.foxSpot(${g.spr(f.S)},${xyz(f)},${q(f.COL)},${f.E});`,
    fl_fog:on('foxFog','S',f=>`${q(f.COL)},${f.A},${f.B}`),
    fl_init:()=>''
  };
})();

/* ---------- making models safe for FoxLite ----------
   FoxLite's glTF loader is stricter than most 3D viewers, so a model that
   looks fine elsewhere can fail or lose parts in the game. */
async function fox3dJson(path,blob){
  if(/\.gltf$/i.test(path))return {json:JSON.parse(await blob.text())};
  const buf=await blob.arrayBuffer(),v=new DataView(buf);
  if(buf.byteLength<20||v.getUint32(0,true)!==0x46546C67)throw new Error('not a real .glb file');
  const len=v.getUint32(12,true);
  return {json:JSON.parse(new TextDecoder().decode(new Uint8Array(buf,20,len))),rest:buf.slice(20+len)};
}
/* changes the data in place and says what it changed */
function fox3dRepair(json){
  const done=[],meshes=json.meshes||[];
  if(json.textures?.length){
    let fixed=false;json.samplers=json.samplers||[];
    for(const t of json.textures)if(!json.samplers[t.sampler]){t.sampler=json.samplers.push({magFilter:9728,minFilter:9728,wrapS:10497,wrapT:10497})-1;fixed=true;}
    if(fixed)done.push('added missing texture settings (the game would crash without them)');
  }
  if(meshes.some(m=>m.primitives.some(p=>p.material===undefined))){
    json.materials=json.materials||[];
    const plain=json.materials.push({name:'plain',pbrMetallicRoughness:{baseColorFactor:[.8,.8,.8,1],metallicFactor:0}})-1;
    for(const m of meshes)for(const p of m.primitives)if(p.material===undefined)p.material=plain;
    done.push('gave unpainted parts a plain material');
  }
  /* FoxLite counts every primitive as its own mesh, so meshes with several get split up */
  if(meshes.some(m=>m.primitives.length>1)){
    const out=[],map=meshes.map(m=>m.primitives.map((p,i)=>out.push({...m,name:(m.name||'mesh')+(i?'_'+i:''),primitives:[p]})-1));
    json.meshes=out;
    const nodes=json.nodes||[];
    for(const node of [...nodes]){
      if(node.mesh===undefined)continue;
      const parts=map[node.mesh];
      if(parts.length===1){node.mesh=parts[0];continue;}
      const kids=parts.map((mesh,i)=>nodes.push({name:(node.name||'part')+'_'+i,mesh,...(node.skin!==undefined?{skin:node.skin}:{})})-1);
      delete node.mesh;delete node.skin;node.children=[...(node.children||[]),...kids];
    }
    done.push('split parts that use several materials (the game would show them wrong)');
  }
  return done;
}
/* what cannot be fixed by itself */
function fox3dProblems(json,path){
  const out=[],dir=path.slice(0,path.lastIndexOf('/')+1);
  if(!json.asset?.version||json.asset.version<'2.0')out.push('It is an old glTF. Export it again as glTF 2.0.');
  for(const x of [...(json.buffers||[]),...(json.images||[])]){
    if(!x.uri||x.uri.startsWith('data:'))continue;
    let file=x.uri;try{file=decodeURIComponent(x.uri);}catch(e){}
    if(!fox3dFile(dir+file))out.push(`It needs “${file}”. Upload that into ${dir} too, or export with everything embedded.`);
  }
  if(json.meshes?.some(m=>m.primitives.some(p=>p.indices===undefined)))out.push('Some parts have no “indices”, which FoxLite needs. Export it again from Blockbench or Blender.');
  if(json.accessors?.some(a=>a.sparse))out.push('It uses “sparse” data, which FoxLite cannot read.');
  if(json.extensionsRequired?.length)out.push(`It needs ${json.extensionsRequired.join(', ')}. Export it without compression.`);
  return out;
}
/* the copy that goes into the mod .zip */
async function fox3dForGame(path,blob){
  if(!/\.(gltf|glb)$/i.test(path))return blob;
  try{
    const {json,rest}=await fox3dJson(path,blob);
    if(!fox3dRepair(json).length)return blob;
    if(!rest)return new Blob([JSON.stringify(json)]);
    let text=new TextEncoder().encode(JSON.stringify(json));
    const pad=(4-text.length%4)%4,head=new DataView(new ArrayBuffer(20));
    if(pad){const p=new Uint8Array(text.length+pad).fill(32);p.set(text);text=p;}
    [0x46546C67,2,20+text.length+rest.byteLength,text.length,0x4E4F534A].forEach((n,i)=>head.setUint32(i*4,n,true));
    return new Blob([head.buffer,text,rest]);
  }catch(e){return blob;}
}
async function fox3dReport(path){
  const blob=fox3dFile(path);if(!blob||!/\.(gltf|glb)$/i.test(path))return {problems:[],fixes:[]};
  try{const {json}=await fox3dJson(path,blob),problems=fox3dProblems(json,path);return {problems,fixes:fox3dRepair(json)};}
  catch(e){return {problems:['The file is damaged or is not really glTF ('+e.message+').'],fixes:[]};}
}

/* ---------- one tap: put an uploaded model in the scene, sized to fit ---------- */
async function fox3dUse(path){
  if(!fox3dOk()){toast('The 3D part did not load. Check your connection and reload.');return;}
  let root;try{({root}=await fox3dRead(path));}catch(e){toast(`Could not read ${path}: ${e.message||e}`);return;}
  const box=new THREE.Box3().setFromObject(root),size=box.getSize(new THREE.Vector3()),mid=box.getCenter(new THREE.Vector3());
  const big=Math.max(size.x,size.y,size.z);if(!(big>0)){toast('That model has nothing to show.');return;}
  const fit=+(4/big).toPrecision(3),round=v=>+v.toFixed(3);
  const used=new Set(ws.getAllBlocks(false).map(b=>b.getFieldValue('S')).filter(Boolean));
  const base=path.split('/').pop().replace(/\.\w+$/,'').replace(/[^A-Za-z0-9]+/g,'')||'model';
  let name=base;for(let i=2;used.has(name);i++)name=base+i;
  const old=ws.getAllBlocks(false).find(b=>b.type==='fl_setup'||b.type==='fl_scene'),scene=old?.getFieldValue('S')||'scene';
  const obj=/\.obj$/i.test(path),list=[];
  if(!old)list.push(blk('fl_setup',{S:scene,C:'cam',COL:'#1a1a2e'}),blk('fl_ambient',{S:scene,COL:'#808080'}),blk('fl_sun',{S:scene},{A:nb(-30)}));
  list.push(obj?blk('fl_obj',{S:name,P:path}):blk(/\.glb$/i.test(path)?'fl_glb':'fl_gltf',{S:name,P:path}),
    obj?blk('fl_add',{M:name,S:scene}):blk('fl_gltf_add',{G:name,I:0,S:scene}),
    blk('fl_scale',{S:name},{X:nb(fit),Y:nb(fit),Z:nb(fit)}),
    blk('fl_pos',{S:name},{X:nb(round(-mid.x*fit)),Y:nb(round(1.5-mid.y*fit)),Z:nb(round(-mid.z*fit))}));
  Blockly.Events.setGroup(true);
  const create=ws.getTopBlocks(false).find(b=>b.type==='ev_create');
  let last=create?.getInputTargetBlock('DO');while(last?.getNextBlock())last=last.getNextBlock();
  const hook=last?last.nextConnection:create?.getInput('DO').connection;
  let added;
  if(hook){
    for(let i=list.length-2;i>=0;i--)list[i].next={block:list[i+1]};
    added=Blockly.serialization.blocks.append(list[0],ws,{recordUndo:true});hook.connect(added.previousConnection);
  }else{
    const y=Math.max(0,...ws.getTopBlocks(false).map(b=>b.getBoundingRectangle().bottom))+40;
    added=Blockly.serialization.blocks.append({...stack('ev_create',list),x:20,y},ws,{recordUndo:true});
  }
  Blockly.Events.setGroup(false);
  ws.centerOnBlock(added.id);
  if(engineVer()!=='1.1.0')setEngine('1.1.0');
  toast(`Added ${path.split('/').pop()}, sized to fit. Press Run preview.`);
}
