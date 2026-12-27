/* =========================================================
   kc-annee.js — v192 (24 déc. 2026) : « MON ANNÉE EN 60 SECONDES » (KLazy « annee »)
   kcAnnee(idPériode?) → choix de la période, puis le film : 13 scènes dessinées dans UN canvas 1080 × 1920 (28 mesures à 112 = 60 s),
   musique fabriquée sur place (Mus), avance au doigt ou au clavier, image PNG, vidéo (MediaRecorder, son compris).
   collect(p) = tous les chiffres d'une période ; perso(d) = personnalité ; scenes(d) = la liste {k,bars,bg,draw(x,t,T),say}.
   Une scène sans données est retirée. Journal des réponses et périodes : kc-an.js (kcAn). Styles : kc-annee.css (.kan-*).
   ========================================================= */
(function(){
'use strict';
const W=window,D=document,$=id=>D.getElementById(id),A=W.kcAn;
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const LS=(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v);}catch(e){return d;}},SS=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}};
const note=(m,t)=>{if(typeof showNotif==='function')showNotif(m,t||'ok');};
const nb=n=>Math.round(n||0).toLocaleString('fr-FR').replace(/\u202f/g,'\u00a0'),pl=(n,w,p)=>nb(n)+'\u00a0'+(n>1?(p||w+'s'):w);
const plain=h=>{const e=D.createElement('div');e.innerHTML=String(h||'').replace(/<br\s*\/?>/gi,' ');return (e.textContent||'').replace(/\$([^$]*)\$/g,'$1').replace(/\s+/g,' ').trim();};
const cl=(v,a,b)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t,PI=Math.PI,TAU=PI*2;
const out=t=>1-Math.pow(1-cl(t,0,1),3),expo=t=>t>=1?1:t<=0?0:1-Math.pow(2,-10*t),back=t=>{t=cl(t,0,1);const c=1.7;return 1+(c+1)*Math.pow(t-1,3)+c*Math.pow(t-1,2);};
const MOIS=['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'],JOUR=['dimanche','lundi','mardi','mercredi','jeudi','vendredi','samedi'];
const D_=k=>new Date(k+'T12:00:00'),fD=k=>{const d=D_(k);return (d.getDate()===1?'1er':d.getDate())+' '+MOIS[d.getMonth()];},addD=(k,n)=>{const d=D_(k);d.setDate(d.getDate()+n);return A.dk(d);};
const dur=s=>{const m=Math.round(s/60);return m<60?m+' min':Math.floor(m/60)+' h'+(m%60?' '+String(m%60).padStart(2,'0'):'');};

/* ═════════ LES CHIFFRES ═════════ */
function days(a,b){const o=A.all(),R={};for(const k in o)if(k>=a&&k<=b){const x={n:0,k:0,s:0,h:{},c:{}};for(const d in o[k]){const y=o[k][d];x.n+=y.n||0;x.k+=y.k||0;x.s+=y.s||0;for(const t of['h','c'])for(const z in y[t]||{}){const q=x[t][z]||(x[t][z]=[0,0]);q[0]+=y[t][z][0];q[1]+=y[t][z][1];}}R[k]=x;}return R;}
function collect(p){
  const today=A.dk(new Date()),b=p.b<today?p.b:today,J=days(p.a,b),m=kcDayMap(KC_ALLK),d={p,a:p.a,b,live:p.b>=today,J};
  /* volumes */
  d.cnt={};d.tot=0;let act=[];for(const k in m)if(k>=p.a&&k<=b&&m[k]>0){d.cnt[k]=m[k];d.tot+=m[k];act.push(k);}act.sort();
  d.kinds={};act.forEach(k=>{const x=kcDayParts(k);for(const t in x)if(x[t]>0)d.kinds[t]=(d.kinds[t]||0)+x[t];});
  const L=Math.round((D_(p.a)-D_(prevA(p)))/864e5);d.prev=0;{const a2=prevA(p),b2=addD(b,-L);for(const k in m)if(k>=a2&&k<=b2&&k<p.a)d.prev+=m[k]||0;}
  /* régularité */
  d.active=act.length;d.first=act[0]||p.a;d.span=Math.max(1,Math.round((D_(b)-D_(p.a))/864e5)+1);d.used=Math.max(1,Math.round((D_(b)-D_(d.first))/864e5)+1);
  d.streak=0;let run=0,pr='';act.forEach(k=>{run=pr&&addD(pr,1)===k?run+1:1;pr=k;d.streak=Math.max(d.streak,run);});
  d.best=act.reduce((x,k)=>!x||d.cnt[k]>d.cnt[x]?k:x,'');d.avg=d.active?d.tot/d.active:0;
  const wd=Array(7).fill(0);act.forEach(k=>wd[D_(k).getDay()]+=d.cnt[k]);d.wd=wd;d.wdBest=wd.indexOf(Math.max(...wd));
  /* réussite, temps, heures, cours */
  d.n=0;d.k=0;d.s=0;d.h=Array.from({length:24},()=>[0,0]);const C={};
  for(const k in J){const x=J[k];d.n+=x.n;d.k+=x.k;d.s+=x.s;for(const h in x.h){d.h[h][0]+=x.h[h][0];d.h[h][1]+=x.h[h][1];}for(const c in x.c){const q=C[c]||(C[c]=[0,0]);q[0]+=x.c[c][0];q[1]+=x.c[c][1];}}
  d.ok=d.n>=10?d.k/d.n:null;const H=d.h.map(x=>x[0]),hs=H.reduce((a,b)=>a+b,0);d.hs=hs;d.hPeak=hs>=20?H.indexOf(Math.max(...H)):null;
  if(d.hPeak!=null){const g=(a)=>[0,1,2].reduce((t,i)=>t+H[(a+i+23)%24],0);d.hShare=g(d.hPeak)/hs;const min=Math.max(20,hs*.04);let bh=null;d.h.forEach((x,i)=>{if(x[0]>=min){const r=x[1]/x[0];if(bh==null||r>d.h[bh][1]/d.h[bh][0])bh=i;}});d.hBest=bh;d.night=[21,22,23,0,1,2,3,4].reduce((t,i)=>t+H[i],0)/hs;d.morn=[5,6,7,8,9].reduce((t,i)=>t+H[i],0)/hs;}
  /* matières (dossiers) : le journal, sinon les questions vues pendant la période */
  const F=Object.fromEntries((folders||[]).map(f=>[f.id,f.name])),cf=Object.fromEntries((courses||[]).map(c=>[c.id,c]));let S={};const put=(cid,n,k)=>{const c=cf[cid];if(!c)return;const id=F[c.folderId]?c.folderId:c.id,o=S[id]||(S[id]={id,name:F[c.folderId]||c.name,n:0,k:0});o.n+=n;o.k+=k;};
  for(const c in C)put(c,C[c][0],C[c][1]);let sum=Object.values(S).reduce((t,o)=>t+o.n,0);
  const Q=Object.fromEntries((questions||[]).map(q=>[q.id,q])),seen=[];for(const id in diffData){const x=diffData[id];if(!x||!x.lastDate||!x.attempts||!Q[id])continue;const t=x.lastAt?new Date(x.lastAt):new Date(x.lastDate);if(isNaN(t))continue;const k=A.dk(t);if(k>=p.a&&k<=b)seen.push([Q[id],x,k]);}
  if(sum<d.n*.5&&seen.length>=10){S={};seen.forEach(([q,x])=>put(q.courseId,x.attempts,x.attempts-x.errors));}
  d.sub=Object.values(S).filter(o=>o.n>0).sort((a,b)=>b.n-a.n);const sure=d.sub.filter(o=>o.n>=15).map(o=>Object.assign({r:o.k/o.n},o)).sort((a,b)=>b.r-a.r);d.top=sure[0]||null;d.low=sure.length>1?sure[sure.length-1]:null;
  /* progression : réussite par semaine (au moins 10 réponses) */
  const wk={};for(const k in J){const w=Math.floor((D_(k)-D_(p.a))/6048e5),o=wk[w]||(wk[w]=[0,0,k]);o[0]+=J[k].n;o[1]+=J[k].k;}d.wk=Object.keys(wk).map(Number).sort((a,b)=>a-b).filter(w=>wk[w][0]>=10).map(w=>({w,r:wk[w][1]/wk[w][0],n:wk[w][0],d:wk[w][2]}));
  if(d.wk.length>=3){const h=Math.max(1,Math.floor(d.wk.length/3)),av=L=>L.reduce((t,x)=>t+x.r*x.n,0)/L.reduce((t,x)=>t+x.n,0);d.r0=av(d.wk.slice(0,h));d.r1=av(d.wk.slice(-h));}
  /* la question vaincue, celles qui résistent encore */
  const beat=seen.filter(([q,x])=>x.lastCorrect===true&&x.errors>=2).sort((a,b)=>b[1].errors-a[1].errors)[0];if(beat)d.beat={q:plain(beat[0].question),e:beat[1].errors,d:beat[2],a:plain((beat[0].answers||[])[beat[0].correct])};d.solved=seen.filter(([q,x])=>x.lastCorrect===true&&x.errors>=1).length;
  d.nem=(questions||[]).filter(q=>{const x=diffData[q.id];return x&&x.attempts&&x.lastCorrect===false&&(typeof isQActive!=='function'||isQActive(q));}).sort((a,b)=>diffData[b.id].errors-diffData[a.id].errors);
  /* oral, schémas, ville, monument */
  try{const o=ls('kcu_orals',[]);const x=(Array.isArray(o)?o:[]).filter(h=>{const k=A.dk(new Date(h.at));return k>=p.a&&k<=b;});d.or=x.length;d.orS=x.reduce((t,h)=>t+(h.dur||0),0);d.s+=d.orS;}catch(e){d.or=0;}
  try{const c=ls('kcu_city_meta',null);if(c&&c.pop>0)d.city={name:c.name,pop:Math.round(c.pop)};}catch(e){}
  try{d.cht=kcChantier.info();}catch(e){}
  let nm='';try{nm=(localStorage.getItem('kp_firstname')||'').trim()||(typeof gamDisplayName==='function'?gamDisplayName():'')||'';if(nm==='Étudiant'||nm==='Utilisateur')nm='';}catch(e){}d.name=nm.trim().split(/\s+/)[0]||'';
  d.pe=perso(d);return d;
}
const prevA=p=>{if(p.year)return (p.y-1)+'-09-01';const L=A.periods(p.y),i=L.findIndex(x=>x.id===p.id);return i>0?L[i-1].a:A.periods(p.y-1)[L.length-2].a;};

