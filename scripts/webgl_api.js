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
