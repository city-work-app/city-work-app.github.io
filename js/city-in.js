'use strict';
/* =========================================================
   city-in.js — v140 (12 déc. 2026) : les INTÉRIEURS de la balade de « Ma ville ».
   Chargé à la demande par city-game.js (walkEnter → inOpen). Une pièce = une petite scène 3D à part, en mètres (U = taille d'un
   mètre dans la ville) ; la ville continue de vivre mais n'est plus dessinée pendant ce temps.
   CityIn.open(X, sorte, options) → objet {step, render, act, near, click, key, close}. X = ce que le jeu prête (voir inCtx).
   Pièces : cine, salle, quai, rame, cafe, fleur, libr, pharma, biblio, classe, soin, gym, piscine, musee, mairie, maison, bureau, hall.
   ========================================================= */
window.CityIn=(()=>{
const U=1/12,TAU=Math.PI*2,rnd=a=>a[(Math.random()*a.length)|0],clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t;
let T,X,R=null,D_=null;
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const angL=(a,b,t)=>{const d=((b-a+Math.PI)%TAU+TAU)%TAU-Math.PI;return a+d*t;};

/* ───────── Fabrique ───────── */
function cv(w,h,fn){const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h,c);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;t._c=c;return t;}
function mat(c,o){o=o||{};const k=c+(o.lit?'L':'')+(o.op||'');return R.mats[k]||(R.mats[k]=o.lit?new T.MeshBasicMaterial({color:c}):new T.MeshLambertMaterial({color:c,transparent:!!o.op,opacity:o.op||1}));}
/* tout ce qui touche un mur appartient à ce mur : on le cache quand la caméra passe derrière */
function add(m,x,y,z){m.position.set(x,y,z);const e=.62,s=z<e?'n':z>R.d-e?'s':x<e?'w':x>R.w-e?'e':'c';R.side[s].add(m);return m;}
function box(x,y,z,w,h,d,c,o){const m=new T.Mesh(R.gb,mat(c,o));m.scale.set(w,h,d);add(m,x,y+h/2,z);if(o&&o.ry)m.rotation.y=o.ry;if(!o||o.solid!==false){if(y<1&&h+y>.3)R.sol.push([x-w/2,z-d/2,x+w/2,z+d/2]);}return m;}
const deco=(x,y,z,w,h,d,c,o)=>box(x,y,z,w,h,d,c,Object.assign({solid:false},o));
function cyl(x,y,z,r,h,c,o){const m=new T.Mesh(R.gc,mat(c,o));m.scale.set(r,h,(o&&o.rz)||r);add(m,x,y+h/2,z);if(o&&o.solid)R.sol.push([x-r,z-r,x+r,z+r]);return m;}
function sph(x,y,z,r,c,o){const m=new T.Mesh(R.gs,mat(c,o));m.scale.setScalar(r);return add(m,x,y,z);}
function pic(x,y,z,w,h,tex,ry,o){const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex,transparent:!!(o&&o.tr)}));m.rotation.y=ry||0;add(m,x,y,z);R.disp.push(m.geometry,m.material,tex);return m;}
function glyph(c,n,x,y,s,col){c.font=`${s}px "Material Symbols Outlined"`;c.textAlign='center';c.textBaseline='middle';c.fillStyle=col;c.fillText(n,x,y);}
function wrap(c,t,x,y,w,lh,max){const W=String(t).split(' ');let l='',n=0;for(const k of W){if(c.measureText(l+k).width>w&&l){c.fillText(l.trim(),x,y+n*lh);l='';if(++n>=(max||9))return n;}l+=k+' ';}c.fillText(l.trim(),x,y+n*lh);return n+1;}
function floorTex(k,a,b){return cv(256,256,(c,w)=>{c.fillStyle=a;c.fillRect(0,0,w,w);c.strokeStyle=b;c.lineWidth=3;
  if(k==='bois'){for(let i=0;i<4;i++){c.strokeRect(-4,i*64,w+8,64);for(let j=0;j<2;j++){const u=(j*128+i*50)%256;c.beginPath();c.moveTo(u,i*64);c.lineTo(u,i*64+64);c.stroke();}}}
  else if(k==='damier'){c.fillStyle=b;c.fillRect(0,0,128,128);c.fillRect(128,128,128,128);}
  else if(k==='moquette'){c.fillStyle=b;for(let i=0;i<4;i++)for(let j=0;j<4;j++){c.beginPath();c.arc(i*64+(j&1?32:0)+16,j*64+32,9,0,TAU);c.fill();}}
  else{c.strokeRect(1,1,126,126);c.strokeRect(129,1,126,126);c.strokeRect(1,129,126,126);c.strokeRect(129,129,126,126);}});}
function room(o){
  const sc=new T.Scene();sc.background=new T.Color(o.bg||'#20262c');
  R={o,w:o.w,d:o.d,h:o.h||3.4,sc,g:new T.Group(),side:{},mats:{},disp:[],sol:[],acts:[],npc:[],tick:[],x:o.x!=null?o.x:o.w/2,z:o.z!=null?o.z:o.d-1.1,y:0,a:o.a!=null?o.a:Math.PI,ph:0,v:0,t:0,
    gb:new T.BoxGeometry(1,1,1),gc:new T.CylinderGeometry(1,1,1,18),gs:new T.SphereGeometry(1,14,10),near:null,go:null,hold:null,sit:null,camF:null,title:o.t,ic:o.ic};
  R.g.scale.setScalar(U);sc.add(R.g);for(const k of'nswec'){R.side[k]=new T.Group();R.g.add(R.side[k]);}
  const li=o.li==null?1:o.li;R.hemi=new T.HemisphereLight('#ffffff','#c9bda9',2.55*li);sc.add(R.hemi);const s=new T.DirectionalLight('#fff3dc',1.5*li);s.position.set(.6,2,1);sc.add(s);R.sun=s;
  const ft=floorTex(o.fk||'carre',o.f1||'#d9d3c7',o.f2||'#c6beb0');ft.wrapS=ft.wrapT=T.RepeatWrapping;const z0=o.fz||0;ft.repeat.set(o.w/2,(o.d-z0)/2);
  const fl=new T.Mesh(new T.PlaneGeometry(o.w,o.d-z0),new T.MeshLambertMaterial({map:ft}));fl.rotation.x=-Math.PI/2;fl.position.set(o.w/2,0,(o.d+z0)/2);R.g.add(fl);R.disp.push(fl.geometry,fl.material,ft);
  const wall=(w,x,z,ry,k,c)=>{if(o.no&&o.no.includes(k))return;const m=new T.Mesh(new T.PlaneGeometry(w,R.h),mat(c||o.wall||'#efe9dd'));m.rotation.y=ry;m.position.set(x,R.h/2,z);R.g.add(m);R.disp.push(m.geometry);
    if(o.band!==false){const b=new T.Mesh(new T.PlaneGeometry(w,.14),mat(o.band||'#8d7f6b'));b.rotation.y=ry;b.position.set(x+Math.sin(ry)*.012,.07,z+Math.cos(ry)*.012);R.g.add(b);R.disp.push(b.geometry);}};
  wall(o.w,o.w/2,0,0,'n');wall(o.w,o.w/2,o.d,Math.PI,'s');wall(o.d,0,o.d/2,Math.PI/2,'w');wall(o.d,o.w,o.d/2,-Math.PI/2,'e');
  const ce=new T.Mesh(new T.PlaneGeometry(o.w,o.d),mat(o.ceil||'#f7f4ee'));ce.rotation.x=Math.PI/2;ce.position.set(o.w/2,R.h,o.d/2);R.g.add(ce);R.disp.push(ce.geometry);
  if(o.door!==false){const dx=o.dx||o.w/2;for(const s of[-.85,.85])deco(dx+s,0,o.d-.04,.12,2.4,.1,'#6b4f3a');deco(dx,2.4,o.d-.04,1.82,.12,.1,'#6b4f3a');deco(dx,0,o.d-.02,1.6,2.4,.03,o.out||'#bfe3f5',{lit:true});act({x:dx,z:o.d-.5,r:.85,l:o.dl||'Sortir',ic:'logout',fn:o.exit||(()=>close()),door:true,y:2.75});}
  /* ombre ronde sous les personnages */
  R.sh=new T.InstancedMesh(new T.CircleGeometry(.3,16),new T.MeshBasicMaterial({color:'#000',transparent:true,opacity:.2,depthWrite:false}),60);R.sh.frustumCulled=false;R.sh.count=0;R.g.add(R.sh);R.disp.push(R.sh.geometry,R.sh.material);
  R.hum=X.hum(sc);R.pl=new T.Group();sc.add(R.pl);R.pl.add(X.char());
  return R;}
function act(a){a.r=a.r||1.25;R.acts.push(a);
  if(!a.quiet){const t=cv(96,96,c=>{c.fillStyle=a.door?'#14232b':'#0e8c87';c.beginPath();c.arc(48,48,44,0,TAU);c.fill();c.lineWidth=5;c.strokeStyle='#fff';c.stroke();glyph(c,a.ic||'touch_app',48,50,52,'#fff');});
    const s=new T.Sprite(new T.SpriteMaterial({map:t,depthTest:false,transparent:true}));s.scale.setScalar(.42);s.position.set(a.x,a.y||2.05,a.z);s.renderOrder=9;R.g.add(s);a.sp=s;R.disp.push(s.material,t);
    const g=new T.Mesh(R.gr||(R.gr=new T.RingGeometry(.34,.42,28)),R.mr||(R.mr=new T.MeshBasicMaterial({color:'#12b5ad',transparent:true,opacity:.7,depthWrite:false})));g.rotation.x=-Math.PI/2;g.position.set(a.x,.02,a.z);R.g.add(g);a.ring=g;}
  return a;}
function rmAct(a){const i=R.acts.indexOf(a);if(i<0)return;R.acts.splice(i,1);for(const k of['sp','ring'])if(a[k])R.g.remove(a[k]);}
/* habitant : o.v silhouette, o.pose (0 debout, 2 assis, 4 bras levés), o.pts ronde, o.say phrases, o.act action propre */
function npc(x,z,a,o){o=o||{};const n={x,z,a,a0:a,y:o.y||0,L:X.look((Math.random()*1e9)|0,{v:o.v!=null?o.v:rnd([0,1,2,3,5,6,10,11]),kid:!!o.kid}),pose:o.pose||0,lie:o.lie,ph:Math.random()*6,pts:o.pts,k:0,w:Math.random()*3,rx:x,rz:z};R.npc.push(n);
  if(!o.pts&&o.solid!==false)R.sol.push([x-.24,z-.24,x+.24,z+.24]);
  if(o.say||o.act)n.ac=act(Object.assign({x:x+Math.sin(a)*(o.f||.75),z:z+Math.cos(a)*(o.f||.75),r:1.1,y:(o.y||0)+(o.pose===2?1.75:2.15),l:o.l||'Discuter',ic:o.ic||'chat',n,fn:o.act||(()=>talk(n,o.say))}));return n;}
function talk(n,L){n.hold=R.t+4;face(n.rx,n.rz);n.look=1;say(typeof L==='function'?L():rnd(L),n);X.snd('ding');}
function face(x,z){R.fa=Math.atan2(x-R.x,z-R.z);R.faT=R.t+1.2;}
function say(t,n){let b=R.bub;if(!b){b=R.bub=document.createElement('div');b.className='cty-wbub';b.setAttribute('translate','no');X.root.appendChild(b);}b.textContent=t;b.classList.toggle('me',!n);b.classList.remove('in');void b.offsetWidth;b.classList.add('in');R.bubN=n||null;R.bubT=R.t+Math.max(3.2,t.length*.065);}

