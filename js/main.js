"use strict";
/* ---------- tabs and startup ---------- */
document.querySelectorAll('nav:not(#editors) button').forEach(b=>b.onclick=()=>{
  document.querySelectorAll('nav:not(#editors) button').forEach(x=>x.classList.toggle('on',x===b));
  document.querySelectorAll('.pane').forEach(p=>p.hidden=p.id!==b.dataset.p);
});
new ResizeObserver(()=>Blockly.svgResize(ws)).observe($('blockly'));
trying=true; /* do not save the placeholder behind the home screen */
project=saved()||starter();show(0);trying=false;
home();
cx.fillStyle='#fff';cx.font='44px sans-serif';cx.textAlign='center';cx.fillText('Press Run preview',640,370);cx.textAlign='start';
idb().then(d=>{db=d;if(!db){listAssets();return;}const r=tx().openCursor();r.onsuccess=()=>{const c=r.result;if(c){if(String(c.key).startsWith('game:'))addGame(c.key.slice(5),c.value);else register(c.key,c.value);c.continue();}else{listAssets();gameInfo();refreshPickers();songChanged();}};});
