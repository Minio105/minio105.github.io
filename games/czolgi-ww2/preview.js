/* ==========================================================================
   FRONT 1943 — obracany podgląd 3D modelu w hangarze.
   Niezależny mikro-renderer (nie korzysta z kamery gry).
   ========================================================================== */
"use strict";
const Preview=(function(){
  let cv=null,ctx=null,model=null,rot=0,last=0,running=false,w=460,h=260;
  const PAL_BG=[
    ['#1d2a1c','#0a0f0b'],['#3a2a1c','#0e0a08'],['#0c1424','#050810'],['#333833','#0c0e0c']
  ];
  let bg=0;
  function resize(){
    if(!cv)return;
    const r=cv.getBoundingClientRect();
    w=Math.max(200,Math.round(r.width||460));h=Math.max(140,Math.round(r.height||260));
    const d=Math.min(window.devicePixelRatio||1,2);
    cv.width=w*d;cv.height=h*d;ctx.setTransform(d,0,0,d,0,0);
  }
  function project(p,focal){
    // obrót wokół Y i przechył kamery
    const c=Math.cos(rot),s=Math.sin(rot);
    const x=p[0]*c+p[2]*s, z=-p[0]*s+p[2]*c;
    const y=p[1],cy=y*.42-z*.30+z*0;
    const yy=p[1]*.90+(-p[2]*.30);
    const depth=12-z;
    if(depth<2)return null;
    return {x:w/2+x/depth*focal,y:h*.56-yy/depth*focal,z:depth};
  }
  function draw(now){
    if(!running)return;
    const dt=Math.min(.05,(now-last)/1000||.016);last=now;rot+=dt*.42;
    const g=ctx.createLinearGradient(0,0,0,h);
    g.addColorStop(0,PAL_BG[bg][0]);g.addColorStop(1,PAL_BG[bg][1]);
    ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
    // podupa
    ctx.fillStyle='rgba(0,0,0,.35)';
    ctx.beginPath();ctx.ellipse(w/2,h*.80,Math.min(w*.30,150),18,0,0,Math.PI*2);ctx.fill();
    ctx.strokeStyle='rgba(190,210,160,.10)';ctx.lineWidth=1;
    for(let i=-4;i<=4;i++){
      ctx.beginPath();ctx.moveTo(w/2+i*34,h*.8-8);ctx.lineTo(w/2+i*54,h);ctx.stroke();
    }
    if(!model){requestAnimationFrame(draw);return}
    const focal=h*1.18;
    const faces=[];
    for(const f of model){
      if(f.spin){
        const p=project(f.at,focal);if(p)faces.push({p:r=>r,spin:true,p0:p,r:f.r,z:p.z});
        continue;
      }
      const ps=f.pts.map(p=>project(p,focal));
      if(ps.some(p=>!p))continue;
      let z=0;for(const p of ps)z+=p.z;z/=ps.length;
      faces.push({ps,c:f.c,z});
    }
    faces.sort((a,b)=>b.z-a.z);
    for(const f of faces){
      if(f.spin){
        const p=f.p0,r=Math.min(30,f.r/f.z*focal);
        ctx.fillStyle='rgba(220,230,240,.22)';ctx.beginPath();ctx.arc(p.x,p.y,r,0,Math.PI*2);ctx.fill();
        ctx.strokeStyle='rgba(230,236,246,.34)';ctx.lineWidth=1.5;
        for(let k=0;k<3;k++){
          const a=now*.012+k*Math.PI*2/3;
          ctx.beginPath();ctx.moveTo(p.x-Math.cos(a)*r,p.y-Math.sin(a)*r);
          ctx.lineTo(p.x+Math.cos(a)*r,p.y+Math.sin(a)*r);ctx.stroke();
        }
        continue;
      }
      ctx.beginPath();ctx.moveTo(f.ps[0].x,f.ps[0].y);
      for(let i=1;i<f.ps.length;i++)ctx.lineTo(f.ps[i].x,f.ps[i].y);
      ctx.closePath();
      const n=[f.ps[1].x-f.ps[0].x,f.ps[1].y-f.ps[0].y];
      const l=Math.hypot(n[0],n[1])||1;
      const sh=.68+.32*Math.abs(n[1]/l);
      ctx.fillStyle='rgb('+f.c.map(v=>Math.min(255,Math.round(v*sh))).join(',')+')';
      ctx.fill();
    }
    requestAnimationFrame(draw);
  }
  return {
    show(canvas,veh){
      cv=canvas;if(!cv)return;
      ctx=cv.getContext('2d');resize();
      model=veh?(veh.kind==='tank'?veh.model().filter(f=>!f.spin):veh.model()):null;
      rot=.6;
      if(!running){running=true;last=performance.now();requestAnimationFrame(draw)}
    },
    setWeather(name){bg=name==='dusk'?1:name==='night'?2:name==='fog'?3:0},
    resize:resize
  };
})();
window.Preview=Preview;
window.addEventListener('resize',()=>Preview.resize());