/* ───────── Fenêtre de choix ───────── */
function dlg(o){undlg();const d=document.createElement('div');d.className='cty-ind'+(o.wide?' wide':'');d.setAttribute('role','dialog');d.setAttribute('aria-label',o.t||'');
  d.innerHTML=`<div class="cty-ind-h"><span class="ms">${o.ic||'info'}</span><div><b>${o.t}</b>${o.sub?`<small>${o.sub}</small>`:''}</div>${o.shut===false?'':'<button class="cty-ind-x" data-x="1" aria-label="Fermer"><span class="ms">close</span></button>'}</div>${o.h?`<div class="cty-ind-b">${o.h}</div>`:''}<div class="cty-ind-f ${o.col?'col':''}">${(o.b||[]).map((b,i)=>`<button data-i="${i}" class="${b.g?'ghost':''}${b.card?' card':''}"${b.dis?' disabled':''}>${b.ic?`<span class="ms">${b.ic}</span>`:''}<span${b.no?' translate="no"':''}>${b.l}${b.s?`<small>${b.s}</small>`:''}</span></button>`).join('')}</div>`;
  d.onclick=e=>{const x=e.target.closest('[data-x],[data-i]');if(!x||x.disabled)return;e.stopPropagation();if(x.dataset.x){undlg();if(o.close)o.close();return;}const b=o.b[+x.dataset.i];if(!b.keep)undlg();if(b.fn)b.fn(x,d);};
  for(const k of['pointerdown','wheel'])d.addEventListener(k,e=>e.stopPropagation());
  X.root.appendChild(d);D_={el:d,o};const f=d.querySelector('.cty-ind-f button:not(.ghost)');if(f)setTimeout(()=>{try{f.focus({preventScroll:true});}catch(e){}},30);return d;}
function undlg(){if(D_){D_.el.remove();D_=null;}}
/* question : on recommence jusqu'à la bonne réponse */
function ask(o,q,cb){const ord=q.a.map((_,i)=>i).sort(()=>Math.random()-.5);let miss=0;
  const d=dlg({ic:o.ic||'quiz',t:o.t,sub:o.sub,wide:true,col:true,close:()=>cb&&cb(false),h:`<p class="q"${q.no?' translate="no"':''}>${esc(q.q)}</p>`,b:ord.map(i=>({l:esc(q.a[i]),no:q.no,keep:true,fn:btn=>{
    if(i!==(q.c|0)){miss++;btn.classList.add('ko');btn.disabled=true;X.snd('err');let m=d.querySelector('.cty-ind-m');if(!m){m=document.createElement('p');m.className='cty-ind-m';d.querySelector('.cty-ind-b').appendChild(m);}m.textContent='Pas tout à fait. Essaie encore, il reste '+(q.a.length-miss)+' réponses.';return;}
    btn.classList.add('ok');X.snd('coin');const g=X.gain(miss?40:120,miss?1:4);
    dlg({ic:'check_circle',t:miss?'C’est ça !':'Bravo, du premier coup !',sub:g,h:`<p${q.no?' translate="no"':''}><b>${esc(q.a[q.c|0])}</b></p>${q.ex?`<p${q.no?' translate="no"':''}>${esc(q.ex)}</p>`:''}`,b:[{l:'Continuer',ic:'arrow_forward',fn:()=>cb&&cb(true,miss)}],close:()=>cb&&cb(true,miss)});}}))});}
const films=()=>window.CityFilms?window.CityFilms.get(X.P):[];
const week=()=>Math.floor((Date.now()/864e5+3)/7);
function weekFilms(){const L=films(),w=week(),o=[];for(let k=0;k<Math.min(3,L.length);k++)o.push(L[(w*3+k)%L.length]);const m=myFilm();if(m)o.push(m);return o;}
/* le film « maison » : fabriqué avec les QCM de l'utilisateur */
function myFilm(){const Q=X.myQ(4);if(Q.length<4)return null;const l=Q[3];return{id:'moi'+week(),t:'Mes révisions, le film',ic:'movie',mine:true,s:Q.slice(0,4).map(q=>({p:'',x:q.q+' → '+q.a[q.c]})),q:l.q,a:l.a,c:l.c,ex:l.ex,no:true};}
function aCase(){const L=X.cases();const c=L.length?rnd(L):null;return c?{q:(c.p?'Voici le cas : '+(X.PN.pat||'patient')+' qui '+c.p+' ':'')+c.q,a:c.a,c:0,ex:c.ex}:null;}
function aQ(){const L=films();if(Math.random()<.5&&L.length){const f=rnd(L);return{q:f.q,a:f.a,c:0,ex:f.ex};}return aCase()||{q:L[0].q,a:L[0].a,c:0,ex:L[0].ex};}

/* ───────── Entrer, changer de pièce, sortir ───────── */
function fade(fn){const f=document.createElement('div');f.className='cty-infade';X.root.appendChild(f);void f.offsetWidth;f.classList.add('on');setTimeout(()=>{try{fn();}finally{f.classList.remove('on');setTimeout(()=>f.remove(),420);}},300);}
function wipe(){undlg();if(!R)return;if(R.bub)R.bub.remove();if(R.cap)R.cap.remove();if(R.bar)R.bar.remove();if(R.off)for(const f of R.off)f();X.humEnd(R.hum);R.disp.forEach(d=>d.dispose&&d.dispose());Object.values(R.mats).forEach(m=>m.dispose());for(const k of['gb','gc','gs','gr','mr'])if(R[k])R[k].dispose();R=null;}
function go(k,o){fade(()=>{wipe();ROOMS[k](o||{});X.title(R.title,R.ic);R.kind=k;X.ready();});}
function close(to){if(R&&R.bye)return;if(R)R.bye=1;fade(()=>{wipe();X.leave(to);});}
function hold(o){R.hold=Object.assign({t0:R.t},o);let b=R.bar;if(!b){b=R.bar=document.createElement('div');b.className='cty-inbar';X.root.appendChild(b);}b.innerHTML=`<span class="ms">${o.ic||'timer'}</span><span>${o.l||''}</span><i><u></u></i>`;b.style.display='flex';}
function cap(t){let c=R.cap;if(!t){if(c){c.remove();R.cap=null;}return;}if(!c){c=R.cap=document.createElement('div');c.className='cty-incap';X.root.appendChild(c);}c.innerHTML=t;}

/* ───────── Image par image ───────── */
function step(dt,I){
  if(!R)return;R.t+=dt;const busy=!!D_||!!R.hold||!!R.sit||R.bye;let f=I.f,r=I.r;
  if((Math.abs(f)+Math.abs(r))>.15){R.go=null;if(R.sit&&!R.sit.lock&&R.t-R.sit.t>.6&&!D_)stand();}
  let mx=-Math.sin(I.yaw)*f+Math.cos(I.yaw)*r,mz=-Math.cos(I.yaw)*f-Math.sin(I.yaw)*r,sp=I.run?4.8:2.7;
  if(R.go&&!busy){const g=R.go,dx=g.x-R.x,dz=g.z-R.z,l=Math.hypot(dx,dz);if(l<(g.a?.35:.15)||R.t>g.t){const a=g.a;R.go=null;if(a&&Math.hypot(a.x-R.x,a.z-R.z)<a.r+.9){R.near=a;doAct();}}else{mx=dx/l;mz=dz/l;}}
  let mv=Math.min(1,Math.hypot(mx,mz));if(busy)mv=0;R.v=lerp(R.v,mv*sp,Math.min(1,dt*10));
  if(mv>.05){R.dir=Math.atan2(mx,mz);}else if(R.t<(R.faT||0))R.dir=R.fa;
  if(R.dir!=null&&!R.sit)R.a=angL(R.a,R.dir,Math.min(1,dt*10));
  if(mv>.05){R.x+=mx/Math.hypot(mx,mz)*R.v*dt;R.z+=mz/Math.hypot(mx,mz)*R.v*dt;const q=.3;
    for(let k=0;k<2;k++)for(const b of R.sol){const nx=clamp(R.x,b[0],b[2]),nz=clamp(R.z,b[1],b[3]),dx=R.x-nx,dz=R.z-nz,d=Math.hypot(dx,dz);if(d>=q)continue;if(d>1e-4){R.x=nx+dx/d*q;R.z=nz+dz/d*q;}else{const e=[R.x-b[0],b[2]-R.x,R.z-b[1],b[3]-R.z],m=Math.min(...e),i=e.indexOf(m);if(i===0)R.x=b[0]-q;else if(i===1)R.x=b[2]+q;else if(i===2)R.z=b[1]-q;else R.z=b[3]+q;}}
    R.x=clamp(R.x,.32,R.w-.32);R.z=clamp(R.z,(R.o.fz||0)+.32,R.d-.32);const p0=Math.floor(R.ph/Math.PI);R.ph+=R.v*dt*4.2;if(Math.floor(R.ph/Math.PI)!==p0)X.foot();}
  let hy=0,hr=0,hz=0;
  if(R.hold){const h=R.hold,u=(R.t-h.t0)/h.t;if(h.step)h.step(clamp(u,0,1),dt);if(h.k==='run'){R.ph+=dt*13;hy=Math.abs(Math.sin(R.ph))*.08;hz=Math.sin(R.ph)*.08;}else if(h.k==='lift')hy=(.5-.5*Math.cos(R.t*3.2))*.12;else if(h.k==='squat')hy=-(.5-.5*Math.cos(R.t*2.4))*.3;else if(h.k==='bend')hr=Math.sin(clamp(u,0,1)*Math.PI)*.6;
    const i=R.bar&&R.bar.querySelector('u');if(i)i.style.width=(clamp(u,0,1)*100).toFixed(1)+'%';if(u>=1){R.hold=null;R.bar.style.display='none';if(h.then)h.then();}}
  for(const f of R.tick.slice())if(R)f(dt);if(!R)return;
  const wa=Math.min(1,R.v/2.6),S_=R.sit,P=R.pl;P.position.set((S_?S_.x:R.x)*U,((S_?S_.y:R.y)+hy+Math.abs(Math.sin(R.ph))*.07*wa)*U,(S_?S_.z:R.z)*U);if(S_)R.a=angL(R.a,S_.a,Math.min(1,dt*8));P.rotation.set(hr,R.a,Math.sin(R.ph)*.08*wa+hz,'YXZ');
  /* habitants */
  const H=R.hum;X.humBegin(H);const m=R._m||(R._m=new T.Matrix4());let ns=0;const shd=(x,y,z)=>{m.makeRotationX(-Math.PI/2);m.setPosition(x,y+.015,z);if(ns<60)R.sh.setMatrixAt(ns++,m);};if(!S_)shd(R.x,R.y>-.1?0:-9,R.z);
  for(const n of R.npc){let am=n.pose;if(n.pts&&!(n.hold>R.t)){if(n.w>0)n.w-=dt;else{const q=n.pts[n.k],dx=q[0]-n.rx,dz=q[1]-n.rz,l=Math.hypot(dx,dz),s=dt*1.1;if(l<=s){n.k=(n.k+1)%n.pts.length;n.w=q[2]||0;}else{n.rx+=dx/l*s;n.rz+=dz/l*s;n.a=angL(n.a,Math.atan2(dx,dz),Math.min(1,dt*7));n.ph+=s*5.6;am=.55;}}if(n.ac){n.ac.x=n.rx+Math.sin(n.a)*.7;n.ac.z=n.rz+Math.cos(n.a)*.7;n.ac.sp.position.set(n.rx,n.ac.y,n.rz);n.ac.ring.position.set(n.ac.x,.02,n.ac.z);}}
    else if(n.look&&n.pose!==2&&!n.lie)n.a=angL(n.a,n.hold>R.t?Math.atan2(R.x-n.rx,R.z-n.rz):n.a0,Math.min(1,dt*6));
    X.humPut(H,n.L,n.rx*U,(n.y+(n.pose===2?-.58:0)+(n.lie?.12:0))*U,n.rz*U,n.a,n.sc||.8,n.ph+(n.pose===4?R.t*6:0),n.hold>R.t&&am===0?4:am,n.lie);if(n.pose!==2&&!n.lie)shd(n.rx,n.y,n.rz);}
  X.humDone(H);R.sh.count=ns;R.sh.instanceMatrix.needsUpdate=true;
  /* à portée de main */
  let b=null,bd=1e9;if(!busy)for(const a of R.acts){const d=Math.hypot(a.x-R.x,a.z-R.z)*(a.door?1.25:1);if(d<a.r&&d<bd){bd=d;b=a;}}R.near=R.sit&&R.sit.act&&!D_?R.sit.act:b;
  for(const a of R.acts){if(!a.sp)continue;const on=a===b;a.sp.scale.setScalar(on?.56:.42);a.sp.position.y=(a.y||2.05)+Math.sin(R.t*2.4+a.x)*.04;a.ring.visible=!R.hold&&!(R.sit&&R.sit.lock);const C=X.cam.position;a.sp.visible=a.ring.visible&&Math.hypot(C.x/U-a.x,C.z/U-a.z)>2.6&&!(a.door&&Math.hypot(a.x-R.x,a.z-R.z)<2.2);}
  camera(dt,I);bubble();}