function perso(d){
  const T={reg:cl(d.active/Math.max(7,d.used)*7/5,0,1),pre:d.ok==null?0:d.ok,end:cl(d.avg/60,0,1),cur:cl(d.sub.length/7,0,1)},fl=(d.kinds.f||0)/(d.tot||1),an=(d.kinds.a||0)/(d.tot||1);
  const mx=d.best?d.cnt[d.best]/(d.tot||1):0,P=[
    ['hibou','Le Hibou','#1B2A78','#FFD23F','#b98a5e',d.night>.38?.7+d.night*.6:0,`${Math.round((d.night||0)*100)} % de tes réponses tombent après 21 h.`],
    ['poussin','Le Lève-tôt','#FF9F1C','#17124A','#ffd84a',d.morn>.28?.75+d.morn*.8:0,`${Math.round((d.morn||0)*100)} % de tes réponses avant 10 h.`],
    ['abeille','Le Métronome','#F5B700','#17124A','#ffc93c',d.active/d.used>.5?.55+d.active/d.used*.6:0,`Tu révises ${(d.active/d.used*7).toFixed(1).replace('.',',')} jours par semaine.`],
    ['renard','La Précision','#E4572E','#FFF3D6','#f08a4b',d.ok>.8?.4+d.ok*.65:0,`${Math.round((d.ok||0)*100)} % de bonnes réponses.`],
    ['tigre','Le Sprint','#D81E5B','#FFD23F','#ff9a3c',mx>.16||(d.avg>70&&d.active/d.used<.4)?.72+mx:0,`Tes grosses journées font tout : ${nb(d.best?d.cnt[d.best]:0)} réponses en un seul jour.`],
    ['dragon','L’Acharnement','#0B7A5E','#FFD23F','#6fd08c',d.solved>=25?.62+Math.min(.35,d.solved/400):0,`${nb(d.solved)} questions ratées, puis réussies.`],
    ['elephant','La Mémoire','#5B7DB1','#FFF3D6','#a9bbd6',fl>.4?.6+fl*.5:0,`${Math.round(fl*100)} % de tes révisions passent par les flashcards.`],
    ['lion','Le Grand Jour','#C9480B','#FFE08A','#f6b84a',an>.45?.55+an*.5:0,`${Math.round(an*100)} % d’annales : tu t’entraînes comme à l’examen.`],
    ['raton','La Curiosité','#00798C','#FFD23F','#9aa7b8',d.sub.length>=5?.5+d.sub.length*.045:0,`${d.sub.length} matières travaillées en parallèle.`],
    ['robot','La Voix','#6A2FD0','#FFD23F','#b7a5ff',d.or>=5?.8+Math.min(.3,d.or/60):0,`${d.or} oraux passés avec l’IA.`],
    ['chat','L’Instinct','#2B1FE0','#FFD23F','#ff9fb6',.3,'Tu révises à ton rythme, quand c’est le bon moment.']].sort((a,b)=>b[5]-a[5])[0];
  return {sp:P[0],n:P[1],bg:P[2],ac:P[3],col:P[4],why:P[6],T};
}

/* ═════════ DESSIN ═════════ */
const F1='"Bricolage Grotesque","Geist",system-ui,sans-serif',F2='"Geist",system-ui,sans-serif',WW=1080,HH=1920,MX=84,BAR=60/28,BEAT=BAR/4;
const ft=(s,w,f)=>`${w||800} ${s}px ${f||F1}`;
function wrap(x,s,w){const o=[];String(s).split('\n').forEach(par=>{let l='';par.split(' ').forEach(k=>{const t=l?l+' '+k:k;if(l&&x.measureText(t).width>w){o.push(l);l=k;}else l=t;});o.push(l);});return o;}
/* texte qui monte mot par mot ; rend la hauteur prise */
function say(x,s,X,Y,size,col,t,o){o=o||{};const w=o.w||WW-MX*2,max=o.max||4;let L;for(;;){x.font=ft(size,o.we,o.f);x.letterSpacing=(o.ls==null?-size*.022:o.ls)+'px';L=wrap(x,s,w);if((L.length<=max&&Math.max(...L.map(l=>x.measureText(l).width))<=w+2)||size<26)break;size*=.94;}
  if(L.length>max){L=L.slice(0,max);L[max-1]=L[max-1].replace(/\s*\S*$/,'')+' …';}const lh=size*(o.lh||1.06);x.fillStyle=col;x.textBaseline='alphabetic';let i=0;const al=o.al||'left';x.textAlign='left';
  L.forEach((l,r)=>{const lw=x.measureText(l).width;let cx=al==='center'?X-lw/2:al==='right'?X-lw:X;l.split(' ').forEach(k=>{const q=out((t-(o.t0||0)-i*.045)/.42);i++;if(q>0){x.globalAlpha=q*(o.a==null?1:o.a);x.fillText(k,cx,Y+size*.78+r*lh+(1-q)*size*.55);}cx+=x.measureText(k+' ').width;});});x.globalAlpha=1;x.letterSpacing='0px';return {h:L.length*lh,size,n:L.length};}
function num(x,v,X,Y,size,col,t,o){o=o||{};const q=expo((t-(o.t0||0))/1.5),s=(o.f?o.f(v*q):nb(v*q))+(o.u||''),full=(o.f?o.f(v):nb(v))+(o.u||'');x.font=ft(size);x.letterSpacing=-size*.04+'px';while(x.measureText(full).width>(o.w||WW-MX*2)&&size>60){size*=.95;x.font=ft(size);x.letterSpacing=-size*.04+'px';}
  x.globalAlpha=out((t-(o.t0||0))/.25);x.fillStyle=col;x.textAlign=o.al||'left';x.textBaseline='alphabetic';x.fillText(s,X,Y+size*.78);x.globalAlpha=1;x.letterSpacing='0px';x.textAlign='left';return size;}
const rr=(x,X,Y,w,h,r)=>{x.beginPath();x.roundRect(X,Y,Math.max(0,w),Math.max(0,h),Math.min(r,Math.max(0,w)/2,Math.max(0,h)/2));};
const disc=(x,X,Y,r,c)=>{if(r<=0)return;x.fillStyle=c;x.beginPath();x.arc(X,Y,r,0,TAU);x.fill();};
const pulse=T=>{const b=(T/BEAT)%1;return Math.pow(1-b,3);};
const rnd=n=>{const s=Math.sin(n*127.1+11.7)*43758.5453;return s-Math.floor(s);};
const KN={q:['QCM','#2B1FE0'],a:['Annales','#FF5C8A'],f:['Flashcards','#00A87E'],m:['Cartes et schémas','#FF7A1A'],v:['Ville','#17124A'],o:['Oral','#8A2FD0']};

