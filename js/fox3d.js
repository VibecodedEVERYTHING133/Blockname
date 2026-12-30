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
    g.add(root);
    root.traverse(c=>{for(const m of [].concat(c.material||[]))if('metalness' in m)m.metalness=0;});
    if(clips.length){const mixer=new THREE.AnimationMixer(root);g.userData.mixer=mixer;g.userData.clips=clips;fox3dPlay(g);}
    const s=new THREE.Box3().setFromObject(root).getSize(new THREE.Vector3()),big=Math.max(s.x,s.y,s.z);
    if(big>20||(big&&big<.05))log(`3D: “${path}” is ${+big.toFixed(3)} units across. The camera sees about 7, so use the size block.`);
    return root;
  }).catch(e=>{
    log(`3D preview: could not load “${path}” (${e.message||e}). Showing a box.`);
    const box=new THREE.Mesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshLambertMaterial({color:0xff7a18}));g.add(box);return box;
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
      const cam=new THREE.PerspectiveCamera(60,16/9,.05,500);cam.name=name;cam.rotation.order='YXZ';cam.position.set(0,1.5,6);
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
    foxDestroy(o){if(!o)return;o.three=null;layer.objs=layer.objs.filter(x=>x!==o);}
  };
}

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
    fl_init:()=>''
  };
})();