function camera(dt,I){const C=X.cam,S_=R.sit;let tx=S_?S_.x:R.x,tz=S_?S_.z:R.z,ty=(S_?S_.y:R.y)+1.15;
  if(R.camF){const q=R.camF(dt);if(q){C.position.lerp(new T.Vector3(q[0]*U,q[1]*U,q[2]*U),dt?Math.min(1,dt*3):1);R.lk=R.lk||new T.Vector3(q[3]*U,q[4]*U,q[5]*U);R.lk.lerp(new T.Vector3(q[3]*U,q[4]*U,q[5]*U),dt?Math.min(1,dt*4):1);C.lookAt(R.lk);C.updateMatrixWorld();R.pl.visible=q[6]!==0;sides(C);return;}}
  R.lk=null;const fp=I.cd<.2,d=fp?0:clamp(I.cd*7,1.5,R.o.far||8),cp=Math.cos(I.pit),sp=Math.sin(I.pit),sx=cp*Math.sin(I.yaw),sz=cp*Math.cos(I.yaw);
  if(fp){C.position.set((tx+Math.sin(R.a)*.2)*U,(ty+.05)*U,(tz+Math.cos(R.a)*.2)*U);C.lookAt(C.position.x-sx,C.position.y-sp,C.position.z-sz);}
  else{C.position.set((tx+sx*d)*U,Math.max(.25,ty+.2+sp*d)*U,(tz+sz*d)*U);C.lookAt(tx*U,(ty+.15)*U,tz*U);}
  C.updateMatrixWorld();R.pl.visible=!fp;sides(C);}
function sides(C){const x=C.position.x/U,z=C.position.z/U;R.side.n.visible=z>0;R.side.s.visible=z<R.d;R.side.w.visible=x>0;R.side.e.visible=x<R.w;}
const _v=()=>R._v||(R._v=new T.Vector3());
function scr(x,y,z){const v=_v().set(x*U,y*U,z*U).project(X.cam),r=X.ren.domElement.getBoundingClientRect(),p=X.root.getBoundingClientRect();return[(v.x*.5+.5)*r.width+r.left-p.left,(-v.y*.5+.5)*r.height+r.top-p.top,v.z<1,p];}
function bubble(){const b=R.bub;if(!b)return;if(R.t>R.bubT){b.classList.remove('in');return;}const n=R.bubN,q=n?scr(n.rx,n.y+(n.pose===2?1.2:2),n.rz):scr(R.sit?R.sit.x:R.x,1.75+(R.sit?R.sit.y:0),R.sit?R.sit.z:R.z);b.style.visibility=q[2]?'visible':'hidden';b.style.left=clamp(q[0],100,q[3].width-100)+'px';b.style.top=clamp(q[1],70,q[3].height-140)+'px';}
function render(){if(R)X.ren.render(R.sc,X.cam);}
function doAct(){if(!R||D_||R.hold||R.bye)return;const a=R.near;if(!a)return;if(!a.door&&!a.stay)face(a.n?a.n.rx:a.lx!=null?a.lx:a.x,a.n?a.n.rz:a.lz!=null?a.lz:a.z);a.fn(a);}
/* clic : sur une pastille (ou une personne) → on y va et on le fait ; sur le sol → on y marche */
function click(cx,cy){if(!R||D_||R.hold||R.bye)return;const r=X.root.getBoundingClientRect(),x=cx-r.left,y=cy-r.top;if(R.sit){if(R.near)doAct();return;}let b=null,bd=64;
  for(const a of R.acts)for(const h of[a.y||2.05,1.1,.1]){const q=scr(a.n?a.n.rx:a.x,h,a.n?a.n.rz:a.z);if(!q[2])continue;const d=Math.hypot(q[0]-x,q[1]-y);if(d<bd){bd=d;b=a;}}
  if(b){if(Math.hypot(b.x-R.x,b.z-R.z)<b.r){R.near=b;doAct();}else R.go={x:b.x,z:b.z,a:b,t:R.t+7};return;}
  const e=X.ren.domElement.getBoundingClientRect(),ray=new T.Raycaster();ray.setFromCamera(new T.Vector2((cx-e.left)/e.width*2-1,-(cy-e.top)/e.height*2+1),X.cam);const o=ray.ray.origin,d=ray.ray.direction;if(d.y<-.01){const k=-o.y/d.y;R.go={x:clamp((o.x+d.x*k)/U,.4,R.w-.4),z:clamp((o.z+d.z*k)/U,(R.o.fz||0)+.4,R.d-.4),t:R.t+6};}}
function key(k){if(D_){if(k==='Escape'){if(D_.o.shut!==false){const c=D_.o.close;undlg();if(c)c();}return true;}if(/^[1-9]$/.test(k)){const b=D_.el.querySelectorAll('.cty-ind-f button')[+k-1];if(b)b.click();return true;}if(k==='Enter'){const b=D_.el.contains(document.activeElement)&&document.activeElement.matches('button')?document.activeElement:D_.el.querySelector('.cty-ind-f button:not(.ghost):not(:disabled)');if(b)b.click();return true;}return true;}
  if(k==='Escape'){if(R.esc)R.esc();else if(R.sit&&!R.sit.lock)stand();else close();return true;}return false;}
function sit(o){R.sit=Object.assign({t:R.t,y:.42,ox:R.x,oz:R.z},o);R.v=0;R.go=null;}
function stand(){const s=R.sit;if(!s)return;R.sit=null;R.x=s.ox;R.z=s.oz;if(s.up)s.up();}

/* ───────── Meubles ───────── */
const WOOD='#a9764a',DK='#5b4636';
function table(x,z,w,d,c){box(x,.7,z,w,.06,d,c||WOOD,{solid:false});for(const a of[-1,1])for(const b of[-1,1])deco(x+a*(w/2-.08),0,z+b*(d/2-.08),.06,.7,.06,DK);R.sol.push([x-w/2,z-d/2,x+w/2,z+d/2]);}
function chair(x,z,a,c){c=c||'#c9573c';deco(x,.4,z,.44,.06,.44,c);const s=Math.sin(a),k=Math.cos(a);const m=deco(x-s*.2,.42,z-k*.2,.44,.5,.05,c);m.rotation.y=a;for(const u of[-1,1])for(const v of[-1,1])deco(x+u*.18,0,z+v*.18,.04,.4,.04,DK);}
function plant(x,z,s){s=s||1;cyl(x,0,z,.2*s,.4*s,'#c8643c',{solid:true});for(let k=0;k<6;k++)sph(x+Math.sin(k*1.05)*.18*s,(.6+(k%3)*.18)*s,z+Math.cos(k*1.05)*.18*s,.2*s,k%2?'#3f8f4e':'#57a85f');}
function lampC(x,z,c){deco(x,R.h-.5,z,.03,.5,.03,'#444');sph(x,R.h-.6,z,.16,c||'#ffe9b5',{lit:true});}
function shelf(x,z,w,ry,fill){const g=ry?[.4,w]:[w,.4];box(x,0,z,g[0],2.1,g[1],'#8a6242');const P=['#c94f4f','#3d6fb0','#e0a83c','#4c9a6a','#8a5fb0','#e8e2d4','#2f4858'];for(let r=0;r<4;r++)for(let u=-w/2+.12;u<w/2-.1;){const q=.05+Math.random()*.06,h=.26+Math.random()*.12,o=(ry||0)>0?.14:ry<0?-.14:.14,c=rnd(P);if(fill==='prod'){if(ry)deco(x+o,.12+r*.5,z+u,.2,.2,.14,c);else deco(x+u,.12+r*.5,z+o,.14,.2,.2,c);u+=.2;}else{if(ry)deco(x+o,.12+r*.5,z+u,.2,h,q,c);else deco(x+u,.12+r*.5,z+o,q,h,.2,c);u+=q+.015;}}}
function sign(x,y,z,w,h,t,bg,fg,ry){return pic(x,y,z,w,h,cv(512,Math.round(512*h/w),(c,W,H)=>{c.fillStyle=bg;c.fillRect(0,0,W,H);c.fillStyle=fg;c.textAlign='center';c.textBaseline='middle';let s=H*.6;do{c.font=`700 ${s}px system-ui,sans-serif`;s*=.93;}while(c.measureText(t).width>W*.92&&s>10);c.fillText(t,W/2,H*.53);}),ry);}
function counter(x,z,w,c){box(x,0,z,w,1,.7,c||'#7b5a42');deco(x,1,z,w+.1,.06,.8,'#f2ece0',{});}
const POST=['#8e2f4f','#1f5f8b','#2f7d5b','#b3661f','#5a3f8f','#a83232'];

