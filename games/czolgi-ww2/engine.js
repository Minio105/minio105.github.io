/* ==========================================================================
   FRONT 1943 v2 — silnik 3D na canvas 2D.
   Projekcja perspektywiczna, clipping, painter's algorithm, value-noise
   terrain, cienie, pogoda, dekale, zaawansowane cząstki, HUD ekranowy.
   ========================================================================== */
"use strict";

/* ------------------------------ MATEMATYKA ------------------------------ */
const vadd=(a,b)=>({x:a.x+b.x,y:a.y+b.y,z:a.z+b.z});
const vsub=(a,b)=>({x:a.x-b.x,y:a.y-b.y,z:a.z-b.z});
const vmul=(a,s)=>({x:a.x*s,y:a.y*s,z:a.z*s});
const vdot=(a,b)=>a.x*b.x+a.y*b.y+a.z*b.z;
const vcross=(a,b)=>({x:a.y*b.z-a.z*b.y,y:a.z*b.x-a.x*b.z,z:a.x*b.y-a.y*b.x});
const vlen=a=>Math.sqrt(vdot(a,a));
const vnorm=a=>{const l=vlen(a)||1;return vmul(a,1/l)};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const lerp=(a,b,t)=>a+(b-a)*t;
const rnd=(a,b)=>a+Math.random()*(b-a);
const TAU=Math.PI*2;
function rotate(v,axis,ang){
  const c=Math.cos(ang),s=Math.sin(ang),cr=vcross(axis,v),d=vdot(axis,v)*(1-c);
  return {x:v.x*c+cr.x*s+axis.x*d,y:v.y*c+cr.y*s+axis.y*d,z:v.z*c+cr.z*s+axis.z*d};
}
function rotBasis(o,axis,ang){
  o.F=vnorm(rotate(o.F,axis,ang));o.R=vnorm(rotate(o.R,axis,ang));o.U=vnorm(rotate(o.U,axis,ang));
}
function basisFromYaw(yaw,pitch){
  const F={x:Math.sin(yaw),y:Math.sin(pitch||0),z:Math.cos(yaw)};
  let R=vnorm(vcross({x:0,y:1,z:0},F));
  if(vlen(R)<.01)R={x:1,y:0,z:0};
  return {F:vnorm(F),R,U:vnorm(vcross(F,R))};
}
function toWorld(o,l){
  return {x:o.p.x+o.R.x*l[0]+o.U.x*l[1]+o.F.x*l[2],
          y:o.p.y+o.R.y*l[0]+o.U.y*l[1]+o.F.y*l[2],
          z:o.p.z+o.R.z*l[0]+o.U.z*l[1]+o.F.z*l[2]};
}
function vec(x,y,z){return {x,y,z}}

/* ------------------------------- POGODA --------------------------------- */
const WEATHER={
  day:{top:[64,108,168],hor:[178,194,202],ground:[150,178,202],sun:{x:-.45,y:.82,z:.36},fog:[260,950],ambient:1,dust:0},
  dusk:{top:[34,44,90],hor:[214,132,86],ground:[186,128,96],sun:{x:.72,y:.24,z:-.3},fog:[190,760],ambient:.74,dust:.18},
  night:{top:[12,20,44],hor:[46,64,92],ground:[96,116,148],sun:{x:-.3,y:.55,z:.4},fog:[150,650],ambient:.62,dust:.05},
  fog:{top:[132,146,150],hor:[184,188,180],ground:[188,188,174],sun:{x:-.2,y:.7,z:.5},fog:[70,430],ambient:.88,dust:.35}
};
let weatherName='day', WX=WEATHER.day, nightBlend=0;
function setWeather(name){
  weatherName=WEATHER[name]?name:'day';WX=WEATHER[weatherName];
  nightBlend=weatherName==='night'?1:(weatherName==='dusk'?.38:0);
}
setWeather('day');

/* ------------------------------- TEREN ---------------------------------- */
const SEA=-26;
function hash2(i,j){const s=Math.sin(i*127.1+j*311.7)*43758.5453;return s-Math.floor(s)}
function smooth(t){return t*t*(3-2*t)}
function noise2(x,z){
  const xi=Math.floor(x),zi=Math.floor(z),fx=smooth(x-xi),fz=smooth(z-zi);
  const a=hash2(xi,zi),b=hash2(xi+1,zi),c=hash2(xi,zi+1),d=hash2(xi+1,zi+1);
  return lerp(lerp(a,b,fx),lerp(c,d,fx),fz);
}
function terrainH(x,z){
  const cont=(noise2(x*.0016,z*.0014)-.5)*26;
  const hills=(noise2(x*.0072,z*.0055)-.5)*12;
  const detail=(noise2(x*.031,z*.028)-.5)*2.6;
  return cont+hills+detail-11;
}
function groundH(x,z){return Math.max(SEA,terrainH(x,z))}
function slopeAt(x,z){
  const d=4;
  return Math.hypot(terrainH(x+d,z)-terrainH(x-d,z),terrainH(x,z+d)-terrainH(x,z-d))/(2*d);
}
function isRoad(x,z){return Math.abs(z)<8||Math.abs(x)<8}
function terrainRGB(x,z){
  const n=noise2(x*.022,z*.022),n2=noise2(x*.09+31,z*.09+17);
  const grass=[lerp(56,84,n),lerp(88,120,n),lerp(50,72,n)];
  const dry=[142,130,86],rock=[116,112,104],mud=[92,78,58];
  let c=grass;
  if(n<.24)c=[lerp(grass[0],dry[0],(.24-n)*3),lerp(grass[1],dry[1],(.24-n)*3),lerp(grass[2],dry[2],(.24-n)*3)];
  if(n2<.10)c=[lerp(c[0],mud[0],.45),lerp(c[1],mud[1],.45),lerp(c[2],mud[2],.45)];
  if(slopeAt(x,z)>.65)c=[lerp(c[0],rock[0],.5),lerp(c[1],rock[1],.5),lerp(c[2],rock[2],.5)];
  if(isRoad(x,z)){
    const mark=(Math.abs(z)<8&&Math.abs(Math.floor(x/12)%2)===0)||(Math.abs(x)<8&&Math.abs(Math.floor(z/12)%2)===0);
    c=mark?[150,140,106]:[116,105,80];
  }
  const grain=(noise2(x*.3,z*.3)-.5)*.09;
  return [c[0]*(1+grain),c[1]*(1+grain),c[2]*(1+grain)];
}