function scenes(d){
  const S=[],P=d.p,IM=d.IM||{},per=P.year?'ton année':'ton '+P.n.toLowerCase(),add=(k,bars,bg,ink,say_,draw)=>S.push({k,bars,bg,ink,say:say_,draw});
  /* 1. ouverture : les quatre réponses tombent et s'empilent */
  add('intro',2,'#2B1FE0','#fff',`${per} en 60 secondes`,(x,t,T)=>{const C=['#FFD23F','#FF5C8A','#7CF0C4','#fff'],N='ABCD';for(let i=0;i<20;i++){const c=i%4,r=Math.floor(i/4),q=back((t-.1-i*.045)/.55),y1=HH-150-r*206,X=MX+110+c*234,Y=mix(-260,y1,q);if(t<.1+i*.045)continue;const k=(c+r*3)%4;disc(x,X,Y,94+pulse(T)*5*((i+Math.floor(T/BEAT))%3===0?1:0),C[k]);x.fillStyle='#17124A';x.font=ft(92);x.textAlign='center';x.textBaseline='middle';x.fillText(N[k],X,Y+6);}
    x.fillStyle='#2B1FE0';const g=x.createLinearGradient(0,620,0,1060);g.addColorStop(0,'#2B1FE0');g.addColorStop(1,'rgba(43,31,224,0)');x.fillRect(0,0,WW,620);x.fillStyle=g;x.fillRect(0,620,WW,440);
    let y=250;if(d.name){say(x,d.name+',',MX,y,84,'#FFD23F',t,{max:1});y+=112;}const a=say(x,per,MX,y,168,'#fff',t,{t0:.15,max:2,lh:.98});say(x,'en 60 secondes',MX,y+a.h+16,112,'#fff',t,{t0:.4,max:1});});
  /* 2. le total : un mur de briques */
  const ks=Object.keys(d.kinds).sort((a,b)=>d.kinds[b]-d.kinds[a]),cards=(d.kinds.f||0)>0;
  add('total',2,'#FFD23F','#17124A',`${nb(d.tot)} réponses`,(x,t,T)=>{say(x,'Tu as répondu',MX,230,72,'#17124A',t,{max:1});num(x,d.tot,MX-8,320,330,'#17124A',t,{t0:.2});say(x,cards?'fois à une question ou une carte.':'fois à une question.',MX,650,72,'#17124A',t,{t0:.5});
    if(d.prev>=30){const v=Math.round((d.tot/d.prev-1)*100);if(Math.abs(v)>=3)say(x,v>0?`${nb(v)} % de plus que ${P.year?'l’an dernier':'la période d’avant'}`:`${nb(-v)} % de moins que ${P.year?'l’an dernier':'la période d’avant'}`,MX,840,46,'#17124A',t,{t0:1.6,we:600,f:F2,a:.8});}
    const R=9,Cn=9,g=12,bw=(WW-MX*2-g*(Cn-1))/Cn,bh=62,tot=R*Cn;let seq=[];ks.forEach(k=>{const n=Math.max(1,Math.round(d.kinds[k]/d.tot*tot));for(let i=0;i<n;i++)seq.push(k);});seq=seq.slice(0,tot);while(seq.length<tot)seq.push(ks[0]);
    seq.forEach((k,i)=>{const r=Math.floor(i/Cn),c=i%Cn,s=.7+i*.028;if(t<s)return;const q=out((t-s)/.32),Y=HH-300-(r+1)*(bh+g),of=r%2?bw/2:0;let X=MX+c*(bw+g)-of,w=bw;if(r%2&&c===0){X=MX;w=bw/2;}x.fillStyle=(KN[k]||KN.q)[1];rr(x,X,mix(Y-500,Y,q),w,bh,12);x.fill();if(r%2&&c===Cn-1){rr(x,X+bw+g,mix(Y-500,Y,q),bw/2,bh,12);x.fill();}});
    let X=MX,Y=HH-262;ks.slice(0,5).forEach((k,i)=>{const q=out((t-1.8-i*.12)/.4);if(q<=0)return;x.globalAlpha=q;x.font=ft(38,600,F2);const s=`${KN[k][0]} ${nb(d.kinds[k])}`,w=x.measureText(s).width+42;if(X+w>WW-MX){X=MX;Y+=58;}disc(x,X+13,Y+22,13,KN[k][1]);x.fillStyle='#17124A';x.textBaseline='middle';x.fillText(s,X+38,Y+24);X+=w+34;x.globalAlpha=1;});});
  /* 3. le temps */
  if(d.s>=1200)add('temps',2,'#0B7A5E','#fff',`${dur(d.s)} de révision`,(x,t,T)=>{const h=d.s/3600,cx=WW/2,cy=1210,R=400;say(x,'Tu as passé',MX,230,72,'#fff',t,{max:1});if(h>=2)num(x,h,MX-6,320,300,'#B8F26B',t,{t0:.15,f:v=>nb(v),u:' h'});else num(x,d.s/60,MX-6,320,300,'#B8F26B',t,{t0:.15,u:' min'});say(x,'à réviser.',MX,600,72,'#fff',t,{t0:.4,max:1});
    const q=out((t-.3)/.6);x.save();x.translate(cx,cy);x.scale(q,q);disc(x,0,0,R+26,'#075C46');disc(x,0,0,R,'#fff');for(let i=0;i<60;i++){const a=i/60*TAU,l=i%5?18:46;x.save();x.rotate(a);x.fillStyle=i%5?'#A9CFC2':'#0B3B2E';rr(x,-(i%5?3:7),-R+22,i%5?6:14,l,7);x.fill();x.restore();}
    const e=expo((t-.4)/3.4),turn=h>10?10.17:Math.max(1.2,h),am=e*turn*TAU,ah=e*turn*TAU/12;x.fillStyle='rgba(184,242,107,.55)';x.beginPath();x.moveTo(0,0);x.arc(0,0,R-86,-PI/2,-PI/2+ah);x.fill();for(const [a,l,w,c] of[[ah,210,30,'#0B3B2E'],[am,312,20,'#0B7A5E']]){x.save();x.rotate(a);x.fillStyle=c;rr(x,-w/2,-l,w,l+34,w/2);x.fill();x.restore();}disc(x,0,0,30,'#FF6B4A');x.restore();
    const f=h/2;say(x,f>=2?`L’équivalent de ${nb(f)} films de deux heures.`:h>=1?`Soit ${pl(Math.round(h*60/40),'épisode')} de série de 40 minutes.`:'Le début d’une belle habitude.',cx,HH-262,54,'#fff',t,{t0:1.1,al:'center',we:600,f:F2,lh:1.2});});
  /* 4. la régularité : tous les jours de la période */
  add('jours',2,'#FF6B4A','#2A0A1E',`${pl(d.active,'jour')} de révision, série de ${pl(d.streak,'jour')}`,(x,t,T)=>{const n=d.span,mxv=Math.max(...Object.values(d.cnt),1);say(x,'Tu es revenu',MX,230,72,'#2A0A1E',t,{max:1});const s=num(x,d.active,MX-6,320,300,'#fff',t,{t0:.15,u:d.active>1?' jours':' jour'});say(x,`sur ${nb(n)}.`,MX,330+s+10,72,'#2A0A1E',t,{t0:.4,max:1});
    const w=WW-MX*2,h=760,cols=Math.ceil(Math.sqrt(n*w/h)),rows=Math.ceil(n/cols),c=Math.min(w/cols,h/rows),g=c*.16,X0=MX+(w-c*cols)/2,Y0=760;for(let i=0;i<n;i++){const k=addD(P.a,i),v=d.cnt[k]||0,q=back((t-.35-i/n*1.5)/.35);if(q<=0)continue;const X=X0+(i%cols)*c+c/2,Y=Y0+Math.floor(i/cols)*c+c/2,s2=(c-g)*q;x.fillStyle=v?v>mxv*.55?'#FFD23F':v>mxv*.2?'#fff':'#FFD3C6':'rgba(42,10,30,.16)';rr(x,X-s2/2,Y-s2/2,s2,s2,s2*.28);x.fill();}
    say(x,d.streak>2?`Ta plus longue série : ${d.streak} jours d’affilée.`:`Ton jour préféré : le ${JOUR[d.wdBest]}.`,MX,HH-300,56,'#2A0A1E',t,{t0:1.5,we:600,f:F2,lh:1.2,max:2});});
  /* 5. le plus gros jour : un soleil */
  if(d.best&&d.active>=3)add('jour',2,'#17124A','#fff',`Ton plus gros jour : ${fD(d.best)}, ${nb(d.cnt[d.best])} réponses`,(x,t,T)=>{const cx=WW/2,cy=1090,e=D_(d.best);x.save();x.translate(cx,cy);x.rotate(T*.12);for(let i=0;i<20;i++){x.rotate(TAU/20);x.fillStyle=i%2?'#FF5C8A':'#FFD23F';const L=out((t-.1)/.7)*(i%2?500:560);x.beginPath();x.moveTo(0,0);x.lineTo(-L*.1,-L);x.lineTo(L*.1,-L);x.fill();}x.restore();disc(x,cx,cy,(350+pulse(T)*14)*back((t-.1)/.6),'#17124A');
    say(x,'Ton plus gros jour',MX,220,64,'#fff',t,{max:1,we:700});say(x,`Le ${JOUR[e.getDay()]} ${fD(d.best)}`,MX,308,112,'#FFD23F',t,{t0:.2,max:2,lh:1});
    num(x,d.cnt[d.best],cx,cy-170,270,'#fff',t,{t0:.35,al:'center',w:580});say(x,'réponses',cx,cy+90,64,'#fff',t,{t0:.7,al:'center',max:1});const r=d.cnt[d.best]/d.avg;if(r>=1.5)say(x,`${r.toFixed(1).replace('.',',').replace(',0','')} fois plus que d’habitude.`,cx,HH-282,56,'#fff',t,{t0:1.1,al:'center',we:600,f:F2});});
  /* 6. l'heure */
  if(d.hPeak!=null)add('heure',2,'#8FD3FF','#0F1A4F',`Ton heure : ${d.hPeak} h`,(x,t,T)=>{const cx=WW/2,cy=1130,mxv=Math.max(...d.h.map(z=>z[0]));say(x,'Ton heure à toi',MX,230,72,'#0F1A4F',t,{max:1});num(x,d.hPeak,MX-6,318,280,'#2B1FE0',t,{t0:.15,u:' h'});
    disc(x,cx,cy,178,'#fff');for(let i=0;i<24;i++){const v=d.h[i][0]/mxv,q=back((t-.3-i*.03)/.5),L=(24+v*280)*q*(i===d.hPeak?1+pulse(T)*.05:1);x.save();x.translate(cx,cy);x.rotate(i/24*TAU);x.fillStyle=i===d.hPeak?'#FF6B4A':d.h[i][0]?'#2B1FE0':'rgba(15,26,79,.14)';rr(x,-21,-196-L,42,L,21);x.fill();x.restore();}
    x.fillStyle='#0F1A4F';x.textAlign='center';x.textBaseline='middle';x.font=ft(44,700,F2);[[0,-1,'0 h'],[1,0,'6 h'],[0,1,'12 h'],[-1,0,'18 h']].forEach(z=>x.fillText(z[2],cx+z[0]*116,cy+z[1]*122));x.textAlign='left';
    const b=d.hBest,rb=b==null?0:Math.round(d.h[b][1]/d.h[b][0]*100),rp=Math.round(d.h[d.hPeak][1]/Math.max(1,d.h[d.hPeak][0])*100);say(x,b!=null&&b!==d.hPeak&&rb-rp>=4?`Mais tu réussis mieux vers ${b} h : ${rb} % de bonnes réponses.`:`${Math.round(d.hShare*100)} % de tes réponses tombent autour de cette heure.`,cx,HH-290,54,'#0F1A4F',t,{t0:1.2,al:'center',we:600,f:F2,lh:1.2,max:2});});
  /* 7. les matières */
  if(d.sub.length)add('matieres',2,'#FF5C8A','#2A0620',`Ta matière : ${d.sub[0].name}`,(x,t,T)=>{const L=d.sub.slice(0,5);say(x,L.length>1?'Ta matière du moment':'Tu as travaillé',MX,230,64,'#2A0620',t,{max:1,we:700});const a=say(x,L[0].name,MX,318,128,'#fff',t,{t0:.15,max:3,lh:1});const y0=Math.max(720,318+a.h+80),h=Math.min(150,(HH-340-y0)/L.length-54);
    L.forEach((o,i)=>{const s=.5+i*.16,q=out((t-s)/.8),Y=y0+i*(h+62);if(t<s)return;const w=(WW-MX*2)*o.n/L[0].n;x.fillStyle='rgba(42,6,32,.14)';rr(x,MX,Y+50,WW-MX*2,h,h*.3);x.fill();x.fillStyle=i?'#2A0620':'#FFD23F';rr(x,MX,Y+50,Math.max(h*.6,w*q),h,h*.3);x.fill();x.globalAlpha=q;x.fillStyle='#2A0620';x.font=ft(40,700,F2);x.textBaseline='alphabetic';let nm=o.name;while(x.measureText(nm).width>620&&nm.length>4)nm=nm.slice(0,-2);if(nm!==o.name)nm+='…';x.fillText(nm,MX,Y+36);x.textAlign='right';x.font=ft(40,600,F2);x.fillText(o.n>=10?`${nb(o.n)} · ${Math.round(o.k/o.n*100)} %`:nb(o.n),WW-MX,Y+36);x.textAlign='left';x.globalAlpha=1;});
    if(d.top&&d.sub.length>1)say(x,`La mieux maîtrisée : ${d.top.name}, ${Math.round(d.top.r*100)} %.`,MX,HH-262,50,'#2A0620',t,{t0:1.6,we:600,f:F2,lh:1.2,max:2});});
  /* 8. la progression */
  if(d.r0!=null)add('progres',2,'#F7F1E1','#17124A','Ta progression',(x,t,T)=>{const v=Math.round(d.r1*100)-Math.round(d.r0*100),up=v>=0;say(x,up?'Tu as gagné':'Ta réussite',MX,230,72,'#17124A',t,{max:1});if(v)num(x,Math.abs(v),MX-6,318,300,up?'#00A87E':'#FF6B4A',t,{t0:.15,u:Math.abs(v)>1?' points':' point',f:z=>(up?'+':'−')+nb(z)});else say(x,'Tout droit',MX,330,190,'#00A87E',t,{t0:.15,max:1});
    say(x,up?`de réussite : de ${Math.round(d.r0*100)} % à ${Math.round(d.r1*100)} %.`:`De ${Math.round(d.r0*100)} % à ${Math.round(d.r1*100)} % : souvent le signe de chapitres plus durs.`,MX,590,56,'#17124A',t,{t0:.5,we:600,f:F2,lh:1.2,max:3});
    const X0=MX+20,X1=WW-MX-20,Y0=1560,Y1=930,lo=Math.min(...d.wk.map(z=>z.r)),hi=Math.max(...d.wk.map(z=>z.r)),a=Math.max(0,lo-.08),b=Math.min(1,hi+.06),pt=d.wk.map((z,i)=>[mix(X0,X1,i/(d.wk.length-1)),mix(Y0,Y1,(z.r-a)/(b-a||1)),z]);const q=out((t-.4)/1.7);x.strokeStyle='rgba(23,18,74,.1)';x.lineWidth=4;for(let i=0;i<4;i++){const Y=mix(Y0,Y1,i/3);x.beginPath();x.moveTo(X0,Y);x.lineTo(X1,Y);x.stroke();}
    x.save();x.beginPath();x.rect(0,0,mix(X0-40,X1+60,q),HH);x.clip();const path=()=>{x.beginPath();pt.forEach((p,i)=>{if(!i)x.moveTo(p[0],p[1]);else{const o=pt[i-1],m=(o[0]+p[0])/2;x.bezierCurveTo(m,o[1],m,p[1],p[0],p[1]);}});};path();x.lineTo(X1,Y0+90);x.lineTo(X0,Y0+90);x.fillStyle=up?'rgba(0,168,126,.16)':'rgba(255,107,74,.16)';x.fill();path();x.strokeStyle=up?'#00A87E':'#FF6B4A';x.lineWidth=20;x.lineJoin=x.lineCap='round';x.stroke();x.restore();
    pt.forEach((p,i)=>{const s=.4+1.7*(1-Math.cbrt(1-i/(pt.length-1)*.98)),z=back((t-s)/.3);if(z>0&&(pt.length<12||i===0||i===pt.length-1)){disc(x,p[0],p[1],24*z,'#F7F1E1');disc(x,p[0],p[1],15*z,'#17124A');}});x.fillStyle='#17124A';x.font=ft(38,600,F2);x.textBaseline='alphabetic';x.fillText(MOIS[D_(pt[0][2].d).getMonth()],X0,Y0+150);x.textAlign='right';x.fillText(MOIS[D_(pt[pt.length-1][2].d).getMonth()],X1,Y0+150);x.textAlign='left';});
  /* 9. la question vaincue : la carte se retourne */
  if(d.beat&&d.beat.q)add('duel',3,'#E0263C','#fff',`La question vaincue : ${d.beat.q}`,(x,t,T)=>{const B=d.beat;say(x,`Elle t’a résisté ${pl(B.e,'fois','fois')}.`,MX,230,112,'#fff',t,{max:2,lh:1});const q=cl((t-2.4)/.55,0,1),e=q<.5?2*q*q:1-Math.pow(-2*q+2,2)/2,back_=e>.5,sx=Math.abs(Math.cos(e*PI)),sh=t>1&&t<2.3?Math.sin(t*46)*7*Math.max(0,1-(t%.6)*2.4):0,W_=WW-MX*2,H_=880,cy=1080;
    x.save();x.translate(WW/2+sh,cy);x.scale(Math.max(.01,sx)*out(t/.5),out(t/.5));x.fillStyle='rgba(60,0,12,.28)';rr(x,-W_/2+16,-H_/2+26,W_,H_,56);x.fill();x.fillStyle=back_?'#FFD23F':'#fff';rr(x,-W_/2,-H_/2,W_,H_,56);x.fill();x.save();rr(x,-W_/2,-H_/2,W_,H_,56);x.clip();
    if(!back_){const a=say(x,B.q,-W_/2+60,-H_/2+64,62,'#2A0610',t,{w:W_-120,max:8,t0:.3,lh:1.16,we:700});for(let i=0;i<Math.min(B.e,8);i++){const z=back((t-1-i*.14)/.3);if(z<=0)continue;x.save();x.translate(-W_/2+100+i*96,H_/2-100);x.scale(z,z);x.rotate(PI/4);x.fillStyle='#E0263C';rr(x,-34,-9,68,18,9);x.fill();rr(x,-9,-34,18,68,9);x.fill();x.restore();}}
    else{const z=back((t-2.75)/.5);x.save();x.translate(0,-150);x.scale(z,z);disc(x,0,0,150,'#00A87E');x.strokeStyle='#fff';x.lineWidth=36;x.lineCap=x.lineJoin='round';x.beginPath();x.moveTo(-62,4);x.lineTo(-16,52);x.lineTo(68,-48);x.stroke();x.restore();say(x,B.a||'Réussie',0,60,64,'#2A0610',t,{t0:2.9,al:'center',w:W_-120,max:5,lh:1.12});}x.restore();x.restore();
    say(x,`Le ${fD(B.d)}, tu l’as eue.`,WW/2,HH-292,60,'#fff',t,{t0:3.1,al:'center',we:700,f:F2,max:1});if(d.solved>1)say(x,`Comme elle, ${nb(d.solved)} questions ratées sont devenues justes.`,WW/2,HH-206,42,'#fff',t,{t0:3.5,al:'center',we:600,f:F2,max:2,lh:1.2});});
  /* 10. la personnalité */
  const E=d.pe;add('perso',3,E.bg,'#fff',`Ta personnalité : ${E.n}. ${E.why}`,(x,t,T)=>{const cx=WW/2,cy=800;for(let i=7;i>0;i--){const r=(i*150+((T*90)%150))*out(t/.8);x.strokeStyle=E.ac;x.globalAlpha=.09+.02*(i%2);x.lineWidth=52;x.beginPath();x.arc(cx,cy,r,0,TAU);x.stroke();}x.globalAlpha=1;say(x,'Ta personnalité de révision',cx,210,58,'#fff',t,{al:'center',max:1,we:700});
    disc(x,cx,cy,310*back((t-.5)/.6),E.ac);if(IM.av){const z=back((t-.75)/.6),b=Math.abs(Math.sin(T/BEAT*PI/2))*16;if(z>0){const s=560*z;x.drawImage(IM.av,cx-s/2,cy-s/2-10-b,s,s);}}
    const a=say(x,E.n,cx,1150,170,'#fff',t,{t0:1.1,al:'center',max:1});say(x,E.why,cx,1150+a.h+24,54,'#fff',t,{t0:1.5,al:'center',we:600,f:F2,max:3,lh:1.22,w:860});
    [['Régularité','reg'],['Précision','pre'],['Endurance','end'],['Curiosité','cur']].forEach(([n,k],i)=>{const X=MX+(i%2)*476,Y=HH-300+Math.floor(i/2)*104,q=out((t-2.1-i*.12)/.7);if(q<=0)return;x.globalAlpha=Math.min(1,q*2);x.fillStyle='#fff';x.font=ft(36,700,F2);x.textBaseline='alphabetic';x.fillText(n,X,Y);x.fillStyle='rgba(255,255,255,.24)';rr(x,X,Y+18,436,22,11);x.fill();x.fillStyle=E.ac;rr(x,X,Y+18,Math.max(22,436*E.T[k]*q),22,11);x.fill();x.globalAlpha=1;});});
  /* 11. le monument et la ville */
  if(d.cht&&IM.mo&&(d.cht.total>0||d.city)){const c=d.cht,me=c.members.find(m=>m.me),r=me?c.members.indexOf(me)+1:0,col=W.kcChantier.mon(c.prof)[2];add('monument',2,col,'#fff',`${W.kcChantier.title(c.prof)}, étape ${W.kcChantier.names[c.stage]}`,(x,t,T)=>{const g=x.createLinearGradient(0,0,0,HH);g.addColorStop(0,col);g.addColorStop(.62,'#FFE3C2');g.addColorStop(1,'#FFF6E6');x.fillStyle=g;x.fillRect(0,0,WW,HH);disc(x,WW/2,980,420*out(t/.8),'rgba(255,255,255,.34)');
    say(x,c.solo?'Ton chantier monte':'Vous construisez ensemble',MX,220,62,'#fff',t,{max:1,we:700});say(x,W.kcChantier.title(c.prof),MX,306,124,'#fff',t,{t0:.15,max:2,lh:1});const z=back((t-.3)/.8),s=1180*z;x.drawImage(IM.mo,WW/2-s/2,990-s/2+30,s,s);
    const L=[];L.push(c.solo?`${nb(c.total)} pierres posées, étape « ${W.kcChantier.names[c.stage]} ».`:`${nb(c.total)} pierres à ${c.members.length}. Tu en as posé ${nb(me?me.n:0)}${r&&r<4?`, ${r===1?'la meilleure contribution':r+'e de la promo'}`:''}.`);if(d.city)L.push(`Et ${d.city.name} compte ${pl(d.city.pop,'habitant')}.`);say(x,L.join('\n'),WW/2,HH-330,50,'#3A2212',t,{t0:1,al:'center',we:700,f:F2,lh:1.26,max:4});});}
  /* 12. la suite */
  const tips=[];if(d.low&&d.low.r<.78)tips.push(['Reprends',d.low.name,`${Math.round(d.low.r*100)} % de réussite : c’est là que tu peux gagner le plus.`]);if(d.nem.length)tips.push(['Il reste',pl(d.nem.length,'question')+' à dompter','Les plus têtues t’attendent juste après ce film.']);
  const wk7=d.active/d.used*7;if(wk7<4.5)tips.push(['Vise',`${Math.min(6,Math.ceil(wk7+.6))} jours par semaine`,`Tu es à ${wk7.toFixed(1).replace('.',',')}. Dix questions suffisent pour valider un jour.`]);if(d.hBest!=null&&d.hBest!==d.hPeak)tips.push(['Place le plus dur',`vers ${d.hBest} h`,'C’est ton meilleur moment pour réussir.']);if(!d.or)tips.push(['Essaie','l’oral avec l’IA','Expliquer à voix haute, c’est retenir deux fois.']);tips.push(['Garde','le rythme','Un peu chaque jour vaut mieux que tout la veille.']);
  add('suite',2,'#DFF5C8','#123B22','Pour la suite : '+tips.slice(0,3).map(z=>z[0]+' '+z[1]).join(', '),(x,t,T)=>{say(x,'Pour la suite',MX,230,140,'#123B22',t,{max:1});tips.slice(0,3).forEach((z,i)=>{const s=.4+i*.4,q=out((t-s)/.5),Y=520+i*400;if(q<=0)return;x.globalAlpha=q;x.fillStyle=['#0B7A5E','#123B22','#FF6B4A'][i];rr(x,MX+(1-q)*160,Y,WW-MX*2,360,52);x.fill();x.globalAlpha=1;const X=MX+56+(1-q)*160,w=WW-MX*2-112;say(x,z[0],X,Y+46,44,'#fff',t,{t0:s+.1,we:600,f:F2,w,max:1,a:.85});say(x,z[1],X,Y+104,84,'#fff',t,{t0:s+.15,w,max:1});say(x,z[2],X,Y+222,40,'#fff',t,{t0:s+.3,we:500,f:F2,w,max:2,lh:1.25});});});
  /* 13. l'affiche */
  add('affiche',2,'#2B1FE0','#fff','Ton affiche',(x,t,T)=>poster(x,t,T,d));
  /* un rythme plein : jusqu'à 28 mesures */
  let n=S.reduce((a,s)=>a+s.bars,0);for(const mx of[3,4])for(const k of['jours','heure','temps','suite','progres','monument','jour','affiche','intro','matieres','total','perso','duel'])if(n<28){const s=S.find(z=>z.k===k);if(s&&s.bars<mx){s.bars++;n++;}}
  let a=0;S.forEach(s=>{s.t=a*BAR;s.d=s.bars*BAR;a+=s.bars;});S.len=a*BAR;S.bars=a;return S;
}
function poster(x,t,T,d){const E=d.pe,IM=d.IM||{},C=['#FFD23F','#FF5C8A','#7CF0C4'];
  say(x,d.name||'Mes révisions',MX,150,130,'#fff',t,{max:1});say(x,d.p.n,MX,300,58,'#FFD23F',t,{t0:.1,max:1,we:700});
  const box=(X,Y,w,h,c,i)=>{const q=back((t-.15-i*.09)/.5);if(q<=0)return false;x.save();x.translate(X+w/2,Y+h/2);x.scale(q,q);x.translate(-X-w/2,-Y-h/2);x.fillStyle=c;rr(x,X,Y,w,h,48);x.fill();return true;};const lab=(s,X,Y,c,w)=>{x.fillStyle=c;x.font=ft(38,600,F2);x.textAlign='left';x.textBaseline='alphabetic';x.fillText(s,X,Y);},big=(s,X,Y,z,c,w)=>{x.font=ft(z);x.letterSpacing=-z*.035+'px';while(x.measureText(s).width>w&&z>40){z*=.95;x.font=ft(z);x.letterSpacing=-z*.035+'px';}x.fillStyle=c;x.textAlign='left';x.textBaseline='alphabetic';x.fillText(s,X,Y);x.letterSpacing='0px';};
  const w=WW-MX*2,h2=(w-28)/2;
  if(box(MX,410,w,330,'#FFD23F',0)){big(nb(d.tot),MX+48,410+206,230,'#17124A',w-420);lab('réponses',MX+54,410+276,'#17124A');if(IM.mo)x.drawImage(IM.mo,MX+w-340,410+2,326,326);x.restore();}
  if(box(MX,768,h2,300,'#fff',1)){big(d.ok==null?'—':Math.round(d.ok*100)+' %',MX+44,768+176,150,'#17124A',h2-88);lab('de réussite',MX+48,768+238,'#17124A');x.restore();}
  if(box(MX+h2+28,768,h2,300,'#FF5C8A',2)){big(d.s<60?'< 1 min':dur(d.s).replace(' min',"'"),MX+h2+72,768+176,140,'#2A0620',h2-88);lab('de révision',MX+h2+76,768+238,'#2A0620');x.restore();}
  if(box(MX,1096,h2,300,'#7CF0C4',3)){big(String(d.active),MX+44,1096+176,150,'#0B3B2E',h2-88);lab(d.active>1?d.streak>1?`jours, série de ${d.streak}`:'jours':'jour',MX+48,1096+238,'#0B3B2E');x.restore();}
  if(box(MX+h2+28,1096,h2,300,E.bg==='#2B1FE0'?'#17124A':E.bg,4)){if(IM.av)x.drawImage(IM.av,MX+h2+52,1096+18,190,190);big(E.n,MX+h2+72,1096+254,62,'#fff',h2-88);x.restore();}
  if(d.sub.length&&box(MX,1424,w,190,'#17124A',5)){lab('Matière la plus travaillée',MX+48,1424+68,'#C9C4FF');big(d.sub[0].name,MX+48,1424+142,64,'#fff',w-96);x.restore();}
  say(x,'City Work',MX,HH-236,62,'#fff',t,{t0:.7,max:1});say(x,'city-work-app.github.io',WW-MX,HH-220,38,'#FFD23F',t,{t0:.7,al:'right',we:600,f:F2,max:1});}
