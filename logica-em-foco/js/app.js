const $=(s,el=document)=>el.querySelector(s),$$=(s,el=document)=>[...el.querySelectorAll(s)];
const el=(t,a={},h)=>{const e=document.createElement(t);Object.assign(e,a);if(h!=null)e.innerHTML=h;return e;};
const esc=s=>s.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const vf=b=>`<td class="${b?'v':'f'}">${b?'V':'F'}</td>`;
function tableHTML(src,limit=7){const e=typeof src==='string'?L.parse(src):src,t=L.table(e);
  const cols=t.cols.length?t.cols:[];
  return `<div class="scroll"><table class="tv"><caption>${L.str(e)}</caption><thead><tr>${t.vs.map(v=>`<th>${v}</th>`).join('')}${cols.map(c=>`<th>${L.str(c)}</th>`).join('')}${cols.length?'':`<th>${L.str(e)}</th>`}</tr></thead><tbody>${t.rows.map(r=>`<tr>${t.vs.map(v=>vf(r.env[v])).join('')}${cols.length?r.vals.map(vf).join(''):vf(r.res)}</tr>`).join('')}</tbody></table></div>`;}
function walkHTML(src){const e=L.parse(src),t=L.table(e),b=x=>x?'V':'F';
  const lines=t.rows.map((r,i)=>{const parts=t.cols.map(c=>{const s=L.str(c);const calc=c.op==='not'?`¬${b(L.ev(c.a,r.env))}`:`${b(L.ev(c.a,r.env))} ${L.SYM[c.op]} ${b(L.ev(c.b,r.env))}`;return `<li><code>${s}</code>: ${calc} = <b>${b(L.ev(c,r.env))}</b></li>`;}).join('');
    return `<li><span>Linha ${i+1} (${t.vs.map(v=>v+' = '+b(r.env[v])).join(', ')})</span><ul>${parts}</ul></li>`;}).join('');
  return tableHTML(e)+`<details><summary>Cálculo linha por linha</summary><ol class="walk-list">${lines}</ol></details>`;}
function eqTable(a,b){const A=L.parse(a),Bx=L.parse(b),r=L.equiv(A,Bx);
  return `<div class="scroll"><table class="tv"><thead><tr>${r.vs.map(v=>`<th>${v}</th>`).join('')}<th>${L.str(A)}</th><th>${L.str(Bx)}</th></tr></thead><tbody>${r.rows.map(x=>`<tr class="${x.a===x.b?'':'diff'}">${r.vs.map(v=>vf(x.env[v])).join('')}${vf(x.a)}${vf(x.b)}</tr>`).join('')}</tbody></table></div>`;}
function renderLaws(box){const ids=LEIS.map((l,i)=>`<button type="button" class="chip" data-go="lei-${i+1}">${i+1}. ${l[0]}</button>`).join('');
  box.innerHTML=`<div class="chips">${ids}</div>`+LEIS.map(([nome,eqs,sig,ex,dem,apl],i)=>`<section class="law" id="lei-${i+1}"><h3>${i+1}. ${nome}</h3><div class="formula">${eqs.map(([a,b])=>`<div>${a} ≡ ${b}</div>`).join('')}</div><p><b>Significado.</b> ${sig}</p><p><b>Exemplo 1.</b> ${ex[0]}</p><p><b>Exemplo 2.</b> ${ex[1]}</p><p><b>Argumento.</b> ${dem}</p><details><summary>Demonstração por tabela-verdade</summary>${eqs.map(([a,b])=>eqTable(a,b)+`<p>As duas últimas colunas coincidem em todas as linhas, logo ${a} ≡ ${b}. ∎</p>`).join('')}</details><p><b>Aplicação em simplificação.</b> ${apl}</p></section>`).join('');}
function renderRules(box){box.innerHTML=REGRAS.map(([n,pr,c,exp,ex,apl])=>{const taut=`(${pr.map(p=>'('+p+')').join(' ∧ ')}) → (${c})`;
  return `<section class="law"><h3>${n}</h3><div class="infer">${pr.map(p=>`<div>${p}</div>`).join('')}<div class="concl">∴ ${c}</div></div><p>${exp}</p><p><b>Exemplo.</b> ${ex}</p><p><b>Aplicação.</b> ${apl}</p><details><summary>Prova de validade: a condicional associada é tautologia</summary>${tableHTML(taut)}</details></section>`;}).join('');}

/* ---------- portas e circuitos ---------- */
const GATES={AND:['A · B','p ∧ q'],OR:['A + B','p ∨ q'],NOT:['Ā','¬p'],NAND:['¬(A · B)','p ↑ q'],NOR:['¬(A + B)','p ↓ q'],XOR:['A ⊕ B','p ⊕ q'],XNOR:['¬(A ⊕ B)','p ↔ q']};
function gateShape(t,x,y){const b=t.replace(/^N(?=AND|OR)/,'').replace('XNOR','XOR');const neg=['NAND','NOR','XNOR','NOT'].includes(t);let d,end;
  if(t==='NOT'){d=`M0 4L36 20L0 36Z`;end=36;}else if(b==='AND'){d='M0 0H22A20 20 0 0 1 22 40H0Z';end=42;}else{d='M0 0Q30 0 46 20Q30 40 0 40Q12 20 0 0Z';end=46;}
  return `<g transform="translate(${x},${y})"><path class="gate" d="${d}"/>${b==='XOR'?'<path class="wire" d="M-6 0Q6 20 -6 40"/>':''}${neg?`<circle class="gate" cx="${end+4}" cy="20" r="4"/>`:''}</g>`;}
