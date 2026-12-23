/* ---------- Glossaire : construit à partir des questions de vocabulaire (niveau 0 à 2) ----------
   « Que veut dire X ? », « Qu'est-ce qu'un X ? », « À quoi sert X ? » → terme X, définition = bonne réponse, avec explication et source. */
let GLO=null;
function gloBuild(){if(GLO)return GLO;const P=[/^Que (?:veut dire|signifie|désigne) (?:le sigle |l'acronyme |le terme |le mot )?« ?(.+?) ?» ?\?$/,/^Que (?:veut dire|signifie|désigne) (?:le sigle |l'acronyme |le terme )?([A-Za-z0-9/\-. ]{2,25}) ?\?$/,
  /^Qu'est-ce (?:qu'une |qu'un |que le |que la |que l'|que les |qu'|que )(.{2,45}?) ?\?$/,/^À quoi sert (?:le |la |l'|un |une )?(.{2,30}?) ?\?$/];
  const m=new Map();
  for(const x of QUIZ){if(x.n>2)continue;for(const re of P){const r=x.q.match(re);if(!r)continue;
    let t=r[1].replace(/[«»"]/g,'').replace(/\s+selon le cours$/,'').replace(/^(?:un|une|le|la|l') /,'').trim();if(!t)break;t=t[0].toUpperCase()+t.slice(1);
    const k=nk(t);if(!m.has(k))m.set(k,{t,d:x.o[0],e:x.e,s:x.s,th:x.t,hc:isHC(x),k});break}}
  return GLO=[...m.values()].sort((a,b)=>a.t.localeCompare(b.t,'fr',{sensitivity:'base'}))}
const gloLetter=t=>{const c=nk(t)[0]||'#';return /[a-z]/.test(c)?c.toUpperCase():'#'};
let glQ='';
function gloRender(){const L=gloBuild(),q=nk(glQ.trim()),F=q?L.filter(g=>nk(g.t+' '+g.d).includes(q)):L,G=new Map();
  F.forEach(g=>{const l=gloLetter(g.t);G.has(l)?G.get(l).push(g):G.set(l,[g])});
  $('#glLet').innerHTML=[...new Set(L.map(g=>gloLetter(g.t)))].map(l=>`<button data-l="${l}"${G.has(l)?'':' disabled'}>${l}</button>`).join('');
  $$('#glLet button').forEach(b=>b.onclick=()=>{const e=$(`#glList [data-l="${b.dataset.l}"]`);e&&e.scrollIntoView({block:'start'})});
  $('#glN').textContent=q?`${F.length} mot${F.length>1?'s':''} sur ${L.length}`:`${L.length} mots`;
  $('#glList').innerHTML=F.length?[...G].map(([l,T])=>`<div class="glg" data-l="${l}"><h3>${l}</h3><div class="gll">${T.map(g=>`<div class="glterm"><b>${typo(esc(g.t))}</b><p>${typo(esc(g.d))}</p><small>${typo(esc(g.e))}</small><small class="src">${typo(esc(g.th))}${g.hc?' · hors cours':''} · ${esc(g.s)}</small></div>`).join('')}</div></div>`).join(''):'<p class="empty">Aucun mot ne correspond.</p>';
  $('#glList').insertAdjacentHTML('beforeend','<p class="empty">Il manque un mot ? Signale-le-moi : je l\'ajouterai à partir de tes cours.</p>')}
$('#vfIn').oninput=e=>{vfQ=e.target.value;vfRender()};
$('#glIn').oninput=e=>{glQ=e.target.value;gloRender()};