/* ------------------------------- CANVAS --------------------------------- */
let canvas,ctx,W=0,H=0,focal=0,dpr=1;
function engineInit(cv){
  canvas=cv;ctx=cv.getContext('2d',{alpha:false});
  window.addEventListener('resize',engineResize);engineResize();
}
function engineResize(){
  dpr=Math.min(window.devicePixelRatio||1,1.5);
  W=window.innerWidth;H=window.innerHeight;
  canvas.width=Math.floor(W*dpr);canvas.height=Math.floor(H*dpr);
  canvas.style.width=W+'px';canvas.style.height=H+'px';
  ctx.setTransform(dpr,0,0,dpr,0,0);
  focal=(H/2)/Math.tan(1.06/2);
}

/* --------------------------- KAMERA / RZUT ------------------------------ */
const cam={p:{x:0,y:12,z:-20},F:{x:0,y:0,z:1},R:{x:1,y:0,z:0},U:{x:0,y:1,z:0}};
function camSpace(p){
  const dx=p.x-cam.p.x,dy=p.y-cam.p.y,dz=p.z-cam.p.z;
  return {x:dx*cam.R.x+dy*cam.R.y+dz*cam.R.z,
          y:dx*cam.U.x+dy*cam.U.y+dz*cam.U.z,
          z:dx*cam.F.x+dy*cam.F.y+dz*cam.F.z};
}
function project(p){
  const c=camSpace(p);if(c.z<4)return null;
  return {x:c.x/c.z*focal+W/2,y:-c.y/c.z*focal+H/2,z:c.z};
}
function projectPoly(wpts,near){
  near=near||4;const cs=wpts.map(camSpace),out=[];
  for(let i=0;i<cs.length;i++){
    const a=cs[i],b=cs[(i+1)%cs.length],ain=a.z>=near,bin=b.z>=near;
    if(ain)out.push(a);
    if(ain!==bin){const t=(near-a.z)/(b.z-a.z);out.push({x:lerp(a.x,b.x,t),y:lerp(a.y,b.y,t),z:near})}
  }
  if(out.length<3)return null;
  return out.map(c=>({x:c.x/c.z*focal+W/2,y:-c.y/c.z*focal+H/2,z:c.z}));
}
function fogF(z){return clamp((z-WX.fog[0])/(WX.fog[1]-WX.fog[0]),0,.94)}
function colored(rgb,b,z,a){
  const f=fogF(z),k=(b||1)*WX.ambient*(1-nightBlend*.22);
  const r=(clamp(rgb[0]*k,0,255)*(1-f)+WX.hor[0]*f)|0;
  const g=(clamp(rgb[1]*k,0,255)*(1-f)+WX.hor[1]*f)|0;
  const bl=(clamp(rgb[2]*k,0,255)*(1-f)+WX.hor[2]*f)|0;
  return a==null?'rgb('+r+','+g+','+bl+')':'rgba('+r+','+g+','+bl+','+a+')';
}

/* --------------------------- LISTA RYSOWAŃ ----------------------------- */
const DL=[],LABELS=[];
function pushPoly(pts,c,z){DL.push({k:0,pts,c,z})}
function pushGlow(p,r,c,z,a){if(!p)return;DL.push({k:1,x:p.x,y:p.y,r,c,z,a:a==null?1:a})}
function pushLine(a,b,c,w,z){if(!a||!b)return;DL.push({k:2,a,b,c,w,z})}
function pushRing(x,y,r,c,z,w){DL.push({k:3,x,y,r,c,z,w:w||2})}
function pushLabel(p,text,color,size){LABELS.push({p,text,color,size:size||12})}
function flushDL(){
  DL.sort((a,b)=>b.z-a.z);
  for(const d of DL)drawItem(d);
  DL.length=0;
}
function drawItem(d){
  if(d.k===0){
    const p=d.pts;ctx.beginPath();ctx.moveTo(p[0].x,p[0].y);
    for(let i=1;i<p.length;i++)ctx.lineTo(p[i].x,p[i].y);
    ctx.closePath();ctx.fillStyle=d.c;ctx.fill();
  }else if(d.k===1){
    if(d.r<1||!isFinite(d.r))return;
    const g=ctx.createRadialGradient(d.x,d.y,0,d.x,d.y,d.r);
    g.addColorStop(0,d.c);g.addColorStop(1,'rgba(0,0,0,0)');
    ctx.globalAlpha=d.a;ctx.fillStyle=g;
    ctx.beginPath();ctx.arc(d.x,d.y,d.r,0,TAU);ctx.fill();ctx.globalAlpha=1;
  }else if(d.k===2){
    ctx.strokeStyle=d.c;ctx.lineWidth=d.w;ctx.lineCap='round';
    ctx.beginPath();ctx.moveTo(d.a.x,d.a.y);ctx.lineTo(d.b.x,d.b.y);ctx.stroke();
  }else{
    if(d.r<1||!isFinite(d.r))return;
    ctx.strokeStyle=d.c;ctx.lineWidth=d.w;
    ctx.beginPath();ctx.arc(d.x,d.y,d.r,0,TAU);ctx.stroke();
  }
}
function drawLabels(){
  ctx.textAlign='center';ctx.textBaseline='middle';
  for(const l of LABELS){
    const s=project(l.p);if(!s||s.z>320)continue;
    ctx.font='900 '+clamp(l.size*180/s.z,9,26)+'px Impact,"Arial Narrow",sans-serif';
    ctx.lineWidth=3;ctx.strokeStyle='rgba(0,0,0,.85)';ctx.strokeText(l.text,s.x,s.y);
    ctx.fillStyle=l.color;ctx.fillText(l.text,s.x,s.y);
  }
  LABELS.length=0;ctx.textAlign='left';ctx.textBaseline='alphabetic';
}