function gateSVG(t){const one=t==='NOT';return `<svg viewBox="0 0 120 56" role="img" aria-label="Porta ${t}">${(one?[28]:[18,38]).map(y=>`<path class="wire" d="M8 ${y}H${t.includes('OR')?44:38}"/>`).join('')}<path class="wire" d="M${(one?74:t==='AND'?80:t==='NAND'?88:t.includes('NOR')?92:84)} 28H114"/>${gateShape(t,38,8)}</svg>`;}
/* circuito: entradas, portas [tipo, nomes das entradas, nome, coluna, y], saídas */
const CIRCS={meio:{in:['A','B'],g:[['XOR',['A','B'],'S',0,20],['AND',['A','B'],'C',0,90]],out:['S','C'],t:'Meio somador'},
completo:{in:['A','B','Cin'],g:[['XOR',['A','B'],'x',0,20],['AND',['A','B'],'g',0,185],['XOR',['x','Cin'],'S',1,30],['AND',['x','Cin'],'h',1,90],['OR',['g','h'],'Cout',2,110]],out:['S','Cout'],t:'Somador completo'},
mux:{in:['S','D0','D1'],g:[['NOT',['S'],'n',0,10],['AND',['n','D0'],'a',1,40],['AND',['S','D1'],'b',1,110],['OR',['a','b'],'Y',2,75]],out:['Y'],t:'Multiplexador 2:1'},
maioria:{in:['A','B','C'],g:[['AND',['A','B'],'x',0,10],['AND',['A','C'],'y',0,75],['AND',['B','C'],'z',0,140],['OR',['x','y','z'],'f',1,75]],out:['f'],t:'Maioria de três: f = AB + AC + BC'}};
const GF={AND:a=>a.every(Boolean),OR:a=>a.some(Boolean),NOT:a=>!a[0],NAND:a=>!a.every(Boolean),NOR:a=>!a.some(Boolean),XOR:a=>a.filter(Boolean).length%2===1,XNOR:a=>a.filter(Boolean).length%2===0};
function circuit(box,name){const c=CIRCS[name],val={};c.in.forEach(i=>val[i]=false);
  const draw=()=>{const pos={},v={...val};c.in.forEach((n,i)=>pos[n]=[40,35+i*65]);let w='',g='';
    c.g.forEach(([t,ins,nm,col,y],k)=>{const x=130+col*120;v[nm]=GF[t](ins.map(i=>v[i]));
      ins.forEach((i,j)=>{const ty=y+(ins.length===1?20:8+j*(24/(ins.length-1))),[sx,sy]=pos[i],mx=x-14-((k*7+j*11)%40);w+=`<path class="wire ${v[i]?'on':''}" d="M${sx} ${sy}H${mx}V${ty}H${x+8}"/><circle cx="${sx}" cy="${sy}" r="2" class="dot"/>`;});
      pos[nm]=[x+(t==='NOT'?46:52),y+20];g+=gateShape(t,x,y);});
    const W=130+(Math.max(...c.g.map(x=>x[3]))+1)*120+60;
    c.out.forEach(o=>{const[sx,sy]=pos[o];w+=`<path class="wire ${v[o]?'on':''}" d="M${sx} ${sy}H${W-45}"/>`;g+=`<text x="${W-40}" y="${sy+4}">${o}=${+v[o]}</text>`;});
    c.in.forEach(n=>g+=`<text x="4" y="${pos[n][1]-6}">${n}=${+val[n]}</text>`);
    svg.innerHTML=`<svg viewBox="0 0 ${W+20} ${Math.max(200,...c.g.map(x=>x[4]+50))}" style="min-width:${Math.min(W,380)}px" role="img" aria-label="${c.t}">${w}${g}</svg>`;};
  box.className='circ';box.innerHTML=`<h4>${c.t}</h4>`;const bar=el('div',{className:'chips'}),svg=el('div',{className:'scroll'});
  c.in.forEach(n=>{const b=el('button',{type:'button',className:'chip'},n+' = 0');b.onclick=()=>{val[n]=!val[n];b.textContent=n+' = '+(+val[n]);b.classList.toggle('sel',val[n]);draw();};bar.append(b);});
  box.append(bar,svg);draw();}