/* une image du film à l'instant T */
function frame(x,S,T){T=cl(T,0,S.len-.001);let i=S.findIndex(s=>T<s.t+s.d);if(i<0)i=S.length-1;const s=S[i],t=T-s.t,one=(q,u)=>{x.save();x.fillStyle=q.bg;x.fillRect(0,0,WW,HH);q.draw(x,u,q.t+u);x.restore();};
  const TR=.42;if(i&&t<TR){one(S[i-1],S[i-1].d);x.save();x.beginPath();const q=out(t/TR);if(i%3===0){x.arc(WW/2,HH*.55,q*1180,0,TAU);}else if(i%3===1){const y=HH*(1-q)*1.25;x.moveTo(0,y);x.lineTo(WW,y-300*(1-q));x.lineTo(WW,HH);x.lineTo(0,HH);}else{for(let k=0;k<5;k++){const h=HH*cl(q*1.7-k*.17,0,1);x.rect(k*WW/5,k%2?0:HH-h,WW/5+1,h);}}x.clip();one(s,t);x.restore();}else one(s,t);
  if(s.k!=='affiche'&&R&&R.rec){x.globalAlpha=.62;x.fillStyle=s.ink;x.font=ft(34,600,F2);x.textAlign='left';x.textBaseline='alphabetic';x.fillText('City Work · '+S.per,MX,142);x.globalAlpha=1;}return i;}

