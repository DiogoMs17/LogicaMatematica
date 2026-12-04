/* Analisador de lógica de primeira ordem (didático) */
const FOL=(()=>{
function parse(src){if(src.length>250)throw new Error('Fórmula longa demais.');
  const s=src.replace(/<->/g,'↔').replace(/->/g,'→').replace(/[~!](?=[^x-z]|$)/g,m=>m==='~'?'¬':m).replace(/~/g,'¬').replace(/&/g,'∧').replace(/\|/g,'∨').replace(/\bA(?=[a-z])/g,'∀').replace(/\bE(?=!?[a-z])/g,'∃');
  const k=s.match(/∃!|!=|[∀∃¬∧∨→↔=≠(),]|[A-Z]|[a-z][0-9]?|[0-9]+|\S/g)||[];let p=0;
  const need=t=>{if(k[p]!==t)throw new Error(`Esperava "${t}"${k[p]?` e encontrei "${k[p]}"`:' no fim da fórmula'}.`);p++;};
  const iff=()=>{let a=imp();while(k[p]==='↔'){p++;a={op:'↔',a,b:imp()};}return a;};
  const imp=()=>{const a=or();if(k[p]==='→'){p++;return{op:'→',a,b:imp()};}return a;};
  const or=()=>{let a=and();while(k[p]==='∨'){p++;a={op:'∨',a,b:and()};}return a;};
  const and=()=>{let a=un();while(k[p]==='∧'){p++;a={op:'∧',a,b:un()};}return a;};
  const term=()=>{const t=k[p++];if(!/^([a-z][0-9]?|[0-9]+)$/.test(t||''))throw new Error('Esperava um termo (letra minúscula ou número).');return t;};
  const un=()=>{const t=k[p];if(t==='¬'){p++;return{op:'¬',a:un()};}
    if(t==='∀'||t==='∃'||t==='∃!'){p++;const x=term();return{op:t,x,a:un()};}
    if(t==='('){p++;const e=iff();need(')');return e;}
    if(/^[A-Z]$/.test(t||'')){p++;const args=[];if(k[p]==='('){p++;args.push(term());while(k[p]===','){p++;args.push(term());}need(')');}return{op:'P',n:t,args};}
    const a=term(),o=k[p++];if(o!=='='&&o!=='≠'&&o!=='!=')throw new Error(`Não entendi o trecho perto de "${a}". Use predicados como P(x) ou igualdades como x = y.`);const eq={op:'=',args:[a,term()]};return o==='='?eq:{op:'¬',a:eq};};
  const e=iff();if(p<k.length)throw new Error(`Símbolo inesperado: "${k[p]}".`);return e;}
const isQ=o=>o==='∀'||o==='∃'||o==='∃!';
function str(e,top=true){if(e.op==='P')return e.n+(e.args.length?'('+e.args.join(', ')+')':'');if(e.op==='=')return e.args.join(' = ');
  if(e.op==='¬')return e.a.op==='='?e.a.args.join(' ≠ '):'¬'+str(e.a,false);if(isQ(e.op))return e.op+e.x+' '+str(e.a,false);
  const s=str(e.a,false)+' '+e.op+' '+str(e.b,false);return top?s:'('+s+')';}
function dict(t){const d={};t.split(';').forEach(l=>{const m=l.match(/^\s*([A-Z])\s*(?:\(([^)]*)\))?\s*:\s*(.+?)\s*$/);if(m)d[m[1]]={vars:(m[2]||'').split(',').map(x=>x.trim()),text:m[3]};});return d;}
function read(e,d){const r=x=>read(x,d),w=x=>['P','=','¬'].includes(x.op)?r(x):'['+r(x)+']';
  switch(e.op){case'P':{const m=d[e.n];if(!m||m.vars.filter(Boolean).length!==e.args.length)return str(e);const map=Object.fromEntries(m.vars.map((v,i)=>[v,e.args[i]]));return m.text.replace(/(?<![\p{L}0-9])[a-z][0-9]?(?![\p{L}0-9])/gu,v=>map[v]??v);}
  case'=':return`${e.args[0]} é igual a ${e.args[1]}`;case'¬':return e.a.op==='='?`${e.a.args[0]} é diferente de ${e.a.args[1]}`:'não é o caso que '+w(e.a);
  case'∀':return`para todo ${e.x}, ${r(e.a)}`;case'∃':return`existe pelo menos um ${e.x} tal que ${r(e.a)}`;case'∃!':return`existe exatamente um ${e.x} tal que ${r(e.a)}`;
  case'∧':return`${w(e.a)} e ${w(e.b)}`;case'∨':return`${w(e.a)} ou ${w(e.b)}`;case'→':return`se ${w(e.a)}, então ${w(e.b)}`;default:return`${w(e.a)} se, e somente se, ${w(e.b)}`;}}
function free(e,b=[],out=new Set()){if(e.args)e.args.forEach(t=>{if(/^[a-z]/.test(t)&&/^[s-z]/.test(t)&&!b.includes(t))out.add(t);});if(isQ(e.op))free(e.a,[...b,e.x],out);else{if(e.a)free(e.a,b,out);if(e.b)free(e.b,b,out);}return[...out];}
function scopes(e,o=[]){if(isQ(e.op))o.push(`${e.op}${e.x} tem escopo ${str(e.a)}`);if(e.a)scopes(e.a,o);if(e.b)scopes(e.b,o);return o;}
const N=a=>({op:'¬',a});
function rule(e){if(e.op!=='¬')return;const x=e.a;
  if(x.op==='¬')return[x.a,'Dupla negação'];
  if(x.op==='∀')return[{op:'∃',x:x.x,a:N(x.a)},'¬∀x φ ≡ ∃x ¬φ'];
  if(x.op==='∃')return[{op:'∀',x:x.x,a:N(x.a)},'¬∃x φ ≡ ∀x ¬φ'];
  if(x.op==='∧')return x.b.op!=='∧'&&x.a.op!=='∧'?[{op:'∨',a:N(x.a),b:N(x.b)},'De Morgan']:[{op:'∨',a:N(x.a),b:N(x.b)},'De Morgan'];
  if(x.op==='∨')return[{op:'∧',a:N(x.a),b:N(x.b)},'De Morgan'];
  if(x.op==='→')return[{op:'∧',a:x.a,b:N(x.b)},'Negação da condicional'];
  if(x.op==='↔')return[{op:'↔',a:x.a,b:N(x.b)},'¬(α ↔ β) ≡ α ↔ ¬β'];
  if(x.op==='∃!')return[{op:'∀',x:x.x,a:N({op:'∧',a:x.a,b:{op:'∀',x:x.x+'1',a:{op:'→',a:sub(x.a,x.x,x.x+'1'),b:{op:'=',args:[x.x+'1',x.x]}}}})},'Definição de ∃! e ¬∃ ≡ ∀¬'];}
function sub(e,x,y){if(e.args)return{...e,args:e.args.map(t=>t===x?y:t)};if(isQ(e.op))return e.x===x?e:{...e,a:sub(e.a,x,y)};const o={...e};if(e.a)o.a=sub(e.a,x,y);if(e.b)o.b=sub(e.b,x,y);return o;}
function once(e){const r=rule(e);if(r)return{e:r[0],law:r[1]};for(const k of['a','b']){if(e[k]){const x=once(e[k]);if(x)return{e:{...e,[k]:x.e},law:x.law};}}return null;}
function negate(f){let e=N(f);const steps=[{s:str(e),law:'Negação da fórmula'}];for(let i=0;i<60;i++){const x=once(e);if(!x)break;e=x.e;steps.push({s:str(e),law:x.law});}return{steps,result:e};}
return{parse,str,read,dict,free,scopes,negate};})();
if(typeof module!=='undefined')module.exports=FOL;