function renderGates(box){box.className='gates';box.innerHTML=Object.entries(GATES).map(([n,[b,f]])=>`<figure>${gateSVG(n)}<figcaption><b>${n}</b><br>${b}<br><code>${f}</code></figcaption>${tableHTML(f)}</figure>`).join('');}
function renderSim(box){box.innerHTML=`<div class="tool"><label for="sim-e">Expressão (o circuito é desenhado a partir dela)</label><div class="row"><input id="sim-e" value="(p ∧ q) ∨ ¬r" spellcheck="false"><button type="button" class="btn">Desenhar</button></div><div class="chips"></div><div class="out" aria-live="polite"></div></div>`;
  const inp=$('input',box),out=$('.out',box),bar=$('.chips',box);let env={};
  const go=()=>{try{const e=L.parse(inp.value,120),vs=L.vars(e);vs.forEach(v=>env[v]??=false);let leaf=0,depth=0,w='',g='';
    const D=x=>x.op==='var'||x.op==='const'?0:1+Math.max(D(x.a),x.b?D(x.b):0);depth=D(e);
    const T={not:'NOT',and:'AND',or:'OR',xor:'XOR',nand:'NAND',nor:'NOR',iff:'XNOR',imp:'OR'};
    const place=x=>{const val=L.ev(x,env);if(!x.a){const y=25+leaf++*56;g+=`<text x="4" y="${y+4}">${L.str(x)}=${+val}</text>`;return{x:50,y,val};}
      const kids=[x.a,x.b].filter(Boolean).map(place);const X=30+D(x)*90,y=kids.reduce((s,k)=>s+k.y,0)/kids.length;
      kids.forEach((k,j)=>{const ty=kids.length>1?y-9+j*18:y,iv=x.op==='imp'&&j===0;w+=`<path class="wire ${k.val?'on':''}" d="M${k.x} ${k.y}H${X-16}V${ty}H${X+8}"/>`;if(iv)g+=`<circle class="gate" cx="${X-1}" cy="${ty}" r="4"/>`;});
      g+=gateShape(T[x.op],X,y-20);return{x:X+(x.op==='not'?44:50),y,val};};
    const r=place(e),W=30+depth*90+150;w+=`<path class="wire ${r.val?'on':''}" d="M${r.x} ${r.y}H${W-60}"/>`;g+=`<text x="${W-54}" y="${r.y+4}">S=${+r.val}</text>`;
    bar.innerHTML='';vs.forEach(v=>{const b=el('button',{type:'button',className:'chip'+(env[v]?' sel':'')},v+' = '+(+env[v]));b.onclick=()=>{env[v]=!env[v];go();};bar.append(b);});
    out.innerHTML=`<div class="scroll"><svg viewBox="0 0 ${W} ${leaf*56+10}" style="width:${W}px;max-width:none">${w}${g}</svg></div>`+(/→/.test(L.str(e))?'<p class="note">A condicional é desenhada como porta OR com a primeira entrada invertida (¬a ∨ b).</p>':'')+tableHTML(e);
  }catch(x){bar.innerHTML='';out.innerHTML=`<p class="err">${esc(x.message)}</p>`;}};
  $('.btn',box).onclick=go;inp.onkeydown=ev=>{if(ev.key==='Enter')go();};go();}

/* ---------- explorador de conjunto verdade ---------- */
const PREDS={'x > 5':x=>x>5,'x é par':x=>x%2===0,'x é primo':x=>x>1&&![...Array(Math.max(0,Math.floor(Math.sqrt(x))-1))].some((_,i)=>x%(i+2)===0),'x² = 25':x=>x*x===25,'x < 0':x=>x<0,'x ≥ 0':x=>x>=0,'x é múltiplo de 3':x=>x%3===0};
const opts=o=>Object.keys(o).map(k=>`<option>${k.replace('<','&lt;')}</option>`).join('');
function parseDom(s){const m=s.trim().match(/^(-?\d+)\s*\.\.\s*(-?\d+)$/);let a;if(m){a=[];if(+m[2]-+m[1]>200)throw new Error('Intervalo grande demais (máx. 200 elementos).');for(let i=+m[1];i<=+m[2];i++)a.push(i);}else{a=s.split(/[,; ]+/).filter(Boolean).map(Number);if(a.some(x=>!Number.isInteger(x)))throw new Error('O domínio deve conter inteiros, como -3..8 ou 1, 4, 9.');}
  if(!a.length)throw new Error('O domínio não pode ser vazio.');if(a.length>201)throw new Error('Domínio grande demais.');return[...new Set(a)];}
function renderExplorer(box){box.innerHTML=`<div class="tool"><div class="row"><label>Domínio <input id="ex-d" value="-6..10"></label><label>P(x) <select id="ex-p">${opts(PREDS)}</select></label><label>Combinar <select id="ex-o"><option value="">apenas P</option><option value="and">P ∧ Q</option><option value="or">P ∨ Q</option><option value="imp">P → Q</option><option value="not">¬P</option></select></label><label>Q(x) <select id="ex-q">${opts(PREDS)}</select></label></div><div class="out" aria-live="polite"></div></div>`;
  $('#ex-q',box).selectedIndex=1;const go=()=>{const out=$('.out',box);try{const d=parseDom($('#ex-d',box).value),P=PREDS[$('#ex-p',box).value],Qf=PREDS[$('#ex-q',box).value],o=$('#ex-o',box).value;
    const f=x=>o==='and'?P(x)&&Qf(x):o==='or'?P(x)||Qf(x):o==='imp'?!P(x)||Qf(x):o==='not'?!P(x):P(x);const s=d.filter(f);
    out.innerHTML=`<div class="chips">${d.map(x=>`<span class="el ${f(x)?'sel':''}">${x}</span>`).join('')}</div><p>Conjunto verdade (${s.length} de ${d.length}): <b>{${s.join(', ')}}</b></p><p>∀x: <b>${s.length===d.length?'V':'F'}</b> &nbsp; ∃x: <b>${s.length?'V':'F'}</b> &nbsp; ∃!x: <b>${s.length===1?'V':'F'}</b></p>`;}catch(x){out.innerHTML=`<p class="err">${esc(x.message)}</p>`;}};
  box.oninput=go;go();}