/* ───────── Le film ───────── */
function figure(c,x,y,s,pose,t){
  const p=.5-.5*Math.cos(t*2.1),w=Math.sin(t*4.2);let ta=.04,h=[.04,-.04],k=[0,0],sh=[.1,-.1],el=[.15,.15],lie=0,up=0,ft=0;
  if(pose==='squat'){ta=.55*p;h=[1.35*p,1.2*p];k=[1.75*p,1.6*p];sh=[1.4*p,1.3*p];}
  else if(pose==='calf'){up=.2*p;ft=.75*p;}
  else if(pose==='walk'||pose==='limp'||pose==='run'){const A=pose==='run'?.85:pose==='limp'?.28:.45,v=pose==='run'?Math.sin(t*8):w;ta=pose==='run'?.2:.05;h=[A*v,-A*v];k=[Math.max(0,-v)*A*1.6+.1,Math.max(0,v)*A*1.6+.1];sh=[-A*v,A*v];el=pose==='run'?[1.4,1.4]:[.25,.25];}
  else if(pose==='bend'){ta=1.35*p;sh=[1.35*p+.1,1.35*p];}
  else if(pose==='arm'){sh=[2.7*p+.1,-.05];}
  else if(pose==='hip'){h=[.7*p,0];}
  else if(pose==='balance'){h=[1.3,0];k=[1.4,0];sh=[1.4+w*.12,-1.4+w*.12];ta=w*.06;}
  else if(pose==='sit'){h=[1.5,1.5];k=[1.5,1.5];sh=[.5,.4];el=[.6,.6];}
  else if(pose==='stand'){const q=1-p;h=[1.5*q,1.5*q];k=[1.5*q,1.5*q];ta=.5*Math.sin(p*Math.PI);}
  else if(pose==='bike'){const v=t*4;ta=.5;h=[1.05+.45*Math.sin(v),1.05-.45*Math.sin(v)];k=[1.2+.45*Math.cos(v),1.2-.45*Math.cos(v)];sh=[1.2,1.15];el=[.2,.2];}
  else if(pose==='breath'){sh=[.5+p*.2,-.5-p*.2];el=[-1.2,1.2];}
  else if(pose==='cpr'){const b=Math.abs(Math.sin(t*5.8));ta=.75;h=[.2,.1];k=[1.75,1.75];sh=[.15,.1];el=[0,0];up=-b*.08;}
  else if(['lie','quad','raise','bridge'].includes(pose)){lie=1;if(pose==='quad')k=[.45-.38*p,.06];if(pose==='quad')h=[.22-.18*p,0];if(pose==='raise')h=[.75*p,0];if(pose==='bridge'){h=[.95,.9];k=[1.75,1.7];}}
  const L=[1.05,.85,.85,.62,.58],pt=(o,a,l)=>[o[0]+Math.sin(a)*l,o[1]+Math.cos(a)*l];
  let hip=[0,0],base=lie?Math.PI/2:0,tA=Math.PI+base*0+(lie?-Math.PI/2:-ta);
  const neck=lie?[hip[0]-L[0],hip[1]+(pose==='bridge'?.5*p:0)]:pt(hip,tA,L[0]),head=lie?[neck[0]-.36,neck[1]-.02]:pt(neck,tA,.36),J=[];
  const leg=i=>{const a=lie?Math.PI/2+h[i]:h[i],kn=pt(hip,a,L[1]),b=a-k[i],an=pt(kn,b,L[2]);return[kn,an,b];},arm=i=>{const a=lie?Math.PI/2-.12*(i?1:-1):sh[i]-(ta>0?ta*.0:0),e=pt(neck,a,L[3]),b=a+el[i]*(lie?0:1),ha=pt(e,b,L[4]);return[e,ha];};
  const l0=leg(0),l1=leg(1),a0=arm(0),a1=arm(1);let gy=Math.max(l0[1][1],l1[1][1],lie?.12:-9,pose==='cpr'?Math.max(l0[0][1],l1[0][1]):-9);const Y=q=>y-(gy-q[1])*s-up*s,XX=q=>x+q[0]*s;
  const seg=(A,B,wd,col)=>{c.strokeStyle=col;c.lineWidth=wd*s;c.lineCap='round';c.beginPath();c.moveTo(XX(A),Y(A));c.lineTo(XX(B),Y(B));c.stroke();};
  c.strokeStyle='rgba(255,255,255,.35)';c.lineWidth=4;c.beginPath();c.moveTo(x-2.6*s,y+.12*s);c.lineTo(x+2.6*s,y+.12*s);c.stroke();
  if(pose==='cpr'){c.strokeStyle='#ffd9a0';c.lineWidth=.3*s;c.lineCap='round';c.beginPath();c.moveTo(x+.2*s,y-.1*s);c.lineTo(x+2.2*s,y-.1*s);c.stroke();c.fillStyle='#e9b48a';c.beginPath();c.arc(x-.12*s,y-.12*s,.22*s,0,TAU);c.fill();}
  if(pose==='sit'||pose==='stand'){c.fillStyle='rgba(255,255,255,.3)';c.fillRect(x-.35*s,y-.86*s,.6*s,.1*s);c.fillRect(x-.35*s,y-.86*s,.08*s,.96*s);c.fillRect(x-.35*s,y-1.7*s,.08*s,.9*s);}
  if(pose==='bike'){c.strokeStyle='rgba(255,255,255,.5)';c.lineWidth=.07*s;c.beginPath();c.arc(x+1.2*s,y-.5*s,.5*s,0,TAU);c.stroke();}
  if(pose==='quad'){c.fillStyle='#7fd0ff';c.beginPath();c.ellipse(x+.85*s,y-.06*s,.3*s,.12*s,0,0,TAU);c.fill();}
  seg(neck,a1[0],.17,'#d99a6c');seg(a1[0],a1[1],.15,'#d99a6c');seg(hip,l1[0],.25,'#27506e');seg(l1[0],l1[1],.21,'#27506e');
  seg(hip,neck,.42,'#ff8a5c');seg(hip,l0[0],.27,'#3472a0');seg(l0[0],l0[1],.23,'#3472a0');
  for(const l of[l1,l0]){const f=lie?[l[1][0]+.02,l[1][1]-.24]:[l[1][0]+Math.cos(l[2]*.4)*.26,l[1][1]+ft*.26];seg(l[1],f,.17,'#fff');}
  seg(neck,a0[0],.19,'#eeb48a');seg(a0[0],a0[1],.16,'#eeb48a');
  c.fillStyle='#eeb48a';c.beginPath();c.arc(XX(head),Y(head),.27*s,0,TAU);c.fill();c.fillStyle='#4a2f22';c.beginPath();c.arc(XX(head)-(lie?.05:.03)*s,Y(head)-.05*s,.27*s,lie?Math.PI*.6:Math.PI,lie?Math.PI*1.5:TAU);c.fill();
  if(pose==='breath'){c.strokeStyle=`rgba(160,230,255,${.3+.6*p})`;c.lineWidth=.05*s;for(let j=0;j<3;j++){c.beginPath();c.arc(XX(head)+.25*s,Y(head)+.08*s,(.25+j*.2+p*.25)*s,-.45,.45);c.stroke();}}}
function scene(c,W,H,f,i,t){const pal=[['#17324d','#0b1522'],['#3b2350','#160b22'],['#12463f','#071c19'],['#57301b','#1f0f07'],['#1d2c5c','#0a0f24']][i%5+0]||['#17324d','#0b1522'],g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,pal[0]);g.addColorStop(1,pal[1]);c.fillStyle=g;c.fillRect(0,0,W,H);
  c.fillStyle='rgba(255,255,255,.05)';for(let k=0;k<9;k++){c.beginPath();c.arc((k*173+t*14*(1+k%3))%(W+160)-80,(k*97)%H,30+k*7,0,TAU);c.fill();}
  if(i<0){glyph(c,f.ic,W/2,H*.32,H*.34,'#ffd166');c.fillStyle='#fff';c.textAlign='center';c.textBaseline='middle';c.font=`800 ${H*.13}px system-ui,sans-serif`;wrap(c,f.t,W/2,H*.64,W*.86,H*.14,2);c.font=`500 ${H*.05}px system-ui,sans-serif`;c.fillStyle='#b9c7d3';c.fillText('Une production City Work',W/2,H*.92);}
  else{const s=f.s[i];if(s.p)figure(c,W*.25,H*.78,H*.17,s.p,t);else{const b=1+Math.sin(t*2)*.04;c.fillStyle='rgba(255,255,255,.08)';c.beginPath();c.arc(W*.24,H*.46,H*.3*b,0,TAU);c.fill();glyph(c,f.ic,W*.24,H*.47,H*.34*b,'#ffd166');}
    c.fillStyle='#fff';c.textAlign='left';c.textBaseline='middle';const L=s.x.length,sz=H*(L>150?.06:L>95?.072:.082);c.font=`650 ${sz}px system-ui,sans-serif`;wrap(c,s.x,W*.47,H*(L>150?.2:.28),W*.49,sz*1.32,8);
    for(let k=0;k<f.s.length;k++){c.fillStyle=k<=i?'#ffd166':'rgba(255,255,255,.25)';c.fillRect(W*.47+k*W*.06,H*.91,W*.05,H*.016);}}
  const a=clamp(1-t/.6,0,1);if(a){c.fillStyle=`rgba(0,0,0,${a})`;c.fillRect(0,0,W,H);}}
function poster(f,k){return cv(320,460,(c,W,H)=>{const g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,POST[k%6]);g.addColorStop(1,'#0c1118');c.fillStyle=g;c.fillRect(0,0,W,H);c.strokeStyle='#f3c969';c.lineWidth=8;c.strokeRect(8,8,W-16,H-16);if(f.s[0].p&&!f.mine)figure(c,W/2,H*.6,62,f.s.find(s=>s.p).p,1.1);else glyph(c,f.ic,W/2,H*.35,150,'#ffd166');c.fillStyle='#fff';c.textAlign='center';c.textBaseline='middle';c.font='800 34px system-ui,sans-serif';wrap(c,f.t,W/2,H*.76,W-50,38,3);});}