/* ═════════ MUSIQUE (fabriquée, 112 à la noire) ═════════ */
function Mus(S){const AC=W.AudioContext||W.webkitAudioContext;if(!AC)return {play(){},stop(){},vol(){},ctx:null};const c=new AC(),out_=c.createGain(),cmp=c.createDynamicsCompressor(),mas=c.createGain(),rev=c.createConvolver(),rg=c.createGain(),dly=c.createDelay(1),dg=c.createGain(),fb=c.createGain();
  const ir=c.createBuffer(2,c.sampleRate*1.6,c.sampleRate);for(let k=0;k<2;k++){const b=ir.getChannelData(k);for(let i=0;i<b.length;i++)b[i]=(Math.random()*2-1)*Math.pow(1-i/b.length,3.2);}rev.buffer=ir;rg.gain.value=.26;dly.delayTime.value=BEAT*.75;fb.gain.value=.34;dg.gain.value=.22;
  mas.connect(cmp);rev.connect(rg).connect(cmp);dly.connect(fb).connect(dly);dly.connect(dg).connect(cmp);cmp.connect(out_);out_.connect(c.destination);cmp.threshold.value=-16;cmp.ratio.value=4;out_.gain.value=0;
  const nz=c.createBuffer(1,c.sampleRate*.5,c.sampleRate);{const b=nz.getChannelData(0);for(let i=0;i<b.length;i++)b[i]=Math.random()*2-1;}
  const f=m=>440*Math.pow(2,(m-69)/12),bus=c.createGain();bus.connect(mas);let side=c.createGain();side.connect(mas);side.connect(rev);
  const tone=(t,m,d,type,v,cut,to,at)=>{const o=c.createOscillator(),g=c.createGain(),l=c.createBiquadFilter();o.type=type;o.frequency.value=f(m);l.type='lowpass';l.frequency.setValueAtTime(cut,t);l.frequency.exponentialRampToValueAtTime(Math.max(120,cut*.35),t+d);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+(at||.006));g.gain.exponentialRampToValueAtTime(.0008,t+d);o.connect(l).connect(g);to.forEach(z=>g.connect(z));o.start(t);o.stop(t+d+.03);};
  const hit=(t,d,v,hz,q,ty)=>{const b=c.createBufferSource(),g=c.createGain(),l=c.createBiquadFilter();b.buffer=nz;l.type=ty||'highpass';l.frequency.value=hz;l.Q.value=q||.7;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0008,t+d);b.connect(l).connect(g).connect(bus);if(d>.08)g.connect(rev);b.start(t,Math.random()*.2);b.stop(t+d+.02);};
  const kick=t=>{const o=c.createOscillator(),g=c.createGain();o.frequency.setValueAtTime(150,t);o.frequency.exponentialRampToValueAtTime(44,t+.11);g.gain.setValueAtTime(.95,t);g.gain.exponentialRampToValueAtTime(.001,t+.3);o.connect(g).connect(bus);o.start(t);o.stop(t+.32);side.gain.cancelScheduledValues(t);side.gain.setValueAtTime(.38,t);side.gain.linearRampToValueAtTime(1,t+BEAT*.8);};
  /* Fa – Sol – La mineur – Do, puis variante */
  const CH=[[53,[65,69,72,76]],[55,[67,71,74,76]],[57,[64,69,72,76]],[48,[64,67,72,74]],[53,[65,69,72,76]],[55,[67,71,74,79]],[52,[64,67,71,76]],[57,[64,69,72,79]]],AR=[0,2,1,3,2,1,3,2,0,3,1,2,3,1,2,3],ME=[[0,79],[3,76],[6,74],[10,76],[12,72]];
  const st=[];S.forEach(s=>{for(let k=0;k<s.bars;k++)st.push({s:s.k,f:k===0,l:k===s.bars-1});});
  function step(n,t){const b=Math.floor(n/16),i=n%16,B=st[b];if(!B)return;const [bs,ch]=CH[b%8],q=B.s==='intro',duel=B.s==='duel'&&!B.l,end=B.s==='affiche'&&B.l,full=!q&&!duel&&!end,hi=['perso','monument','affiche','suite'].includes(B.s);
    if(full&&i%4===0||duel&&i===0)kick(t);if(full&&(i===4||i===12)){hit(t,.17,.34,1700,.8,'bandpass');hit(t,.05,.2,5200);}if(full&&i%4===2)hit(t,.05,.16,8200);if(full&&i%2===1)hit(t,.025,.045,9500);
    if(q&&B.l&&i>7)hit(t,.05,.03+.03*(i-7),2400+i*260,.9,'bandpass');if(B.f&&i===0&&b)hit(t,.9,.13,4200);
    if(full&&[0,3,6,8,11,14].includes(i))tone(t,bs-12+(i===14?7:0),BEAT*.62,'sawtooth',.3,620,[side]);if(end&&i===0)tone(t,36,BAR*.95,'triangle',.4,700,[side]);
    if(i===0)ch.forEach(m=>{tone(t,m-12,BAR*.98,'sawtooth',duel?.045:.036,duel?900:1500,[side],.09);tone(t,m-12+.08,BAR*.98,'sawtooth',.03,1300,[side],.09);});
    if(!duel||i%2===0){const m=ch[AR[i]]+(hi&&i%4===3?12:0);if(!end||i<9)tone(t,m,.2,'square',q?.05:.042,q?1500+i*70:2600,[bus,dly]);}
    if(hi)ME.forEach(z=>{if(z[0]===i)tone(t,b%2?z[1]:z[1]+(z[0]===12?4:0),.42,'triangle',.17,5200,[bus,dly,rev]);});}
  let tm=0,n=0,t0=0;const s16=BEAT/4;function sched(){while(t0+n*s16<c.currentTime+.24){const t=t0+n*s16;if(t>=c.currentTime-.01)step(n,Math.max(t,c.currentTime));n++;}}
  let v=.8;return {ctx:c,node:out_,play(T){clearInterval(tm);c.resume();t0=c.currentTime+.06-T;n=Math.max(0,Math.ceil(T/s16-.01));out_.gain.cancelScheduledValues(0);out_.gain.setTargetAtTime(v,c.currentTime,.03);sched();tm=setInterval(sched,60);},stop(){clearInterval(tm);out_.gain.cancelScheduledValues(0);out_.gain.setTargetAtTime(0,c.currentTime,.04);},vol(x){v=x;out_.gain.setTargetAtTime(x,c.currentTime,.03);},close(){clearInterval(tm);try{c.close();}catch(e){}}};}