/* ---------- ferramentas ---------- */
function toolShell(box,id,title,desc,fields,btn,fn){const s=el('section',{className:'tool',id},`<h2>${title}</h2><p>${desc}</p>${fields}<button type="button" class="btn">${btn}</button><div class="out" aria-live="polite"></div>`);box.append(s);
  const out=$('.out',s),go=()=>{try{out.innerHTML=fn(s);}catch(x){out.innerHTML=`<p class="err">${esc(x.message)}</p>`;}};$('.btn',s).onclick=go;$$('input',s).forEach(i=>i.onkeydown=e=>{if(e.key==='Enter')go();});go();}
const field=(id,label,v)=>`<label for="${id}">${label}</label><input id="${id}" class="expr" value="${v}" spellcheck="false" autocomplete="off">`;
const stepsHTML=r=>`<div class="scroll"><table class="steps"><thead><tr><th>#</th><th>Expressão</th><th>Lei aplicada</th></tr></thead><tbody>${r.steps.map((s,i)=>`<tr><td>${i+1}</td><td><code>${s.s}</code></td><td>${s.law}</td></tr>`).join('')}</tbody></table></div>`;
const verdict=c=>`<p class="verdict ${c.kind}"><b>${c.kind}</b>: verdadeira em ${c.t} de ${c.n} valorações. ${c.t?'Satisfatível':'Insatisfatível'}${c.t===c.n?' e logicamente válida':''}.</p>`;
function renderTools(box){box.innerHTML=`<div class="keys" role="group" aria-label="Teclado lógico">${['¬','∧','∨','⊕','→','↔','↑','↓','(',')','V','F'].map(k=>`<button type="button">${k}</button>`).join('')}</div><p class="note">Também são aceitos ~ ! & | -&gt; &lt;-&gt; XOR NAND NOR. Precedência: ¬, depois ∧ ↑, depois ∨ ⊕ ↓, depois → (associa à direita), depois ↔. Variáveis: letras minúsculas, exceto v.</p>`;
  let last=null;box.addEventListener('focusin',e=>{if(e.target.classList.contains('expr'))last=e.target;});
  $$('.keys button',box).forEach(b=>b.onclick=()=>{const i=last||$('.expr',box);i.setRangeText(b.textContent,i.selectionStart,i.selectionEnd,'end');i.focus();});
  toolShell(box,'f-tabela','1. Construtor de tabelas-verdade','Mostra todas as colunas intermediárias.',field('t1','Expressão','(p → q) ∧ (q → r)'),'Gerar tabela',s=>{const e=L.parse($('#t1',s).value);return verdict(L.classify(e))+tableHTML(e);});
  toolShell(box,'f-equiv','2. Verificador de equivalência','Compara duas fórmulas em todas as valorações.',field('e1','Expressão A','p → q')+field('e2','Expressão B','¬q → ¬p'),'Verificar',s=>{const a=$('#e1',s).value,b=$('#e2',s).value,r=L.equiv(L.parse(a),L.parse(b));const d=r.rows.find(x=>x.a!==x.b);
    return `<p class="verdict ${r.eq?'Tautologia':'Contradição'}"><b>${r.eq?'Equivalentes (A ≡ B)':'Não equivalentes'}</b>${r.eq?'':`. Contraexemplo: ${r.vs.map(v=>v+' = '+(d.env[v]?'V':'F')).join(', ')||'constantes'}`}. A ⊨ B: ${r.ab?'sim':'não'}. B ⊨ A: ${r.ba?'sim':'não'}.</p>`+eqTable(a,b);});
  toolShell(box,'f-class','3. Classificador de fórmulas','Tautologia, contradição ou contingência, com testemunhas.',field('c1','Expressão','((p → q) → p) → p'),'Classificar',s=>{const e=L.parse($('#c1',s).value),vs=L.vars(e),rs=L.rows(vs),f=env=>vs.map(v=>v+' = '+(env[v]?'V':'F')).join(', ')||'(sem variáveis)';const t=rs.find(r=>L.ev(e,r)),n=rs.find(r=>!L.ev(e,r));
    return verdict(L.classify(e))+`<ul><li>Valoração que satisfaz: ${t?f(t):'não existe'}</li><li>Valoração que falsifica: ${n?f(n):'não existe'}</li></ul>`;});
  toolShell(box,'f-simp','4. Simplificador por leis lógicas','Cada linha indica a lei. Se as reescritas não chegarem à forma mínima, um passo final usa o algoritmo de Quine–McCluskey e é identificado como tal. O resultado é uma forma reduzida, e pode haver outras igualmente curtas.',field('s1','Expressão','¬(p ∨ (¬p ∧ q))'),'Simplificar',s=>{const r=L.simplify(L.parse($('#s1',s).value));return stepsHTML(r)+`<p class="verdict Tautologia">Resultado: <b>${L.str(r.result)}</b></p>`;});
  toolShell(box,'f-formas','5. Conversor de formas normais','FNN, FNC e FND por equivalências, além das formas canônicas pela tabela (1 = V).',field('n1','Expressão','(p → q) → r')+`<label for="n2">Forma</label><select id="n2"><option value="fnc">FNC</option><option value="fnd">FND</option><option value="fnn">FNN</option></select>`,'Converter',s=>{const e=L.parse($('#n1',s).value),k=$('#n2',s).value;let h;try{const r=L.normal(e,k);h=stepsHTML(r)+`<p class="verdict Tautologia">${k.toUpperCase()}: <b>${L.str(r.result)}</b></p>`;}catch(x){h=`<p class="err">${esc(x.message)}</p>`;}const c=L.canonical(e);
    return h+`<h4>Formas canônicas</h4><p><b>FND</b> Σm(${c.mi.join(', ')}): <code>${c.fnd}</code></p><p><b>FNC</b> ΠM(${c.ma.join(', ')}): <code>${c.fnc}</code></p>`;});}

