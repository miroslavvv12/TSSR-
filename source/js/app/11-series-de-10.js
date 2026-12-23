/* ---------- Séries de 10 : chaque exercice a un début, une fin et un bilan ----------
   S.ser[mode] = {n répondues, ok, bad: erreurs, len, rev: série « revoir mes erreurs »} ; S.serRev[mode] = file des erreurs à revoir. */
S.ser=S.ser||{};S.serRev=S.serRev||{};
const SER_N=10;
const ser=m=>S.ser[m]||(S.ser[m]={n:0,ok:0,bad:[],len:SER_N,rev:false});
const serDone=m=>ser(m).n>=ser(m).len;
function serRec(m,ok,id){const x=ser(m);x.n++;if(ok)x.ok++;else if(!x.bad.includes(id))x.bad.push(id);save()}
function serPop(m,find){const r=S.serRev[m];while(r&&r.length){const x=find(r.shift());if(x!=null){save();return x}}return null}
function serBar(m,el,show){const x=ser(m),e=$(el);e.hidden=!show;if(!show)return;
  e.innerHTML=`<span>${x.rev?'Revoir mes erreurs':'Série'} · ${Math.min(x.n+1,x.len)}/${+x.len}</span><span class="track" aria-hidden="true"><i style="width:${Math.round(100*x.n/x.len)}%"></i></span>`}
function serEnd(m,card,end,desc,again){
  const x=ser(m),E=$(end);$(card).hidden=true;E.hidden=false;
  const p=x.ok/Math.max(1,x.n),msg=p>=.8?'':p>=.5?'Revois tes erreurs avant de passer à la suite.':'Revois tes erreurs, puis relis la fiche du thème (menu Mémo, Fiches).';
  const bad=x.bad.map(desc).filter(Boolean);
  E.innerHTML=`<span class="eyebrow">${x.rev?'Révision des erreurs terminée':'Série terminée'}</span><div class="drend">${+x.ok}/${+x.n}</div>${msg?`<p style="margin:0">${msg}</p>`:''}
   ${bad.length?`<div><strong>À retravailler :</strong></div><ol class="serbad">${bad.map(([q,r])=>`<li>${typo(esc(q))}<br><span class="empty">→ ${esc(r)}</span></li>`).join('')}</ol>`:'<p style="margin:0">Aucune erreur sur cette série.</p>'}
   <div class="actions">${bad.length?`<button class="btn primary" data-s="rev">Revoir mes ${bad.length} erreur${bad.length>1?'s':''}</button>`:''}<button class="btn${bad.length?'':' primary'}" data-s="next">Série suivante</button></div>`;
  E.querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>{const r=b.dataset.s==='rev'&&x.bad.length>0;S.serRev[m]=r?x.bad.slice():[];S.ser[m]={n:0,ok:0,bad:[],len:r?x.bad.length:SER_N,rev:r};save();E.hidden=true;$(card).hidden=false;again();vHaut()});
  vHaut();const f=E.querySelector('.btn.primary');if(f&&E.offsetParent)f.focus({preventScroll:true})}
const cut=(t,n)=>{t=String(t);return t.length>n?t.slice(0,n-1)+'…':t};