/* ------------------------------- NIEBO ---------------------------------- */
let stars=[];
for(let i=0;i<220;i++)stars.push({x:hash2(i*3+11,i*7+5),y:hash2(i*5+19,i*11+3)*.62,
  r:.4+hash2(i*13,i*17)*1.4,a:.3+hash2(i*23,i*29)*.7,t:hash2(i*31,i*37)*TAU});
function drawSky(t){
  const g=ctx.createLinearGradient(0,0,0,H);
  const k=WX.ambient;
  g.addColorStop(0,'rgb('+WX.top.map(v=>Math.round(v*k)).join(',')+')');
  g.addColorStop(.58,'rgb('+WX.hor.map(v=>Math.round(v*k)).join(',')+')');
  g.addColorStop(1,'rgb('+WX.ground.map(v=>Math.round(v*.78*k)).join(',')+')');
  ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
  if(nightBlend>.4){
    for(const s of stars){
      const x=s.x*W,y=s.y*H;
      ctx.globalAlpha=s.a*nightBlend*(.7+.3*Math.sin(t*2+s.t));
      ctx.fillStyle='#e8f2ff';ctx.beginPath();ctx.arc(x,y,s.r,0,TAU);ctx.fill();
    }
    ctx.globalAlpha=1;
  }
  // słońce / księżyc
  const S=vnorm(WX.sun);
  const sp=project({x:cam.p.x+S.x*1000,y:cam.p.y+S.y*1000,z:cam.p.z+S.z*1000});
  if(sp&&sp.x>-200&&sp.x<W+200&&sp.y>-200){
    const r=clamp(36/sp.z*focal,6,46);
    const gg=ctx.createRadialGradient(sp.x,sp.y,0,sp.x,sp.y,r*4);
    const warm=weatherName==='dusk'?[255,168,96]:[255,244,204];
    gg.addColorStop(0,'rgba('+warm.join(',')+','+(.95-nightBlend*.62)+')');
    gg.addColorStop(.2,'rgba('+warm.join(',')+','+(.34-nightBlend*.24)+')');
    gg.addColorStop(1,'rgba('+warm.join(',')+',0)');
    ctx.fillStyle=gg;ctx.beginPath();ctx.arc(sp.x,sp.y,r*4,0,TAU);ctx.fill();
    if(weatherName==='dusk'){
      ctx.strokeStyle='rgba(255,176,110,.10)';ctx.lineWidth=2;
      for(let i=0;i<7;i++){
        const a=i*TAU/7+t*.02;
        ctx.beginPath();ctx.moveTo(sp.x,sp.y);
        ctx.lineTo(sp.x+Math.cos(a)*W*.9,sp.y+Math.sin(a)*W*.9);ctx.stroke();
      }
    }
  }
  // chmury warstwowe
  for(let layer=0;layer<2;layer++){
    const cnt=layer?14:10,h=layer?150:230,spread=layer?900:1300;
    for(let i=0;i<cnt;i++){
      const cx=cam.p.x+(hash2(i*7+layer*91,3+layer)-.5)*spread;
      const cz=cam.p.z+(hash2(i*11+layer*57,4+layer)-.5)*spread;
      const cy=h+hash2(i*13+layer*31,5+layer)*70;
      const s=(layer?26:44)+hash2(i*17+layer*19,6+layer)*40;
      const pts=[
        {x:cx-s,y:cy,z:cz-s*.5},{x:cx+s*.6,y:cy,z:cz-s*.7},
        {x:cx+s,y:cy,z:cz+s*.5},{x:cx-s*.7,y:cy,z:cz+s*.6}
      ];
      const p=projectPoly(pts,8);if(!p)continue;
      let z=0;for(const q of p)z+=q.z;z/=p.length;
      const col=layer?WX.top:WX.ground;
      pushPoly(p,colored(col.map(v=>Math.min(255,v*1.7)),layer?1.6:1.42,z,(layer?.30:.22)*(1-WX.dust*.6)),z+.5);
    }
  }
  // mgła przy ziemi
  if(WX.dust>.1){
    const gg=ctx.createLinearGradient(0,H*.5,0,H);
    gg.addColorStop(0,'rgba('+WX.hor.join(',')+',0)');
    gg.addColorStop(1,'rgba('+WX.hor.join(',')+','+(WX.dust*.55)+')');
    ctx.fillStyle=gg;ctx.fillRect(0,H*.5,W,H*.5);
  }
}

