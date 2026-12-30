} else if(o.fox){
    const W=Math.max(2,Math.round(w)),H=Math.max(2,Math.round(h));
    if(o.three&&typeof THREE!=='undefined'&&R._foxEnsure){
      const gl=R._foxEnsure(W,H);
      if(gl){
        const cam=o.three.camera;
        if(o.cam){
          const yaw=o.cam.yaw||0,pitch=o.cam.pitch||0;
          const dist=Math.hypot(o.cam.x||0,o.cam.z||6)||6;
          /* orbit from stored eye if no yaw */
          if(o.cam.yaw!=null||o.cam.pitch!=null){
            cam.position.x=Math.sin(yaw)*Math.cos(pitch)*dist;
            cam.position.y=(o.cam.y||1.5)+Math.sin(pitch)*dist*0.3;
            cam.position.z=Math.cos(yaw)*Math.cos(pitch)*dist;
          }else{
            cam.position.set(o.cam.x||0,o.cam.y||1.5,o.cam.z||6);
          }
          cam.lookAt(0,0.5,0);
          cam.aspect=W/H;cam.updateProjectionMatrix();
        }
        gl.renderer.setSize(W,H,false);
        gl.renderer.render(o.three.scene,cam);
        cx.drawImage(gl.renderer.domElement,0,0,W,H);
      }else{
        cx.fillStyle=o.fill||'#1a1a2e';cx.fillRect(0,0,w,h);
        cx.fillStyle='#ff7a18';cx.font='16px sans-serif';cx.fillText('WebGL unavailable',12,28);
      }
    }else{
      cx.fillStyle=o.fill||'#1a1a2e';cx.fillRect(0,0,w,h);
      cx.fillStyle='#888';cx.font='14px sans-serif';cx.fillText('FoxLite 3D (Three.js loading…)',12,28);
    }
  }
