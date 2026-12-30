} else if(o.fox){
    const W=Math.max(2,Math.round(w)),H=Math.max(2,Math.round(h));
    if(o.three&&typeof THREE!=='undefined'&&R._foxEnsure){
      const gl=R._foxEnsure(W,H);
      if(gl){
        const cam=o.three.camera;
        if(o.cam){cam.position.set(o.cam.x||0,o.cam.y||1.5,o.cam.z||6);cam.lookAt(0,0.5,0);cam.aspect=W/H;cam.updateProjectionMatrix();}
        gl.renderer.setSize(W,H,false);
        gl.renderer.render(o.three.scene,cam);
        cx.drawImage(gl.renderer.domElement,0,0,W,H);
      }else{cx.fillStyle=o.fill||'#1a1a2e';cx.fillRect(0,0,w,h);}
    }else{cx.fillStyle=o.fill||'#1a1a2e';cx.fillRect(0,0,w,h);cx.fillStyle='#888';cx.font='14px sans-serif';cx.fillText('FoxLite 3D…',12,28);}
  }