/* ------------------------- DEKALE (ślady) ------------------------------- */
const decals=[];
function addTrack(x,z,dir,wide){
  if(decals.length>420)decals.shift();
  decals.push({x,z,d:dir||0,w:wide||1,life:26});
}
function clearDecals(){decals.length=0}
function updateDecals(dt){
  for(let i=decals.length-1;i>=0;i--){decals[i].life-=dt;if(decals[i].life<=0)decals.splice(i,1)}
}
/* kratery po wybuchach */
const craters=[];
function addCrater(x,z,r,life){
  if(craters.length>90)craters.shift();
  craters.push({x,z,r:r||4,life:life||95,max:life||95});
}
function clearCraters(){craters.length=0}
function updateCraters(dt){
  for(let i=craters.length-1;i>=0;i--){craters[i].life-=dt;if(craters[i].life<=0)craters.splice(i,1)}
}
function drawCraters(){
  for(const c of craters){
    const pts=[],rim=[];
    for(let i=0;i<14;i++){
      const a=i*TAU/14;
      const x=c.x+Math.cos(a)*c.r,z=c.z+Math.sin(a)*c.r*.78;
      pts.push({x,y:groundH(x,z)+.14,z});
      const x2=c.x+Math.cos(a)*c.r*1.3,z2=c.z+Math.sin(a)*c.r*1.05;
      rim.push({x:x2,y:groundH(x2,z2)+.18,z:z2});
    }
    const a=clamp(c.life/Math.min(18,c.max),0,1);
    const rp=projectPoly(rim,4);
    if(rp){let z=0;for(const q of rp)z+=q.z;z/=rp.length;
      pushPoly(rp,'rgba(112,96,70,'+(.24*a)+')',z-.02)}
    const cp=projectPoly(pts,4);
    if(cp){let z=0;for(const q of cp)z+=q.z;z/=cp.length;
      pushPoly(cp,'rgba(34,27,20,'+(.52*a)+')',z-.01)}
  }
}
function drawDecals(){
  for(const d of decals){
    const dx=Math.sin(d.d),dz=Math.cos(d.d),nx=dz,nz=-dx;
    const L=d.w*.9,Wd=.28;
    const pts=[
      {x:d.x-nx*Wd-dx*L,y:groundH(d.x-nx*Wd-dx*L,d.z-nz*Wd-dz*L)+.12,z:d.z-nz*Wd-dz*L},
      {x:d.x+nx*Wd-dx*L,y:groundH(d.x+nx*Wd-dx*L,d.z+nz*Wd-dz*L)+.12,z:d.z+nz*Wd-dz*L},
      {x:d.x+nx*Wd+dx*L,y:groundH(d.x+nx*Wd+dx*L,d.z+nz*Wd+dz*L)+.12,z:d.z+nz*Wd+dz*L},
      {x:d.x-nx*Wd+dx*L,y:groundH(d.x-nx*Wd+dx*L,d.z-nz*Wd+dz*L)+.12,z:d.z-nz*Wd+dz*L}
    ];
    const p=projectPoly(pts,4);if(!p)continue;
    let z=0;for(const q of p)z+=q.z;z/=p.length;
    pushPoly(p,'rgba(52,42,30,'+(.18*clamp(d.life/12,0,1))+')',z-.05);
  }
}
function drawTerrain(){
  const cell=18,radius=310;
  const cx=Math.round(cam.p.x/cell),cz=Math.round(cam.p.z/cell),n=Math.ceil(radius/cell);
  for(let i=-n;i<=n;i++)for(let j=-n;j<=n;j++){
    const x0=(cx+i)*cell,z0=(cz+j)*cell,mx=x0+cell/2,mz=z0+cell/2;
    if(Math.hypot(mx-cam.p.x,mz-cam.p.z)>radius+cell)continue;
    const pts=[
      {x:x0,y:groundH(x0,z0),z:z0},{x:x0+cell,y:groundH(x0+cell,z0),z:z0},
      {x:x0+cell,y:groundH(x0+cell,z0+cell),z:z0+cell},{x:x0,y:groundH(x0,z0+cell),z:z0+cell}
    ];
    const sp=projectPoly(pts,4);if(!sp)continue;
    let z=0;for(const p of sp)z+=p.z;z/=sp.length;
    const c=terrainRGB(mx,mz);
    pushPoly(sp,colored(c,.98,z),z);
  }
  drawDecals();
  drawCraters();
}

/* ------------------------------ CIENIE ---------------------------------- */
function pushShadow(p,r,alpha){
  const pts=[];
  for(let i=0;i<10;i++){
    const a=i*TAU/10;
    const x=p.x+Math.cos(a)*r,z=p.z+Math.sin(a)*r*.72;
    pts.push({x,y:groundH(x,z)+.16,z});
  }
  const sp=projectPoly(pts,4);if(!sp)return;
  let z=0;for(const q of sp)z+=q.z;z/=sp.length;
  pushPoly(sp,'rgba(8,12,8,'+((alpha||.32)*WX.ambient)+')',z-.02);
}

