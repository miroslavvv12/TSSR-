/* ---------- Indices automatiques ----------
   1er clic : rappel de cours (la partie de la fiche qui correspond, ou des explications voisines du même thème),
   sans jamais afficher la bonne réponse mot pour mot. 2e clic (QCM) : deux mauvaises réponses sont écartées.
   Une question réussie avec indice revient le lendemain (révision espacée). */
const STOP=new Set('dans pour avec sans sont est une des les quel quelle quels quelles quoi comment pourquoi entre plus moins cette ceux elle elles leur leurs mais donc avoir etre fait faire peut tout tous toute aussi selon cours votre notre quand chaque autre autres sur par que qui les des une est son ses aux mon ton tes nos vos qu il ils on se ce ou un de du la le et en au a ne pas'.split(' '));
const toks=t=>nk(t).replace(/[^a-z0-9 ]/g,' ').split(/\s+/).filter(w=>w.length>=3&&!STOP.has(w));
const pagesOf=t=>{const m=/p\.\s*([\d\-, et]+)/.exec(t||'');if(!m)return[];const out=[];for(const r of m[1].matchAll(/(\d+)(?:\s*-\s*(\d+))?/g)){const a=+r[1],b=r[2]?+r[2]:a;for(let i=a;i<=b&&i-a<60;i++)out.push(i)}return out};
const hideAns=(txt,x)=>{if(!x||!x.o)return false;const a=nk(x.o[0]).trim();if(a.length>=4&&nk(txt).includes(a))return true;
  const A=[...new Set(nk(x.o[0]).replace(/[^a-z0-9 ]/g,' ').split(/\s+/).filter(w=>w&&!STOP.has(w)&&(w.length>=3||/\d/.test(w))))],T=new Set(nk(txt).replace(/[^a-z0-9 ]/g,' ').split(/\s+/));
  if(!A.length)return false;const hit=A.filter(w=>T.has(w)).length;return A.length===1?hit===1:hit/A.length>=.5};
function hintHTML(x){
  const qt=toks(x.q),F=FICHES.find(f=>f.t===x.t),pg=pagesOf(x.s),src=String(x.s);
  const hc=isHC(x);let html=`<h4>${hc?'Rappel (hors cours)':'Rappel de cours'}</h4><div>Revois : <strong>${hc?esc(x.t)+' (notion hors cours)':esc(src)}</strong></div>`;
  if(F){let best=null,score=-1;
    for(const [h,L] of F.blocs){const bp=pagesOf(h);let sc=pg.length&&bp.some(p=>pg.includes(p))?100:0;const bt=new Set(toks(h+' '+L.join(' ')));sc+=qt.filter(w=>bt.has(w)).length;if(sc>score){score=sc;best=[h,L]}}
    if(best&&score>0){const [h,L]=best;const pts=L.map(p=>[p,new Set(toks(p))]).map(([p,t])=>[p,qt.filter(w=>t.has(w)).length]);
      const keep=pts.filter(([,n])=>n>0).sort((a,b)=>b[1]-a[1]).slice(0,3).map(([p])=>p);const show=[...keep,...L.filter(p=>!keep.includes(p)&&!hideAns(p,x))].slice(0,Math.max(3,keep.length)).sort((a,b)=>L.indexOf(a)-L.indexOf(b));
      html+=`<div>Dans ta fiche, partie « ${esc(h)} » :</div><ul>${show.map(p=>hideAns(p,x)?'<li class="hid">… un point de cette partie contient la réponse : à toi de le retrouver.</li>':`<li>${typo(esc(p))}</li>`).join('')}</ul>`;return html}}
  // sinon : explications de questions voisines du même thème (en dernier recours, toutes les questions)
  const near=QUIZ.filter(y=>y.t===x.t&&y!==x&&y.q!==x.q).map(y=>{const t=new Set(toks(y.q+' '+y.e));return[y,qt.filter(w=>t.has(w)).length]}).filter(([,n])=>n>0).sort((a,b)=>b[1]-a[1]).map(([y])=>y.e).filter(e=>!hideAns(e,x)).slice(0,2);
  if(near.length)html+=`<div>${hc?'Notions proches':'Ce que dit le cours sur des notions proches'} :</div><ul>${near.map(e=>`<li>${typo(esc(e))}</li>`).join('')}</ul>`;
  else if(x.x&&x.x.some(e=>e.length>25)){const ks=x.x.map((e,k)=>[e,k]).filter(([e])=>e.length>25);const [e,k]=ks[Math.floor(Math.random()*ks.length)];html+=`<div>Piste : la réponse « ${esc(x.o[k+1])} » ne convient pas. ${esc(e)}</div>`}
  else if(x.o)html+=`<div>Piste : élimine d'abord les réponses qui n'ont aucun rapport avec « ${esc(x.t)} », puis compare celles qui restent.</div>`;
  else html+='<div>Relis ta fiche ou le mémo express de ce thème (Cours → Fiches à retenir).</div>';
  return html}
let qHintLvl=0;
function qHint(){if(qDone||!qCur)return;qHintLvl++;const box=$('#qHintBox');
  if(qHintLvl===1){box.innerHTML=hintHTML(qCur);box.hidden=false;$('#qHint').textContent='Indice 2 : écarter 2 réponses'}
  else{const wrong=shuffle($$('#qOpts .opt').filter(b=>b.dataset.i!=='0')).slice(0,2);wrong.forEach(b=>{b.disabled=true;b.classList.add('out')});
    box.insertAdjacentHTML('beforeend','<div><strong>Deux mauvaises réponses ont été écartées.</strong> Il en reste deux : à toi de choisir.</div>');$('#qHint').hidden=true}}
