/* =========================================================
   city-hd.js — « Ma ville » : version DÉTAILLÉE des bâtiments (v187, 23 déc. 2026).
   Chargé par city-game.js (comme city-models.js). Deux versions de la ville au choix (Réglages → Affichage) :
   · « Légère »   : les bâtiments d'origine (façades en image, toits unis) ;
   · « Détaillée » : ce fichier. Une seule matière (« hd ») dessine toutes les surfaces : le motif (fenêtres, tuiles, briques, bois,
     tôle, pavés…) est CALCULÉ par la carte graphique à partir de quelques octets par triangle. Net de très près, propre de loin
     (chaque motif s'efface quand il devient plus petit qu'un point de l'écran), et un seul dessin par bloc au lieu de huit.
   window.KineCityHD(THREE) → { mat, U, PAT, STY, toGeo }
   ========================================================= */
'use strict';
window.KineCityHD=function(THREE){
/* motifs : lettre après « ~ » dans une couleur ('#b23a2e~h' = rouge, bardage horizontal) */
const PAT={n:0,t:20,s:21,m:22,b:23,v:24,h:25,a:26,c:27,f:28,p:29,g:30,d:31,w:32,x:33,o:34,k:35,l:36,e:37,q:38,r:39,y:40,j:41,u:42,z:43,i:44,K:45,L:46,D:47,E:48,W:49,S:50,V:51,R:52};
/* t tuiles · s ardoise · m bac acier · b briques · v bois vertical · h bois horizontal · a pierre de taille · c tôle ondulée · f toit plat ·
   p béton · g herbe · d dalles · w store rayé · x bitume · o panneaux solaires · k écorce · l feuillage · e terre · q eau · r graviers · y foin · j marbre poli · u sièges de tribune */
const STY={res:1,brick:2,modern:3,off:4,shop:5,ind:6,classic:7,punch:8,glass:9,basic:10,sign:11,clinic:12};
const U={uLitK:{value:new THREE.Vector4(0,0,0,0)},uSignK:{value:1},uSkyC:{value:new THREE.Color('#bfe3f5')},uSunD:{value:new THREE.Vector3(0,1,0)},uSunC:{value:new THREE.Color('#fff3df')},uDay:{value:1},uT:{value:0}};
const VS=`attribute vec4 aS;attribute vec4 aQ;varying vec2 vFu;varying vec4 vS0;varying vec4 vS1;
`;
const FS=`varying vec2 vFu;varying vec4 vS0;varying vec4 vS1;
uniform vec4 uLitK;uniform float uSignK;uniform vec3 uSkyC;uniform vec3 uSunD;uniform vec3 uSunC;uniform float uDay;uniform float uT;
vec3 hdE;vec2 hdN;float hdKeep;
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float vnz(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float bxm(vec2 p,vec2 h,vec2 px){vec2 d=(h-abs(p))/px+.5;d=clamp(d,0.,1.);vec2 w=clamp(2.*h/px,0.,1.);d=min(d,w);return d.x*d.y;}
float ln(float x,float w,float px){return clamp((w-abs(x))/px+.5,0.,1.)*clamp(2.*w/px,0.,1.);}
vec3 hdPal(float k){k=floor(k*8.);return k<1.?vec3(.13,.24,.36):k<2.?vec3(.20,.33,.25):k<3.?vec3(.42,.13,.10):k<4.?vec3(.30,.34,.38):k<5.?vec3(.55,.42,.26):k<6.?vec3(.10,.28,.31):k<7.?vec3(.62,.60,.55):vec3(.24,.17,.13);}
/* vitre : pièce au fond (vraie profondeur), rideaux, reflet du ciel et du soleil ; la nuit, lumière de la pièce */
float hdOff;
vec3 hdGlass(vec2 p,vec2 h,vec2 id,vec3 Vt,vec3 V,vec3 n,float lit,vec3 lc,float deep){
  vec2 o=Vt.xy/max(Vt.z,.25);float r=h21(id+3.7),r2=fract(r*17.3),r3=fract(r*53.1);
  vec2 q=(p-o*deep)/h;
  vec3 room=mix(vec3(.050,.066,.090),vec3(.115,.140,.170),smoothstep(-1.2,1.,q.y));
  room=mix(room,vec3(.17,.15,.13),step(q.y,-.72)*.7);                       /* sol */
  room*=1.-.35*smoothstep(.75,1.05,abs(q.x));
  float cu=step(.42,r2)*(1.-hdOff),cx=abs(p.x/h.x),cw=mix(.5,.86,r3),cur=cu*smoothstep(cw-.05,cw+.02,cx);
  vec3 cc=mix(vec3(.62,.58,.50),vec3(.70,.70,.70),r)*(.86+.14*sin(p.x*620.));
  float bl=step(mix(.86,.90,hdOff),r2)*step(mix(.0,.75,r3),p.y/h.y);                        /* store à moitié baissé */
  vec3 ins=mix(mix(room,cc*.62,cur),vec3(.58,.56,.50)*(.9+.1*step(.5,fract(p.y*90.))),bl);
  vec3 R=reflect(-V,n);R=normalize(R+vec3(r-.5,(r2-.5)*.5,r3-.5)*.035);
  float up=clamp(R.y,0.,1.);
  vec3 sky=mix(uSkyC*1.02,uSkyC*vec3(.40,.60,.86),pow(up,.6));
  float cl=smoothstep(.52,.78,vnz(R.xz/(abs(R.y)+.35)*2.2+7.));sky=mix(sky,mix(uSkyC,vec3(1.),.55*uDay)*1.05,cl*.55*step(0.,R.y));
  vec3 gnd=uSkyC*vec3(.34,.50,.62);
  vec3 rf=mix(gnd,sky,smoothstep(-.35,.12,R.y));
  room=mix(room,room*vec3(.62,.95,1.30),hdOff);rf=mix(rf,rf*vec3(.72,.95,1.12),hdOff);
  float F=mix(.24,.42,hdOff)+(.72-.16*hdOff)*pow(1.-clamp(Vt.z,0.,1.),2.2);
  float st=smoothstep(.0,.05,sin((p.x/h.x)*2.1+(p.y/h.y)*1.1+r*6.))*.10;    /* reflet en biais */
  float g=pow(max(dot(R,uSunD),0.),420.)*uDay;
  hdE+=rf*(F+st)*mix(1.,.6,lit)+uSunC*g*1.6;
  float lamp=1.-smoothstep(.2,1.5,length(vec2(q.x*.7,q.y-.85)));
  hdE+=lit*lc*mix(mix(.36+.72*lamp,.80,cur),.62,bl);
  return ins*(1.-F*.7);}
vec3 hdLight(float r){return r<.62?vec3(1.,.71,.36):r<.86?vec3(1.,.84,.58):r<.95?vec3(.82,.90,1.):vec3(.42,.62,1.);}
/* façade : w = mur (couleur du bâtiment) ; renvoie la couleur finale */
vec3 hdFac(int S,vec3 w,vec2 u,vec3 Vt,vec3 V,vec3 n){
  float seed=vS0.y/255.,nB=floor(vS0.z+.5),nF=floor(vS0.w+.5);vec2 cs=vS1.xy/200.;int fl=int(vS1.w+.5);
  vec2 px=max(vec2(length(vec2(dFdx(u.x),dFdy(u.x)))*cs.x,length(vec2(dFdx(u.y),dFdy(u.y)))*cs.y),vec2(1e-5));
  vec2 id=min(floor(u),vec2(nB-1.,nF-1.));id=max(id,vec2(0.));vec2 p=(u-id-.5)*cs;
  float X=u.x*cs.x,Y=u.y*cs.y,L=nB*cs.x,H=nF*cs.y;
  bool gr=(fl&4)!=0,litOk=(fl&1)!=0;float g0=gr&&id.y<.5?1.:0.;
  float fade=smoothstep(.34,.62,max(px.x/cs.x,px.y/cs.y));
  if(S==7||S==1)w=min(w*1.07,vec3(1.));
  vec3 c=w,trim=mix(w,vec3(.86,.83,.77),.72),dk=vec3(.055,.065,.080);float lum=dot(w,vec3(.3,.6,.1));
  if(fade>.995){ /* de loin : couleur moyenne seulement */
    if(S==4){w=mix(w,vec3(.40,.62,.82),smoothstep(.42,.72,lum)*.72);vec3 sp=mix(w,vec3(.30,.44,.56),.35)*.67;hdE+=uSkyC*w*.34+uLitK.z*(litOk?.43:0.)*vec3(1.,.84,.56)*.36;return mix(w*.42,sp,.25);}
    if(S==5){hdE+=uSkyC*.10+uLitK.y*(litOk?1.:0.)*vec3(1.,.82,.54)*.5;return mix(w*.55,dk*2.5,.45);}
    if(S==6)return w*.94;
    hdE+=uSkyC*.05+(litOk?1.:0.)*vec3(1.,.78,.48)*(S==8||S==12?uLitK.z:uLitK.x)*.10;return mix(S==7||S==1?min(w*1.05,vec3(1.)):w*.96,vec3(.17,.21,.26),S==3||S==8||S==12?.42:.24);}
  float dU=vS1.z>.5?(vS1.z-1.)/254.*nB:-9.,dx=(u.x-dU)*cs.x;                 /* distance à la porte */
  float isD=dU>-1.&&g0>.5?1.:0.;
  float slot=(fl&8)!=0&&g0>.5?step(abs(dx-.225),.118):0.;                     /* mur nu gardé pour une porte de garage */
  vec2 idh=id+vec2(seed*251.,seed*97.);float r=h21(idh);
  /* ── murs ── */
  if(S==2){ /* briques */
    vec2 b=vec2(.052,.0195);float rw=floor(Y/b.y),bx_=X/b.x+.5*mod(rw,2.);vec2 bi=vec2(floor(bx_),rw);float k=1.-smoothstep(.28,.75,max(px.x/b.x,px.y/b.y));
    vec2 f=(vec2(fract(bx_),fract(Y/b.y))-.5)*b;float m=bxm(f,b*.5-vec2(.0016),px);
    c=mix(w*.97,mix(mix(w,vec3(.70,.66,.60)*clamp(dot(w,vec3(.3,.6,.1))*9.,.20,1.),.52),w*(.84+.32*h21(bi)),m),k);hdN+=k*m*vec2(0.);
  }else if(S==7){ /* pierre de taille */
    vec2 b=vec2(.13,g0>.5?.052:.068);float rw=floor(Y/b.y),bx_=X/b.x+.5*mod(rw,2.);float k=1.-smoothstep(.25,.7,max(px.x/b.x*2.,px.y/b.y));
    vec2 f=(vec2(fract(bx_),fract(Y/b.y))-.5)*b;float m=bxm(f,b*.5-vec2(g0>.5?.0028:.0011),px);
    c=w*mix(1.,mix(g0>.5?.70:.86,.965+.07*h21(vec2(floor(bx_),rw)),m),k);
  }else if(S==6){ /* bardage */
    float q=X/.026,k=1.-smoothstep(.3,.8,px.x/.026);float s=sin(q*6.2832);hdN.x+=s*.42*k;c=w*(1.-.10*k*step(.55,s));
    float jy=ln(mod(Y+.15,.30)-.15,.0014,px.y);c*=1.-.25*jy;
  }else if(S==12||S==3){ /* panneaux lisses */
    float jx=ln(p.x+cs.x*.5,.0012,px.x)+ln(p.x-cs.x*.5,.0012,px.x),jy=ln(p.y+cs.y*.5,.0014,px.y);c=w*(1.-.13*clamp(jx+jy,0.,1.));
  }else c=w*(.985+.03*vnz(vec2(X,Y)*26.));
  float edge=min(X,L-X);
  if((S==1&&seed>.55)||S==2||S==7){ /* chaînes d'angle */
    float qh=.068,row=floor(Y/qh),qw=.030+.016*mod(row,2.),k=1.-smoothstep(.4,.9,px.y/qh);float q=clamp((qw-edge)/px.x+.5,0.,1.)*step(.18,L);
    float j=ln(mod(Y+qh*.5,qh)-qh*.5,.0016,px.y);c=mix(c,trim*(1.-.22*j*k),q*(S==1?.75:.9));}
  if(S!=4&&S!=5){ /* bandeau d'étage et corniche */
    float bd=S==6?0.:id.y>.5||!gr?1.:0.;float yb=p.y+cs.y*.5;
    if(S!=3&&S!=12){float b=clamp((.016-yb)/px.y+.5,0.,1.)*bd;c=mix(c,trim,b*.92);float sh=smoothstep(.0,.010,-(p.y-cs.y*.5))*0.+clamp(1.-(cs.y*.5-p.y)/.012,0.,1.);if(id.y<nF-1.5+0.||true)c*=1.-.20*sh*(1.-fade);}
    if(gr){float s=clamp((.030-Y)/px.y+.5,0.,1.);c=mix(c,mix(w*.55,vec3(.30,.29,.28),.55),s*.9);}                     /* soubassement */
    c*=1.-.24*clamp(1.-(H-Y)/.03,0.,1.);                                        /* ombre sous le toit */
  }
  /* ── fenêtres ── */
  float on=0.,lk=0.;vec3 lc=hdLight(fract(r*91.7));
  if(S==4){ /* mur-rideau */
    float sp=.24;float ys=p.y+cs.y*.5;vec2 hw=vec2(cs.x*.5-.0045,cs.y*(1.-sp)*.5-.004),pc=vec2(p.x,p.y-cs.y*sp*.5);
    lk=uLitK.z*(litOk&&fract(r*7.31)<mix(.12,.74,step(.5,h21(vec2(id.y+3.,seed*57.))))?1.:0.);   /* bureaux : étages entiers allumés, d'autres presque éteints */
    w=mix(w,vec3(.40,.62,.82),smoothstep(.42,.72,lum)*.72);vec3 frame=mix(vec3(.66,.72,.78),w,.18);hdOff=1.;
    vec3 e0=hdE;vec3 gl=hdGlass(pc,hw,idh,Vt,V,n,lk*(1.-fade),mix(vec3(1.,.80,.50),lc,.45)*1.12,.13);
    float a=bxm(pc,hw,px);
    gl=mix(gl,w*.30,.55);vec3 eg=(hdE-e0)*mix(vec3(1.),w*1.55,.55*(1.-.85*min(lk,1.)));
    vec2 h2=vec2(cs.x*.5-.0045,cs.y*sp*.5-.004),p2=vec2(p.x,ys-cs.y*sp*.5);float a2=bxm(p2,h2,px);
    vec3 spd=mix(w,vec3(.30,.44,.56),.35)*(.62+.10*h21(idh+9.));
    c=mix(frame,spd,a2);c=mix(c,gl,a);hdE=e0+eg*a+uSkyC*a2*w*.16;
    float ml=ln(p.x+cs.x*.5,.0026,px.x)+ln(p.x-cs.x*.5,.0026,px.x);c=mix(c,vec3(.90,.92,.94),clamp(ml,0.,1.)*.55);
    if(fade>0.){vec3 m=mix(w*.42,spd,.25);c=mix(c,m,fade);hdE=mix(hdE,e0+uSkyC*w*.34+lk*vec3(1.,.84,.56)*.36,fade);}
    return c;
  }
  if(S==5){ /* vitrine */
    float ys=p.y+cs.y*.5;vec3 fr=mix(dk,hdPal(seed),.5);
    vec2 hw=vec2(cs.x*.5-.012,cs.y*.30),pc=vec2(p.x,ys-cs.y*.36);
    lk=uLitK.y*(litOk?1.:0.);
    c=mix(trim,w,.25);
    float bandY=clamp((ys-cs.y*.72)/px.y+.5,0.,1.);
    float col=clamp((.011-(cs.x*.5-abs(p.x)))/px.x+.5,0.,1.);
    vec3 e0=hdE;vec3 o3=vec3(0.);
    vec3 gl=hdGlass(pc,hw,idh,Vt,V,n,lk*(1.-fade)*.9,vec3(1.,.82,.54),.10);
    /* étalage : étagères et produits en profondeur */
    vec2 op=Vt.xy/max(Vt.z,.25),q=pc-op*.045;float sx=q.x/.026,sy=(q.y+hw.y)/.052;vec2 si=vec2(floor(sx),floor(sy));float pr=h21(si+idh*3.);
    vec2 sf=vec2(fract(sx)-.5,fract(sy));float it=step(abs(sf.x),.36)*step(sf.y,.25+.55*pr)*step(sy,2.)*step(0.,sy)*(1.-fade)*step(.18,pr);
    vec3 pcx=mix(hdPal(pr),vec3(.75,.55,.35),fract(pr*7.));gl=mix(gl,pcx*.5,it*.75);hdE+=lk*pcx*it*.35;
    float a=bxm(pc,hw,px)*(1.-bandY);vec3 eg=hdE-e0;
    c=mix(c,fr,(1.-bandY)*(1.-col*.0));c=mix(c,gl,a);hdE=e0+eg*a;
    float tr=ln(pc.y-hw.y*.52,.0030,px.y)*(1.-bandY);c=mix(c,fr,tr);hdE*=1.-tr;
    float pil=step(.5,mod(id.x+floor(seed*2.),2.));c=mix(c,mix(trim,w,.35),col*pil);hdE*=1.-col*pil;
    float bl=clamp((.045*1.-ys)/px.y+.5,0.,1.)*g0;c=mix(c,mix(w,vec3(.35),.5)*.8,bl);hdE*=1.-bl*.95;
    float b1=ln(ys-cs.y*.72,.0035,px.y),b2=clamp((ys-cs.y+.012)/px.y+.5,0.,1.);c=mix(c,trim*.82,b1);c=mix(c,trim*1.04,b2);
    if(fade>0.){c=mix(c,mix(w*.55,dk*2.5,.45),fade);hdE=mix(hdE,uSkyC*.10+lk*vec3(1.,.82,.54)*.5,fade);}
    return c;
  }
  if(S==6){ /* bandeau de fenêtres hautes */
    float ys=p.y+cs.y*.5;vec2 hw=vec2(cs.x*.5-.018,min(cs.y*.13,.042)),pc=vec2(p.x,ys-cs.y*.72);
    if(r<.88){lk=uLitK.w*(litOk&&r<.5?1.:0.);float fr=bxm(pc,hw+.007,px);c=mix(c,vec3(.82,.84,.85),fr);vec3 e0=hdE;vec3 gl=hdGlass(pc,hw,idh,Vt,V,n,lk,lc,.12);float a=bxm(pc,hw,px);a*=1.-ln(pc.x,.002,px.x);vec3 eg=hdE-e0;c=mix(c,gl,a);hdE=e0+eg*a;}
    return mix(c,w*.92,fade*.6);
  }
  /* fenêtres percées dans le mur : 1 classique, 2 briques, 3 moderne, 7 monument, 8 bureaux, 12 clinique */
  vec2 hw;float yc=.0,sash=1.;vec3 frc=vec3(.88,.87,.84);vec3 sur=trim;float sw=.012,arch=0.;
  if(S==1){hw=vec2(min(.040,cs.x*.5-.028),min(.076,cs.y*.27));yc=.008;}
  else if(S==2){hw=vec2(min(.044,cs.x*.5-.022),min(.074,cs.y*.26));yc=.006;frc=seed>.5?vec3(.90,.89,.86):vec3(.07,.08,.09);sw=.004;}
  else if(S==3){hw=vec2(cs.x*.5-(mod(id.x+floor(id.y*step(.5,seed)),2.)<.5?.026:.050),min(.088,cs.y*.31));frc=vec3(.075,.085,.10);sw=.0;sash=0.;yc=.004;}
  else if(S==7){hw=vec2(min(.038,cs.x*.5-.030),min(id.y<.5?.082:.088,cs.y*.30));yc=.010;sw=.014;arch=id.y<.5&&seed>.4?1.:0.;}
  else if(S==8){hdOff=1.;hw=vec2(cs.x*.5-.018,cs.y*.33);frc=vec3(.16,.19,.22);sw=0.;sash=0.;}
  else {hdOff=.7;hw=vec2(cs.x*.5-.0015,min(.066,cs.y*.23));yc=.012;frc=vec3(.30,.36,.40);sw=0.;sash=2.;}
  vec2 pw=vec2(p.x,p.y-yc);
  float ok=step(.016,hw.x)*step(.02,hw.y)*(1.-slot);
  if(isD>.5&&abs((id.x+.5-dU)*cs.x)<hw.x+.085)ok=0.;
  if(S==12&&isD>.5&&abs(dx)<.09)ok=0.;
  if(ok>.5){
    vec2 hx=hw;float ya=0.;if(arch>.5){float t=clamp(abs(pw.x)/hw.x,0.,1.);ya=hw.x*(sqrt(1.-t*t)-1.)*.85+.010;hx.y+=0.;}
    /* volets (façades classiques) */
    if(S==1&&seed<.55&&cs.x>.15){vec3 sc=hdPal(fract(seed*13.7));float cl=step(.90,fract(r*31.));
      vec2 ps=vec2(abs(pw.x)-hw.x-.017,pw.y),hs=vec2(.0145,hw.y+.004);float a=bxm(ps,hs,px);float k=1.-smoothstep(.3,.8,px.y/.0125);
      float sl=fract(pw.y/.0125);vec3 v=sc*(1.05-.38*k*smoothstep(.45,.95,sl));float bdv=1.-bxm(ps,hs-vec2(.0028,.004),px);v=mix(v,sc*1.12,bdv*.8);
      c=mix(c,c*.72,bxm(ps-vec2(.002,-.004),hs,px)*(1.-a));c=mix(c,v,a);}
    /* encadrement, linteau, appui */
    if(sw>.001){float a=bxm(pw-vec2(0.,ya*.5),hw+vec2(sw,sw),px);if(S==2){a=bxm(pw-vec2(0.,hw.y+.010),vec2(hw.x+.012,.0095),px);sur=mix(trim,vec3(.84,.81,.75),.6);float key=bxm(pw-vec2(0.,hw.y+.0115),vec2(.007,.012),px);a=max(a,key);}
      c=mix(c,sur,a);}
    if(S==7&&id.y>.5){ /* fronton au-dessus de la fenêtre : un sur deux triangulaire */
      float yy=pw.y-hw.y-.014;float tr=mod(id.x,2.)<.5?.020*(1.-abs(pw.x)/(hw.x+.022)):.018*sqrt(max(0.,1.-pow(pw.x/(hw.x+.022),2.)));
      float a=clamp((tr-yy)/px.y+.5,0.,1.)*clamp((yy+.005)/px.y+.5,0.,1.)*clamp((hw.x+.022-abs(pw.x))/px.x+.5,0.,1.);float inr=clamp((tr*.6-yy-.0005)/px.y+.5,0.,1.)*clamp((yy-.002)/px.y+.5,0.,1.)*clamp((hw.x+.006-abs(pw.x))/px.x+.5,0.,1.);
      c=mix(c,trim*1.03,a);c=mix(c,trim*.80,inr*a);}
    if(S!=3&&S!=8&&S!=12){float a=bxm(pw+vec2(0.,hw.y+sw+.004),vec2(hw.x+sw+.007,.0058),px),s=bxm(pw+vec2(-.003,hw.y+sw+.0155),vec2(hw.x+sw+.006,.0065),px);c*=1.-.26*s*(1.-a);c=mix(c,trim*1.06,a);}
    /* creux du mur, puis vitre et cadre un peu en retrait */
    float dr=S==7?.020:S==8?.016:.013;vec2 o=clamp(Vt.xy/max(Vt.z,.25),-2.2,2.2)*dr;
    float op;if(arch>.5)op=bxm(pw-vec2(0.,ya*.5),vec2(hw.x,hw.y+ya*.5),px);else op=bxm(pw,hw,px);
    vec2 pg=pw-o;vec3 rv=mix(sur,c,.3);float shT=clamp((pg.y-hw.y-ya)/px.y+.5,0.,1.),shB=clamp((-pg.y-hw.y)/px.y+.5,0.,1.);rv*=mix(mix(.72,.48,shT),1.02,shB);
    float ft=S==3||S==8?.0065:.0072;vec2 hg=hw;
    float in0=bxm(pg-vec2(0.,ya*.5),hg+vec2(0.,ya*.5),px),in1=bxm(pg-vec2(0.,ya*.5),hg+vec2(0.,ya*.5)-ft,px);
    lk=(litOk?1.:0.)*(S==8||S==12?uLitK.z*step(r,.66):uLitK.x*step(r,.60));
    vec3 e0=hdE;vec3 gl=hdGlass(pg,hw,idh,Vt,V,n,lk*(1.-fade),S==8||S==12?mix(vec3(.94,.96,1.),lc,.25):lc,.12);vec3 eg=hdE-e0;hdE=e0;
    float ms=0.;
    if(sash>.5&&sash<1.5){ms=ln(pg.x,.0036,px.x);if(S==1||S==7)ms=max(ms,ln(pg.y-hw.y*.42,.0024,px.y));else ms=max(ms,ln(pg.y,.0034,px.y));}
    else if(sash>1.5)ms=max(ln(pg.x+cs.x*.5,.004,px.x),ln(pg.x-cs.x*.5,.004,px.x));
    else ms=hw.x>.055?ln(pg.x-hw.x*.36*(seed>.5?1.:-1.),.0030,px.x):0.;
    float ag=in1*(1.-ms);vec3 wn=mix(rv,frc*mix(.92,1.06,step(0.,pg.y)),in0);wn=mix(wn,gl,ag);
    float sd=clamp(1.-(hw.y+ya-pg.y)/.016,0.,1.)*in0;wn*=1.-.42*sd;                            /* ombre du linteau sur la vitre */
    c=mix(c,wn,op);hdE+=eg*ag*op*(1.-.42*sd);
    if(S==3&&seed>.35){ /* garde-corps vitré devant les grandes baies */
      float a=bxm(pw+vec2(0.,hw.y*.52),vec2(hw.x+.004,hw.y*.46),px)*step(hw.x,cs.x*.5-.03);c=mix(c,mix(c,vec3(.62,.72,.78),.42),a);float ra=ln(pw.y+hw.y*.06,.0028,px.y)*step(abs(pw.x),hw.x+.004)*a;c=mix(c,vec3(.85),max(ra,0.));}
    if(S==1&&seed>.55&&id.y>.5){ /* garde-corps en fer forgé */
      float k=1.-smoothstep(.3,.9,px.x/.009);float yy=pw.y+hw.y;float z_=step(0.,yy)*step(yy,.042)*step(abs(pw.x),hw.x+.006);float b=mix(.42,max(ln(mod(pw.x+.0045,.009)-.0045,.0013,px.x),max(ln(yy-.040,.0022,px.y),ln(yy-.006,.0016,px.y))),k);c=mix(c,vec3(.045,.05,.06),b*z_);hdE*=1.-b*z_;}
  }
  if(isD>.5&&(fl&2)!=0&&S!=5){ /* porte d'entrée dessinée (bâtiments publics) */
    vec2 pd=vec2(dx,Y-.085),hd=vec2(.052,.085);float s=bxm(pd,hd+vec2(.012,.012),px);c=mix(c,trim,s);float a=bxm(pd,hd,px);
    vec3 dc=mix(hdPal(fract(seed*5.3)),vec3(.16,.12,.09),.35);float pn=bxm(vec2(abs(pd.x)-.026,pd.y+.030),vec2(.017,.040),px);vec3 d=mix(dc,dc*.72,pn);
    vec3 e0=hdE;vec3 gl=hdGlass(vec2(abs(pd.x)-.026,pd.y-.040),vec2(.017,.030),vec2(3.,seed*90.),Vt,V,n,(litOk?uLitK.x:0.),vec3(1.,.78,.45),.10);float ag=bxm(vec2(abs(pd.x)-.026,pd.y-.040),vec2(.017,.030),px);vec3 eg=hdE-e0;hdE=e0;d=mix(d,gl,ag);hdE+=eg*ag*a;
    d=mix(d,dk,ln(pd.x,.0014,px.x));c=mix(c,d,a);hdE*=1.-.0*a;}
  if(fade>0.){vec3 m=mix(w*.96,vec3(.17,.21,.26),S==3||S==8||S==12?.42:.24);c=mix(c,m,fade);hdE=mix(hdE,uSkyC*.05+(litOk?1.:0.)*lc*(S==8||S==12?uLitK.z:uLitK.x)*.16,fade);}
  return c;}
/* bâtiment abandonné : planches clouées, carreaux cassés, rideaux de fer tagués, coulures et mousse */
vec3 hdAb(int S,vec3 c,vec2 u){
  float nB=floor(vS0.z+.5),nF=floor(vS0.w+.5),sd=vS0.y/255.;vec2 cs=vS1.xy/200.;
  vec2 px=max(vec2(length(vec2(dFdx(u.x),dFdy(u.x)))*cs.x,length(vec2(dFdx(u.y),dFdy(u.y)))*cs.y),vec2(1e-5));
  vec2 id=max(min(floor(u),vec2(nB-1.,nF-1.)),vec2(0.)),p=(u-id-.5)*cs;float X=u.x*cs.x,Y=u.y*cs.y,r=h21(id+vec2(sd*61.,5.)),r2=h21(id+vec2(9.,sd*37.));
  float k=1.-smoothstep(.34,.62,max(px.x/cs.x,px.y/cs.y));hdE*=.42;
  if(S==5){float ys=p.y+cs.y*.5;float a=bxm(vec2(p.x,ys-cs.y*.36),vec2(cs.x*.5-.012,cs.y*.33),px);
    vec3 s_=vec3(.25,.26,.27)*(1.-.30*(1.-smoothstep(.3,.9,px.y/.012))*smoothstep(.55,.95,fract(ys/.022)));
    float g=smoothstep(.02,.0,abs(vnz(vec2(X*13.,Y*15.)+sd*90.)-.5)-.035)*step(.35,r)*smoothstep(.02,.05,ys)*smoothstep(.20,.16,ys);
    s_=mix(s_,r2<.33?vec3(.70,.10,.28):r2<.66?vec3(.08,.42,.62):vec3(.78,.62,.10),g*.8);c=mix(c,s_,a);hdE*=1.-a;}
  else if(r<.52){vec2 hw=vec2(min(cs.x*.37,.072),.0125);for(int j=0;j<3;j++){float h=h21(id*3.7+vec2(float(j),sd*50.)),y0=(float(j)-1.)*min(cs.y*.17,.045);vec2 d=vec2(p.x,p.y-y0-(h-.5)*.42*p.x);
      float a=bxm(d,hw,px)*k,b=bxm(d+vec2(-.003,.005),hw,px)*k;c*=1.-.45*b*(1.-a);vec3 w=vec3(.36,.235,.125)*(.72+.6*h)*(.82+.36*vnz(vec2(d.x*30.+h*40.,d.y*420.)));w=mix(w,vec3(.05),bxm(vec2(abs(d.x)-hw.x+.009,d.y),vec2(.0022),px));c=mix(c,w,a);hdE*=1.-a;}}
  else if(r<.80){vec2 q=p-vec2(r2-.5,h21(id+3.)-.5)*vec2(.03,.05);float an=atan(q.y,q.x),R=.020+.016*vnz(vec2(an*2.6+r*30.,1.));float a=clamp((R-length(q))/max(px.x,px.y)+.5,0.,1.)*k;c=mix(c,vec3(.010,.012,.016),a);hdE*=1.-a;}
  c*=1.-.34*smoothstep(.48,.88,vnz(vec2(X*34.,Y*1.6+sd*40.)));
  c=mix(c,vec3(.085,.115,.035),.75*smoothstep(.17,.0,Y)*smoothstep(.25,.75,vnz(vec2(X*17.,Y*13.))));
  return c;}
/* v189 : cellules irrégulières (charbon, déchets) : distance au plus proche, au suivant, numéro */
vec3 hdVo(vec2 p){vec2 i=floor(p),f=fract(p);float a=9.,b=9.,id=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(float(x),float(y)),o=vec2(h21(i+g),h21(i+g+vec2(7.3,1.9)));float d=length(g+o-f);if(d<a){b=a;a=d;id=h21(i+g+vec2(3.1,9.7));}else if(d<b)b=d;}return vec3(a,b,id);}
/* surfaces unies : matière du motif S ; q = position sur la surface (unités de la ville) */
vec3 hdPat(int S,vec3 w,vec2 q,vec3 wp){
  vec2 px=max(vec2(length(vec2(dFdx(q.x),dFdy(q.x))),length(vec2(dFdx(q.y),dFdy(q.y)))),vec2(1e-5));float pm=max(px.x,px.y);
  if(S==20){vec2 b=vec2(.030,.036);float k=1.-smoothstep(.28,.8,max(px.x/b.x,px.y/b.y));float rw=floor(q.y/b.y),x=q.x/b.x+.5*mod(rw,2.);vec2 id=vec2(floor(x),rw);float fx=fract(x)-.5,fy=fract(q.y/b.y);
    float e=.10+.16*(1.-4.*fx*fx);float sh=smoothstep(e+.22,e-.04,fy);float r=h21(id);vec3 c=w*(.90+.22*r)*(1.+.05*step(.93,r));c*=1.-.34*sh;hdN+=vec2(fx*1.25,.34)*k;return mix(w*.93,c,k);}
  if(S==21){vec2 b=vec2(.046,.034);float k=1.-smoothstep(.28,.8,max(px.x/b.x,px.y/b.y));float rw=floor(q.y/b.y),x=q.x/b.x+.5*mod(rw,2.);vec2 id=vec2(floor(x),rw);vec2 f=vec2(fract(x)-.5,fract(q.y/b.y));
    float r=h21(id);vec3 c=w*(.86+.28*r);float jx=ln((abs(f.x)-.5)*b.x,.0013,px.x),jy=smoothstep(.20,.0,f.y);c*=1.-.32*max(jx,jy);hdN.y+=.16*k;return mix(w*.95,c,k);}
  if(S==22){float b=.075,x=mod(q.x+b*.5,b)-b*.5,k=1.-smoothstep(.25,.7,px.x/b);float r=ln(x,.0042,px.x);hdN.x+=clamp(x/.0042,-1.,1.)*r*.9;vec3 c=w*(.97+.05*h11(floor((q.x+b*.5)/b)));c*=1.-.24*ln(x-.0075,.0030,px.x);return mix(w*.97,c,k);}
  if(S==23){vec2 b=vec2(.052,.0195);float k=1.-smoothstep(.28,.75,max(px.x/b.x,px.y/b.y));float rw=floor(q.y/b.y),x=q.x/b.x+.5*mod(rw,2.);vec2 f=(vec2(fract(x),fract(q.y/b.y))-.5)*b;float m=bxm(f,b*.5-vec2(.0016),px);
    return mix(w*.97,mix(mix(w,vec3(.70,.66,.60)*clamp(dot(w,vec3(.3,.6,.1))*9.,.20,1.),.52),w*(.84+.32*h21(vec2(floor(x),rw))),m),k);}
  if(S==24||S==25){vec2 p=S==24?q:q.yx;vec2 pp=S==24?px:px.yx;float b=S==24?.036:.030,i=floor(p.x/b),f=fract(p.x/b),k=1.-smoothstep(.3,.8,pp.x/b);float r=h11(i+7.);float gr=vnz(vec2(p.x*220.,p.y*9.+r*40.));
    vec3 c=w*(.88+.20*r)*(.94+.12*gr);float j=S==24?ln((min(f,1.-f))*b,.0016,pp.x):smoothstep(.22,.0,f);c*=1.-(S==24?.46:.38)*j;if(S==25)hdN.y+=(f-.5)*.35*k;return mix(w*.93,c,k);}
  if(S==26){vec2 b=vec2(.13,.064);float k=1.-smoothstep(.25,.7,max(px.x/b.x,px.y/b.y));float rw=floor(q.y/b.y),x=q.x/b.x+.5*mod(rw,2.);vec2 f=(vec2(fract(x),fract(q.y/b.y))-.5)*b;float m=bxm(f,b*.5-vec2(.0013),px);
    return w*mix(1.,mix(.82,.965+.07*h21(vec2(floor(x),rw)),m),k);}
  if(S==27){float k=1.-smoothstep(.3,.8,px.x/.026),s=sin(q.x/.026*6.2832);hdN.x+=s*.45*k;float j=ln(mod(q.y+.17,.34)-.17,.0014,px.y);return w*(1.-.09*k*step(.55,s))*(1.-.22*j);}
  if(S==28){vec2 b=vec2(.24,.24);vec2 f=mod(q+b*.5,b)-b*.5;float j=max(ln(f.x,.0018,px.x),ln(f.y,.0018,px.y));float n=vnz(q*18.)*.5+vnz(q*61.)*.5;float a=mix(.90,.80,smoothstep(.55,.95,min(w.r,min(w.g,w.b))));return w*a*(.95+.10*n)*(1.-.13*j);}
  if(S==29){vec2 b=vec2(.26,.20);vec2 f=mod(q,b);float j=max(ln(min(f.x,b.x-f.x),.0014,px.x),ln(min(f.y,b.y-f.y),.0014,px.y));float n=vnz(q*13.);return w*(.95+.08*n)*(1.-.20*j);}
  if(S==30||S==44){ /* v189 : herbe : taches douces, touffes, brins visibles de près ; 44 = gazon tondu ras */
    float n=vnz(q*7.)*.5+vnz(q*31.)*.32+vnz(q*120.)*.18,k=1.-smoothstep(.0018,.0075,pm);float bl=vnz(vec2(q.x*430.+vnz(q*38.)*5.,q.y*120.+vnz(q*22.)*3.));
    vec3 c=S==44?w*(.94+.12*n):w*(.84+.28*n);if(S==30)c=mix(c,c*vec3(1.14,1.05,.66),smoothstep(.55,.82,vnz(q*4.1+9.))*.34);hdN+=vec2(vnz(q*190.)-.5,vnz(q*190.+7.)-.5)*(S==44?.35:.7)*k;return c*(1.+(bl-.5)*(S==44?.20:.38)*k);}
  if(S==43){float k=1.-smoothstep(.5,1.4,pm/.0042);float g=h21(floor(q/.0042)),n=vnz(q*9.)*.6+vnz(q*41.)*.4;return w*(.95+.09*n)*mix(1.,.82+.36*g,k);} /* piste en gomme : granulés */
  if(S==45){vec3 v=hdVo(q*44.);float k=1.-smoothstep(.25,.8,pm*44.);vec3 v2=hdVo(q*17.+4.);vec3 c=w*(.55+1.05*v.z)*(.62+.55*smoothstep(.0,.28,v.y-v.x));vec3 V_=normalize(cameraPosition-wp);hdN+=vec2(v.z-.5,fract(v.z*7.3)-.5)*1.5*k;hdE+=vec3(.55,.60,.68)*step(.90,v.z)*k*uDay*.16*max(V_.y,.2);return mix(w*(.82+.36*v2.z),c,k);} /* charbon : morceaux à facettes */
  if(S==46){vec3 v=hdVo(q*56.);float k=1.-smoothstep(.3,.9,pm*56.),i=v.z,s_=fract(i*17.3);vec3 c=i<.34?w*(.70+.75*s_):i<.52?vec3(.80,.79,.76)*(.72+.35*s_):i<.60?vec3(.13,.30,.55):i<.66?vec3(.62,.16,.12):i<.71?vec3(.75,.55,.12):i<.77?vec3(.16,.40,.22):i<.86?vec3(.09,.095,.11):vec3(.50,.38,.26)*(.7+.5*s_);
    c*=.55+.55*smoothstep(.0,.16,v.y-v.x);hdN+=vec2(i-.5,s_-.5)*1.1*k;return mix(w*(.90+.16*vnz(q*14.)),mix(w,c,.78),k);} /* déchets : sacs, cartons, plastiques */
  if(S==47||S==48){vec2 p=S==47?q:q.yx,pp=S==47?px:px.yx;float b=.030,i=floor(p.y/b),f=fract(p.y/b),k=1.-smoothstep(.3,.8,pp.y/b),r=h11(i+3.),L=.34,x=p.x/L+r*7.,jx=ln((min(fract(x),1.-fract(x)))*L,.0012,pp.x);float gr=vnz(vec2(p.x*11.+r*40.,p.y*260.));float r2=h21(vec2(floor(x),i));
    vec3 c=w*(.84+.28*r2)*(.90+.20*gr);c*=1.-.62*max(ln((min(f,1.-f))*b,.0017,pp.y),jx*.8);hdN.y+=(f-.5)*.22*k;return mix(w*.93,c,k);} /* terrasse en lames de bois (47 le long de x, 48 le long de z) */
  if(S==49){vec2 g=mod(q,vec2(.024));float kt=1.-smoothstep(.2,.6,pm/.024),t_=max(ln(min(g.x,.024-g.x),.0011,px.x),ln(min(g.y,.024-g.y),.0011,px.y))*kt;
    vec2 p=mod(q*2.6*6.2832,6.2832)-250.,i=p;float c=1.;for(int n=0;n<4;n++){float t=uT*.55*(1.-(3.5/float(n+1)));i=p+vec2(cos(t-i.x)+sin(t+i.y),sin(t-i.y)+cos(t+i.x));c+=1./length(vec2(p.x/(sin(i.x+t)/.005),p.y/(cos(i.y+t)/.005)));}c=1.17-pow(c/4.,1.4);float cs=min(pow(abs(c),8.),1.4);
    vec3 V_=normalize(cameraPosition-wp);float F=.05+.55*pow(1.-clamp(V_.y,0.,1.),4.);hdE+=uSkyC*F*.8+vec3(.62,.80,.80)*cs*.34*uDay+w*uLitK.x*.25;return w*(.92+.10*vnz(q*5.))*(1.-.10*t_);} /* piscine : carreaux et reflets au fond */
  if(S==50){float n=vnz(q*13.)*.5+vnz(q*47.)*.3,k=1.-smoothstep(.4,1.2,pm/.004),r=sin((q.y+vnz(q*6.)*.10)*190.);return w*(.90+.16*n)*(1.+.035*r*(1.-smoothstep(.2,.7,pm/.012)))*mix(1.,.90+.20*h21(floor(q/.004)),k);} /* sable */
  if(S==51){float b=.030,x=q.x/b,f=fract(x),k=1.-smoothstep(.3,.85,px.x/b);float a=clamp((min(f,.52-f))*b/px.x+.5,0.,1.);hdN.x+=(f-.26)*2.2*a*k;return mix(w*.74,mix(w*.26,w*(.94+.10*h11(floor(x))),a),k);} /* brise-soleil : lames verticales */
  if(S==52){float k=1.-smoothstep(.2,.7,pm*16.),n=vnz(q*5.+wp.y*3.)*.5+vnz(q*21.)*.3+vnz(q*73.)*.2;vec3 v=hdVo((q+vec2(0.,wp.y*.5))*8.+vnz(q*6.)*1.2);vec2 f=vec2(v.z-.5,fract(v.z*7.3)-.5);hdN+=f*1.15*k+vec2(vnz(q*60.)-.5,vnz(q*60.+5.)-.5)*.8*k;return w*(.70+.40*n)*mix(1.,(.86+.28*v.z)*(.62+.38*smoothstep(.0,.10,v.y-v.x)),k);} /* rocher */
  if(S==31){vec2 b=vec2(.10,.10);float rw=floor(q.y/b.y);float x=q.x/b.x+.5*mod(rw,2.);float k=1.-smoothstep(.3,.8,pm/b.x);vec2 f=(vec2(fract(x),fract(q.y/b.y))-.5)*b;float m=bxm(f,b*.5-vec2(.0014),px);return w*mix(1.,mix(.86,.955+.09*h21(vec2(floor(x),rw)),m),k);}
  if(S==32){float b=.050,k=1.-smoothstep(.3,.8,px.x/b);float f=abs(fract(q.x/b)-.5)*b;float a=clamp((b*.25-f)/px.x+.5,0.,1.);return mix(mix(w,vec3(.88,.86,.82),.42),mix(w,vec3(.90,.88,.84),a),k);}
  if(S==33){float n=vnz(q*90.)*.6+vnz(q*11.)*.4;return w*(.90+.20*n);}
  if(S==34){vec2 b=vec2(.062,.062);vec2 f=mod(q,b);float j=max(ln(min(f.x,b.x-f.x),.0016,px.x),ln(min(f.y,b.y-f.y),.0016,px.y));vec2 g=mod(q,vec2(.0155,.0155));float s=ln(min(g.x,.0155-g.x),.0005,px.x)*.35;vec3 V=normalize(cameraPosition-wp);vec3 R=reflect(-V,normalize(vWN));hdE+=uSkyC*(.10+.55*pow(1.-max(dot(V,normalize(vWN)),0.),3.))+uSunC*pow(max(dot(R,uSunD),0.),180.)*uDay;return mix(w*(1.-s),vec3(.70,.74,.78),j);}
  if(S==35){float n=vnz(vec2(q.x*150.,q.y*14.));return w*(.72+.52*n);}
  if(S==36){float n=vnz(q*26.+wp.y*9.)*.55+vnz(q*70.)*.45;vec3 c=w*(.74+.50*n);hdN+=vec2(vnz(q*48.)-.5,vnz(q*48.+9.)-.5)*.9;return c;}
  if(S==37){float n=vnz(q*9.)*.45+vnz(q*37.)*.35+vnz(q*110.)*.2;return w*(.80+.38*n);}
  if(S==38){vec2 p=q*13.+vec2(uT*.35,uT*.22);float a=vnz(p),b=vnz(p*1.9-uT*.5);float c=pow(1.-abs(a+b-1.),9.);vec3 V=normalize(cameraPosition-wp);float F=.10+.55*pow(1.-clamp(V.y,0.,1.),3.);hdE+=uSkyC*F+vec3(.35,.45,.48)*c*.42*uDay;return w*(.80+.16*a);}
  if(S==39){vec2 b=vec2(.018);vec2 i=floor(q/b);float k=1.-smoothstep(.4,1.,pm/b.x);return w*mix(1.,.80+.38*h21(i),k);}
  if(S==40){float n=vnz(vec2(q.x*24.,q.y*130.))*.6+vnz(q*60.)*.4;return w*(.76+.44*n);}
  if(S==42){vec2 b=vec2(.060,.060);float k=1.-smoothstep(.3,.8,pm/b.x);vec2 id=floor(q/b),f=(fract(q/b)-.5)*b;float m=bxm(f,vec2(.0215,.0200),px),m2=bxm(f-vec2(0.,-.004),vec2(.0165,.0120),px);vec3 c=mix(vec3(.60,.58,.54),w*(.86+.18*h21(id))*(1.-.26*(1.-m2)),m);return mix(mix(vec3(.60,.58,.54),w,.62),c,k);}
  if(S==41){float n=vnz(q*6.+vnz(q*14.)*2.);return w*(.93+.09*n);}
  return w*(.975+.045*vnz(q*22.));}
`;
function make(snowify){
  const m=new THREE.MeshLambertMaterial({vertexColors:true});m.userData.hd=1;snowify(m,false);const ob=m.onBeforeCompile;
  m.onBeforeCompile=sh=>{ob(sh);for(const k in U)sh.uniforms[k]=U[k];
    sh.vertexShader=VS+sh.vertexShader.replace('#include <color_vertex>','vColor=color*color;\n#ifdef USE_INSTANCING_COLOR\nvColor.rgb*=instanceColor.rgb;\n#endif\nvFu=uv;vS0=aS;vS1=aQ;');
    /* la neige passe APRÈS le motif : on glisse le motif juste derrière la couleur */
    sh.fragmentShader=sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
{hdE=vec3(0.);hdN=vec2(0.);hdOff=0.;int S_=int(vS0.x+.5);vec3 n_=normalize(vWN);vec3 w_=diffuseColor.rgb;
if(S_==10){hdE=w_;hdKeep=0.;}else if(S_==11){hdE=w_*uSignK;hdKeep=0.;}
else{hdKeep=1.;
if(S_>0&&S_<20){vec3 V_=normalize(cameraPosition-vLW);vec3 t_=normalize(vec3(n_.z,0.,-n_.x)+vec3(1e-6,0.,0.));vec3 b_=cross(n_,t_);vec3 Vt=vec3(dot(V_,t_),dot(V_,b_),dot(V_,n_));
 if(S_==9){hdOff=1.;vec3 g=hdGlass(vec2(mod(vFu.x,.16)-.08,mod(vFu.y,.2)-.1),vec2(.08,.10),floor(vFu/vec2(.16,.2)),Vt,V_,n_,vS1.w>.5?uLitK.x*.8:0.,vec3(1.,.74,.40),.09);diffuseColor.rgb=mix(g,w_*.45,.5);
  if((int(vS1.w+.5)&16)!=0){float k_=1.-smoothstep(.3,.8,length(vec2(dFdx(vFu.y),dFdy(vFu.y)))/.04),y_=vFu.y/.04,h_=h21(vec2(floor(y_),floor(vFu.x/.31+vS0.y)));float g_=step(.90,fract(y_))*k_;hdE*=.15;diffuseColor.rgb=vec3(.36,.235,.125)*(.75+.5*h_)*(.84+.32*vnz(vec2(vFu.x*30.,vFu.y*420.)))*(1.-.85*g_);}}
 else{diffuseColor.rgb=hdFac(S_,w_,vFu,Vt,V_,n_);if((int(vS1.w+.5)&16)!=0)diffuseColor.rgb=hdAb(S_,diffuseColor.rgb,vFu);}}
else if(S_>=20)diffuseColor.rgb=hdPat(S_,w_,vFu,vLW);
else diffuseColor.rgb=w_*(.982+.036*vnz(vFu*24.));}
}`);
    sh.fragmentShader=sh.fragmentShader.replace('#include <normal_fragment_begin>',`#include <normal_fragment_begin>
if(dot(hdN,hdN)>0.){vec3 n_=normalize(vWN);vec3 t_=normalize(vec3(n_.z,0.,-n_.x)+vec3(1e-5,0.,0.));vec3 b_=cross(n_,t_);normal=normalize(normal+(viewMatrix*vec4(t_*hdN.x+b_*hdN.y,0.)).xyz*.55);}`)
      .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=hdE;if(hdKeep<.5)diffuseColor.rgb=vec3(0.);');
    /* les fonctions ont besoin des positions monde (vWN, vLW) déclarées par snowify : on les place juste avant main() */
    sh.fragmentShader=sh.fragmentShader.replace('void main() {',FS+'\nvoid main() {');};
  m.customProgramCacheKey=()=>'hd2';return m;}
/* géométrie compacte : position 12 octets, normale 4, couleur 4 (racine carrée, remise au carré dans le shader), motif 8, uv 8 */
function toGeo(g){
  const n=g.p.length/3,geo=new THREE.BufferGeometry(),nm=new Int8Array(n*4),co=new Uint8Array(n*4),s0=new Uint8Array(n*4),s1=new Uint8Array(n*4),N=g.n,C=g.c,s=g.s;
  for(let k=0,a=0,b=0;k<n;k++,a+=3,b+=4){nm[b]=N[a]*127;nm[b+1]=N[a+1]*127;nm[b+2]=N[a+2]*127;co[b]=Math.sqrt(Math.max(0,C[a]))*255+.5;co[b+1]=Math.sqrt(Math.max(0,C[a+1]))*255+.5;co[b+2]=Math.sqrt(Math.max(0,C[a+2]))*255+.5;co[b+3]=255;}
  for(let t=0,q=0,b=0,m=n/3;t<m;t++,q+=8)for(let v=0;v<3;v++,b+=4){s0[b]=s[q];s0[b+1]=s[q+1];s0[b+2]=s[q+2];s0[b+3]=s[q+3];s1[b]=s[q+4];s1[b+1]=s[q+5];s1[b+2]=s[q+6];s1[b+3]=s[q+7];}
  geo.setAttribute('position',new THREE.BufferAttribute(new Float32Array(g.p),3));
  geo.setAttribute('normal',new THREE.BufferAttribute(nm,4,true));
  geo.setAttribute('color',new THREE.BufferAttribute(co,4,true));
  geo.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(g.u),2));
  geo.setAttribute('aS',new THREE.BufferAttribute(s0,4));geo.setAttribute('aQ',new THREE.BufferAttribute(s1,4));
  return geo;}
return{PAT,STY,U,make,toGeo};
};