/* ------------------------------ OSADZENIE ------------------------------- */
function pushBox(x,y,z,w,h,d,c){
  const x0=x-w/2,x1=x+w/2,y0=y-h/2,y1=y+h/2,z0=z-d/2,z1=z+d/2;
  const P=(a,b,c2,d2)=>{const sp=projectPoly([a,b,c2,d2],4);if(sp){let z=0;for(const p of sp)z+=p.z;z/=4;pushPoly(sp,colored(c,1,z),z)}};
  P({x:x0,y:y0,z:z0},{x:x1,y:y0,z:z0},{x:x1,y:y1,z:z0},{x:x0,y:y1,z:z0});
  P({x:x1,y:y0,z:z1},{x:x0,y:y0,z:z1},{x:x0,y:y1,z:z1},{x:x1,y:y1,z:z1});
  P({x:x0,y:y0,z:z1},{x:x0,y:y0,z:z0},{x:x0,y:y1,z:z0},{x:x0,y:y1,z:z1});
  P({x:x1,y:y0,z:z0},{x:x1,y:y0,z:z1},{x:x1,y:y1,z:z1},{x:x1,y:y1,z:z0});
  P({x:x0,y:y1,z:z0},{x:x1,y:y1,z:z0},{x:x1,y:y1,z:z1},{x:x0,y:y1,z:z1});
}
function pushCone(x,y,z,r,h,c){
  for(let i=0;i<6;i++){
    const a=i*TAU/6,b=(i+1)*TAU/6,top={x,y:y+h,z};
    const p1={x:x+Math.cos(a)*r,y,z:z+Math.sin(a)*r};
    const p2={x:x+Math.cos(b)*r,y,z:z+Math.sin(b)*r};
    const sp=projectPoly([p1,p2,top],4);if(!sp)continue;
    let zz=0;for(const p of sp)zz+=p.z;zz/=sp.length;
    pushPoly(sp,colored(c,.7+Math.abs(Math.cos(a+.6))*.4,zz),zz);
  }
}
function pushPrism(x,y,z,r,h,n,c){
  const a=[],b=[];
  for(let i=0;i<n;i++){
    const t=i*TAU/n;
    a.push({x:x+Math.cos(t)*r,y:y-h/2,z:z+Math.sin(t)*r});
    b.push({x:x+Math.cos(t)*r,y:y+h/2,z:z+Math.sin(t)*r});
  }
  for(let i=0;i<n;i++){
    const j=(i+1)%n;
    const sp=projectPoly([a[i],a[j],b[j],b[i]],4);if(!sp)continue;
    let zz=0;for(const p of sp)zz+=p.z;zz/=sp.length;
    pushPoly(sp,colored(c,.72+Math.abs(Math.cos(i*TAU/n+.5))*.35,zz),zz);
  }
  const tp=projectPoly(b,4);if(tp)pushPoly(tp,colored(c,1.08,20),19);
}
const propDamage={};
let propDestroyedCB=null;
function setPropDestroyedCB(fn){propDestroyedCB=fn}
function clearPropDamage(){for(const k in propDamage)delete propDamage[k]}
function propInfo(gx,gz){
  const step=42,h0=hash2(gx*31+7,gz*37+11);
  if(h0<.34)return null;
  const x=gx*step+(hash2(gx*13,gz*17)-.5)*step*.7;
  const z=gz*step+(hash2(gx*19,gz*23)-.5)*step*.7;
  const kind=h0<.6?'tree':h0<.78?'ruin':h0<.91?'rock':'barrel';
  return {gx,gz,h0,x,z,y:groundH(x,z),kind,key:gx+','+gz};
}
function damagePropsAt(p,radius){
  const step=42,n=Math.ceil(radius/step)+1;
  const cx=Math.round(p.x/step),cz=Math.round(p.z/step);
  for(let i=-n;i<=n;i++)for(let j=-n;j<=n;j++){
    const pr=propInfo(cx+i,cz+j);if(!pr)continue;
    const d=Math.hypot(pr.x-p.x,pr.z-p.z);if(d>radius)continue;
    const prev=propDamage[pr.key]||0;
    const amount=(1-d/radius)*(pr.kind==='barrel'?2.2:pr.kind==='tree'?1.5:1.05);
    propDamage[pr.key]=Math.min(1,prev+amount);
    if(prev<1&&propDamage[pr.key]>=1){
      if(pr.kind==='barrel'&&propDestroyedCB)propDestroyedCB(vec(pr.x,pr.y+1,pr.z));
      for(let k=0;k<8;k++)addParticle({p:vec(pr.x+rnd(-1,1),pr.y+rnd(.5,2),pr.z+rnd(-1,1)),
        v:vec(rnd(-1,1)*7,rnd(1,5)*6,rnd(-1,1)*7),life:rnd(.6,1.6),max:1.6,
        r:rnd(.4,1.1),c:pr.kind==='tree'?[96,76,50]:[124,118,104],type:'debris'});
    }
  }
}
function drawProps(t){
  const step=42,cx=Math.round(cam.p.x/step),cz=Math.round(cam.p.z/step),n=6;
  for(let i=-n;i<=n;i++)for(let j=-n;j<=n;j++){
    const pr=propInfo(cx+i,cz+j);if(!pr)continue;
    const {x,z,y,h0,kind,key}=pr,dmg=propDamage[key]||0;
    if(Math.hypot(x-cam.p.x,z-cam.p.z)>250||isRoad(x,z))continue;
    const char=dmg>.3?[Math.round(132*(1-dmg*.55)),Math.round(120*(1-dmg*.55)),Math.round(102*(1-dmg*.55))]:null;
    if(kind==='tree'){
      if(dmg>=1){
        pushShadow(vec(x,y,z),3,.2);
        pushBox(x,y+.35,z,3.4,.7,.8,char||[84,66,44]);
        addCrater(x,z,2,26);
      }else{
        const hh=4+hash2(pr.gx*5,pr.gz*9)*4;
        pushShadow(vec(x,y,z),2.4,.24);
        pushBox(x,y+hh*.28,z,.7,hh*.56,.7,[74,58,40]);
        for(let k=0;k<3;k++){
          const r=(2.5-k*.6)*(1+hash2(pr.gx*3+k,pr.gz*5)*.2)*(1-dmg*.3);
          pushCone(x+dmg*1.2,y+hh*(.55+k*.22),z,r,hh*.5,char||[44+k*6,80+k*9,44+k*5]);
        }
      }
    }else if(kind==='ruin'){
      const w=5+hash2(pr.gx*41,pr.gz*43)*5,d=5+hash2(pr.gx*47,pr.gz*53)*5,hh=4+hash2(pr.gx*59,pr.gz*61)*7;
      if(dmg>=1){
        pushShadow(vec(x,y,z),4,.22);
        for(let k=0;k<7;k++)pushPrism(x+(hash2(pr.gx+k,pr.gz*3)-.5)*w,y+.5,z+(hash2(pr.gx*5,pr.gz+k)-.5)*d,
          .9+hash2(k,pr.gx)*.8,1.1,6,[108,100,88]);
      }else{
        pushShadow(vec(x,y,z),Math.max(w,d)*.6,.26);
        pushBox(x,y+hh/2,z,w,hh,d,char||[132,120,102]);
        pushBox(x,y+hh+.5,z,w+1,1,d+1,char||[92,84,74]);
      }
    }else if(kind==='rock'){
      pushShadow(vec(x,y,z),3,.18);
      for(let k=0;k<3;k++){
        const r=1+hash2(pr.gx*67+k,pr.gz*71)*1.8;
        pushPrism(x+(hash2(pr.gx*73+k,pr.gz*79)-.5)*5,y+r*.4,z+(hash2(pr.gx*83,pr.gz*89+k)-.5)*5,r,r*1.2,6,char||[106,104,98]);
      }
    }else{
      if(dmg>=1){
        addCrater(x,z,2.4,30);
      }else{
        pushShadow(vec(x,y,z),2.2,.2);
        for(let k=0;k<3;k++)pushPrism(x+(k-1)*1.4,y+.7,z+(hash2(pr.gx*97+k,pr.gz*101)-.5)*2,.65,1.4,10,k%2?[92,98,88]:[124,88,52]);
      }
    }
  }
  // wraki
  for(let i=-n;i<=n;i++)for(let j=-n;j<=n;j++){
    const gx=cx+i,gz=cz+j;
    if(hash2(gx*113+5,gz*127+9)<.9)continue;
    const x=gx*step+step*.4,z=gz*step+step*.4,y=groundH(x,z);
    pushShadow(vec(x,y,z),3,.3);
    pushBox(x,y+.45,z,2.6,.9,4.6,[72,68,54]);
    pushBox(x,y+1.05,z-.3,1.5,.6,1.7,[58,56,46]);
    const s=project(vec(x,y+1.2,z));
    if(s)pushGlow(s,clamp(8/s.z*focal,2,22),'rgba(28,22,18,.55)',s.z,.6);
  }
}

