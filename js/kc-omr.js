/* =========================================================
   kc-omr.js — v212 (26 déc. 2026) : lire une feuille cochée au stylo, à partir d'une photo (aucune IA, aucun affichage)
   La feuille imprimée (kc-papier.js) mesure W × H px. Quatre carrés noirs aux coins + une ligne de 32 cases noires ou blanches en haut :
   20 bits = numéro de la feuille, 5 bits = page, 7 bits = contrôle. La photo peut être tournée, penchée, mal éclairée.
   KOMR.bits(id,page) → [0|1 × 32] · KOMR.name(id) → « K7Q2 »
   KOMR.find(canvas) → {id, page, map(x,y) → point de la photo, img} ou null
   KOMR.read(F, [[x,y]…], côté) → [part d'encre 0-1 de chaque case]
   KOMR.pick([encre…]) → {i, sure} : i = réponse choisie, -1 = rien, case entièrement noircie = réponse annulée
   ========================================================= */
(function(G){
'use strict';
const W=718,H=1030,M=26,C=[[13,13],[W-13,13],[W-13,H-13],[13,H-13]],BX=199,BY=6,BW=10,BH=14,AZ='0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const crc=v=>{let c=0x5b;for(let i=24;i>=0;i--){const b=(v>>>i&1)^(c>>>6&1);c=(c<<1)&127;if(b)c^=0x09;}return c;};
const bits=(id,p)=>{const v=(id*32+p)>>>0,c=crc(v),o=[];for(let i=24;i>=0;i--)o.push(v>>>i&1);for(let i=6;i>=0;i--)o.push(c>>>i&1);return o;};
const unbits=b=>{let v=0,c=0;for(let i=0;i<25;i++)v=v*2+b[i];for(let i=25;i<32;i++)c=c*2+b[i];return crc(v)===c?{id:Math.floor(v/32),page:v%32}:null;};
const name=id=>[15,10,5,0].map(s=>AZ[id>>>s&31]).join('');
/* transformation qui envoie les 4 coins de la feuille sur 4 points de la photo */
function homo(P,Q){
  const A=[];for(let i=0;i<4;i++){const [x,y]=P[i],[u,v]=Q[i];A.push([x,y,1,0,0,0,-u*x,-u*y,u],[0,0,0,x,y,1,-v*x,-v*y,v]);}
  for(let i=0;i<8;i++){let p=i;for(let r=i+1;r<8;r++)if(Math.abs(A[r][i])>Math.abs(A[p][i]))p=r;if(Math.abs(A[p][i])<1e-9)return null;[A[i],A[p]]=[A[p],A[i]];
    for(let r=0;r<8;r++)if(r!==i){const f=A[r][i]/A[i][i];if(f)for(let c=i;c<9;c++)A[r][c]-=f*A[i][c];}}
  const h=A.map((r,i)=>r[8]/r[i]);return (x,y)=>{const d=h[6]*x+h[7]*y+1;return [(h[0]*x+h[1]*y+h[2])/d,(h[3]*x+h[4]*y+h[5])/d];};
}
/* gris = la plus sombre des 3 couleurs : un stylo bleu, noir ou rouge ressort pareil */
function gray(cv){const w=cv.width,h=cv.height,d=cv.getContext('2d',{willReadFrequently:true}).getImageData(0,0,w,h).data,g=new Uint8Array(w*h);for(let i=0,j=0;i<g.length;i++,j+=4)g[i]=Math.min(d[j],d[j+1],d[j+2]);return {g,w,h};}
function integral(I){const {g,w,h}=I,S=new Float64Array((w+1)*(h+1));for(let y=0;y<h;y++){let r=0;for(let x=0;x<w;x++){r+=g[y*w+x];S[(y+1)*(w+1)+x+1]=S[y*(w+1)+x+1]+r;}}return S;}
/* petite copie pour chercher les carrés */
function small(I,max){const k=Math.max(1,Math.max(I.w,I.h)/max),w=Math.floor(I.w/k),h=Math.floor(I.h/k),g=new Uint8Array(w*h),S=I.S||(I.S=integral(I)),q=I.w+1;for(let y=0;y<h;y++){const y0=Math.floor(y*k),y1=Math.max(y0+1,Math.floor((y+1)*k));for(let x=0;x<w;x++){const x0=Math.floor(x*k),x1=Math.max(x0+1,Math.floor((x+1)*k));g[y*w+x]=(S[y1*q+x1]-S[y0*q+x1]-S[y1*q+x0]+S[y0*q+x0])/((x1-x0)*(y1-y0));}}return {g,w,h,k};}
/* taches noires pleines et à peu près carrées, même vues de travers */
function squares(I,t){
  const {g,w,h}=I,S=integral(I),q=w+1,R=Math.round(Math.max(w,h)/14),B=new Uint8Array(w*h);
  for(let y=0;y<h;y++){const a=Math.max(0,y-R),b=Math.min(h,y+R+1);for(let x=0;x<w;x++){const c=Math.max(0,x-R),d=Math.min(w,x+R+1),m=(S[b*q+d]-S[a*q+d]-S[b*q+c]+S[a*q+c])/((b-a)*(d-c));if(g[y*w+x]<m*t)B[y*w+x]=1;}}
  const O=[],st=new Int32Array(w*h),mn=Math.pow(Math.min(w,h)*.011,2),mx=Math.pow(Math.max(w,h)*.07,2);
  for(let s=0;s<B.length;s++)if(B[s]===1){let n=0,p=0;st[p++]=s;B[s]=2;let sx=0,sy=0,xx=0,yy=0,xy=0;const x0=s%w,y0=s/w|0;
    while(p){const i=st[--p],x=i%w,y=i/w|0,X=x-x0,Y=y-y0;n++;sx+=X;sy+=Y;xx+=X*X;yy+=Y*Y;xy+=X*Y;
      if(x&&B[i-1]===1){B[i-1]=2;st[p++]=i-1;}if(x<w-1&&B[i+1]===1){B[i+1]=2;st[p++]=i+1;}if(y&&B[i-w]===1){B[i-w]=2;st[p++]=i-w;}if(y<h-1&&B[i+w]===1){B[i+w]=2;st[p++]=i+w;}}
    if(n<mn||n>mx)continue;const cx=sx/n,cy=sy/n,a=xx/n-cx*cx+1/12,b=yy/n-cy*cy+1/12,c=xy/n-cx*cy,det=a*b-c*c;if(det<=0)continue;
    const fill=n/(12*Math.sqrt(det)),tr=a+b,rt=Math.sqrt(Math.max(0,tr*tr/4-det)),el=(tr/2+rt)/Math.max(.01,tr/2-rt);
    if(fill<.86||fill>1.09||el>6)continue;O.push({x:(cx+x0)*I.k+I.k/2,y:(cy+y0)*I.k+I.k/2,n});}
  return O;
}
const at=(I,x,y)=>{x=Math.round(x);y=Math.round(y);return x<0||y<0||x>=I.w||y>=I.h?-1:I.g[y*I.w+x];};
function code(I,f){
  const V=[];for(let i=0;i<32;i++){let s=0,n=0;for(const dx of [.3,.5,.7])for(const dy of [.3,.5,.7]){const p=f(BX+(i+dx)*BW,BY+dy*BH),v=at(I,p[0],p[1]);if(v<0)return null;s+=v;n++;}V.push(s/n);}
  /* blanc et noir de référence, tout près : les carrés des coins et le papier au-dessus et au-dessous de la ligne */
  const pa=[];for(let i=0;i<32;i+=3)for(const y of [BY+BH+5,BY-3]){const p=f(BX+i*BW,y),v=at(I,p[0],p[1]);if(v>=0)pa.push(v);}
  const bl=[C[0],C[1]].map(c=>{const p=f(c[0],c[1]);return at(I,p[0],p[1]);});pa.sort((a,b)=>a-b);const wh=pa[Math.floor(pa.length*.6)],bk=(bl[0]+bl[1])/2;if(!(wh-bk>35))return null;
  const mid=(wh+bk)/2,b=V.map(v=>v<mid?1:0),s=b.reduce((x,y)=>x+y,0);if(s<4||s>29)return null;return unbits(b);
}
function find(cv,ok){
  const I=gray(cv);I.S=integral(I);
  for(const [max,t] of [[1100,.62],[1500,.72],[800,.5],[1100,.8]]){
    const A=squares(small(I,max),t).sort((a,b)=>b.n-a.n).slice(0,16),n=A.length;if(n<4)continue;
    const T=[];for(let a=0;a<n;a++)for(let b=a+1;b<n;b++)for(let c=b+1;c<n;c++)for(let d=c+1;d<n;d++){const Q=[A[a],A[b],A[c],A[d]],mxn=Math.max(...Q.map(q=>q.n)),mnn=Math.min(...Q.map(q=>q.n));if(mxn>mnn*5)continue;
      const cx=(Q[0].x+Q[1].x+Q[2].x+Q[3].x)/4,cy=(Q[0].y+Q[1].y+Q[2].y+Q[3].y)/4;Q.sort((p,q)=>Math.atan2(p.y-cy,p.x-cx)-Math.atan2(q.y-cy,q.x-cx));let ar=0;for(let i=0;i<4;i++){const p=Q[i],q=Q[(i+1)%4];ar+=p.x*q.y-q.x*p.y;}T.push([ar,Q]);}
    T.sort((a,b)=>b[0]-a[0]);
    for(const [ar,Q] of T.slice(0,700)){if(ar/2<I.w*I.h*.06)break;
      for(let r=0;r<4;r++){const P=[0,1,2,3].map(i=>{const q=Q[(i+r)%4];return [q.x,q.y];});const f=homo(C,P);if(!f)continue;const k=code(I,f);if(k&&(!ok||ok(k)))return {id:k.id,page:k.page,map:f,img:I};}}
  }
  return null;
}
/* part d'encre dans chaque case ; la case est d'abord recalée sur son contour imprimé (papier un peu courbé) */
function read(F,L,z){
  const I=F.img,O=[];
  for(const [x,y] of L){
    let bs=-1e9,bx=0,by=0;const line=(ox,oy,e)=>{let s=0,n=0;for(let i=0;i<=8;i++){const u=i/8*z;for(const p of [[x+ox+u,y+oy+e],[x+ox+u,y+oy+z-e],[x+ox+e,y+oy+u],[x+ox+z-e,y+oy+u]]){const q=F.map(p[0],p[1]),v=at(I,q[0],q[1]);if(v<0)continue;s+=v;n++;}}return n?s/n:255;};
    for(let oy=-5;oy<=5;oy++)for(let ox=-5;ox<=5;ox++){const s=line(ox,oy,-2.4)-line(ox,oy,.6)-(Math.abs(ox)+Math.abs(oy))*.6;if(s>bs){bs=s;bx=ox;by=oy;}}
    const V=[];for(let i=-9;i<=9;i++)for(const p of [[x+bx+z/2+i*1.6,y+by-4],[x+bx+z/2+i*1.6,y+by+z+4]]){const q=F.map(p[0],p[1]),v=at(I,q[0],q[1]);if(v>=0)V.push(v);}V.sort((a,b)=>a-b);const wh=V[Math.floor(V.length*.75)]||200;
    let d=0,n=0;const e=3;for(let j=0;j<14;j++)for(let i=0;i<14;i++){const q=F.map(x+bx+e+(i+.5)*(z-2*e)/14,y+by+e+(j+.5)*(z-2*e)/14),v=at(I,q[0],q[1]);if(v<0)continue;n++;if(v<wh*.76)d++;}
    O.push(n?d/n:0);
  }
  return O;
}
function pick(V){
  const on=V.map((v,i)=>[v,i]).filter(x=>x[0]>.07);if(!on.length)return {i:-1,sure:Math.max(0,...V)<.035};
  if(on.length===1)return {i:on[0][1],sure:on[0][0]>.1};
  /* deux cases : celle qui est entièrement noircie est annulée ; une trace légère à côté d'une vraie croix ne compte pas */
  const nf=on.filter(x=>x[0]<.8);if(nf.length===1&&on.length>1)return {i:nf[0][1],sure:on.every(x=>x===nf[0]||x[0]>.88)};
  on.sort((a,b)=>b[0]-a[0]);if(on[1][0]<.12&&on[0][0]>.2)return {i:on[0][1],sure:false};
  return {i:on[0][1],sure:false,many:on.map(x=>x[1])};
}
G.KOMR={W,H,M,C,BX,BY,BW,BH,bits,unbits,name,homo,find,read,pick};
})(typeof window!=='undefined'?window:globalThis);