/* ---------- quantificadores ---------- */
const BIN={'x + y = 0':(x,y)=>x+y===0,'x + y = 10':(x,y)=>x+y===10,'x < y':(x,y)=>x<y,'x ≤ y':(x,y)=>x<=y,'x = y':(x,y)=>x===y,'y = x²':(x,y)=>y===x*x,'x divide y':(x,y)=>x===0?y===0:y%x===0};
const QT={'∀':'para todo','∃':'existe pelo menos um','∃!':'existe exatamente um'};
function renderQuant(box){box.innerHTML='';
  const sym=(id,l,sel)=>`<label>${l}<select id="${id}">${Object.keys(QT).map(k=>`<option ${k===sel?'selected':''}>${k}</option>`).join('')}</select></label>`;
  toolShell(box,'q-trad','1. Tradutor de expressões quantificadas','Digite uma fórmula como ∀x ∃y (P(x,y) → ¬Q(y)). Você pode escrever A no lugar de ∀ e E no lugar de ∃. Predicados são letras maiúsculas.',field('qt','Fórmula','∀x (A(x) → ∃y (L(y) ∧ R(x,y)))')+field('qn','Significados (opcional), um por ponto e vírgula','A(x): x é aluno; L(y): y é livro; R(x,y): x leu y'),'Traduzir',s=>{const f=FOL.parse($('#qt',s).value),d=FOL.dict($('#qn',s).value),neg=FOL.negate(f),fv=FOL.free(f);
    return `<p><b>Leitura:</b> ${esc(FOL.read(f,d))}.</p><p><b>Variáveis livres:</b> ${fv.length?fv.join(', ')+' (é uma sentença aberta)':'nenhuma (é uma sentença fechada)'}</p><h4>Escopos</h4><ul>${FOL.scopes(f).map(x=>`<li><code>${x}</code></li>`).join('')||'<li>Não há quantificadores.</li>'}</ul><h4>Negação passo a passo</h4>${stepsHTML(neg)}<p><b>Leitura da negação:</b> ${esc(FOL.read(neg.result,d))}.</p>`;});
  toolShell(box,'q-nat','2. Do português ao símbolo','Escolha um padrão de sentença e dê nome às propriedades.',`<label for="na">Padrão</label><select id="na"><option>Todo A é B</option><option>Nenhum A é B</option><option>Algum A é B</option><option>Algum A não é B</option><option>Só A é B</option><option>Existe exatamente um A que é B</option></select>${field('nb','Propriedade A','estudante')}${field('nc','Propriedade B','matriculado')}`,'Formalizar',s=>{const k=$('#na',s).selectedIndex,a=esc($('#nb',s).value||'A'),b=esc($('#nc',s).value||'B');
    const r=[['∀x (A(x) → B(x))','∃x (A(x) ∧ ¬B(x))','∀ restrito pede →.'],['∀x (A(x) → ¬B(x))','∃x (A(x) ∧ B(x))','É o mesmo que ¬∃x (A(x) ∧ B(x)).'],['∃x (A(x) ∧ B(x))','∀x (A(x) → ¬B(x))','∃ restrito pede ∧.'],['∃x (A(x) ∧ ¬B(x))','∀x (A(x) → B(x))','É a contraditória de “todo A é B”.'],['∀x (B(x) → A(x))','∃x (B(x) ∧ ¬A(x))','“Só” inverte a direção da condicional.'],['∃!x (A(x) ∧ B(x))','∀x (A(x) → ¬B(x)) ∨ ∃x∃y (A(x) ∧ B(x) ∧ A(y) ∧ B(y) ∧ x ≠ y)','A negação significa nenhum ou pelo menos dois.']][k];
    return `<p>A(x): x é ${a}. B(x): x é ${b}.</p><div class="formula">${r[0]}</div><p><b>Negação:</b> <code>${r[1]}</code></p><p>${r[2]}</p>`;});
  toolShell(box,'q-ord','3. A ordem dos quantificadores em um domínio finito','A matriz marca os pares em que P(x,y) é verdadeiro. Compare as duas ordens.',`<div class="row">${sym('o1','Q₁ (sobre x)','∀')}${sym('o2','Q₂ (sobre y)','∃')}<label>P(x,y)<select id="op">${opts(BIN)}</select></label><label>Domínio<input id="od" value="-3..3"></label></div>`,'Avaliar',s=>{const d=parseDom($('#od',s).value);if(d.length>15)throw new Error('Use no máximo 15 elementos para a matriz.');const P=BIN[$('#op',s).value.trim()],q1=$('#o1',s).value,q2=$('#o2',s).value;
    const q=(k,f)=>{const n=d.filter(f).length;return k==='∀'?n===d.length:k==='∃'?n>0:n===1;};
    const a=q(q1,x=>q(q2,y=>P(x,y))),b=q(q2,y=>q(q1,x=>P(x,y)));
    return `<p><code>${q1}x ${q2}y P(x,y)</code>: <b>${a?'V':'F'}</b><br><code>${q2}y ${q1}x P(x,y)</code>: <b>${b?'V':'F'}</b></p><div class="scroll"><table class="tv"><tr><th>x \\ y</th>${d.map(y=>`<th>${y}</th>`).join('')}<th>${q2}y</th></tr>${d.map(x=>`<tr><th>${x}</th>${d.map(y=>`<td class="${P(x,y)?'v':''}">${P(x,y)?'●':'·'}</td>`).join('')}${vf(q(q2,y=>P(x,y)))}</tr>`).join('')}</table></div><p class="note">A última coluna avalia “${q2}y P(x,y)” para cada x fixado.</p>`;});}

