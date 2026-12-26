/* =========================================================
   kc-calc.js — v212 (26 déc. 2026) : CALCULATEUR SÛR (jamais eval)
   window.KCalc = {
     parse(txt) → {vars:[…], eq:null|'gauche', f(o) → nombre, tree}   « 2x^2 + 3 sin(x) », « 3,5 × 10^3 », « √(a+b) », « n! »
     val(txt, o) → nombre ou NaN
     num(txt) → nombre lu dans une réponse écrite à la main : « 3,5 », « 7/2 », « 1 200 € », « 2√3 », « 35 % », « x = 4 »
     same(a, b, tol) → les deux nombres sont égaux (2 % par défaut, exact pour les entiers < 1000)
     tex(latex) → la même formule en écriture simple, ou '' si ce n'est pas calculable
     fmt(n) → nombre lisible en français
   }
   Sert à vérifier les calculs de l'IA (kc-exo.js) et à la « Formule vivante » (kc-formule.js).
   ========================================================= */
(function(){
'use strict';
const FN={sin:Math.sin,cos:Math.cos,tan:Math.tan,asin:Math.asin,acos:Math.acos,atan:Math.atan,arcsin:Math.asin,arccos:Math.acos,arctan:Math.atan,sinh:Math.sinh,cosh:Math.cosh,tanh:Math.tanh,
  exp:Math.exp,ln:Math.log,log:Math.log10,log10:Math.log10,log2:Math.log2,sqrt:Math.sqrt,cbrt:Math.cbrt,abs:Math.abs,round:Math.round,floor:Math.floor,ceil:Math.ceil,min:Math.min,max:Math.max,
  fact:n=>{if(n<0||n>170||n%1)return NaN;let r=1;for(let i=2;i<=n;i++)r*=i;return r;},phi:x=>{const t=1/(1+.2316419*Math.abs(x)),d=.3989422804014327*Math.exp(-x*x/2),p=d*t*(.31938153+t*(-.356563782+t*(1.781477937+t*(-1.821255978+t*1.330274429))));return x>0?1-p:p;},
  binom:(n,k)=>{if(k<0||k>n)return 0;let r=1;for(let i=1;i<=k;i++)r=r*(n-k+i)/i;return Math.round(r);}};
const CT={pi:Math.PI,'π':Math.PI};
const SUP={'⁰':0,'¹':1,'²':2,'³':3,'⁴':4,'⁵':5,'⁶':6,'⁷':7,'⁸':8,'⁹':9,'⁻':'-'};
function norm(s){
  s=String(s||'').replace(/[\u00a0\u202f\u2009]/g,' ').replace(/[−–]/g,'-').replace(/[×·∙⋅]/g,'*').replace(/[÷∶]/g,'/').replace(/\*\*/g,'^').replace(/√\s*(\d+(?:[.,]\d+)?|[a-zα-ω]\w*)/gi,'sqrt($1)').replace(/√/g,'sqrt');
  s=s.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻]+/g,m=>'^('+[...m].map(c=>SUP[c]).join('')+')');
  s=s.replace(/(\d) (?=\d{3}(?!\d))/g,'$1').replace(/(\d),(?=\d)/g,'$1.');
  return s;
}
function lex(s,multi){
  const T=[];let i=0;const re=/\s*(?:(\d+(?:\.\d+)?(?:[eE][+-]?\d+)?|\.\d+)|([A-Za-zα-ωΑ-ΩΔ_π][\wα-ωΑ-Ω']*)|(.))/gy;let m;
  re.lastIndex=0;while(i<s.length&&(m=re.exec(s))){i=re.lastIndex;
    if(m[1])T.push({k:'n',v:+m[1]});
    else if(m[2]){let w=m[2];
      if(FN[w]||w in CT||w.length===1||multi)T.push({k:'v',v:w});
      else{ /* « 2ab » : lettres collées = produit, sauf nom connu (« v0 », « x_1 », « Ec ») */
        if(/_|\d|'/.test(w)||!/^[a-z]+$/.test(w))T.push({k:'v',v:w});
        else{let r=w;while(r){const f=Object.keys(FN).concat('pi').filter(n=>r.startsWith(n)).sort((a,b)=>b.length-a.length)[0];const p=f||r[0];T.push({k:'v',v:p});r=r.slice(p.length);}}}
    }else if(m[3].trim())T.push({k:'o',v:m[3]});}
  return T;
}
function parse(txt,opt){
  let s=norm(txt),eq=null;
  const p=s.split(/=(?!=)/);if(p.length===2){eq=p[0].trim();s=p[1];}else if(p.length>2)throw new Error('plusieurs =');
  const T=lex(s,opt&&opt.multi),V=new Set();let i=0;
  const pk=()=>T[i],is=v=>T[i]&&T[i].k==='o'&&T[i].v===v,eat=v=>{if(!is(v))throw new Error('attendu '+v);i++;};
  const add=()=>{let a=mul();for(;;){if(is('+')){i++;const b=mul(),x=a;a=o=>x(o)+b(o);}else if(is('-')){i++;const b=mul(),x=a;a=o=>x(o)-b(o);}else return a;}};
  const start=()=>{const t=pk();return t&&(t.k!=='o'||t.v==='('||t.v==='|'&&!bar);};
  let bar=0;
  const mul=()=>{let a=una();for(;;){if(is('*')){i++;const b=una(),x=a;a=o=>x(o)*b(o);}else if(is('/')||is(':')){i++;const b=una(),x=a;a=o=>x(o)/b(o);}
    else if(is('%')){i++;const x=a;a=o=>x(o)/100;}
    else if(start()){const b=pow(),x=a;a=o=>x(o)*b(o);}else return a;}};
  const una=()=>{if(is('-')){i++;const a=una();return o=>-a(o);}if(is('+')){i++;return una();}return pow();};
  const pow=()=>{let a=pst();if(is('^')){i++;const b=una(),x=a;return o=>Math.pow(x(o),b(o));}return a;};
  const pst=()=>{let a=atom();while(is('!')){i++;const x=a;a=o=>FN.fact(x(o));}return a;};
  const atom=()=>{const t=pk();if(!t)throw new Error('fin');
    if(t.k==='n'){i++;return ()=>t.v;}
    if(t.k==='v'){i++;const n=t.v;
      if(FN[n]&&(is('(')||!V.has(n))&&n.length>1){let e=null;if(is('^')){i++;e=una();}
        let A;if(is('(')){i++;A=[add()];while(is(',')||is(';')){i++;A.push(add());}eat(')');}else A=[pow()];
        const f=FN[n];return o=>{const r=f(...A.map(x=>x(o)));return e?Math.pow(r,e(o)):r;};}
      if(n in CT)return ()=>CT[n];
      if(n==='e'&&!(opt&&opt.evar)){return o=>o&&o.e!==undefined?o.e:Math.E;}
      V.add(n);return o=>{const v=o?o[n]:undefined;if(v===undefined)throw new Error('sans '+n);return v;};}
    if(t.v==='('||t.v==='['||t.v==='{'){i++;const a=add();const c={'(':')','[':']','{':'}'}[t.v];eat(c);return a;}
    if(t.v==='|'){i++;bar++;const a=add();bar--;eat('|');return o=>Math.abs(a(o));}
    throw new Error('signe '+t.v);};
  const f=add();if(i<T.length)throw new Error('reste '+T[i].v);
  return {vars:[...V],eq,f,src:s.trim()};
}
const val=(t,o)=>{try{return +parse(t).f(o||{});}catch(e){return NaN;}};
function num(t){
  let s=norm(t).trim();if(!s)return NaN;
  s=s.replace(/^.*[=≈≃]\s*(?=[^=]*$)/,'').trim();
  const pc=/%\s*$/.test(s);
  let r=val(s.replace(/%\s*$/,''));if(isFinite(r))return r;
  s=s.replace(/(\d)\s*(?:€|\$|£|euros?|dollars?|°C?|mol|kg|mg|g|cm|mm|km|m|s|h|min|N|J|kJ|W|kW|V|A|Hz|Pa|bar|L|mL|K|ans?|jours?|h)\b[\s\S]*$/i,'$1');
  r=val(s);if(isFinite(r))return r;
  const m=s.match(/-?\d+(?:\.\d+)?(?:\s*\/\s*\d+(?:\.\d+)?)?/);return m&&!/[a-z]{4,}/i.test(s.replace(m[0],'').slice(0,40))?val(m[0]):NaN;
}
function same(a,b,tol){
  a=+a;b=+b;if(!isFinite(a)||!isFinite(b))return false;if(a===b)return true;
  const d=Math.abs(a-b),m=Math.max(Math.abs(a),Math.abs(b));if(tol==null)tol=(b%1===0&&m<1000)?.0005:.02;
  return d<=m*tol+1e-9;
}
function arg(s,i){while(s[i]===' ')i++;if(s[i]!=='{'){const m=/^(\\[a-zA-Z]+|.)/.exec(s.slice(i));return m?[m[0],i+m[0].length]:['',i];}let d=0,k=i;for(;k<s.length;k++){if(s[k]==='{')d++;else if(s[k]==='}'&&!--d)break;}return [s.slice(i+1,k),k+1];}
const GR={alpha:'α',beta:'β',gamma:'γ',delta:'δ',epsilon:'ε',varepsilon:'ε',theta:'θ',lambda:'λ',mu:'μ',nu:'ν',rho:'ρ',sigma:'σ',tau:'τ',phi:'φ',varphi:'φ',omega:'ω',Omega:'Ω',Delta:'Δ',eta:'η',kappa:'κ',chi:'χ',psi:'ψ',Phi:'Φ',Sigma:'Σ',xi:'ξ'};
function tex(L){
  let s=String(L||'').replace(/^\$+|\$+$/g,'').replace(/\{,\}/g,'.').replace(/\\[,;!]/g,' ').replace(/\\ell(?![a-zA-Z])/g,' l ').replace(/\\(?:left|right|displaystyle|textstyle|quad|qquad|big|Big|bigg|Bigg|limits|nolimits)(?![a-zA-Z])/g,' ').replace(/\\ /g,' ').replace(/\\tag\{[^}]*\}/g,'').replace(/\{,\}/g,'.').replace(/\\%/g,'%');
  if(/\\(int|sum|prod|lim|begin|vec|overrightarrow|partial|nabla|infty|in|forall|exists|to|Rightarrow|rightarrow|iff|leq?|geq?|neq|pm|mp|cup|cap|subset|matrix|ldots|cdots|dots)(?![a-zA-Z])/.test(s))return '';
  for(let g=0;g<60;g++){
    let m=/\\[dt]?frac/.exec(s);
    if(m){const a=arg(s,m.index+m[0].length),b=arg(s,a[1]);s=s.slice(0,m.index)+'(('+a[0]+')/('+b[0]+'))'+s.slice(b[1]);continue;}
    m=/\\sqrt\s*(\[[^\]]*\])?/.exec(s);
    if(m){const a=arg(s,m.index+m[0].length);s=s.slice(0,m.index)+(m[1]?'(('+a[0]+')^(1/('+m[1].slice(1,-1)+')))':' sqrt('+a[0]+')')+s.slice(a[1]);continue;}
    m=/\\d?binom/.exec(s);if(m){const a=arg(s,m.index+m[0].length),b=arg(s,a[1]);s=s.slice(0,m.index)+' binom('+a[0]+';'+b[0]+')'+s.slice(b[1]);continue;}
    m=/\\(?:text|mathrm|mathbf|mathit|operatorname|boldsymbol|bar|overline|hat|tilde)\s*(?=\{)/.exec(s);
    if(m){const a=arg(s,m.index+m[0].length);s=s.slice(0,m.index)+' '+a[0].trim().replace(/\s+/g,'')+' '+s.slice(a[1]);continue;}
    break;
  }
  s=s.replace(/\\(sin|cos|tan|arcsin|arccos|arctan|sinh|cosh|tanh|exp|ln|log|min|max)(?![a-z])/g,' $1').replace(/\\(?:cdot|times|ast)(?![a-zA-Z])/g,'*').replace(/\\div(?![a-zA-Z])/g,'/').replace(/\\pi(?![a-zA-Z])/g,' π ').replace(/\\(?:approx|simeq|equiv)(?![a-zA-Z])/g,'=');
  s=s.replace(/\\([a-zA-Z]+)/g,(m,w)=>GR[w]?' '+GR[w]+' ':m);
  s=s.replace(/([A-Za-zα-ωΑ-ΩΔ])\s*_\s*(?:\{\s*([^{}]*)\s*\}|(\w))/g,(m,a,b,c)=>' '+a+'_'+(c||b.replace(/[^\wα-ω]/g,''))+' ');
  s=s.replace(/Δ\s+([A-Za-z]\w*)/g,'Δ$1').replace(/\^\s*\{([^{}]*)\}/g,'^($1)').replace(/\^\s*\{([^{}]*)\}/g,'^($1)').replace(/\{/g,'(').replace(/\}/g,')').replace(/\s+/g,' ').trim();
  if(/\\/.test(s))return '';
  return s;
}
const fmt=n=>{if(!isFinite(n))return '…';const a=Math.abs(n);if(a!==0&&(a>=1e7||a<1e-3))return n.toExponential(2).replace('.',',').replace(/e\+?(-?)(\d+)/,(m,s,d)=>' × 10'+(s?'⁻':'')+[...d].map(c=>'⁰¹²³⁴⁵⁶⁷⁸⁹'[c]).join(''));
  return (+n.toPrecision(a>=1000?8:4)).toLocaleString('fr-FR',{maximumFractionDigits:6});};
window.KCalc={parse,val,num,same,tex,fmt};
})();