function qNew(){
  if(qMode==='qcm'&&serDone('qcm')){serEnd('qcm','#qcmCard','#qEnd',k=>{const x=QUIZ.find(y=>qKey(y)===k);return x&&[x.q,x.o[0]]},qNew);return}
  $('#qEnd').hidden=true;$('#qcmCard').hidden=false;serBar('qcm','#qSer',qMode==='qcm');
  const rev=qMode==='rev', all=rev?QUIZ.filter(isDue):QUIZ.filter(x=>tOk(x)&&nivOk(x)), pool=all.length>1?all.filter(x=>x!==qLast):all;
  $('#qcmCard').classList.toggle('vide',!pool.length);if(!pool.length){$('#qSch').innerHTML='';$('#qHint').hidden=true;$('#qHintBox').hidden=true;$('#qQ').textContent=rev?'Rien à revoir aujourd\'hui. Pour découvrir de nouvelles questions, ouvre l\'onglet QCM.':'Aucune question pour ce cours à ce niveau.';$('#qEyebrow').textContent='';$('#qCount').textContent='';$('#qGive').hidden=true;$('#qFb').hidden=true;$('#qOpts').innerHTML='';$('#qLvlB').hidden=true;return}
  qCur=(qMode==='qcm'&&serPop('qcm',k=>QUIZ.find(y=>qKey(y)===k)))||qPick(pool);S.qn++;S.qlast[qKey(qCur)]=S.qn;save();qLast=qCur;qDone=false;$('#qFb').hidden=true;$('#qGive').hidden=false;
  qHintLvl=0;$('#qHintBox').hidden=true;$('#qHint').hidden=false;$('#qHint').textContent='Indice';qBipNew();
  $('#qEyebrow').textContent=qCur.t+(isHC(qCur)?' · hors cours':'')+((S.miss[qKey(qCur)]||0)>0?' · à retravailler':'');
  $('#qQ').textContent=qCur.q;$('#qSch').innerHTML=NS.pourQ(qCur.q);$('#qLvlB').hidden=false;$('#qLvlB').innerHTML=lvlHTML(qCur.n);
  $('#qOpts').innerHTML=shuffle(qCur.o.map((o,i)=>[o,i])).map(([o,i],k)=>`<button class="opt" data-i="${i}"><kbd class="k">${k+1}</kbd>${esc(o)}</button>`).join('');
  $$('#qOpts .opt').forEach(b=>b.onclick=()=>qAnswer(b));
  const n=all.length, vues=all.filter(x=>S.qlast[qKey(x)]!=null).length, todo=all.filter(x=>(S.miss[qKey(x)]||0)>0).length;
  if(rev){$('#qCount').textContent=`${n} question${n>1?'s':''} à revoir aujourd'hui (tous thèmes). Réussie, une question revient dans 3, 7, 14 puis 30 jours ; ratée, elle revient demain.`;return}
  $('#qCount').textContent=`${vues}/${n} questions déjà vues dans ${tLabel()}${todo?` · ${todo} à retravailler`:''}. Toutes passent avant qu'une revienne ; une question ratée revient ${Q_DELAI} questions plus tard.`;
}
// btn = null : « Je ne sais pas » → on montre la réponse, et la question compte comme ratée (elle reviendra plus souvent).
function qAnswer(btn){
  if(qDone)return;qDone=true;$('#qGive').hidden=true;$('#qHint').hidden=true;const ok=!!btn&&btn.dataset.i==='0',k=qKey(qCur),aid=qHintLvl>0;
  S.miss[k]=ok?Math.max(0,(S.miss[k]||0)-1):(S.miss[k]||0)+1;
  if(ok)delete S.qdue[k];else S.qdue[k]=S.qn+Q_DELAI;
  srsMark(k,ok);if(ok&&aid){S.srs[k]=[1,DAY()+1];save()}if(!ok)errAdd({k:'q',id:k,r:btn?qCur.o[+btn.dataset.i]:null});tally('quiz',ok);revCount();if(qMode==='qcm')serRec('qcm',ok,k);
  $$('#qOpts .opt').forEach(b=>{const i=+b.dataset.i;b.disabled=true;
    if(i===0)b.classList.add('ok');else if(b===btn)b.classList.add('ko');
    b.insertAdjacentHTML('beforeend',`<span class="ox">${i===0?'Bonne réponse.':esc((qCur.x||[])[i-1]||'')}</span>`)});
  const fb=$('#qFb');fb.className='fb '+(ok?'ok':btn?'ko':'');fb.hidden=false;
  fb.innerHTML=`<span class="verdict ${ok?'ok':btn?'ko':''}">${ok?(aid?'Correct, avec indice.':cheer(true)):btn?'Raté.':'Voici la réponse.'}</span>${!ok&&btn?`<div class="empty">${cheer(false)}</div>`:''}${ok&&aid?'<div class="empty">Trouvée avec un indice : elle reviendra demain dans « À revoir aujourd\'hui » pour confirmer.</div>':''}${ok?'':`<div>Bonne réponse : <strong>${typo(esc(qCur.o[0]))}</strong></div>`}<div>${esc(qCur.e)}</div>${vfBox(qCur)}<div class="empty">Source : ${esc(qCur.s)}</div>${repBtn(qCur)}`;
  qBipAns(ok,!!btn,aid);
}
$('#qNext').onclick=qNew;
document.addEventListener('pointerdown',e=>{const f=$('#qFiltres');if(f.open&&wide.matches&&!f.contains(e.target))f.open=false});
$('#qFiltres').addEventListener('keydown',e=>{if(e.key==='Escape'&&e.currentTarget.open){e.currentTarget.open=false;e.currentTarget.firstElementChild.focus()}});