/* ---------- exercícios ---------- */
const NIV=['Básico','Intermediário','Avançado','Universitário avançado'];
const store={get(k){try{return JSON.parse(localStorage.getItem(k))}catch{return null}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{}}};
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]];}return a;};
const feedback=(q,pick)=>`<div class="fb ${pick===q[3]?'ok':'no'}"><p><b>${pick===q[3]?'Correto.':pick==null?'Sem resposta.':'Incorreto.'}</b> Resposta: ${String.fromCharCode(65+q[3])}) ${esc(q[2][q[3]])}</p><p><b>Resolução.</b> ${esc(q[4])}</p><p><b>Justificativa.</b> ${esc(q[5])}</p></div>`;
const qHTML=(q,n,name)=>`<fieldset class="q"><legend>${n}. <span class="tag">${NIV[q[0]]}</span></legend><p>${esc(q[1])}</p>${q[2].map((a,i)=>`<label class="alt"><input type="radio" name="${name}" value="${i}"> <span>${String.fromCharCode(65+i)}) ${esc(a)}</span></label>`).join('')}<div class="res"></div></fieldset>`;
const picked=f=>{const c=$('input:checked',f);return c?+c.value:null;};
function renderBank(box){box.innerHTML=`<div class="chips" id="modos">${NIV.map((n,i)=>`<button type="button" class="chip" data-n="${i}">${n} (${Q.filter(q=>q[0]===i).length})</button>`).join('')}<button type="button" class="chip" data-n="sim">Modo simulado</button></div><div id="area"></div>`;const area=$('#area',box);
  const study=n=>{const list=Q.filter(q=>q[0]===n);area.innerHTML=list.map((q,i)=>qHTML(q,i+1,'st'+i)+'').join('')+`<p id="placar" aria-live="polite"></p>`;const done=new Map();
    $$('fieldset',area).forEach((f,i)=>f.onchange=()=>{const p=picked(f);done.set(i,p===list[i][3]);$('.res',f).innerHTML=feedback(list[i],p);$('#placar',area).textContent=`Respondidas: ${done.size} de ${list.length}. Corretas na última escolha: ${[...done.values()].filter(Boolean).length}.`;});};
  const sim=()=>{const best=store.get('lef-best');area.innerHTML=`<div class="tool"><div class="row"><label>Questões<select id="sn"><option>8</option><option selected>12</option><option>20</option><option>40</option></select></label><label>Nível<select id="sl"><option value="">Todos, equilibrado</option>${NIV.map((n,i)=>`<option value="${i}">${n}</option>`).join('')}</select></label></div><button type="button" class="btn" id="si">Iniciar simulado</button>${best!=null?`<p class="note">Seu melhor aproveitamento neste navegador: ${Number(best)}%.</p>`:''}</div><div id="prova"></div>`;
    $('#si',area).onclick=()=>{const n=+$('#sn',area).value,l=$('#sl',area).value;let list;if(l!=='')list=shuffle(Q.filter(q=>q[0]===+l)).slice(0,n);else{const g=[0,1,2,3].map(i=>shuffle(Q.filter(q=>q[0]===i)));list=[];for(let i=0;list.length<n&&i<10;i++)g.forEach(x=>{if(x[i]&&list.length<n)list.push(x[i]);});list.sort((a,b)=>a[0]-b[0]);}
      const p=$('#prova',area);p.innerHTML=list.map((q,i)=>qHTML(q,i+1,'sm'+i)).join('')+`<button type="button" class="btn" id="fim">Corrigir simulado</button><div id="nota" aria-live="polite"></div>`;
      $('#fim',p).onclick=()=>{let ok=0;const by={};$$('fieldset',p).forEach((f,i)=>{const q=list[i],r=picked(f);by[q[0]]??=[0,0];by[q[0]][1]++;if(r===q[3]){ok++;by[q[0]][0]++;}$('.res',f).innerHTML=feedback(q,r);$$('input',f).forEach(x=>x.disabled=true);});
        const pc=Math.round(100*ok/list.length);if(pc>(store.get('lef-best')??-1))store.set('lef-best',pc);$('#fim',p).disabled=true;
        $('#nota',p).innerHTML=`<p class="verdict Tautologia"><b>Nota ${(10*ok/list.length).toFixed(1).replace('.',',')}</b>: ${ok} de ${list.length} (${pc}%).</p><ul>${Object.entries(by).map(([k,v])=>`<li>${NIV[k]}: ${v[0]}/${v[1]}</li>`).join('')}</ul><p>A resolução de cada questão está logo abaixo dela.</p>`;$('#nota',p).scrollIntoView({block:'center'});};};};
  $$('#modos button',box).forEach(b=>b.onclick=()=>{$$('#modos button',box).forEach(x=>x.classList.toggle('sel',x===b));b.dataset.n==='sim'?sim():study(+b.dataset.n);});$('#modos button',box).click();}

