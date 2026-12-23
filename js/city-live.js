/* ═══ v189 (23 déc. 2026) : VRAIS CONCERTS. Chaque concert de la ville a son artiste, tiré au hasard, et joue de vrais titres enregistrés
   en live (extraits officiels de 30 s, enchaînés avec les applaudissements du public). Le son vient de la scène : étouffé et sourd de
   loin, plein et clair devant, à gauche ou à droite selon l'endroit d'où l'on regarde. Si tu écoutes déjà ta musique sur le site,
   le concert se tait et propose « Écouter ». Rien n'est envoyé : seulement un nom d'artiste célèbre à chercher.
   Chargé par city-game.js au premier concert. API : CityLive.open() · frame({...}) · close() · next() · toggle() ═══ */
window.CityLive=(function(){
'use strict';
const ART=['Coldplay','Indochine','Muse','Daft Punk','U2','Imagine Dragons','Ed Sheeran','Stromae','Queen','AC/DC','Johnny Hallyday','Téléphone','Noir Désir','Louise Attaque','Mylène Farmer','M','Vianney','Clara Luciani','Shaka Ponk','Tryo','Zaz','Angèle','Christine and the Queens','Phoenix','Justice','The Killers','Kings of Leon','Arctic Monkeys','Foo Fighters','Red Hot Chili Peppers','Depeche Mode','The Cure','Bruce Springsteen','The Rolling Stones','Pink Floyd','Dire Straits','Eric Clapton','Bob Marley & The Wailers','Oasis','Blur','Radiohead','Florence + The Machine','Adele','Amy Winehouse','Alicia Keys','John Mayer','Jamiroquai','Metallica','Nirvana','Bon Jovi','Elton John','Gorillaz','Shakira','Juanes','Maná','Vetusta Morla','Estopa','Fito y Fitipaldis','Héroes Del Silencio','Alejandro Sanz','Pablo Alborán','Bad Bunny','Tears For Fears','a-ha','Paramore','Twenty One Pilots','Mumford & Sons','Hozier','Lady Gaga','Beyoncé'];
const LIVE=/\b(live|alive|en vivo|ao vivo|en concert|in concert|concerts?|en directo|unplugged|bercy|olympia|z[ée]nith|stade de france|wembley|royal albert hall|madison square|glastonbury)\b/i,
  NOT=/karaoke|tribute|cover|remix|interview|speech|commentary|rehearsal|intro\b|outro\b|interlude|at home|livestream session|made famous|instrumental version/i;
const norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim(),rnd=a=>a[(Math.random()*a.length)|0];
let n=0,C=null,A=null;                       /* C = concert en cours · A = chaîne audio */
function dz(path){return new Promise((res,rej)=>{const cb='_kclv'+(++n),s=document.createElement('script'),end=()=>{delete window[cb];s.remove();clearTimeout(to);},to=setTimeout(()=>{end();rej(new Error('lent'));},8000);window[cb]=d=>{end();d&&!d.error?res(d.data||[]):rej(new Error('vide'));};s.onerror=()=>{end();rej(new Error('réseau'));};s.src='https://api.deezer.com/'+path+(path.includes('?')?'&':'?')+'output=jsonp&callback='+cb;document.head.appendChild(s);});}
/* titres live d'un artiste, sans doublon, le plus sûr d'abord (le mot « live » est dans le titre) */
function pick(L,who){const w=norm(who),seen=new Set(),O=[];for(const t of L){const a=norm(t.artist&&t.artist.name),tx=t.title+' '+((t.album&&t.album.title)||'');if(a!==w||!t.preview||!LIVE.test(tx)||NOT.test(tx))continue;const k=norm(String(t.title).replace(/[([-].*$/,''))||norm(t.title);if(seen.has(k))continue;seen.add(k);O.push({id:t.id,t:String(t.title),ar:t.artist.name,al:(t.album&&t.album.title)||'',cv:t.album&&(t.album.cover_medium||t.album.cover),pv:t.preview,x:!!t.explicit_lyrics});}
  const cl=O.filter(t=>!t.x);return cl.length>=3?cl:O;}
function mine(){try{return JSON.parse(localStorage.getItem('kp_mus_seen')||'[]').map(q=>String(q[0]||'').split(/, | feat/)[0].trim()).filter(Boolean);}catch(e){return[];}}
async function setlist(){const my=[...new Set(mine())],last=localStorage.getItem('kp_city_live')||'';for(let k=0;k<7;k++){const who=k<4&&my.length&&Math.random()<.45?rnd(my):rnd(ART);if(norm(who)===norm(last)&&k<6)continue;
    try{const L=pick(await dz('search?limit=60&q='+encodeURIComponent(who+' live')),who);if(L.length<3)continue;for(let i=L.length-1;i>0;i--){const j=(Math.random()*(i+1))|0;[L[i],L[j]]=[L[j],L[i]];}try{localStorage.setItem('kp_city_live',who);}catch(e){}return L.slice(0,9);}catch(e){if(k>3)throw e;}}
  throw new Error('rien');}
/* applaudissements : des centaines de petits claquements, fabriqués une seule fois */
function clapBuf(c){const sr=c.sampleRate,L=sr*6,b=c.createBuffer(2,L,sr);for(let ch=0;ch<2;ch++){const d=b.getChannelData(ch);let y=0;for(let k=0;k<L;k++){y=y*.985+(Math.random()*2-1)*.015;d[k]=y*.55;}for(let q=0;q<2600;q++){const p=(Math.random()*L)|0,a=.05+Math.random()*.16,dn=26+Math.random()*60,f=.16+Math.random()*.4,m=Math.min(L-p,260);for(let k=0;k<m;k++)d[p+k]+=Math.sin(k*f)*(Math.random()*.7+.3)*a*Math.exp(-k/dn);}}return b;}
function chain(ctx,out){if(A&&A.ctx===ctx)return A;const el=new Audio();el.crossOrigin='anonymous';el.preload='auto';const src=ctx.createMediaElementSource(el),lp=ctx.createBiquadFilter(),g=ctx.createGain(),pan=ctx.createStereoPanner?ctx.createStereoPanner():null,an=ctx.createAnalyser(),sg=ctx.createGain(),cg=ctx.createGain();
  lp.type='lowpass';lp.frequency.value=500;lp.Q.value=.4;g.gain.value=0;sg.gain.value=0;cg.gain.value=0;an.fftSize=64;an.smoothingTimeConstant=.72;
  /* léger écho de plein air : le son rebondit sur les façades */
  const d1=ctx.createDelay(.5),d2=ctx.createDelay(.5),e1=ctx.createGain(),e2=ctx.createGain(),el_=ctx.createBiquadFilter();d1.delayTime.value=.083;d2.delayTime.value=.147;e1.gain.value=.16;e2.gain.value=.11;el_.type='lowpass';el_.frequency.value=2200;
  src.connect(sg);sg.connect(an);sg.connect(lp);cg.connect(lp);lp.connect(g);lp.connect(el_);el_.connect(d1);el_.connect(d2);d1.connect(e1);d2.connect(e2);e1.connect(g);e2.connect(g);if(pan){g.connect(pan);pan.connect(out);}else g.connect(out);
  const cl=ctx.createBufferSource();cl.buffer=clapBuf(ctx);cl.loop=true;cl.connect(cg);cl.start();
  return A={ctx,el,lp,g,pan,an,sg,cg,F:new Uint8Array(32)};}
function open(){if(C)return;C={L:null,k:-1,st:'load',t:0,g:0,on:true,cur:null,err:0};const me=C;setlist().then(L=>{if(C===me){C.L=L;C.st='wait';}}).catch(()=>{if(C===me)C.st='none';});}
function song(){const c=C;c.k=(c.k+1)%c.L.length;c.cur=c.L[c.k];c.st='play';c.t=0;const el=A.el;el.src=c.cur.pv;el.currentTime=0;go();}
function go(){const p=A.el.play();if(p&&p.catch)p.catch(e=>{if(C&&e&&e.name==='NotAllowedError')C.tap=true;});}
/* o : ctx, out, g (0..1 : distance), pan (-1..1), play (le groupe joue), run (la ville n'est pas en pause), own (ta musique joue), wall (tu es dans un bâtiment) */
function frame(o,dt){
  if(!C||!o.ctx)return;chain(o.ctx,o.out);const el=A.el,t=o.ctx.currentTime,mute=!C.on||o.own||!o.run;C.t+=dt;C.own=!!o.own;
  if(C.st==='none'){A.cg.gain.setTargetAtTime(o.play&&!mute?.22:0,t,.5);A.g.gain.setTargetAtTime(mute?0:o.g*.5,t,.25);return;}
  if(!C.L)return;
  if(o.play&&!mute&&o.g>.004){
    if(C.st==='wait'){if(C.t>.2)song();}
    else if(C.st==='play'){if(el.paused&&!C.tap&&!el.ended)go();if(el.error){C.err++;C.st=C.err>4?'none':'clap';C.t=0;}
      else if(el.ended||(el.duration&&el.currentTime>el.duration-1.7)){C.st='clap';C.t=0;}}
    else if(C.st==='clap'&&C.t>3.6)song();
  }else if(!el.paused&&(!o.play?C.t>2.2&&(C.st='wait',true):true))el.pause();
  if(!o.play&&C.st==='play'){C.st='end';C.t=0;}
  const pl=C.st==='play'&&o.play&&!mute;
  A.sg.gain.setTargetAtTime(pl?1:0,t,pl?.25:.7);
  const cl=mute?0:C.st==='clap'?.95:C.st==='end'&&C.t<6?.9:o.play?.07:C.st==='wait'&&C.t<4?.4:0;A.cg.gain.setTargetAtTime(cl,t,cl>.3?.25:.9);
  const g=mute?0:o.g,w=o.wall?.16:1;A.g.gain.setTargetAtTime(g*w,t,.14);A.lp.frequency.setTargetAtTime(o.wall?340:260+Math.pow(o.g,1.6)*17500,t,.18);if(A.pan)A.pan.pan.setTargetAtTime(o.pan*.75*(1-o.g*.45),t,.12);}
/* niveau de la musique, pour l'écran et les lumières : 16 colonnes de 0 à 1 ; null si rien ne joue */
const LV=new Float32Array(17);
function level(){if(!C||!A||C.st!=='play'||A.el.paused)return null;A.an.getByteFrequencyData(A.F);let s=0;for(let k=0;k<16;k++){const v=A.F[1+k]/255;LV[k]=v;s+=v;}LV[16]=s/16;return s>.05?LV:null;}
function close(){if(!C)return;C=null;if(A){A.el.pause();const t=A.ctx.currentTime;A.sg.gain.setTargetAtTime(0,t,.3);A.cg.gain.setTargetAtTime(0,t,.8);A.g.gain.setTargetAtTime(0,t,.8);}}
return{open,frame,close,level,hold:()=>{if(A&&!A.el.paused)A.el.pause();},tap:()=>{if(C&&C.tap){C.tap=false;if(C.st==='play'&&A.el.paused)go();}},next:()=>{if(C&&C.L){A&&A.el.pause();C.st='clap';C.t=2.2;}},toggle:()=>{if(C){C.on=!C.on;if(!C.on&&A)A.el.pause();return C.on;}return false;},
  get cur(){return C&&C.cur&&(C.st==='play'||C.st==='clap')?C.cur:null;},get on(){return!!(C&&C.on);},get who(){return C&&C.L?C.L[0].ar:'';},get st(){return C?C.st:'';},_el:()=>A&&A.el,_A:()=>A,_set:setlist};
})();
