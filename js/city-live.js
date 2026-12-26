/* ═══ v189 (23 déc. 2026) : VRAIS CONCERTS. Chaque concert de la ville a son artiste, tiré au hasard, et joue de vrais titres enregistrés
   en live (extraits officiels de 30 s, enchaînés avec les applaudissements du public). Le son vient de la scène : étouffé et sourd de
   loin, plein et clair devant, à gauche ou à droite selon l'endroit d'où l'on regarde. Si tu écoutes déjà ta musique sur le site,
   le concert se tait. Rien n'est envoyé : seulement un nom d'artiste célèbre à chercher.
   Chargé par city-game.js au premier concert. API : CityLive.open() · frame({...}) · close() · next() · toggle() ═══ */
window.CityLive=(function(){
'use strict';
/* v209 : artistes du monde entier, rangés par pays. Chacun a été vérifié : au moins 3 vrais titres en concert à écouter. */
const MONDE={
  "France":"Noir Désir|Louise Attaque|Mylène Farmer|M|Vianney|Shaka Ponk|Tryo|Daft Punk|Johnny Hallyday|Francis Cabrel|Jean-Jacques Goldman|Dionysos|Les Wampas|Manu Chao|Ibrahim Maalouf|Ben Mazué|Édith Piaf|Alain Souchon",
  "Belgique":"Jacques Brel|Selah Sue|Hooverphonic|Balthazar|Arno",
  "Suisse":"Stephan Eicher|Sophie Hunger",
  "Royaume-Uni":"Coldplay|Muse|Ed Sheeran|Queen|Arctic Monkeys|Depeche Mode|The Cure|The Rolling Stones|Pink Floyd|Dire Straits|Eric Clapton|Oasis|Radiohead|Florence + The Machine|Amy Winehouse|Jamiroquai|Elton John|Tears For Fears|Mumford & Sons|David Bowie|Led Zeppelin|Iron Maiden|The Who|Sam Smith|Snow Patrol",
  "Irlande":"U2|Hozier|The Cranberries|The Dubliners|Damien Rice|Dermot Kennedy|The Corrs|Sinéad O’Connor|Fontaines D.C.",
  "États-Unis":"Imagine Dragons|Kings of Leon|Foo Fighters|Red Hot Chili Peppers|Bruce Springsteen|Alicia Keys|Metallica|Nirvana|Bon Jovi|Paramore|Twenty One Pilots|Ray Charles|Aretha Franklin|Nina Simone|B.B. King|Johnny Cash|Norah Jones|Snarky Puppy|Stevie Wonder|James Brown|Pearl Jam|Elvis Presley|Miles Davis|Ella Fitzgerald",
  "Canada":"Céline Dion|Leonard Cohen|Neil Young|Rush|Les Cowboys Fringants|Alanis Morissette|Shawn Mendes|Diana Krall",
  "Jamaïque":"Bob Marley & The Wailers|Jimmy Cliff|Toots & The Maytals|Burning Spear|Damian Marley|Peter Tosh|Israel Vibration",
  "Cuba":"Buena Vista Social Club|Celia Cruz|Los Van Van|Compay Segundo|Silvio Rodríguez",
  "Porto Rico":"Calle 13|El Gran Combo de Puerto Rico|Gilberto Santa Rosa",
  "République dominicaine":"Juan Luis Guerra|Romeo Santos",
  "Mexique":"Café Tacvba|Natalia Lafourcade|Julieta Venegas|Luis Miguel|Vicente Fernández|Lila Downs|Rodrigo y Gabriela",
  "Colombie":"Shakira|Juanes|Carlos Vives|Aterciopelados|Bomba Estéreo",
  "Argentine":"Soda Stereo|Gustavo Cerati|Mercedes Sosa|Fito Páez|Charly García|Los Fabulosos Cadillacs|Andrés Calamaro|Divididos|Babasónicos|Astor Piazzolla|Abel Pintos|Bersuit Vergarabat",
  "Chili":"Los Prisioneros|Los Bunkers|La Ley|Inti-Illimani|Mon Laferte",
  "Pérou":"Susana Baca|Libido|Gian Marco",
  "Uruguay":"Jorge Drexler|No Te Va Gustar|La Vela Puerca|El Cuarteto de Nos",
  "Venezuela":"Ricardo Montaner|Franco De Vita|Oscar D’León",
  "Brésil":"Caetano Veloso|Gilberto Gil|Seu Jorge|Ivete Sangalo|Legião Urbana|Marisa Monte|Elis Regina|Jorge Ben Jor|Maria Bethânia|Djavan|Os Paralamas Do Sucesso|Grupo Revelação|Sepultura|Zeca Pagodinho|Tim Maia|Skank|Milton Nascimento",
  "Espagne":"Fito y Fitipaldis|Héroes Del Silencio|Alejandro Sanz|Joaquín Sabina|Paco de Lucía|Extremoduro|Bunbury|Camarón De La Isla|Vanesa Martín|Loquillo",
  "Portugal":"Amália Rodrigues|António Zambujo|Madredeus|Xutos & Pontapés|Ana Moura|Rui Veloso|Salvador Sobral|Moonspell",
  "Italie":"Laura Pausini|Vasco Rossi|Andrea Bocelli|Ligabue|Jovanotti|Paolo Conte|Lucio Dalla|Zucchero|Pino Daniele|Negramaro|Ludovico Einaudi|Subsonica|Eros Ramazzotti",
  "Allemagne":"Rammstein|Scorpions|Die Toten Hosen|Die Ärzte|Herbert Grönemeyer|Nena|Kraftwerk|AnnenMayKantereit|Böhse Onkelz|Udo Lindenberg|Milky Chance|Helene Fischer",
  "Autriche":"Bilderbuch|Parov Stelar|Seiler und Speer",
  "Pays-Bas":"Within Temptation|Epica|Golden Earring|André Rieu|Caro Emerald|Anouk",
  "Suède":"Roxette|Opeth|Sabaton|First Aid Kit|Lisa Ekdahl",
  "Norvège":"Kaizers Orchestra|Dimmu Borgir|Leprous|Madrugada|Turbonegro",
  "Danemark":"Volbeat|Heilung|Agnes Obel",
  "Finlande":"Nightwish|Apocalyptica|Children Of Bodom|Amorphis|Sonata Arctica",
  "Islande":"Björk|Sigur Rós|Ásgeir",
  "Pologne":"Behemoth|Dawid Podsiadło|Lady Pank|Riverside",
  "Tchéquie":"Jaromír Nohavica|Karel Gott",
  "Roumanie":"Fanfare Ciocărlia|Taraf de Haïdouks|Vița de Vie",
  "Serbie":"Goran Bregović|Boban Marković Orkestar|Bajaga i Instruktori|Riblja Čorba|Đorđe Balašević",
  "Croatie":"2CELLOS|Oliver Dragojević|Prljavo Kazalište|Gibonni|Parni Valjak",
  "Bosnie":"Dubioza Kolektiv|Bijelo Dugme|Amira Medunjanin|Mostar Sevdah Reunion",
  "Grèce":"Yanni|Haris Alexiou|George Dalaras|Rotting Christ|Eleftheria Arvanitaki|Mikis Theodorakis",
  "Ukraine":"The Hardkiss",
  "Turquie":"Barış Manço",
  "Israël":"Asaf Avidan",
  "Liban":"Majida El Roumi|Yasmine Hamdan|Wael Kfoury",
  "Égypte":"Umm Kulthum|Mohamed Mounir|Abdel Halim Hafez",
  "Algérie":"Rachid Taha|Souad Massi|Cheb Mami|Lounès Matoub|Takfarinas",
  "Maroc":"Hindi Zahra|Nass El Ghiwane",
  "Tunisie":"Dhafer Youssef|Saber Rebaï",
  "Sénégal":"Youssou N’Dour|Baaba Maal|Touré Kunda|Omar Pene",
  "Mali":"Amadou & Mariam|Tinariwen|Oumou Sangaré|Vieux Farka Touré",
  "Côte d’Ivoire":"Alpha Blondy|Tiken Jah Fakoly|Magic System",
  "Nigeria":"Fela Kuti|Femi Kuti|Tony Allen",
  "Cameroun":"Manu Dibango|Blick Bassy",
  "Congo":"Papa Wemba|Koffi Olomidé|Fally Ipupa|Werrason",
  "Bénin":"Angélique Kidjo",
  "Cap-Vert":"Cesária Evora|Mayra Andrade|Tito Paris",
  "Éthiopie":"Mulatu Astatke|Mahmoud Ahmed|Teddy Afro|Aster Aweke",
  "Kenya":"Sauti Sol",
  "Afrique du Sud":"Johnny Clegg|Ladysmith Black Mambazo|Miriam Makeba|Hugh Masekela|Freshlyground|Soweto Gospel Choir|Abdullah Ibrahim|Lucky Dube",
  "Madagascar":"Jaojoby",
  "La Réunion":"Danyèl Waro|Ziskakan|Baster",
  "Antilles":"Kassav’|Jocelyne Béroard|Malavoi|Jacob Desvarieux|Dédé Saint Prix",
  "Haïti":"Carimi|Tabou Combo|Boukman Eksperyans|Emeline Michel|BélO|T-Vice",
  "Inde":"Ravi Shankar|Anoushka Shankar|Zakir Hussain|Trilok Gurtu|Sonu Nigam",
  "Pakistan":"Nusrat Fateh Ali Khan|Rahat Fateh Ali Khan|Abida Parveen",
  "Iran":"Mohsen Namjoo|Kayhan Kalhor|Hossein Alizadeh",
  "Japon":"ONE OK ROCK|BABYMETAL|X JAPAN|MAN WITH A MISSION|L’Arc~en~Ciel|Hiromi|RADWIMPS|Joe Hisaishi|DIR EN GREY|Hikaru Utada|Official HIGE DANdism|Tokyo Ska Paradise Orchestra|YOASOBI|Fujii Kaze",
  "Corée du Sud":"BLACKPINK|BIGBANG|EXO|TWICE|SHINee|2NE1|Super Junior|Stray Kids",
  "Chine":"Teresa Teng|Faye Wong|Jacky Cheung|Eason Chan|Leslie Cheung|Anita Mui",
  "Taïwan":"Jay Chou|ChthoniC|Sodagreen|Emil Wakin Chau",
  "Mongolie":"Huun-Huur-Tu",
  "Philippines":"Eraserheads|Lea Salonga|Rivermaya|Regine Velasquez",
  "Thaïlande":"Bodyslam",
  "Australie":"AC/DC|INXS|Tame Impala|Midnight Oil|Nick Cave & The Bad Seeds|Crowded House|John Butler Trio|Powderfinger|Xavier Rudd|Parkway Drive|King Gizzard & The Lizard Wizard|Tash Sultana|Vance Joy|RÜFÜS DU SOL",
  "Nouvelle-Zélande":"Fat Freddy’s Drop|Neil Finn|Six60|Katchafire|Salmonella Dub",
  "Hawaï":"Jack Johnson|Jake Shimabukuro"};
const PAYS=Object.keys(MONDE),ART={};for(const p of PAYS)ART[p]=MONDE[p].split('|');
const LIVE=/\b(live|alive|en vivo|ao vivo|en concert|in concert|concerts?|en directo|unplugged|bercy|olympia|z[ée]nith|stade de france|wembley|royal albert hall|madison square|glastonbury)\b/i,
  NOT=/karaoke|tribute|cover|remix|interview|speech|commentary|rehearsal|intro\b|outro\b|interlude|at home|livestream session|made famous|instrumental version/i;
const norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim(),rnd=a=>a[(Math.random()*a.length)|0];
let n=0,C=null,A=null;                       /* C = concert en cours · A = chaîne audio */
function dz(path){return new Promise((res,rej)=>{const cb='_kclv'+(++n),s=document.createElement('script'),end=()=>{delete window[cb];s.remove();clearTimeout(to);},to=setTimeout(()=>{end();rej(new Error('lent'));},8000);window[cb]=d=>{end();d&&!d.error?res(d.data||[]):rej(new Error('vide'));};s.onerror=()=>{end();rej(new Error('réseau'));};s.src='https://api.deezer.com/'+path+(path.includes('?')?'&':'?')+'output=jsonp&callback='+cb;document.head.appendChild(s);});}
/* titres live d'un artiste, sans doublon, le plus sûr d'abord (le mot « live » est dans le titre) */
function pick(L,who){const w=norm(who),seen=new Set(),O=[];for(const t of L){const a=norm(t.artist&&t.artist.name),tx=t.title+' '+((t.album&&t.album.title)||'');if(a!==w||!t.preview||!LIVE.test(tx)||NOT.test(tx))continue;const k=norm(String(t.title).replace(/[([-].*$/,''))||norm(t.title);if(seen.has(k))continue;seen.add(k);O.push({id:t.id,t:String(t.title),ar:t.artist.name,al:(t.album&&t.album.title)||'',cv:t.album&&(t.album.cover_medium||t.album.cover),pv:t.preview,x:!!t.explicit_lyrics});}
  const cl=O.filter(t=>!t.x);return cl.length>=3?cl:O;}
function mine(){try{return JSON.parse(localStorage.getItem('kp_mus_seen')||'[]').map(q=>String(q[0]||'').split(/, | feat/)[0].trim()).filter(Boolean);}catch(e){return[];}}
/* v209 : d'abord un pays au hasard, puis un de ses artistes : tous les pays passent. Les 120 derniers artistes ne reviennent pas.
   Une fois sur huit seulement, un artiste que tu écoutes (avant : une fois sur deux, d'où toujours le même). */
const HK='kp_city_lives',hist=()=>{try{const L=JSON.parse(localStorage.getItem(HK)||'[]');return Array.isArray(L)?L:[];}catch(e){return[];}};
function draw(no){const H=new Set(hist().map(norm));for(let k=0;k<60;k++){const p=rnd(PAYS);if(k<30&&p===_lp)continue;const w=rnd(ART[p]);if(H.has(norm(w))||no.has(w))continue;return[w,p];}const p=rnd(PAYS);return[rnd(ART[p]),p];}
let _lp='';
async function setlist(){const my=[...new Set(mine())],H=new Set(hist().map(norm)),no=new Set();for(let k=0;k<8;k++){let who,wh='';const m=k<1&&Math.random()<.125?my.filter(a=>!H.has(norm(a))):[];if(m.length)who=rnd(m);else[who,wh]=draw(no);no.add(who);
    try{const L=pick(await dz('search?limit=60&q='+encodeURIComponent(who+' live')),who);if(L.length<3)continue;for(let i=L.length-1;i>0;i--){const j=(Math.random()*(i+1))|0;[L[i],L[j]]=[L[j],L[i]];}_lp=wh;try{localStorage.setItem(HK,JSON.stringify([who].concat(hist().filter(a=>a!==who)).slice(0,120)));}catch(e){}return L.slice(0,9).map(t=>Object.assign(t,{wh}));}catch(e){if(k>4)throw e;}}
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
  get cur(){return C&&C.cur&&(C.st==='play'||C.st==='clap')?C.cur:null;},get where(){return C&&C.cur&&C.cur.wh||'';},other:()=>{if(!C)return;const on=C.on;if(A){A.el.pause();}C=null;open();if(C)C.on=on;},get on(){return!!(C&&C.on);},get who(){return C&&C.L?C.L[0].ar:'';},get st(){return C?C.st:'';},_el:()=>A&&A.el,_A:()=>A,_set:setlist};
})();