/* ---------- glossário, vídeos, referências ---------- */
const TEX={varphi:'φ',psi:'ψ',chi:'χ',alpha:'α',beta:'β',neg:'¬',land:'∧',lor:'∨',to:'→',leftrightarrow:'↔',equiv:'≡',models:'⊨',vdash:'⊢',forall:'∀',exists:'∃',in:'∈',oplus:'⊕',uparrow:'↑',downarrow:'↓',blacksquare:'∎',ne:'≠',ge:'≥',le:'≤',lt:'<',gt:'>',iff:'⇔',mathbb:'',text:'',ldots:'…',dots:'…',cdot:'·',Gamma:'Γ',varnothing:'∅',ell:'ℓ'};
const plain=s=>s.replace(/\\([a-zA-Z]+)/g,(m,c)=>TEX[c]??'').replace(/\\[()\[\]{},;]|[{}&]/g,'').replace(/\s+/g,' ');
const norm=s=>s.normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();
function renderGloss(box){box.innerHTML=`<label for="gq">Filtrar por símbolo ou conceito</label><input id="gq" type="search" placeholder="ex.: mintermo, ∀, escopo"><dl class="gloss"></dl>`;const go=()=>{const q=norm($('#gq',box).value.trim());const l=GLOSSARIO.filter(g=>!q||norm(g.slice(0,3).join(' ')).includes(q));
    $('dl',box).innerHTML=l.map(g=>`<div><dt>${g[0]?`<span class="sym">${g[0]}</span> `:''}${g[1]}</dt><dd>${g[2]} <a href="#modulo-${g[3]}">Módulo ${g[3]}</a></dd></div>`).join('')||'<p>Nenhum termo encontrado. Tente a busca geral no menu.</p>';};$('#gq',box).oninput=go;go();}
function renderVideos(box){box.innerHTML=VIDEOS.map(([t,l])=>`<h2>${t}</h2><ul class="videos">${l.map(([id,n])=>`<li><a href="https://www.youtube.com/watch?v=${id}" target="_blank" rel="noopener"><span class="play" aria-hidden="true">▶</span><span>${n}</span></a></li>`).join('')}</ul>`).join('');}
function renderRefs(box){box.innerHTML=REFS.map(([t,l])=>`<h2>${t}</h2><ul class="refs">${l.map(([r,u,d])=>`<li>${r}<br><span class="note">${d}</span><br><a href="${u}" target="_blank" rel="noopener">${u}</a></li>`).join('')}</ul>`).join('');}