/* ═════════ LECTEUR ═════════ */
let O=null,R=null;
const calm=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
const svgImg=(s,w)=>new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.onerror=()=>r(null);if(!/xmlns=/.test(s))s=s.replace('<svg','<svg xmlns="http://www.w3.org/2000/svg"');s=s.replace(/<svg([^>]*?)\swidth="[^"]*"/,'<svg$1').replace(/<svg([^>]*?)\sheight="[^"]*"/,'<svg$1').replace('<svg',`<svg width="${w}" height="${w}"`);i.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(s);});
const pic=u=>new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.onerror=()=>r(null);i.src=u;});
function shell(){if(O)return;O=D.createElement('div');{const z=$('kan');if(z)z.remove();}O.id='kan';O.className='kan';O.setAttribute('role','dialog');O.setAttribute('aria-modal','true');O.setAttribute('aria-label','Mon année en 60 secondes');D.body.appendChild(O);D.documentElement.classList.add('kan-on');D.addEventListener('keydown',key,true);}
/* v214 : la fenêtre se referme dans le bouton d'où elle est partie (l'ouverture : kcAnnee dans kc-transitions.js) */
function close(){if(R)R.end();R=null;const o=O;if(o){o.onclick=null;o.style.pointerEvents='none';if(W.kcBloomOut)W.kcBloomOut(o);else o.remove();}O=null;D.documentElement.classList.remove('kan-on');D.removeEventListener('keydown',key,true);}
function key(e){if(!O||$('kc-dlg'))return;const k=e.key;if(k==='Escape'){e.stopPropagation();e.preventDefault();if(R&&R.rec)R.cancel();else close();return;}if(!R||R.rec)return;if(k==='ArrowRight')R.go(1);else if(k==='ArrowLeft')R.go(-1);else if(k===' '&&!e.target.closest('button'))R.toggle();else if(k==='m'||k==='M')R.mute();else return;e.preventDefault();e.stopPropagation();}
function menu(){shell();if(R){R.end();R=null;}const m=A.mode(),L=A.periods(),t=A.dk(new Date()),old=A.periods(L[0].y-1),one=p=>{const n=A.count(p),fut=p.a>t,live=!fut&&p.b>=t;return `<li><button data-p="${p.id}" ${n<20?'disabled':''} class="${p.year?'yr':''}"><b>${esc(p.n)}</b><small>${fut?`Commence le ${fD(p.a)}`:n<20?`${pl(n,'réponse')} : il en faut 20 pour faire un film`:`${pl(n,'réponse')}${live?', en cours':''}`}</small><span class="ms">${n<20?'lock':'play_circle'}</span></button></li>`;};
  const past=old.filter(p=>A.count(p)>=20);O.innerHTML=`<div class="kan-m"><button class="kan-x" data-x aria-label="Fermer"><span class="ms">close</span></button><h1>Mon année en 60 secondes</h1><p>Un film de tes révisions : tes chiffres, tes progrès, ta personnalité, et quoi faire ensuite.</p>
  <div class="kan-sw" role="group" aria-label="Découpage de l’année"><button data-m="uni" aria-pressed="${m==='uni'}">Université, 2 semestres</button><button data-m="lyc" aria-pressed="${m==='lyc'}">Lycée, 3 trimestres</button></div><ul>${L.map(one).join('')}</ul>${past.length?`<h2>L’année d’avant</h2><ul>${past.map(one).join('')}</ul>`:''}</div>`;
  O.onclick=e=>{if(e.target===O||e.target.closest('[data-x]')){close();return;}const s=e.target.closest('[data-m]');if(s){A.setMode(s.dataset.m);menu();return;}const b=e.target.closest('[data-p]');if(b&&!b.disabled)film(L.concat(old).find(p=>p.id===b.dataset.p));};const f=O.querySelector('[data-p]:not([disabled])');if(f)f.focus();}