/* ───────── Les pièces ───────── */
const ROOMS={
cine(){room({t:'Cinéma',ic:'theaters',w:13,d:9.5,fk:'moquette',f1:'#7c1f2e',f2:'#9c3040',wall:'#3a1f2b',band:'#c9a24b',ceil:'#2b1620',h:3.8,li:.9});
  const F=weekFilms(),n=F.length;sign(R.w/2,3.4,.03,7,.5,'À L’AFFICHE CETTE SEMAINE','#1b0d13','#ffd166');
  F.forEach((f,k)=>{const x=R.w/2+(k-(n-1)/2)*2.5;deco(x,.72,.04,1.75,2.5,.06,'#c9a24b');pic(x,1.97,.09,1.62,2.33,poster(f,k));sph(x,3.25,.3,.07,'#fff2c4',{lit:true});act({x,z:1.25,lz:0,lx:x,l:`Voir « ${f.t} »`,ic:'movie',fn:()=>ticket(f),y:.45});});
  counter(1.9,4.6,3,'#8e2f3f');box(.9,1.06,4.6,.8,.9,.5,'#d63c3c',{solid:false});deco(.9,1.2,4.62,.6,.5,.52,'#ffe08a',{lit:true});sign(1.9,2.75,.03+.02,2.4,.5,'POP-CORN','#d63c3c','#fff');
  npc(2.4,3.9,0,{v:10,f:1.5,l:'Acheter du pop-corn (5 §)',ic:'fastfood',act:a=>{if(R.pop){say('Tu en as déjà un grand !',a.n);return;}if(!X.pay(5))return;R.pop=1;X.keep.pop=1;X.snd('coin');carry('pop');say('Et un grand pop-corn bien chaud !',a.n);}});
  npc(10.6,5.2,-2.2,{v:0,say:()=>rnd([`« ${F[0].t} », j’ai adoré !`,'Les films changent chaque lundi.','Je prends toujours une place au milieu.'])});npc(11.3,5.8,-2.6,{v:1,solid:false});
  box(11.6,0,7.6,1.8,.45,.6,'#b03a4c');plant(12.4,.8);plant(.6,8.6);for(let k=0;k<3;k++){cyl(5+k*1.5,0,6.6,.05,.95,'#c9a24b',{solid:true});if(k<2)deco(5.75+k*1.5,.78,6.6,1.5,.06,.04,'#a01f35');}
  function ticket(f){const seen=X.seen(f.id);dlg({ic:f.ic,t:`<span${f.no?' translate="no"':''}>${esc(f.t)}</span>`,sub:(f.mine?'Réalisé avec tes propres QCM':'Film sur : '+esc(X.PN.studies||'les études'))+' · environ 1 min',h:`<p>${f.mine?'Quatre de tes questions passent à l’écran, puis à toi de répondre.':esc(f.s[0].x)}</p>${seen?'<p class="ok"><span class="ms">check_circle</span>Déjà vu cette semaine</p>':''}`,b:[{l:'Prendre une place · 8 §',ic:'confirmation_number',fn:()=>{if(X.pay(8)){X.snd('coin');go('salle',{f});}}},{l:'Plus tard',g:true}]});}},
salle(o){const f=o.f;room({t:f.t,ic:'theaters',w:13,d:14,fk:'moquette',f1:'#2a1a22',f2:'#33202a',wall:'#23141c',band:'#4d2a38',ceil:'#150c11',h:5.6,li:.55,bg:'#0c070a',z:12.9,out:'#3a2a20',dl:'Quitter la salle',exit:()=>go('cine')});
  const W=1024,H=448,tx=cv(W,H,c=>scene(c,W,H,f,-1,0)),scr_=pic(6.5,2.75,.1,9.6,4.2,tx);deco(6.5,.5,.06,10,4.5,.06,'#000');for(const s of[.55,12.45])deco(s,0,.4,.9,5.4,.25,'#7c1f2e');
  const seat=(x,z)=>{box(x,0,z,.8,.42,.7,'#8e2437',{});deco(x,.42,z+.32,.8,.75,.14,'#a32b40');};
  for(let r=0;r<5;r++)for(let k=0;k<10;k++){if(k===4||k===5){if(r!==2)continue;}const x=1.75+k*.95+(k>4?.45:-.45)+(k===4?.85:k===5?-.85:0)*0,z=4.4+r*1.65;if(r===2&&(k===4||k===5))continue;seat(x,z);if(Math.random()<.34)npc(x,z-.02,Math.PI,{pose:2,y:.42,solid:false});}
  seat(6.5,7.7);R.sol.pop();if(X.keep.pop)carry('pop');
  const a=act({x:6.5,z:6.9,lx:6.5,lz:0,r:1.4,y:1.6,l:'S’asseoir et regarder',ic:'event_seat',fn:()=>{rmAct(a);sit({x:6.5,y:.45,z:7.65,a:Math.PI,lock:true});R.i=-1;R.ti=0;R.play=1;R.camF=()=>[6.5,2.5,10.6,6.5,2.45,0];btn();}});
  const btn=()=>cap(`<button data-c="1"><span class="ms">skip_next</span>${R.i<f.s.length-1?'Scène suivante':'La question'}</button>`);
  R.esc=()=>go('cine');let last=0;
  X.root.addEventListener('click',R.ck=e=>{if(e.target.closest('.cty-incap [data-c]')&&R&&R.play)next();});const ck=R.ck;R.off=[()=>X.root.removeEventListener('click',ck)];
  const next=()=>{R.i++;R.ti=0;X.snd('pop');if(R.i>=f.s.length){R.play=0;R.i=f.s.length-1;cap('');ask({ic:f.ic,t:'Générique de fin… et une question',sub:f.mine?'Tes révisions':esc(f.t)},{q:f.q,a:f.a,c:f.c|0,ex:f.ex,no:f.no},(ok)=>{if(ok)X.sawFilm(f.id);dlg({ic:'theaters',t:'La séance est finie',h:'<p>La lumière se rallume. On reste encore un peu ?</p>',b:[{l:'Voir un autre film',ic:'movie',fn:()=>go('cine')},{l:'Revoir ce film',ic:'replay',g:true,fn:()=>{R.i=-1;R.ti=0;R.play=1;btn();}},{l:'Sortir dans la rue',ic:'logout',g:true,fn:()=>close()}],close:()=>go('cine')});});return;}btn();};R.next=next;
  R.tick.push(dt=>{if(R.i==null){if(R.t-last>.2){last=R.t;}return;}R.ti+=dt;R.hemi.intensity=lerp(R.hemi.intensity,R.play?.45:1.1,Math.min(1,dt*2));if(R.t-last>.045){last=R.t;scene(tx._c.getContext('2d'),W,H,f,R.i,R.ti);tx.needsUpdate=true;}
    const dur=R.i<0?3.6:Math.max(6.5,3+f.s[R.i].x.length*.062);if(R.play&&R.ti>dur)next();});},
quai(o){const L=X.stations(),me=X.here;room({t:X.hname||'Métro',ic:'subway',w:22,d:8.5,fz:3,f1:'#b9bec4',f2:'#a7adb4',wall:'#eef2f3',band:'#1f6fb5',h:4,z:7.4,out:'#fff1c9',dl:'Remonter dans la rue',bg:'#14181d',far:7});
  deco(11,-1,1.5,22,.1,3,'#3a3f45');for(const z of[.9,2.1])deco(11,-.9,z,22,.1,.08,'#9aa3ab');deco(11,-1,2.97,22,1,.06,'#8b9299');deco(11,.005,3.35,22,.012,.35,'#f2c230');R.sol.push([0,2,22,3.05]);
  sign(11,2.9,.04,6,.75,(X.hname||'Station').toUpperCase(),'#12305c','#fff');for(const x of[3,19])pic(x,2,.05,2.6,1.7,poster(films()[(x|0)%films().length],x|0));
  for(const x of[5,17]){box(x,0,8,2.2,.45,.5,'#c9a227');plant(x+1.6,8);}for(const x of[2,11,20])for(const z of[5.5])lampC(x,z);
  npc(6.6,6.4,Math.PI,{v:3,say:['Le prochain arrive tout de suite.','Moi, je révise dans la rame.','Attention à la bande jaune !']});npc(15,5.4,Math.PI,{v:2,say:['Je vais au travail.','Tu descends où ?']});npc(17,7.95,Math.PI,{v:4,pose:2,y:.45,solid:false});
  const tr=new T.Group();R.g.add(tr);const bx=(x,y,z,w,h,d,c,l)=>{const m=new T.Mesh(R.gb,mat(c,{lit:l}));m.scale.set(w,h,d);m.position.set(x,y+h/2,z);tr.add(m);return m;};
  bx(11,-.6,1.5,19,.6,2.3,'#2b3138');bx(11,0,1.5,19,.9,2.4,'#1f8f8a');bx(11,.9,1.5,19,1,2.3,'#ffe9b5',true);bx(11,1.9,1.5,19,.7,2.4,'#e9eef1');const dr=[];for(const x of[4,11,18]){for(const s of[-1,1])dr.push([bx(x+s*.42,.02,2.72,.82,2.1,.05,'#d9e2e6'),x,s]);bx(x,.02,2.69,1.66,2.1,.03,'#fff6d8',true);}for(let k=0;k<8;k++)bx(2.4+k*2.45,.9,2.68,.1,1,.04,'#1f8f8a');
  tr.position.x=-46;tr.visible=false;let st=0,tt=0,dest=null;R.esc=()=>close();
  const plan=()=>{if(!L.length){dlg({ic:'subway',t:'Pas encore d’autre arrêt',h:'<p>Construis une deuxième station, une gare ou un arrêt de bus pour voyager.</p>',b:[{l:'D’accord'}]});return;}dlg({ic:'map',t:'Où veux-tu aller ?',sub:'Choisis ta station, la rame arrive.',wide:true,col:true,h:mapSvg(L,me),b:L.slice(0,8).map(s=>({l:esc(s.n),s:s.d+' m',ic:s.ic,fn:()=>{dest=s;st=1;tt=0;tr.visible=true;tr.position.x=-46;X.snd('ding');say('La rame arrive !');}}))});};
  act({x:8.2,z:4.6,lz:8,l:'Choisir ma destination',ic:'map',fn:plan,r:1.5});box(8.2,0,5.35,1.5,2,.16,'#12305c');pic(8.2,1.25,5.26,1.35,1.3,cv(256,256,c=>{c.fillStyle='#fff';c.fillRect(0,0,256,256);['#e63946','#1f6fb5','#2a9d8f'].forEach((q,i)=>{c.strokeStyle=q;c.lineWidth=12;c.beginPath();c.moveTo(20,50+i*70);c.bezierCurveTo(90,10+i*90,150,220-i*60,236,60+i*50);c.stroke();});}),Math.PI);
  let ba=null;R.tick.push(dt=>{tt+=dt;if(st===1){const u=clamp(tt/3.4,0,1);tr.position.x=-46*Math.pow(1-u,2.2);if(u>=1){st=2;tt=0;X.snd('ding');}}else if(st===2){const u=clamp(tt/.7,0,1);dr.forEach(([m,x,s])=>{m.position.x=x+s*(.42+.8*u);});if(u>=1&&!ba)ba=act({x:11,z:3.75,lz:0,r:2.6,l:'Monter dans la rame',ic:'login',fn:()=>go('rame',{to:dest,k:'metro'})});}});
  setTimeout(()=>{if(R&&R.kind==='quai'&&!D_&&!st)plan();},900);},
rame(o){const bus=o.k==='bus',w=o.k==='bus'?9:13,col=bus?'#e0a83c':'#1f8f8a';room({t:bus?'Dans le bus':'Dans la rame',ic:bus?'directions_bus':'subway',w,d:3.4,f1:'#59616a',f2:'#626b74',fk:'carre',wall:'#e9eef1',band:col,h:2.7,x:w/2,z:1.9,a:0,door:false,bg:'#0e1114',far:5.5});
  const tx=cv(512,64,(c,W,H)=>{if(bus){c.fillStyle='#a9dcf5';c.fillRect(0,0,W,H);for(let k=0;k<9;k++){c.fillStyle=['#e9d8c0','#d9a58a','#bccad6','#cfd8a8'][k%4];c.fillRect(k*57,10+(k*13)%22,46,60);c.fillStyle='#5b7f99';for(let j=0;j<3;j++)c.fillRect(k*57+8,22+(k*13)%22+j*13,30,6);c.fillStyle='#4f9a45';c.beginPath();c.arc(k*57+52,56,11,0,TAU);c.fill();}}else{c.fillStyle='#11161b';c.fillRect(0,0,W,H);c.fillStyle='#252d35';for(let k=0;k<16;k++)c.fillRect(k*32,0,3,H);for(let k=0;k<4;k++){c.fillStyle='#ffe3a8';c.fillRect(k*128+40,14,20,5);}c.fillStyle='#31404d';c.fillRect(0,44,W,4);}});tx.wrapS=T.RepeatWrapping;
  for(const [z,ry] of[[.03,0],[3.37,Math.PI]])for(let k=0;k<w/2.2-1;k++){const x=1.6+k*2.2;deco(x,.95,z,1.75,1.1,.02,'#2b3138');const m=pic(x,1.5,z+(ry?-.02:.02),1.6,.95,tx,ry);m.material.map=tx;}
  for(const z of[.42,2.98])for(let k=0;k<w/2.2-1;k++){const x=1.6+k*2.2;if(z>2&&k===Math.round((w/2.2-1)/2)-0)continue;box(x,0,z,1.6,.45,.5,col);if(Math.random()<.6)npc(x+(Math.random()-.5)*.8,z,z<1?0:Math.PI,{pose:2,y:.45,solid:false});}
  for(let k=1;k<w/3;k++)cyl(k*3,0,1.7,.03,2.7,'#f2c230',{solid:true});
  const n=npc(w/2+1.8,1.5,-1.4,{v:11,ic:'quiz',l:'Aider ce voyageur à réviser',act:a=>ask({ic:'quiz',t:'« J’ai un examen demain… »',sub:'Un voyageur révise'},aQ(),()=>{rmAct(a);say('Merci, tu me sauves !',n);})});
  let t=0,ar=false,v=0;const D=13;R.esc=()=>{};setTimeout(()=>R&&R.kind==='rame'&&say('Prochain arrêt : '+o.to.n),900);
  cap(`<span><span class="ms">${bus?'directions_bus':'subway'}</span>Vers <b translate="no">${esc(o.to.n)}</b></span><i><u></u></i><button data-c="1">Arriver tout de suite</button>`);X.root.addEventListener('click',R.ck=e=>{if(e.target.closest('.cty-incap [data-c]'))t=D;});const ck=R.ck;R.off=[()=>X.root.removeEventListener('click',ck)];
  const off=()=>close(o.to);R.tick.push(dt=>{if(!D_)t+=dt;const q=clamp(t/D,0,1);v=ar?lerp(v,0,Math.min(1,dt*2)):lerp(v,bus?.5:1.6,Math.min(1,dt*.9));tx.offset.x+=v*dt;R.sc.position.y=Math.sin(R.t*17)*.0006*v;const u=R.cap&&R.cap.querySelector('u');if(u)u.style.width=q*100+'%';
    if(q>=1&&!ar&&!D_){ar=true;X.snd('ding');cap(`<span><span class="ms">check_circle</span>Arrivé : <b translate="no">${esc(o.to.n)}</b></span>`);R.esc=off;deco(w/2,0,3.33,1.5,2.2,.05,'#fff1c9',{lit:true});act({x:w/2,z:2.7,r:3,l:'Descendre ici',ic:'logout',fn:off,door:true,y:1.7});}});},
cafe(){room({t:'Café des étudiants',ic:'local_cafe',w:10,d:8,fk:'bois',f1:'#b98c5f',f2:'#a67b50',wall:'#f3e6d0',band:'#6b4a32'});
  counter(3,1.9,4,'#4f3526');deco(1.8,1.06,1.8,.8,.55,.5,'#c9d1d8');deco(1.8,1.2,2.06,.5,.12,.06,'#2b3138');for(let k=0;k<4;k++)cyl(3.2+k*.35,1.06,1.8,.12,.1,['#d99a4e','#c47f3a','#e0b070','#8a4b2a'][k]);sign(3,2.6,.04,3.6,.9,'CAFÉ · THÉ · CROISSANTS','#2b1d14','#f6e3b4');
  for(const x of[7.2])shelf(x,.25,2.6,0);for(const[x,z]of[[2.2,5],[5,5.6],[8,4.4]]){table(x,z,.9,.9);chair(x-.75,z,Math.PI/2);chair(x+.75,z,-Math.PI/2);lampC(x,z);}plant(9.4,.7);plant(.6,7.4);
  npc(8.75,4.4,-Math.PI/2,{pose:2,y:.42,v:2,solid:false,f:0,l:'Discuter',say:()=>'Je relis mes cours ici tous les matins.'});npc(1.45,5,Math.PI/2,{pose:2,y:.42,v:11,solid:false});
  npc(3,1.2,0,{v:5,f:1.55,l:'Commander',ic:'local_cafe',act:a=>dlg({ic:'local_cafe',t:'Qu’est-ce que je te sers ?',col:true,b:[['Un café','3 §','Tu marches plus vite pendant 2 min',3,'local_cafe',120],['Un thé glacé','3 §','Plus vite pendant 2 min',3,'emoji_food_beverage',120],['Un croissant','2 §','Plus vite pendant 1 min',2,'bakery_dining',60]].map(q=>({l:q[0]+' · '+q[1],s:q[2],ic:q[4],fn:()=>{if(!X.pay(q[3]))return;X.boost(q[5]);X.snd('coin');carry('cup');say('Voilà, bien chaud. Installe-toi !',a.n);}}))})});
  act({x:5,z:6.5,lx:5,lz:5.6,l:'S’asseoir à table',ic:'chair',fn:()=>sit({x:5.75,y:.45,z:5.6,a:-Math.PI/2,act:{l:'Réviser une question ici',ic:'quiz',stay:1,fn:()=>ask({t:'Pause révision',sub:'Au café'},X.myQ(1)[0]||aQ(),()=>{})}})});},
fleur(){room({t:'Fleuriste',ic:'local_florist',w:8,d:7,f1:'#d8cfbd',f2:'#c9bea8',wall:'#e8f1e2',band:'#5d8a56'});const C=[['Rose','#e63956','l’amour et l’admiration'],['Tulipe','#f29e38','la joie et l’amitié'],['Lavande','#8a6fd1','le calme'],['Tournesol','#f4c430','l’énergie'],['Marguerite','#ffffff','l’innocence']];
  C.forEach((q,k)=>{const x=1.1+k*1.45;cyl(x,0,1,.3,.55,'#8d9aa3',{solid:true});for(let j=0;j<9;j++){const a=j*.7,r=.07+(j%3)*.08;deco(x+Math.sin(a)*r,.5,1+Math.cos(a)*r,.02,.45,.02,'#3f8f4e');sph(x+Math.sin(a)*r,.98+(j%2)*.08,1+Math.cos(a)*r,.075,q[1]);}
    act({x,z:2.1,lx:x,lz:1,r:.85,y:1.75,l:`Choisir : ${q[0]} (2 §)`,ic:'local_florist',fn:()=>{if(!X.pay(2))return;X.flower(q[1]);hold({t:1,l:q[0],ic:'local_florist',k:'bend',then:()=>say(`${q[0]} : ${q[2]}.`)});}});});
  counter(6.2,4.6,2,'#6f8f5f');npc(6.2,3.9,0,{v:10,f:1.45,l:'Demander un bouquet (6 §)',ic:'redeem',act:a=>{if(!X.pay(6))return;for(const k of[0,1,2,3])X.flower(C[k][1]);X.snd('coin');say('Et voilà un beau bouquet ! À qui vas-tu l’offrir ?',a.n);}});plant(.6,6.2,1.3);plant(7.4,6.2);plant(.6,3.4);},
libr(){room({t:'Librairie',ic:'menu_book',w:9,d:7.5,fk:'bois',f1:'#9c6f48',f2:'#8b603c',wall:'#efe3cf'});shelf(2,.25,3.2,0);shelf(6.6,.25,3.4,0);shelf(.25,3.6,3,1);table(4.5,3.4,1.8,.9);for(let k=0;k<6;k++)deco(3.9+k*.24,.76,3.4+(k%2)*.2-.1,.2,.06,.28,POST[k]);counter(7.4,5,1.8);plant(8.5,.8);
  const L=films();[[2,1.1,2,0],[6.6,1.1,6.6,0],[1.1,3.6,0,3.6]].forEach((q,k)=>{const f=L[(week()+k*2)%L.length];act({x:q[0],z:q[1],lx:q[2],lz:q[3],l:`Feuilleter « ${f.t} »`,ic:'menu_book',fn:()=>book(f)});});
  npc(7.4,4.3,0,{v:4,f:1.5,say:()=>`Je te conseille « ${rnd(L).t} ». Tout le monde en parle.`,l:'Demander un conseil',ic:'recommend'});npc(5.6,2.4,-2.6,{v:1,pts:[[5.6,2.4,4],[3,2.2,5]]});},
pharma(){room({t:'Pharmacie',ic:'local_pharmacy',w:9,d:7,f1:'#eef3f1',f2:'#dde7e3',wall:'#f4faf7',band:'#2a9d62'});shelf(2,.25,3.2,0,'prod');shelf(6.5,.25,3.6,0,'prod');shelf(.25,4,2.4,1,'prod');counter(4.5,2.5,4,'#2a9d62');sign(4.5,2.8,.04,2.6,.5,'ORDONNANCES','#2a9d62','#fff');plant(8.4,6.2);
  npc(4.5,1.6,0,{v:8,f:1.6,l:'Prendre la place du soignant',ic:'local_pharmacy',act:()=>ask({ic:'local_pharmacy',t:'Un client attend ton conseil'},aQ(),()=>{})});npc(6.8,4.2,-2.4,{v:2,say:['J’attends mon ordonnance.','Ils expliquent bien, ici.']});},
biblio(){room({t:'Bibliothèque',ic:'local_library',w:14,d:10,fk:'bois',f1:'#a77b50',f2:'#946a42',wall:'#eadfca',h:4.2});for(const x of[2.2,5.4,8.6,11.8])shelf(x,.25,2.9,0);for(const z of[3.2,6.4])shelf(.25,z,2.8,1);shelf(13.75,4.6,3.4,-1);
  for(const x of[4.5,9]){table(x,4.6,2.4,1.1);for(const s of[-.6,.6]){chair(x+s,3.75,0);chair(x+s,5.45,Math.PI);}cyl(x,.76,4.6,.05,.3,'#c9a227');sph(x,1.12,4.6,.13,'#ffe9b5',{lit:true});}
  npc(3.9,3.75,0,{pose:2,y:.42,v:3,solid:false});npc(8.4,5.45,Math.PI,{pose:2,y:.42,v:10,solid:false});npc(9.6,3.75,0,{pose:2,y:.42,v:11,solid:false});counter(11.6,7.4,2.4);npc(11.6,6.7,0,{v:4,f:1.5,ic:'recommend',l:'Demander à la bibliothécaire',say:()=>`Chut… « ${rnd(films()).t} » est sur l’étagère du fond.`});plant(13.3,9.2);plant(.7,9.2);
  const L=films();[2.2,5.4,8.6,11.8].forEach((x,k)=>{const f=L[(week()*2+k)%L.length];act({x,z:1.15,lx:x,lz:0,l:`Lire « ${f.t} »`,ic:'menu_book',fn:()=>book(f)});});
  act({x:5.1,z:6.3,lx:5.1,lz:5,l:'S’installer pour réviser',ic:'chair',fn:()=>sit({x:5.1,y:.45,z:5.45,a:Math.PI,act:{l:'Une question de tes cours',ic:'quiz',stay:1,fn:()=>ask({t:'Au calme, à la bibliothèque'},X.myQ(1)[0]||aQ(),()=>{})}})});},
classe(){room({t:X.hname||'Salle de cours',ic:'school',w:11,d:9.5,fk:'bois',f1:'#c9a877',f2:'#b89666',wall:'#f2ecdd'});const f=films()[(week()+3)%films().length],W=1024,H=448,tx=cv(W,H,c=>scene(c,W,H,f,0,9));deco(5.5,.95,.04,5.4,2.36,.06,'#7b5a42');pic(5.5,2.13,.09,5.1,2.23,tx);
  table(9,1.8,1.6,.8);for(let r=0;r<3;r++)for(const x of[2.4,5.5,8.6]){table(x,4+r*1.6,1.7,.6);for(const s of[-.42,.42]){chair(x+s,4.65+r*1.6,Math.PI,'#3d6fb0');if(!(r===1&&x===5.5)&&Math.random()<.6)npc(x+s,4.65+r*1.6,Math.PI,{pose:2,y:.42,solid:false,v:rnd([0,3,5,10,11]),kid:X.hid==='school'});}}plant(.6,.7);
  let i=0,on=false,last=0,q=false;R.tick.push(()=>{if(R.t-last<.06)return;last=R.t;scene(tx._c.getContext('2d'),W,H,f,i,on?R.t-R.t1:9+R.t);tx.needsUpdate=true;});
  const pf=npc(7.9,1.7,.2,{v:6,f:1.1,l:'Suivre le cours',ic:'school',act:()=>{on=true;R.t1=R.t;i=0;R.camF=()=>[5.5,2.3,6.6,5.5,2,0];const nx=()=>dlg({ic:f.ic,t:esc(f.t),sub:`Partie ${i+1} sur ${f.s.length}`,h:`<p>${esc(f.s[i].x)}</p>`,b:[{l:i<f.s.length-1?'Suite du cours':'Passer au tableau',ic:'arrow_forward',fn:()=>{if(i<f.s.length-1){i++;R.t1=R.t;nx();}else ask({ic:'edit',t:'Au tableau !'},{q:f.q,a:f.a,c:0,ex:f.ex},()=>{R.camF=null;on=false;say('Très bien. À la prochaine !',pf);});}}],close:()=>{R.camF=null;on=false;}});nx();}});
  act({x:5.5,z:6.9,lz:0,l:'S’asseoir en classe',ic:'event_seat',r:.9,y:1.5,fn:()=>sit({x:5.08,y:.45,z:6.25,a:Math.PI,act:{l:'Répondre à une question',ic:'front_hand',stay:1,fn:()=>ask({ic:'front_hand',t:'Tu lèves la main'},X.myQ(1)[0]||aQ(),()=>{})}})});},
soin(){const P=X.PN,vet=X.P==='veto';room({t:X.hname||P.bld,ic:P.patIc||'medical_services',w:11,d:8.5,f1:'#e9eff0',f2:'#d8e2e4',wall:'#f4f8f8',band:'#4aa3a0'});counter(2.2,2.4,2.6,'#4aa3a0');sign(2.2,2.7,.04,2.4,.5,'ACCUEIL','#4aa3a0','#fff');
  npc(2.2,1.6,0,{v:8,f:1.6,ic:'assignment_ind',l:'Voir mes consultations',act:()=>X.panel('patient')});
  deco(6.2,0,2.6,.08,2.3,4.4,'#cfe3e3');R.sol.push([6.1,.4,6.3,4.8]);box(8.6,.5,2,1.9,.16,.8,'#7fb6c9');R.sol.push([7.6,1.6,9.6,2.4]);for(const s of[-.8,.8])deco(8.6+s,0,2,.08,.5,.6,'#aab6bd');
  const n=npc(8.95,2,-Math.PI/2,{v:rnd([0,5,10]),lie:true,y:.66,solid:false});act({x:8.4,z:2.95,lz:2,l:`S’occuper du ${P.pat||'patient'}`,ic:P.patIc||'healing',fn:a=>ask({ic:P.patIc||'healing',t:'À toi de jouer',sub:P.full},aQ(),ok=>{if(!ok)return;hold({t:3,l:'Soin en cours…',ic:'healing',k:'bend',then:()=>{say('Merci, je me sens déjà mieux !',n);rmAct(a);}});})});
  pic(8.6,2.1,.05,1.7,1.5,cv(340,300,c=>{c.fillStyle='#fff';c.fillRect(0,0,340,300);glyph(c,P.ic||'healing',170,120,170,'#4aa3a0');c.fillStyle='#25324a';c.font='600 26px system-ui';c.textAlign='center';c.fillText(P.full||'',170,260);}));box(10.4,0,4,.5,1.8,.9,'#dfe8ea');
  for(let k=0;k<4;k++)chair(.5,4.2+k*.7,Math.PI/2,'#4aa3a0');npc(.5,4.9,Math.PI/2,{pose:2,y:.42,v:4,solid:false,say:()=>P.thYes||'J’attends mon tour.'});npc(.5,6.3,Math.PI/2,{pose:2,y:.42,v:1,solid:false});plant(10.3,7.6);
  if(X.P==='kine'){for(const x of[7.4,8.9])sph(x,.35,6.6,.35,x<8?'#e2574c':'#3d8fd1');act({x:8.1,z:5.9,lz:6.6,l:'Tester le ballon d’équilibre',ic:'sports_gymnastics',fn:()=>hold({t:5,l:'Gainage : respire, dos neutre',ic:'sports_gymnastics',k:'lift',then:()=>{X.gain(10,1);say('Le tronc travaille bien !');}})});}},
gym(){room({t:'Salle de sport',ic:'fitness_center',w:12,d:9,f1:'#3d4650',f2:'#47525d',wall:'#e7e3da',band:'#e2574c',ceil:'#dcd7cc'});for(let k=0;k<3;k++){const x=2+k*1.7;box(x,0,1.7,.8,.2,1.8,'#2b3138',{solid:false});deco(x,.2,1.75,.6,.02,1.6,'#11161b');deco(x,.2,.9,.8,1.1,.08,'#59616a');deco(x,1.2,.92,.5,.3,.05,'#7fe0d6',{lit:true});}npc(3.7,1.7,Math.PI,{v:5,solid:false,y:.2}).pose=1;
  const ex=(x,z,l,ic,k,t,tip,o)=>act(Object.assign({x,z,l,ic,fn:()=>{const s=o&&o.on;if(s){R.x=s[0];R.z=s[1];R.y=s[2]||0;R.dir=Math.PI;}hold({t,l,ic,k,then:()=>{if(s){R.y=0;R.z=s[1]+1.4;}X.gain(15,1);X.boost(45);say(tip);}});}},o));
  ex(5.4,2.95,'Courir sur le tapis','directions_run','run',6,'L’endurance se gagne à un rythme où tu peux encore parler.',{on:[5.4,1.8,.2],lz:0});
  box(8.6,0,1.6,.5,.45,1.4,'#e2574c');for(const s of[-.8,.8])cyl(8.6+s,.9,1.2,.05,.4,'#59616a');ex(9.7,2.3,'Soulever des haltères','fitness_center','lift',5,'On souffle pendant l’effort, dos neutre.',{lx:8.6,lz:1.6});for(let k=0;k<5;k++){deco(11.5,.3+(k%2)*.4,.8+k*.35,.35,.16,.16,'#20262c');}
  deco(3,.01,6,2,.04,.9,'#57a85f');ex(3,6,'Faire des squats','accessibility_new','squat',6,'Genoux dans l’axe des pieds, poids réparti sur tout le pied.');deco(6.4,.01,6,2,.04,.9,'#3d8fd1');ex(6.4,6,'Planche et gainage','self_improvement','lift',5,'Le bassin ne doit ni monter ni descendre.');
  npc(9.6,5.6,-1.9,{v:5,ic:'sports',l:'Demander au coach',say:()=>rnd(films().flatMap(f=>f.s).filter(s=>s.p).map(s=>s.x).concat(['Trois séries, une minute de repos entre chaque.']))});plant(11.4,8.2);},
piscine(){room({t:X.hname||'Piscine',ic:'pool',w:14,d:10,f1:'#dbe7ea',f2:'#c5d7dc',wall:'#eaf6f9',band:'#2f9fc4',h:4.4});const wt=new T.Mesh(new T.PlaneGeometry(9,5),new T.MeshLambertMaterial({color:'#35b5d8',transparent:true,opacity:.8}));wt.rotation.x=-Math.PI/2;add(wt,7,.06,3.9);R.disp.push(wt.geometry,wt.material);deco(7,.005,3.9,9.3,.03,5.3,'#9fd6e6');for(const z of[2.65,3.9,5.15])for(let k=0;k<18;k++)sph(2.75+k*.5,.1,z,.06,k%2?'#e2574c':'#fff');R.sol.push([2.5,1.4,11.5,6.4]);
  for(const z of[2,3.3,4.5]){const n=npc(3+Math.random()*7,z,Math.PI/2,{v:5,solid:false,y:-.95});n.pts=[[3,z],[11,z]];}
  box(1.2,0,3.9,.9,.4,.9,'#f2ece0');act({x:1.2,z:5.1,lx:5,lz:4,l:'Plonger et nager une longueur',ic:'pool',fn:()=>{const x0=R.x,z0=R.z;X.snd('pop');hold({t:9,l:'Dos crawlé, puis brasse…',ic:'pool',step:u=>{const k=u<.5?u*2:2-u*2;R.x=lerp(3,11,k);R.z=5.75;R.y=-.75+Math.sin(R.t*4)*.05;R.a=u<.5?Math.PI/2:-Math.PI/2;R.dir=R.a;},then:()=>{R.x=x0;R.z=z0;R.y=0;X.gain(15,1);X.boost(45);say(rnd(['Dans l’eau jusqu’à la taille, on ne pèse plus que la moitié de son poids.','L’eau chaude détend les muscles, la poussée soulage les articulations.']));}});}});
  box(3.4,0,9.3,3,.4,.6,'#c9a24b');npc(12.6,4,-Math.PI/2,{v:5,ic:'sports',say:['Pas de course au bord !','La balnéo, c’est parfait pour reprendre l’appui en douceur.']});npc(4,9.3,Math.PI,{pose:2,y:.4,v:5,solid:false});plant(13.3,9.2);},
musee(){room({t:X.hname||'Musée',ic:'museum',w:14,d:10,fk:'damier',f1:'#e6dfd0',f2:'#d5ccb9',wall:'#b5403f',band:'#e9dcc0',h:4.4});const L=films(),n=4;for(let k=0;k<n;k++){const f=L[(week()+k)%L.length],x=2+k*3.35;deco(x,1,.04,2.5,2.3,.07,'#c9a24b');pic(x,2.15,.09,2.25,2.05,cv(440,400,(c,W,H)=>scene(c,W*1.9,H,{...f,s:[{p:f.s[0].p,x:' '}]},0,1.2)));act({x,z:1.5,lx:x,lz:0,l:`Regarder « ${f.t} »`,ic:'visibility',y:.5,fn:()=>book(f)});}
  for(const x of[4,10]){box(x,0,5.2,.9,1,.9,'#f2ece0');sph(x,1.35,5.2,.3,x<5?'#c9a24b':'#8fa7b3');cyl(x,1,5.2,.1,.2,'#3d4650');}act({x:4,z:6.4,lz:5.2,l:'Le globe des découvertes',ic:'public',fn:()=>ask({ic:'museum',t:'Le quiz du musée'},aQ(),()=>{})});box(7,0,7,2.4,.42,.6,'#7b5a42');npc(6.5,7,Math.PI,{pose:2,y:.42,v:4,solid:false});npc(11.8,6.4,-2.5,{v:6,l:'Écouter le guide',ic:'record_voice_over',say:()=>rnd(rnd(L).s).x});plant(13.3,9.2);plant(.7,9.2);},
mairie(){room({t:'Mairie',ic:'account_balance',w:12,d:9,fk:'damier',f1:'#efe9dc',f2:'#d9cfb8',wall:'#e9e2d2',band:'#3d5a80',h:4.4});box(6,0,2.4,3,.8,1.1,'#6b3f26');box(6,.45,1.1,.8,1.1,.2,'#8e2437',{solid:false});for(const[x,c]of[[3.2,'#1f3f8f'],[3.6,'#fff'],[4,'#d63c3c']])deco(x,1,.3,.34,2,.04,c);sign(6,3.3,.04,4,.6,(X.city||'Mairie').toUpperCase(),'#3d5a80','#fff');
  act({x:6,z:3.7,lz:2,l:'T’asseoir au bureau du maire : budget',ic:'account_balance_wallet',fn:()=>X.panel('budget')});act({x:9.8,z:2.2,lz:.5,l:'Lire le journal de la ville',ic:'newspaper',fn:()=>X.panel('journal')});table(9.8,1.2,1.2,.6);deco(9.8,.76,1.2,.6,.03,.4,'#fff');counter(2.4,5.6,2.4,'#3d5a80');npc(2.4,4.9,0,{v:6,f:1.5,ic:'feedback',l:'Écouter les habitants',say:()=>X.mood()});npc(9.4,6,-2.4,{v:2,say:()=>X.mood()});plant(11.3,8.2,1.2);plant(.7,8.2,1.2);},
maison(){const C=rnd([['#f2e3d0','#c9573c'],['#dfeaf0','#3d6fb0'],['#e8ecd8','#5f8a4a']]);room({t:'Chez un habitant',ic:'home',w:8.5,d:7,fk:'bois',f1:'#c29a6b',f2:'#b08858',wall:C[0]});box(2.6,0,1.1,2.4,.45,.9,C[1]);deco(2.6,.45,.72,2.4,.55,.2,C[1]);table(2.6,2.7,1.2,.6);shelf(6.6,.25,2.2,0);deco(5,1.2,.05,1,.9,.04,'#bfe3f5',{lit:true});deco(2.6,.005,2.6,3,.015,2.4,'#e9dcc0');table(6.4,4.2,1.2,.9);chair(7.2,4.2,-Math.PI/2);chair(5.6,4.2,Math.PI/2);lampC(4.2,3.4);plant(7.9,6.2);deco(1,0,6.7,1,1.9,.3,'#8a6242');
  const n=npc(4.6,3.2,.2,{v:rnd([0,1,2,4,10]),ic:'forum',l:'Discuter avec ton hôte',say:()=>rnd(['Entre, entre ! Fais comme chez toi.',X.mood(),X.PN.thYes||'Quel plaisir de te voir !','Le quartier est si agréable.'])});npc(2.1,1.15,0,{pose:2,y:.45,solid:false,v:rnd([1,3,11])});
  act({x:2.6,z:3.5,lz:2.7,l:'Boire un thé ensemble',ic:'emoji_food_beverage',fn:()=>sit({x:3.2,y:.45,z:1.25,a:0,act:{l:'Écouter son histoire',ic:'forum',stay:1,fn:()=>{if(R.told){say(rnd(['Reviens quand tu veux !','Un peu plus de thé ?']),n);return;}ask({ic:X.PN.patIc||'healing',t:'« Toi qui t’y connais… »',sub:'Ton hôte te demande conseil'},aQ(),ok=>{if(ok&&R){R.told=1;say('Merci ! Tu es le bienvenu ici.',n);}});}}})});},
bureau(){room({t:'Bureaux',ic:'domain',w:12,d:8.5,fk:'moquette',f1:'#5c6b7a',f2:'#667686',wall:'#eef1f4',band:'#3d4f6b'});for(const x of[2.4,6,9.6])for(const z of[2.4,5]){table(x,z,1.8,.8,'#e9e2d2');deco(x,.76,z-.1,.7,.45,.05,'#20262c');deco(x,.8,z-.07,.62,.36,.01,'#8fd3ff',{lit:true});chair(x,z+.8,Math.PI,'#3d4f6b');if(Math.random()<.7&&x!==6)npc(x,z+.8,Math.PI,{pose:2,y:.42,v:6,solid:false});}
  act({x:6,z:6.6,lz:5,l:'Aider un collègue à réviser',ic:'quiz',fn:()=>ask({t:'Pause entre deux réunions'},aQ(),()=>{})});npc(10.8,6.8,-2.4,{v:6,say:['La machine à café est en panne… encore.','Tu viens pour le stage ?',`On recrute des ${X.PN.pros||'diplômés'} !`]});plant(.7,7.7);plant(11.3,.7);},
hall(){room({t:X.hname||'Accueil',ic:X.hic||'domain',w:10,d:7.5,f1:'#dfe3e6',f2:'#cdd3d8',wall:'#f1efe9',band:'#5b6b7a'});counter(5,2.2,3.4,'#5b6b7a');sign(5,2.8,.04,4.4,.7,(X.hname||'').toUpperCase(),'#2f3b4a','#fff');npc(5,1.4,0,{v:X.hid==='fire'||/landfill|incin|recycle|coal/.test(X.hid||'')?7:6,f:1.65,ic:'info',l:'Demander à l’accueil',say:()=>X.hdesc||'Bienvenue !'});for(let k=0;k<3;k++)chair(.6,3.6+k*.7,Math.PI/2);npc(.6,4.3,Math.PI/2,{pose:2,y:.42,solid:false});npc(8,4.6,-2.4,{say:()=>X.mood()});act({x:8.6,z:2,lz:0,l:'Voir les chiffres du bâtiment',ic:'monitoring',fn:()=>X.panel('inspect')});deco(8.6,1,.05,1.5,1.2,.05,'#12305c');plant(9.3,6.7);plant(.7,.8);
  act({x:3.2,z:5,l:'Donner un coup de main',ic:'handshake',fn:a=>hold({t:4,l:'Tu ranges les dossiers…',ic:'inventory_2',k:'bend',then:()=>{X.gain(30,0);rmAct(a);say('Voilà qui est fait !');}})});box(2.2,0,5,.6,.5,.5,'#b98c5f');}
};
function book(f){let i=0;const nx=()=>dlg({ic:'menu_book',t:esc(f.t),sub:`Page ${i+1} sur ${f.s.length}`,h:`<canvas width="640" height="280"></canvas><p>${esc(f.s[i].x)}</p>`,b:[{l:i<f.s.length-1?'Page suivante':'Une petite question',ic:'arrow_forward',fn:()=>{if(i<f.s.length-1){i++;nx();}else ask({ic:f.ic,t:esc(f.t)},{q:f.q,a:f.a,c:0,ex:f.ex},()=>{});}}]});
  nx();R.tick.push(function t(){const c=D_&&D_.el.querySelector('canvas');if(!c){return;}const x=c.getContext('2d'),s=f.s[i];const g=x.createLinearGradient(0,0,0,280);g.addColorStop(0,'#17324d');g.addColorStop(1,'#0b1522');x.fillStyle=g;x.fillRect(0,0,640,280);if(s.p)figure(x,320,232,58,s.p,R.t);else glyph(x,f.ic,320,140,130+Math.sin(R.t*2)*5,'#ffd166');});}