/* ---------- navegação, busca, matemática ---------- */
const MODS=[['Introdução à Lógica Matemática',[2,4,10]],['Proposições e Estrutura Lógica',[1,3,8]],['Conectivos Lógicos e Operadores',[4,5,11]],['Tabelas-Verdade',[3,5,7]],['Equivalências e Leis Fundamentais',[4,6,10]],['Álgebra das Proposições e Simplificação',[5,7,11]],['Formas Normais',[6,4,11]],['Funções Proposicionais e Predicados',[2,9,5]],['Quantificadores Lógicos',[8,10,5]],['Regras de Inferência e Argumentação',[5,9,4]],['Circuitos Lógicos e Portas Booleanas',[3,6,7]],['Exercícios e Avaliação',[4,9,10]]];
const EXTRA=[['ferramentas','Ferramentas'],['quantificadores','Tradutor de quantificadores'],['glossario','Glossário'],['videoaulas','Videoaulas'],['referencias','Referências']];
const ORDER=['inicio',...MODS.map((_,i)=>'modulo-'+(i+1)),...EXTRA.map(x=>x[0])];
const title=id=>id==='inicio'?'Início':id.startsWith('modulo-')?MODS[id.slice(7)-1][0]:EXTRA.find(x=>x[0]===id)[1];
function typeset(node){if(window.MathJax&&MathJax.typesetPromise)MathJax.typesetPromise([node]).catch(()=>{});}
function build(){const main=$('#conteudo');
  ORDER.forEach(id=>{const p=$('#pg-'+id)||main.appendChild(el('article',{id:'pg-'+id}));p.classList.add('page');p.hidden=true;});
  MODS.forEach(([t,rel],i)=>{const p=$('#pg-modulo-'+(i+1));const body=p.innerHTML;p.innerHTML=`<header class="chead"><p class="kicker">Módulo ${i+1} de 12</p><h1>${t}</h1></header><nav class="toc" aria-label="Seções do capítulo"></nav>${body}`;});
  const m=i=>$('#pg-modulo-'+i);
  $$('.tt').forEach(d=>d.innerHTML=tableHTML(d.dataset.expr));$$('.walk').forEach(d=>d.innerHTML=walkHTML(d.dataset.expr));
  renderLaws($('#catalogo-leis'));renderRules($('#catalogo-regras'));renderGates($('#portas'));renderSim($('#simulador'));$$('[data-circ]').forEach(d=>circuit(d,d.dataset.circ));renderExplorer($('#explorador'));renderBank($('#banco'));
  renderTools($('#box-ferramentas'));renderQuant($('#box-quant'));renderGloss($('#box-gloss'));renderVideos($('#box-videos'));renderRefs($('#box-refs'));
  MODS.forEach(([t,rel],i)=>{const p=m(i+1),hs=$$('h2',p).filter(h=>!h.closest('.tool'));hs.forEach((h,j)=>h.id=`m${i+1}-s${j}`);
    $('.toc',p).innerHTML=hs.map(h=>`<button type="button" data-go="${h.id}">${h.textContent}</button>`).join('');
    p.append(el('aside',{className:'related'},`<h3>Conteúdos relacionados</h3><div class="chips">${rel.map(r=>`<a class="chip" href="#modulo-${r}">${r}. ${MODS[r-1][0]}</a>`).join('')}</div>`));});
  ORDER.forEach((id,i)=>{if(!i)return;const n=ORDER[i+1];$('#pg-'+id).append(el('nav',{className:'pn'},`<a href="#${ORDER[i-1]}">← ${title(ORDER[i-1])}</a>${n?`<a href="#${n}">${title(n)} →</a>`:''}`));});
  $('#menu-mods').innerHTML=MODS.map(([t],i)=>`<li><a href="#modulo-${i+1}"><span>${i+1}</span>${t}</a></li>`).join('');
  $('#menu-extra').innerHTML=EXTRA.map(([id,t])=>`<li><a href="#${id}">${t}</a></li>`).join('');
  $('#trilha').innerHTML=MODS.map(([t],i)=>`<li><a href="#modulo-${i+1}">${t}</a></li>`).join('');
}
let INDEX=[];
function buildIndex(){ORDER.forEach(id=>{const p=$('#pg-'+id);let cur={id,h:title(id),t:'',a:null};$$('h1,h2,h3,h4,p,li,td,dt,dd,summary',p).forEach(n=>{if(n.closest('.pn,.related,.walk-list'))return;if(/^H[234]$/.test(n.tagName)){INDEX.push(cur);if(!n.id)n.id=`${id}-h${INDEX.length}`;cur={id,h:plain(n.textContent),t:'',a:n.id};}else cur.t+=' '+plain(n.textContent);});INDEX.push(cur);});}
function jump(id){const t=document.getElementById(id);if(!t)return;for(let d=t.closest('details');d;d=d.parentElement.closest('details'))d.open=true;t.scrollIntoView({block:'start'});}
function search(q){const box=$('#resultados');q=norm(q.trim());if(q.length<1){box.hidden=true;return;}
  const r=INDEX.map(x=>{const h=norm(x.h),t=norm(x.t);return{x,s:(h.includes(q)?10:0)+(t.includes(q)?1+Math.min(4,t.split(q).length-1):0)};}).filter(o=>o.s).sort((a,b)=>b.s-a.s).slice(0,14);
  box.hidden=false;box.innerHTML=r.map(({x})=>{const i=norm(x.t).indexOf(q);return`<button type="button" data-page="${x.id}" data-a="${x.a||''}"><b>${esc(x.h)}</b><small>${title(x.id)}</small><span>${esc(x.t.slice(Math.max(0,i-40),Math.max(0,i-40)+110))}</span></button>`;}).join('')||'<p>Nada encontrado. Tente outro termo ou um símbolo.</p>';}
const done=new Set();
function route(){let id=location.hash.slice(1)||'inicio';if(!ORDER.includes(id))id='inicio';ORDER.forEach(x=>$('#pg-'+x).hidden=x!==id);
  $$('#lateral a').forEach(a=>a.toggleAttribute('aria-current',a.getAttribute('href')==='#'+id));document.body.classList.remove('menu');window.scrollTo(0,0);
  if(window.mjReady&&!done.has(id)){done.add(id);typeset($('#pg-'+id));}}
build();buildIndex();route();addEventListener('hashchange',route);
document.addEventListener('mathready',()=>{window.mjReady=true;route();});if(window.mjReady)route();
$('#busca').oninput=e=>search(e.target.value);
$('#abrir').onclick=()=>document.body.classList.toggle('menu');
document.addEventListener('click',e=>{const g=e.target.closest('[data-go]');if(g)jump(g.dataset.go);const r=e.target.closest('[data-page]');
  if(r){$('#resultados').hidden=true;$('#busca').value='';if(location.hash!=='#'+r.dataset.page){history.replaceState(null,'','#'+r.dataset.page);route();}document.body.classList.remove('menu');if(r.dataset.a)setTimeout(()=>jump(r.dataset.a),60);}
  const a=e.target.closest('a[href^="#"]');if(a&&a.getAttribute('href')===location.hash){document.body.classList.remove('menu');window.scrollTo(0,0);}});