async function film(p){shell();O.onclick=null;O.innerHTML='<p class="kan-w">Je relis tes révisions…</p>';A.save();let d,S;const AC0=null;
  try{d=collect(p);const st=d.cht?W.kcChantier.img(d.cht.prof,d.cht.stage):'';const [av,mo]=await Promise.all([svgImg(gamAvatarSVG({species:d.pe.sp,color:d.pe.col},560),560),st?pic(st):null,D.fonts?Promise.all([D.fonts.load(ft(90),'Aé'),D.fonts.load(ft(40,600,F2),'Aé'),D.fonts.load(ft(40,700,F2),'Aé')]).catch(()=>0):0]);d.IM={av,mo};S=scenes(d);S.per=p.n;}catch(e){console.error('[annee]',e);if(O)O.innerHTML='<p class="kan-w">Le film n’a pas pu se préparer.<br><button class="btn btn-g" data-x>Fermer</button></p>';O.onclick=close;return;}
  if(!O)return;player(d,S);}
function player(d,S){
  O.innerHTML=`<div class="kan-f"><canvas width="1080" height="1920" role="img" aria-label="Film de tes révisions"></canvas><div class="kan-pg">${S.map(()=>'<i><b></b></i>').join('')}</div>
    <div class="kan-t"><button data-a="menu" aria-label="Choisir la période" title="Choisir la période"><span class="ms">arrow_back</span></button><span></span><button data-a="pp" aria-label="Pause" title="Pause (Espace)"><span class="ms">pause</span></button><button data-a="mute" aria-label="Son" title="Son (M)"><span class="ms">volume_up</span></button><button data-a="x" aria-label="Fermer" title="Fermer"><span class="ms">close</span></button></div>
    <button class="kan-l" data-a="prev" aria-label="Scène précédente"></button><button class="kan-r" data-a="next" aria-label="Scène suivante"></button>
    <div class="kan-e" hidden><button class="btn kan-1" data-a="hard" ${d.nem.length?'':'hidden'}><span class="ms">bolt</span>Dompter mes ${Math.min(10,d.nem.length)} questions têtues</button><div><button class="btn" data-a="img"><span class="ms">image</span>Image</button><button class="btn" data-a="vid"><span class="ms">movie</span>Vidéo</button><button class="btn" data-a="re"><span class="ms">replay</span>Revoir</button></div></div>
    <div class="kan-rc" hidden><p></p><button class="btn" data-a="stop">Annuler</button></div></div>
    <button class="kan-ar p" data-a="prev" aria-label="Scène précédente"><span class="ms">chevron_left</span></button><button class="kan-ar n" data-a="next" aria-label="Scène suivante"><span class="ms">chevron_right</span></button><p class="kan-sr" aria-live="polite"></p>`;
  const cv=O.querySelector('canvas'),x=cv.getContext('2d'),bars=[...O.querySelectorAll('.kan-pg b')],E=O.querySelector('.kan-e'),sr=O.querySelector('.kan-sr'),q=s=>O.querySelector(s);let M=null,T=0,on=false,last=0,raf=0,cur=-1,muted=LS('kp_an_mute',0)===1;const still=calm();
  const draw=()=>{x.setTransform(cv.width/WW,0,0,cv.height/HH,0,0);const i=frame(x,S,T);if(i!==cur){cur=i;sr.textContent=S[i].say;O.style.setProperty('--kb',S[i].bg);}bars.forEach((b,k)=>{b.style.transform=`scaleX(${k<i?1:k>i?0:cl((T-S[k].t)/S[k].d,0,1)})`;});};
  const tick=n=>{raf=0;if(!on||!O)return;const dt=cl((n-last)/1000,0,2);last=n;T+=dt;if(R.rec)R.say();if(T>=S.len){T=S.len-.001;draw();on=false;if(M)M.stop();fin();return;}draw();raf=requestAnimationFrame(tick);};
  const ic=()=>{const b=q('[data-a=pp]');b.querySelector('.ms').textContent=on?'pause':'play_arrow';b.setAttribute('aria-label',on?'Pause':'Lire');q('[data-a=mute] .ms').textContent=muted?'volume_off':'volume_up';};
  const play=()=>{if(on)return;if(T>=S.len-.01)T=0;E.hidden=true;on=true;last=performance.now();if(!M){try{M=Mus(S);}catch(e){}}if(M){M.vol(muted?0:.8);M.play(T);}ic();if(!raf)raf=requestAnimationFrame(tick);};
  const pause=()=>{on=false;if(M)M.stop();ic();};
  const fin=()=>{ic();if(R&&R.rec){R.done();return;}E.hidden=false;O.querySelector('.kan-f').classList.add('end');};
  const jump=k=>{k=cl(k,0,S.length-1);O.querySelector('.kan-f').classList.remove('end');E.hidden=true;T=S[k].t+(still?S[k].d-.01:0);if(still){draw();if(k===S.length-1)fin();return;}if(k===S.length-1&&T>S.len-.1)T=S[k].t;draw();if(on&&M)M.play(T);else if(!on)play();};
  R={rec:null,go:n=>{const k=S.findIndex(s=>T<s.t+s.d);if(n<0&&T-S[k].t>1.4&&!still)jump(k);else if(k+n>=S.length){T=S.len-.001;draw();pause();fin();}else jump(k+n);},toggle:()=>on?pause():play(),mute:()=>{muted=!muted;SS('kp_an_mute',muted?1:0);if(M)M.vol(muted?0:.8);ic();},
    end:()=>{on=false;cancelAnimationFrame(raf);if(R.rec)R.cancel(1);if(M)M.close();D.removeEventListener('visibilitychange',vis);},
    say:()=>{const p=q('.kan-rc p');if(p)p.textContent=`Enregistrement : ${Math.floor(T)} s sur ${Math.round(S.len)}. Garde cette page ouverte.`;}};
  const vis=()=>{if(D.hidden&&on&&!W._kcAnTest){if(R.rec){R.cancel();note('Vidéo annulée : la page doit rester affichée.','err');}else pause();}};D.addEventListener('visibilitychange',vis);
  const file=(b,n)=>{const f=new File([b],n,{type:b.type});if(matchMedia('(pointer:coarse)').matches&&navigator.canShare&&navigator.canShare({files:[f]})){navigator.share({files:[f],title:'Mes révisions en 60 secondes'}).catch(()=>{});return;}const a=D.createElement('a');a.href=URL.createObjectURL(b);a.download=n;D.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),6e4);note('Enregistré dans tes téléchargements.');};
  const nom='city-work-'+d.p.n.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g,'-');
  const image=()=>{const c=D.createElement('canvas');c.width=WW;c.height=HH;const y=c.getContext('2d');y.fillStyle='#2B1FE0';y.fillRect(0,0,WW,HH);poster(y,9,9,d);c.toBlob(b=>file(b,nom+'.png'),'image/png');};
  const video=()=>{const mt=['video/mp4;codecs=avc1.42E01E,mp4a.40.2','video/mp4','video/webm;codecs=vp9,opus','video/webm'].find(m=>W.MediaRecorder&&MediaRecorder.isTypeSupported(m));if(!mt||!cv.captureStream){note('Ce navigateur ne sait pas enregistrer la vidéo. L’image, elle, marche.','err');return;}if(!M){try{M=Mus(S);}catch(e){}}
    pause();E.hidden=true;O.querySelector('.kan-f').classList.remove('end');cv.width=720;cv.height=1280;T=0;draw();const st=cv.captureStream(30),au=M&&M.ctx?M.ctx.createMediaStreamDestination():null;if(au){M.node.connect(au);au.stream.getAudioTracks().forEach(t=>st.addTrack(t));}const mr=new MediaRecorder(st,{mimeType:mt,videoBitsPerSecond:4500000,audioBitsPerSecond:160000}),C=[];let ko=false;const wasM=muted;muted=false;O.classList.add('rec');q('.kan-rc').hidden=false;
    const restore=()=>{R.rec=null;muted=wasM;if(!O)return;O.classList.remove('rec');q('.kan-rc').hidden=true;cv.width=WW;cv.height=HH;if(au)try{M.node.disconnect(au);}catch(e){}draw();ic();};
    mr.ondataavailable=e=>{if(e.data.size)C.push(e.data);};mr.onstop=()=>{st.getTracks().forEach(t=>t.stop());const b=new Blob(C,{type:mt.split(';')[0]});restore();if(!ko){file(b,nom+(mt.includes('mp4')?'.mp4':'.webm'));W._kcAnVid=b;if(O)fin();}};
    R.rec=mr;R.done=()=>setTimeout(()=>{if(mr.state!=='inactive')mr.stop();},350);R.cancel=s=>{ko=true;pause();if(mr.state!=='inactive')mr.stop();if(!s&&O){T=S.len-.001;setTimeout(()=>{if(O){draw();fin();}},80);}};mr.start(1000);play();};
  O.onclick=e=>{const b=e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a;if(a==='x')close();else if(a==='stop')R.cancel();else if(R.rec)return;else if(a==='menu')menu();else if(a==='pp')R.toggle();else if(a==='mute')R.mute();else if(a==='prev')R.go(-1);else if(a==='next')R.go(1);else if(a==='re'){O.querySelector('.kan-f').classList.remove('end');T=0;on=false;play();}else if(a==='img')image();else if(a==='vid')video();
    else if(a==='hard'){const Q=d.nem.slice(0,10);close();if(Q.length)launchS(Q,'Mes questions têtues');}};
  /* appui long = pause */
  let hold=0,held=false;O.querySelectorAll('.kan-l,.kan-r').forEach(b=>{b.onpointerdown=()=>{held=false;hold=setTimeout(()=>{if(on){held=true;pause();}},260);};b.onpointerup=b.onpointercancel=()=>{clearTimeout(hold);if(held)setTimeout(()=>play(),0);};b.addEventListener('click',e=>{if(held){e.stopPropagation();held=false;}});});
  W._kcAnT={S,d,seek:t=>{T=t;on=false;if(M)M.stop();draw();},play,pause,get T(){return T;},cv};
  ic();if(still)jump(0);else{draw();play();}q('[data-a=pp]').focus({preventScroll:true});
}
W.kcAnneeGo=id=>{if(id){const Y=new Date().getFullYear();for(const y of[Y,Y-1,Y-2]){const p=A.periods(y).find(z=>z.id===id);if(p){film(p);return;}}}menu();};
})();