function carry(k){const g=new T.Group(),P=R.pl,m=c=>mat(c);let o;if(R.car)P.remove(R.car);if(k==='pop'){o=new T.Mesh(new T.CylinderGeometry(.17,.12,.3,12),m('#d63c3c'));g.add(o);for(let j=0;j<7;j++){const s=new T.Mesh(R.gs,m('#fff1c4'));s.scale.setScalar(.065);s.position.set(Math.sin(j)*.09,.17,Math.cos(j)*.09);g.add(s);}}else{o=new T.Mesh(new T.CylinderGeometry(.08,.06,.17,12),m('#fff'));g.add(o);}R.disp.push(o.geometry);g.scale.setScalar(U);g.position.set(.3*U,.6*U,.55*U);P.add(g);R.car=g;}
function mapSvg(L,me){const A=L.slice(0,8).concat(me?[Object.assign({me:1,n:'Tu es ici'},me)]:[]),x0=Math.min(...A.map(s=>s.x)),x1=Math.max(...A.map(s=>s.x)),z0=Math.min(...A.map(s=>s.z)),z1=Math.max(...A.map(s=>s.z)),k=Math.min(380/Math.max(4,x1-x0),90/Math.max(3,z1-z0)),P=s=>[230+(s.x-(x0+x1)/2)*k,62+(s.z-(z0+z1)/2)*k];const m=me?P(me):[230,62];
  return`<svg viewBox="0 0 460 124" class="cty-inmap" aria-hidden="true">${L.slice(0,8).map(s=>{const p=P(s);return`<path d="M${m[0]} ${m[1]}L${p[0]} ${p[1]}" stroke="#1f6fb5" stroke-width="4" stroke-linecap="round" opacity=".45"/>`;}).join('')}${A.map((s,i)=>{const p=P(s);return s.me?`<circle cx="${p[0]}" cy="${p[1]}" r="9" fill="#e63946" stroke="#fff" stroke-width="3"/>`:`<circle cx="${p[0]}" cy="${p[1]}" r="10" fill="#fff" stroke="#1f6fb5" stroke-width="3"/><text x="${p[0]}" y="${p[1]+4}" text-anchor="middle" font-size="11" font-weight="700" fill="#12305c">${i+1}</text>`;}).join('')}</svg>`;}