/* ------------------------------ MODELE ---------------------------------- */
function pushModel(o,model,scale,teamTint,glow,spin){
  const sc=scale||1;
  for(const face of model){
    if(face.spin){
      // wirujące śmigło — rysujemy jako rozmyty dysk
      const c=toWorld(o,[face.at[0]*sc,face.at[1]*sc,face.at[2]*sc]);
      const s=project(c);
      if(s){
        const r=clamp(face.r*sc/s.z*focal,2,26);
        pushGlow(s,r,'rgba(214,226,238,.20)',s.z-.2,.55);
        const a=spin||0;
        for(let k=0;k<3;k++){
          const ang=a+k*TAU/3;
          const p1={x:c.x+Math.cos(ang)*face.r*sc,y:c.y+Math.sin(ang)*face.r*sc,z:c.z};
          const p2={x:c.x-Math.cos(ang)*face.r*sc,y:c.y-Math.sin(ang)*face.r*sc,z:c.z};
          pushLine(project(p1),project(p2),'rgba(226,234,244,.30)',clamp(1.6/s.z*focal,1,4),s.z-.3);
        }
      }
      continue;
    }
    const wp=face.pts.map(l=>toWorld(o,l.map(v=>v*sc)));
    const sp=projectPoly(wp,3);if(!sp)continue;
    const n=vnorm(vcross(vsub(wp[1],wp[0]),vsub(wp[2],wp[0])));
    const brightness=.42+.64*Math.abs(vdot(n,WX.sun));
    let z=0;for(const p of sp)z+=p.z;z/=sp.length;
    const col=teamTint?face.c.map((v,i)=>clamp(v*teamTint[i],0,255)):face.c;
    pushPoly(sp,colored(col,brightness,z),z);
  }
  if(glow){
    const ep=project(toWorld(o,[0,0,-5*sc]));
    if(ep){
      const r=clamp(2/ep.z*focal,3,44)*sc;
      pushGlow(ep,r,'rgba(255,166,60,.9)',ep.z-.1,.9);
      pushGlow(ep,r*.42,'rgba(255,246,210,.95)',ep.z-.2,.95);
    }
  }
}
function marker(p,color,z){
  const s=project(p);if(!s||s.z>420)return;
  const r=clamp(1.3/s.z*focal,3,15);
  pushRing(s.x,s.y,r,color,s.z-.5,2);
}

