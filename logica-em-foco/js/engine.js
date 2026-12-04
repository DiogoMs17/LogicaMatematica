/* Motor lógico: analisador sintático, tabelas-verdade, equivalência, simplificação e formas normais */
const L = (() => {
const SYM={not:'¬',and:'∧',or:'∨',xor:'⊕',nand:'↑',nor:'↓',imp:'→',iff:'↔'};
const PREC={iff:1,imp:2,or:3,xor:3,nor:3,and:4,nand:4,not:5,var:6,const:6};
function tokenize(s){
  const rules=[[/^\s+/,null],[/^(<->|<=>|↔|⇔)/,'iff'],[/^(->|=>|→|⇒)/,'imp'],[/^(¬|~|!)/,'not'],[/^(∧|&&|&|\^)/,'and'],[/^(∨|\|\||\|)/,'or'],[/^(⊕|⊻)/,'xor'],[/^↑/,'nand'],[/^↓/,'nor'],[/^[(\[]/,'('],[/^[)\]]/,')'],[/^(XNOR|NAND|NOR|XOR|NOT|AND|OR)(?![A-Za-z])/i,'word'],[/^[VF10⊤⊥](?![0-9])/,'const'],[/^[a-uw-z][0-9]?/,'var']];
  const out=[];let i=0;
  while(i<s.length){const r=s.slice(i);let hit=false;
    for(const [re,t] of rules){const m=r.match(re);if(!m)continue;hit=true;
      if(t==='word'){const w=m[0].toLowerCase();if(w==='xnor')out.push({t:'iff',i});else out.push({t:w,i});}
      else if(t)out.push({t,v:m[0],i});
      i+=m[0].length;break;}
    if(!hit){if(s[i]==='v')throw new Error('A letra "v" é reservada para evitar confusão com V e ∨. Use ∨ ou | para a disjunção.');
      throw new Error(`Símbolo não reconhecido "${s[i]}" na posição ${i+1}. Variáveis são letras minúsculas (p, q, r…).`);}
  }
  return out;
}
function parse(s,max=300){
  if(!s||!s.trim())throw new Error('Digite uma expressão, por exemplo (p ∧ q) → r.');
  if(s.length>max)throw new Error('Expressão longa demais (máximo de 300 caracteres).');
  const k=tokenize(s);let p=0;const peek=()=>k[p]&&k[p].t;
  function iff(){let a=imp();while(peek()==='iff'){p++;a={op:'iff',a,b:imp()};}return a;}
  function imp(){const a=orl();if(peek()==='imp'){p++;return{op:'imp',a,b:imp()};}return a;}
  function level(ops,next){let a=next(),first=null;while(ops.includes(peek())){const o=k[p++].t;
      if(first&&first!==o&&[first,o].some(x=>x==='nor'||x==='nand'||x==='xor'))throw new Error('Misturar '+SYM[first]+' e '+SYM[o]+' no mesmo nível é ambíguo: use parênteses.');
      if(first===o&&(o==='nor'||o==='nand'))throw new Error(SYM[o]+' não é associativo: use parênteses para indicar a ordem.');
      first=o;a={op:o,a,b:next()};}return a;}
  function orl(){return level(['or','xor','nor'],andl);}
  function andl(){return level(['and','nand'],un);}
  function un(){const t=k[p];if(!t)throw new Error('A expressão terminou antes da hora: falta um operando.');
    if(t.t==='not'){p++;return{op:'not',a:un()};}
    if(t.t==='('){p++;const e=iff();if(peek()!==')')throw new Error('Falta fechar um parêntese.');p++;return e;}
    if(t.t==='var'){p++;return{op:'var',n:t.v};}
    if(t.t==='const'){p++;return{op:'const',v:'V1⊤'.includes(t.v)};}
    throw new Error(`Esperava uma variável, ¬ ou "(" na posição ${t.i+1}.`);}
  const e=iff();if(p<k.length)throw new Error(k[p].t===')'?'Há um parêntese fechado a mais.':`Falta um conectivo antes da posição ${k[p].i+1}.`);
  if(vars(e).length>8)throw new Error('Use no máximo 8 variáveis (256 linhas).');
  return e;
}
function str(e,top=true){
  if(e.op==='var')return e.n;if(e.op==='const')return e.v?'V':'F';
  if(e.op==='not'){const a=str(e.a,false);return '¬'+a;}
  let s;
  if(e.args)s=e.args.map(x=>str(x,false)).join(' '+SYM[e.op]+' ');
  else s=str(e.a,false)+' '+SYM[e.op]+' '+str(e.b,false);
  return top?s:'('+s+')';
}
function vars(e,set=new Set()){if(e.op==='var')set.add(e.n);if(e.a)vars(e.a,set);if(e.b)vars(e.b,set);if(e.args)e.args.forEach(x=>vars(x,set));return [...set].sort();}
const F2={and:(a,b)=>a&&b,or:(a,b)=>a||b,xor:(a,b)=>a!==b,nand:(a,b)=>!(a&&b),nor:(a,b)=>!(a||b),imp:(a,b)=>!a||b,iff:(a,b)=>a===b};
function ev(e,env){if(e.op==='var')return env[e.n];if(e.op==='const')return e.v;if(e.op==='not')return !ev(e.a,env);
  if(e.args)return e.op==='and'?e.args.every(x=>ev(x,env)):e.args.some(x=>ev(x,env));return F2[e.op](ev(e.a,env),ev(e.b,env));}
/* linhas na ordem acadêmica: começa em V V ... V */
function rows(vs){const n=vs.length,out=[];for(let i=0;i<(1<<n);i++){const env={};vs.forEach((v,j)=>env[v]=!((i>>(n-1-j))&1));out.push(env);}return out;}
function subs(e,list=[],seen=new Set()){if(e.a)subs(e.a,list,seen);if(e.b)subs(e.b,list,seen);if(e.op!=='var'&&e.op!=='const'){const s=str(e);if(!seen.has(s)){seen.add(s);list.push(e);}}return list;}
function table(e){const vs=vars(e),cols=subs(e),rs=rows(vs);return{vs,cols,rows:rs.map(env=>({env,vals:cols.map(c=>ev(c,env)),res:ev(e,env)}))};}
function classify(e){const r=rows(vars(e)).map(x=>ev(e,x));const t=r.filter(Boolean).length;return{kind:t===r.length?'Tautologia':t===0?'Contradição':'Contingência',t,n:r.length};}
function equiv(a,b){const vs=[...new Set([...vars(a),...vars(b)])].sort();if(vs.length>8)throw new Error('Juntas, as expressões podem ter no máximo 8 variáveis.');
  const rs=rows(vs).map(env=>({env,a:ev(a,env),b:ev(b,env)}));
  return{vs,rows:rs,eq:rs.every(r=>r.a===r.b),ab:rs.every(r=>!r.a||r.b),ba:rs.every(r=>!r.b||r.a)};}

/* ---------- reescrita por leis ---------- */
const N=a=>({op:'not',a}),C=v=>({op:'const',v});
const nary=(op,args)=>args.length===1?args[0]:{op,args};
const B=(op,a,b)=>flat({op,args:[a,b]});
function flat(e){if(e.op==='not')return N(flat(e.a));if(e.op==='and'||e.op==='or'){const xs=(e.args||[e.a,e.b]).map(flat);const out=[];xs.forEach(x=>x.op===e.op?out.push(...x.args):out.push(x));return{op:e.op,args:out};}if(e.a&&e.b)return{op:e.op,a:flat(e.a),b:flat(e.b)};return e;}
const key=e=>e.op==='var'?e.n:e.op==='const'?String(e.v):e.op==='not'?'!'+key(e.a):e.args?e.op+'('+e.args.map(key).sort()+')':e.op+'('+key(e.a)+','+key(e.b)+')';
const isNeg=(a,b)=>(a.op==='not'&&key(a.a)===key(b))||(b.op==='not'&&key(b.a)===key(a));
function once(e,rule){ // aplica a regra na primeira subfórmula possível
  const r=rule(e);if(r)return{e:flat(r[0]),law:r[1]};
  if(e.op==='not'){const x=once(e.a,rule);return x&&{e:flat(N(x.e)),law:x.law};}
  if(e.args){for(let i=0;i<e.args.length;i++){const x=once(e.args[i],rule);if(x){const a=e.args.slice();a[i]=x.e;return{e:flat({op:e.op,args:a}),law:x.law};}}return null;}
  if(e.a&&e.b){let x=once(e.a,rule);if(x)return{e:{op:e.op,a:x.e,b:e.b},law:x.law};x=once(e.b,rule);if(x)return{e:{op:e.op,a:e.a,b:x.e},law:x.law};}
  return null;
}
const rElim=e=>{const{op,a,b}=e;
  if(op==='xor')return[B('or',B('and',a,N(b)),B('and',N(a),b)),'Definição de ⊕'];
  if(op==='nand')return[N(B('and',a,b)),'Definição de NAND'];
  if(op==='nor')return[N(B('or',a,b)),'Definição de NOR'];
  if(op==='iff')return[B('and',{op:'imp',a,b},{op:'imp',a:b,b:a}),'Bicondicional: duas condicionais'];
  if(op==='imp')return[B('or',N(a),b),'Eliminação da condicional'];};
const rNeg=e=>{if(e.op!=='not')return;const x=e.a;
  if(x.op==='not')return[x.a,'Dupla negação'];
  if(x.op==='const')return[C(!x.v),'Negação de constante'];
  if(x.op==='and')return[nary('or',x.args.map(N)),'De Morgan: ¬(A ∧ B) ≡ ¬A ∨ ¬B'];
  if(x.op==='or')return[nary('and',x.args.map(N)),'De Morgan: ¬(A ∨ B) ≡ ¬A ∧ ¬B'];};
const rSimp=e=>{if(e.op==='not')return e.a.op==='not'?[e.a.a,'Dupla negação']:e.a.op==='const'?[C(!e.a.v),'Negação de constante']:undefined;
  if(!e.args)return;const o=e.op,x=e.args,unit=o==='and',dual=o==='and'?'or':'and';
  if(x.some(a=>a.op==='const'&&a.v!==unit))return[C(!unit),'Dominação'];
  let i=x.findIndex(a=>a.op==='const');if(i>=0)return[x.length>1?nary(o,x.filter((_,j)=>j!==i)):C(unit),'Identidade'];
  for(i=0;i<x.length;i++)for(let j=i+1;j<x.length;j++){
    if(key(x[i])===key(x[j]))return[nary(o,x.filter((_,k)=>k!==j)),'Idempotência'];
    if(isNeg(x[i],x[j]))return[C(!unit),'Complemento'];}
  for(i=0;i<x.length;i++)for(let j=0;j<x.length;j++){if(i===j||x[j].op!==dual)continue;
    const inner=x[j].args,mine=x[i].op===dual?x[i].args:[x[i]];
    if(mine.every(m=>inner.some(n=>key(m)===key(n))))return[nary(o,x.filter((_,k)=>k!==j)),'Absorção'];
    if(x[i].op!==dual){const t=inner.findIndex(n=>isNeg(n,x[i]));if(t>=0){const a=x.slice();a[j]=nary(dual,inner.filter((_,k)=>k!==t));return[nary(o,a),'Absorção do complemento: A '+SYM[o]+' (¬A '+SYM[dual]+' B) ≡ A '+SYM[o]+' B'];}}}
  /* fatoração (distributiva inversa) */
  for(i=0;i<x.length;i++)for(let j=i+1;j<x.length;j++){if(x[i].op!==dual||x[j].op!==dual)continue;
    const com=x[i].args.filter(a=>x[j].args.some(b=>key(a)===key(b)));if(!com.length)continue;
    const rest=t=>t.args.filter(a=>!com.some(c=>key(c)===key(a)));const r1=rest(x[i]),r2=rest(x[j]);
    if(r1.length===1&&r2.length===1&&isNeg(r1[0],r2[0])){const f={op:o,args:[nary(dual,com),{op:dual,args:[]}]};
      const a=x.filter((_,k)=>k!==i&&k!==j);a.push(nary(dual,com));return[nary(o,a),'Distributiva (fatoração), complemento e identidade'];}}
};
const dist=(outer,inner)=>e=>{if(e.op!==outer)return;const i=e.args.findIndex(a=>a.op===inner);if(i<0)return;const rest=e.args.filter((_,k)=>k!==i);
  return[nary(inner,e.args[i].args.map(t=>flat(nary(outer,[...rest,t])))),`Distributiva de ${SYM[outer]} sobre ${SYM[inner]}`];};
function run(e,rules,steps,limit=80){let go=true;while(go){go=false;for(const r of rules){const x=once(e,r);if(x){e=x.e;steps.push({s:str(e),law:x.law});go=true;break;}}
  if(steps.length>limit||str(e).length>1500)throw new Error('A expansão ficou grande demais para ser mostrada passo a passo. Tente uma fórmula menor.');}return e;}
/* Quine–McCluskey: soma de produtos mínima (cobertura exata para entradas pequenas, gulosa nas demais) */
function minimal(e){const vs=vars(e),n=vs.length;const mins=[];rows(vs).forEach(env=>{if(ev(e,env))mins.push(vs.reduce((m,v)=>m*2+(env[v]?1:0),0));});
  if(!mins.length)return C(false);if(mins.length===(1<<n))return C(true);
  let cur=mins.map(m=>({v:m,d:0}));const primes=new Map();
  while(cur.length){const next=new Map(),used=new Set();for(let i=0;i<cur.length;i++)for(let j=i+1;j<cur.length;j++){const a=cur[i],b=cur[j];if(a.d!==b.d)continue;const x=a.v^b.v;if(x&&!(x&(x-1))){const t={v:a.v&~x,d:a.d|x};next.set(t.v+':'+t.d,t);used.add(i);used.add(j);}}
    cur.forEach((t,i)=>{if(!used.has(i))primes.set(t.v+':'+t.d,t);});cur=[...next.values()];}
  const P=[...primes.values()],cov=(t,m)=>(m&~t.d)===t.v,lits=t=>n-t.d.toString(2).split('1').length+1;
  let best=null,bc=1e9,budget=20000;
  (function rec(rem,ch,c){if(c>=bc||budget--<0)return;if(!rem.length){best=ch;bc=c;return;}
    const m=rem.reduce((a,b)=>P.filter(t=>cov(t,a)).length<=P.filter(t=>cov(t,b)).length?a:b);
    P.filter(t=>cov(t,m)).sort((a,b)=>b.d-a.d).forEach(t=>rec(rem.filter(x=>!cov(t,x)),[...ch,t],c+lits(t)+1));})(mins,[],0);
  const terms=best.map(t=>{const l=[];vs.forEach((v,i)=>{const bit=1<<(n-1-i);if(!(t.d&bit))l.push(t.v&bit?{op:'var',n:v}:N({op:'var',n:v}));});return nary('and',l);});
  return nary('or',terms);}
const size=e=>e.op==='not'?size(e.a):e.args?e.args.reduce((s,x)=>s+size(x),0):e.a?size(e.a)+size(e.b):1;
function simplify(src){let e=flat(src);const steps=[{s:str(e),law:'Fórmula dada'}];
  e=run(e,[rSimp,rElim,rNeg],steps);
  const m=flat(minimal(src));
  if(size(m)<size(e)){e=m;steps.push({s:str(e),law:'Redução final por Quine–McCluskey (conferida pela tabela-verdade)'});}
  return{steps,result:e};}
function normal(src,kind){let e=flat(src);const steps=[{s:str(e),law:'Fórmula dada'}];
  e=run(e,[rElim],steps);e=run(e,[rNeg],steps);
  if(kind!=='fnn'){const [o,i]=kind==='fnc'?['or','and']:['and','or'];e=run(e,[rSimpBasic,dist(o,i)],steps,120);e=run(e,[rSimpBasic],steps,160);}
  return{steps,result:e};}
const rSimpBasic=e=>{const r=rSimp(e);if(r&&!/fatoração/.test(r[1]))return r;};
function canonical(e){const vs=vars(e);const d=[],c=[],mi=[],ma=[];rows(vs).forEach(env=>{const idx=vs.reduce((m,v)=>m*2+(env[v]?1:0),0);
  if(ev(e,env)){mi.push(idx);d.push(vs.map(v=>env[v]?v:'¬'+v).join(' ∧ '));}else{ma.push(idx);c.push(vs.map(v=>env[v]?'¬'+v:v).join(' ∨ '));}});
  const w=(a,s)=>a.map(x=>a.length>1&&vs.length>1?'('+x+')':x).join(s);
  return{fnd:d.length?w(d,' ∨ '):'F (nenhum mintermo)',fnc:c.length?w(c,' ∧ '):'V (nenhum maxtermo)',mi:mi.sort((a,b)=>a-b),ma:ma.sort((a,b)=>a-b)};}
return{parse,str,vars,ev,rows,table,classify,equiv,simplify,normal,canonical,minimal,SYM};
})();
if(typeof module!=='undefined')module.exports=L;