function trip(x,k){X=x;T=x.T;const L=x.stations();if(!L.length)return false;dlg({ic:'directions_bus',t:'Où veux-tu aller ?',sub:'Le bus arrive dans un instant.',wide:true,col:true,h:mapSvg(L,x.here),b:L.slice(0,8).map(s=>({l:esc(s.n),s:s.d+' m',ic:s.ic,fn:()=>x.board(s)})),close:()=>x.cancel()});return true;}
function open(x,k,o){X=x;T=x.T;wipe();ROOMS[ROOMS[k]?k:'hall'](o||{});R.kind=k;X.title(R.title,R.ic);
  const I={step,render,act:doAct,near:()=>R&&!R.hold&&!D_&&!R.bye?R.near:null,click,key,leave:()=>{if(R&&R.esc&&R.kind!=='rame')R.esc();else close(R&&R.kind==='rame'?o&&o.to:null);},kill:()=>wipe(),room:()=>R,busy:()=>!!D_,go};return I;}
/* ───────── L'habitant aux écouteurs : une musique inconnue, choisie d'après ce que tu écoutes ───────── */
const MUS={no:new Set(),id:new Map(),n:0};
const norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
function dz(path){return new Promise((res,rej)=>{const cb='_kcdz'+(++MUS.n),s=document.createElement('script'),end=()=>{delete window[cb];s.remove();},to=setTimeout(()=>{end();rej(new Error('lent'));},8000);window[cb]=d=>{clearTimeout(to);end();d&&!d.error?res(d.data||d):rej(new Error('vide'));};s.onerror=()=>{clearTimeout(to);end();rej(new Error('réseau'));};s.src='https://api.deezer.com/'+path+(path.includes('?')?'&':'?')+'output=jsonp&callback='+cb;document.head.appendChild(s);});}
async function taste(){let a=[],tr=[];try{const t=window.spTaste?await window.spTaste():null;if(t){a=t.artists||[];tr=t.tracks||[];}}catch(e){}
  try{const L=JSON.parse(localStorage.getItem('kp_mus_seen')||'[]');for(const q of L){a.push(q[0]);tr.push(q[1]);}}catch(e){}
  try{const m=window.kcMusicState&&window.kcMusicState();const v=m&&m.vt;if(v&&/ [-–—] /.test(v))a.unshift(v.split(/ [-–—] /)[0]);}catch(e){}
  const real=a.length>0;if(!real)a=['Ludovico Einaudi','Tycho','Nujabes','Bonobo','Hania Rani'];return{a:[...new Set(a.map(s=>String(s).split(/, | feat/)[0].trim()).filter(Boolean))],tr:new Set(tr.map(norm)),real};}