/* ------------------------------ CZĄSTKI --------------------------------- */
const particles=[];
function addParticle(q){if(particles.length<700)particles.push(q)}
function spawnExplosion(p,big,color){
  const col=color||[255,190,90];
  const n=big?34:16;
  for(let i=0;i<n;i++)addParticle({p:vec(p.x,p.y,p.z),v:vec(rnd(-1,1)*13,rnd(.15,1.5)*13,rnd(-1,1)*13),
    life:rnd(.5,big?1.7:1),max:big?1.7:1,r:big?rnd(2,6):rnd(1,3),c:col,type:i%4===0?'smoke':(i%3===0?'spark':'fire')});
  for(let i=0;i<(big?18:8);i++)addParticle({p:vec(p.x,p.y,p.z),v:vec(rnd(-1,1)*8,rnd(1,4)*8,rnd(-1,1)*8),
    life:rnd(.8,2.4),max:2.4,r:rnd(.5,1.4),c:[90,90,86],type:'smoke'});
  for(let i=0;i<(big?8:3);i++)addParticle({p:vec(p.x,p.y,p.z),v:vec(rnd(-1,1)*16,rnd(2,7)*9,rnd(-1,1)*16),
    life:rnd(.7,1.7),max:1.7,r:rnd(.3,.8),c:[150,132,104],type:'debris'});
  // fala uderzeniowa
  addParticle({p:vec(p.x,p.y,p.z),v:vec(0,0,0),life:.38,max:.38,r:big?10:5,c:[255,230,180],type:'shock'});
}
function spawnSmoke(p,amt){
  for(let i=0;i<(amt||1);i++)addParticle({p:vec(p.x+rnd(-.4,.4),p.y,p.z+rnd(-.4,.4)),
    v:vec(rnd(-.5,.5),rnd(1.2,3),rnd(-.5,.5)),life:rnd(1.4,3.2),max:3.2,
    r:rnd(1.2,2.8),c:[86,88,90],type:'smoke'});
}
function spawnDust(p,n){
  for(let i=0;i<(n||4);i++)addParticle({p:vec(p.x,p.y,p.z),v:vec(rnd(-.8,.8),rnd(.2,1.4),rnd(-.8,.8)),
    life:rnd(.6,1.3),max:1.3,r:rnd(1,2.6),c:[150,136,104],type:'smoke'});
}
function spawnSparks(p,n,col){
  for(let i=0;i<(n||6);i++)addParticle({p:vec(p.x,p.y,p.z),v:vec(rnd(-1,1)*9,rnd(0,1)*9,rnd(-1,1)*9),
    life:rnd(.15,.45),max:.45,r:rnd(.3,.8),c:col||[255,214,120],type:'spark'});
}
function spawnFire(p){
  addParticle({p:vec(p.x+rnd(-.4,.4),p.y+rnd(0,.5),p.z+rnd(-.4,.4)),
    v:vec(rnd(-.2,.2),rnd(1,2.4),rnd(-.2,.2)),life:rnd(.25,.6),max:.6,
    r:rnd(.8,1.8),c:[255,140,40],type:'fire'});
}
function updateParticles(dt){
  for(let i=particles.length-1;i>=0;i--){
    const q=particles[i];q.life-=dt;
    if(q.life<=0){particles.splice(i,1);continue}
    q.p=vadd(q.p,vmul(q.v,dt));
    if(q.type==='debris')q.v.y-=22*dt;
    else if(q.type==='smoke'){q.v.y*=.99;q.v.x*=.985;q.v.z*=.985}
    else{q.v.y*=.97;q.v.x*=.99;q.v.z*=.99}
    if(q.type==='shock')q.r+=dt*95;
    else if(q.type==='smoke')q.r+=dt*5;
    else q.r+=dt*1.2;
    if(q.p.y<groundH(q.p.x,q.p.z)+.2&&(q.type==='debris'||q.type==='spark'))q.life=0;
  }
}
function drawParticles(){
  for(const q of particles){
    const s=project(q.p);if(!s)continue;
    const r=clamp(q.r/s.z*focal,1,190),a=clamp(q.life/q.max,0,1);
    if(q.type==='shock'){
      pushRing(s.x,s.y,r,'rgba(255,232,180,'+(a*.5)+')',s.z-.4,clamp(14*a,1,9));continue;
    }
    if(q.type==='debris'){
      pushPoly([{x:s.x-r,y:s.y},{x:s.x+r,y:s.y},{x:s.x+r*.6,y:s.y-r*1.4},{x:s.x-r*.6,y:s.y-r*1.4}],
        'rgb('+q.c.join(',')+')',s.z-.3);continue;
    }
    const c=q.type==='smoke'?'rgba('+q.c.join(',')+','+(a*.34)+')'
      :q.type==='spark'?'rgba(255,238,170,'+a+')'
      :q.type==='fire'?'rgba(255,'+(110+q.c[1]*0+Math.round(a*120))+',40,'+a+')'
      :'rgba('+q.c.join(',')+','+a+')';
    pushGlow(s,r,c,s.z-.3,1);
  }
}
function clearParticles(){particles.length=0}

/* ------------------------- EFEKTY EKRANOWE ------------------------------ */
let speedLineT=0;
function speedLines(intensity,t){
  if(intensity<=0)return;
  ctx.save();ctx.globalAlpha=clamp(intensity*.5,0,.45);
  ctx.strokeStyle='rgba(232,242,255,.7)';ctx.lineWidth=1.2;
  for(let i=0;i<22;i++){
    const a=hash2(i*7,Math.floor(t*6+i))*TAU;
    const r0=H*(.28+hash2(i*11,3)*.3),r1=r0+H*(.12+intensity*.16);
    const cx=W/2,cy=H/2;
    ctx.beginPath();ctx.moveTo(cx+Math.cos(a)*r0,cy+Math.sin(a)*r0);
    ctx.lineTo(cx+Math.cos(a)*r1,cy+Math.sin(a)*r1);ctx.stroke();
  }
  ctx.restore();
}
function drawCockpit(e,t){
  const cx=W/2,cy=H*.72;
  ctx.save();
  // ramka owiewki
  ctx.strokeStyle='rgba(16,22,20,.92)';ctx.lineWidth=14;
  ctx.beginPath();ctx.moveTo(0,cy+120);ctx.lineTo(W*.24,cy-40);ctx.lineTo(W*.32,H);ctx.stroke();
  ctx.beginPath();ctx.moveTo(W,cy+120);ctx.lineTo(W*.76,cy-40);ctx.lineTo(W*.68,H);ctx.stroke();
  ctx.fillStyle='rgba(14,20,18,.9)';
  ctx.beginPath();ctx.moveTo(cx-90,H);ctx.lineTo(cx-70,cy+40);ctx.lineTo(cx+70,cy+40);ctx.lineTo(cx+90,H);ctx.fill();
  // prędkościomierz
  const dial=(x,y,r,val,label,max)=>{
    ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fillStyle='rgba(8,14,12,.86)';ctx.fill();
    ctx.strokeStyle='rgba(176,196,170,.65)';ctx.lineWidth=2;ctx.stroke();
    for(let i=0;i<=8;i++){
      const a=Math.PI*.75+i*Math.PI*1.5/8;
      ctx.beginPath();ctx.moveTo(x+Math.cos(a)*r*.72,y+Math.sin(a)*r*.72);
      ctx.lineTo(x+Math.cos(a)*r*.92,y+Math.sin(a)*r*.92);ctx.stroke();
    }
    const a=Math.PI*.75+clamp(val/max,0,1)*Math.PI*1.5;
    ctx.strokeStyle='#f2d275';ctx.lineWidth=3;
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+Math.cos(a)*r*.8,y+Math.sin(a)*r*.8);ctx.stroke();
    ctx.fillStyle='#cbd8c0';ctx.font='900 10px Impact';ctx.textAlign='center';
    ctx.fillText(label,x,y+r+14);ctx.textAlign='left';
  };
  dial(W*.5-104,H-64,40,e.speed*3.2,'KM/H',160);
  dial(W*.5+104,H-64,40,Math.max(0,e.p.y-groundH(e.p.x,e.p.z)),'ALT',220);
  // sztuczny horyzont
  const hs=H-60,hw=110;
  ctx.save();ctx.beginPath();ctx.rect(cx-hw,hs-26,hw*2,52);ctx.clip();
  const roll=e.roll||0,pitch=e.pitch||0;
  ctx.translate(cx,hs);ctx.rotate(roll);ctx.translate(0,pitch*110);
  ctx.fillStyle='rgba(56,112,158,.9)';ctx.fillRect(-hw,-160,hw*2,160);
  ctx.fillStyle='rgba(112,86,54,.95)';ctx.fillRect(-hw,0,hw*2,160);
  ctx.strokeStyle='rgba(240,238,210,.9)';ctx.lineWidth=2;
  ctx.beginPath();ctx.moveTo(-hw,0);ctx.lineTo(hw,0);ctx.stroke();ctx.restore();
  ctx.strokeStyle='rgba(220,232,204,.7)';ctx.lineWidth=2;
  ctx.strokeRect(cx-hw,hs-26,hw*2,52);
  ctx.fillStyle='#f2d275';ctx.fillRect(cx-14,hs-2,28,4);
  ctx.restore();
}
function screenDamage(intensity,cracks){
  if(intensity>.02){ctx.fillStyle='rgba(150,26,16,'+(intensity*.18)+')';ctx.fillRect(0,0,W,H)}
  if(cracks&&cracks>.2){
    ctx.save();ctx.strokeStyle='rgba(220,228,236,'+(cracks*.45)+')';ctx.lineWidth=1.4;
    for(let i=0;i<9;i++){
      const a=i*TAU/9+.3,ox=W/2,oy=H/2;
      ctx.beginPath();ctx.moveTo(ox,oy);
      let x=ox,y=oy;
      for(let k=0;k<4;k++){
        x+=Math.cos(a+rnd(-.4,.4))*W*.09;y+=Math.sin(a+rnd(-.4,.4))*H*.11;
        ctx.lineTo(x,y);
      }
      ctx.stroke();
    }
    ctx.restore();
  }
}