async function reco(){const t=await taste(),known=new Set(t.a.map(norm));for(let k=0;k<7;k++){const seed=rnd(t.a.slice(0,30));try{let id=MUS.id.get(seed);if(!id){const r=await dz('search/artist?limit=1&q='+encodeURIComponent(seed));id=r[0]&&r[0].id;if(!id)continue;MUS.id.set(seed,id);}
    const L=(await dz('artist/'+id+'/related?limit=15')).filter(x=>!known.has(norm(x.name)));if(!L.length)continue;const ar=rnd(L),T_=(await dz('artist/'+ar.id+'/top?limit=8')).filter(x=>!t.tr.has(norm(x.title))&&!MUS.no.has(x.id)&&x.preview);if(!T_.length)continue;const s=rnd(T_);MUS.no.add(s.id);return{t:s.title,ar:ar.name,cv:s.album&&s.album.cover_medium,pv:s.preview,seed,real:t.real};}catch(e){if(k>2)throw e;}}throw new Error('rien');}
function music(x,w){X=x;T=x.T;let au=null,res=false;const stop=()=>{if(au){au.pause();au=null;}if(res&&window.spotifyPlayPause){res=false;const g=window.spGetState&&window.spGetState();if(g&&!g.playing)window.spotifyPlayPause();}};
  const bye=()=>{stop();x.cancel();};const load=()=>{stop();dlg({ic:'headphones',t:'« Attends, écoute ça… »',sub:'Il cherche dans son téléphone',h:'<p class="ld"><span class="ms">progress_activity</span>Une musique que tu ne connais pas</p>',close:bye});
    reco().then(m=>{if(!D_)return;const g=window.spGetState&&window.spGetState(),on=!!(g&&g.on);const d=dlg({ic:'headphones',t:'« Tu connais ça ? »',sub:m.real?`Parce que tu écoutes <span translate="no">${esc(m.seed)}</span>`:'Lance une musique sur Spotify : il connaîtra mieux tes goûts',wide:true,close:bye,h:`<div class="mu" translate="no">${m.cv?`<img src="${esc(m.cv)}" alt="">`:''}<div><b>${esc(m.t)}</b><small>${esc(m.ar)}</small></div></div>`,
      b:[{l:'Écouter un extrait',ic:'play_arrow',keep:true,fn:b=>{if(au&&!au.paused){stop();b.querySelector('.ms').textContent='play_arrow';b.querySelector('span:last-child').textContent='Écouter un extrait';return;}if(g&&window.spGetState().playing){res=true;window.spotifyPlayPause();}au=new Audio(m.pv);au.volume=.8;au.onended=()=>{stop();if(b.isConnected){b.querySelector('.ms').textContent='replay';b.querySelector('span:last-child').textContent='Réécouter';}};au.play().catch(()=>x.toast('L’extrait ne se lance pas.','volume_off'));b.querySelector('.ms').textContent='pause';b.querySelector('span:last-child').textContent='Arrêter';}},
        on&&window.spAddTrack?{l:'Ajouter à ma file',ic:'queue_music',g:true,keep:true,fn:async b=>{b.disabled=true;const ok=await window.spAddTrack(m.t,m.ar);b.querySelector('span:last-child').textContent=ok?'Ajoutée':'Pas trouvée sur Spotify';}}:{l:'Ouvrir dans Spotify',ic:'open_in_new',g:true,keep:true,fn:()=>window.open('https://open.spotify.com/search/'+encodeURIComponent(m.t+' '+m.ar),'_blank','noopener')},
        {l:'Une autre',ic:'shuffle',g:true,keep:true,fn:load},{l:'Merci !',ic:'waving_hand',g:true,fn:()=>{stop();x.thanks(w,m);}}]});}).catch(()=>{if(D_)dlg({ic:'headphones',t:'« Zut, plus de réseau… »',h:'<p>Il n’arrive pas à retrouver le titre. Réessaie plus tard.</p>',b:[{l:'D’accord',fn:bye}],close:bye});});};load();}
return{open,trip,music,_reco:reco,kill:()=>wipe(),dlg:(x,o)=>{X=x;return dlg(o);},undlg,key,isDlg:()=>!!D_,kinds:Object.keys(ROOMS),_fig:figure};
})();
