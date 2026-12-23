/* ---------- Défi chrono ---------- */
const CR_DUR=[['60','1 min'],['120','2 min'],['300','5 min']];
const LVL={'1':'Facile','2':'Moyen','3':'Difficile'};
let crDur=S.pref.crDur||'120', cr=null, crTimer=null;
$('#crDur').innerHTML=CR_DUR.map(([k,v])=>`<button class="chip" data-v="${k}">${v}</button>`).join('');
chips('crDur',crDur,v=>{crDur=S.pref.crDur=v;save();crReset()});
const crKey=()=>srLvl+'-'+crDur;
const mmss=ms=>{const s=Math.max(0,Math.ceil(ms/1000));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
function crStopTimer(){if(crTimer){clearInterval(crTimer);crTimer=null}}
function crReset(){
  crStopTimer();cr=null;
  $('#crStart').hidden=false;$('#crPlay').hidden=true;$('#crEnd').hidden=true;
  $('#crLvlName').textContent=LVL[srLvl]+' · '+CR_DUR.find(d=>d[0]===crDur)[1];
  const b=S.chrono[crKey()];$('#crBest').textContent=b!=null?`Record : ${b} pts`:'Pas encore de record';
}
function crTick(){
  if(!cr||!cr.running)return;
  const now=performance.now();cr.left-=now-cr.last;cr.last=now;
  if(cr.left<=0){cr.left=0;crHud();crEnd(false);return}
  crHud();
}
function crPause(){crTick();if(cr)cr.running=false;crHud()}
function crResume(){cr.last=performance.now();cr.running=true;crHud()}
function crHud(){
  const c=$('#crClock');c.textContent=mmss(cr.left);
  c.classList.toggle('low',cr.left<10000);c.classList.toggle('paused',!cr.running&&!cr.over);
  $('#crBar').style.width=Math.max(0,100*cr.left/cr.total)+'%';
  $('#crPts').textContent=cr.pts+(cr.pts>1?' pts':' pt');
  $('#crStreak').textContent=cr.over?'':!cr.running?'chrono en pause':cr.streak>1?`série de ${cr.streak}`:'';
}
function crStart(){
  const t=+crDur*1000;
  cr={total:t,left:t,last:0,running:false,over:false,pts:0,streak:0,bestStreak:0,n:0,perfect:0,fOk:0,fN:0,missed:[]};
  $('#crStart').hidden=true;$('#crEnd').hidden=true;$('#crPlay').hidden=false;$('#crFb').hidden=true;
  crQuestion();crResume();crStopTimer();crTimer=setInterval(crTick,200);
}
function crQuestion(){
  const ex=exCalc(srLvl), dec=Math.random()<.5;
  cr.ex=ex;cr.done=false;cr.fields=ex.fields.filter(f=>f.id!=='mask');
  cr.label=dec?`${ex.ip} masque ${ex.maskS}`:`${ex.ip}/${ex.p}`;
  $('#crQ').innerHTML=dec?`<span class="ip">${ex.ip}</span> masque <span class="ip">${ex.maskS}</span>`:`<span class="ip">${ex.ip}/${ex.p}</span>`;
  $('#crFields').innerHTML=cr.fields.map(f=>`<label>${esc(f.label)}<input type="text" id="cr_${f.id}" inputmode="decimal" enterkeyhint="next" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false"><span class="hint" id="crh_${f.id}" hidden></span></label>`).join('');
  const ins=$$('#crFields input');
  ins.forEach((inp,i)=>inp.onkeydown=e=>{if(e.key!=='Enter')return;e.preventDefault();
    if(cr.done){crNext();return}
    const nxt=ins.slice(i+1).find(x=>!x.value.trim())||ins.find(x=>!x.value.trim());
    nxt?nxt.focus():crCheck(false)});
  ins[ins.length-1].setAttribute('enterkeyhint','done');
  $('#crCheck').hidden=false;$('#crSkip').hidden=false;$('#crNext').hidden=true;
  ins[0].focus();
}
function crCheck(skip){
  if(!cr||cr.over||cr.done)return;
  const vals=cr.fields.map(f=>$('#cr_'+f.id).value.trim());
  if(!skip&&vals.every(v=>!v)){$('#cr_net').focus();return}
  crTick();if(cr.over)return;
  cr.done=true;cr.n++;let good=0;
  cr.fields.forEach((f,i)=>{const ok=!skip&&vals[i]!==''&&f.check(vals[i]);if(ok)good++;
    const inp=$('#cr_'+f.id);inp.className=ok?'ok':'ko';inp.readOnly=true;
    const h=$('#crh_'+f.id);h.hidden=ok;h.className='hint ko';h.textContent='→ '+f.answer});
  cr.fOk+=good;cr.fN+=cr.fields.length;
  const all=good===cr.fields.length;tally('sr',all);
  const fb=$('#crFb');
  if(all){
    cr.streak++;cr.bestStreak=Math.max(cr.bestStreak,cr.streak);cr.perfect++;
    const gain=10+2*Math.min(cr.streak-1,5);cr.pts+=gain;
    fb.className='fb ok';fb.innerHTML=`<span class="verdict ok">Parfait, +${gain} pts</span><div class="empty">${esc(cr.label)} → réseau <code>${cr.fields[0].answer}</code>, broadcast <code>${cr.fields[1].answer}</code></div>`;fb.hidden=false;
    crQuestion();crHud();return;
  }
  cr.streak=0;const gain=2*good;cr.pts+=gain;
  const a=Object.fromEntries(cr.fields.map(f=>[f.id,f.answer]));
  cr.missed.push({q:cr.label,...a});
  crPause();
  fb.className='fb ko';
  fb.innerHTML=`<span class="verdict ko">${skip?'Adresse passée.':`${good} case${good>1?'s':''} juste${good>1?'s':''} sur ${cr.fields.length} · +${gain} pts`}</span>
    <div class="empty">Chrono en pause : prends le temps de lire la correction.</div>
    <ol class="steps">${cr.ex.steps.map(s=>`<li>${s}</li>`).join('')}</ol>`;
  fb.hidden=false;
  $('#crCheck').hidden=true;$('#crSkip').hidden=true;$('#crNext').hidden=false;
  if(matchMedia('(pointer:fine)').matches)$('#crNext').focus();
}
function crNext(){if(!cr||cr.over)return;$('#crFb').hidden=true;crQuestion();crResume()}
function crEnd(stopped){
  if(!cr||cr.over)return;
  crStopTimer();cr.running=false;cr.over=true;crHud();
  const k=crKey(), prev=S.chrono[k];
  const rec=!stopped&&cr.pts>0&&(prev==null||cr.pts>prev);
  if(rec){S.chrono[k]=cr.pts;save()}
  const acc=cr.fN?Math.round(100*cr.fOk/cr.fN):0;
  $('#crPlay').hidden=true;const end=$('#crEnd');end.hidden=false;
  end.innerHTML=`<div class="q">${stopped?'Défi arrêté.':'Temps écoulé !'}</div>
    <div class="stats">
      <div class="stat"><b>${cr.pts}</b><span>points</span></div>
      <div class="stat"><b>${cr.perfect}/${cr.n}</b><span>adresses parfaites</span></div>
      <div class="stat"><b>${acc} %</b><span>cases justes</span></div>
      <div class="stat"><b>${cr.bestStreak}</b><span>meilleure série</span></div>
    </div>
    <div>${rec?`<span class="record">Nouveau record en ${LVL[srLvl]}, ${CR_DUR.find(d=>d[0]===crDur)[1]} !</span>${prev!=null?` <span class="empty">(ancien : ${prev} pts)</span>`:''}`:stopped?'<span class="empty">Un défi arrêté avant la fin ne compte pas pour le record.</span>':`<span class="empty">Record : ${prev??0} pts</span>`}</div>
    ${cr.missed.length?`<details${cr.missed.length<=3?' open':''}><summary>À revoir (${cr.missed.length})</summary><ul class="missed">${cr.missed.map(m=>`<li><code>${esc(m.q)}</code><br>réseau <code>${m.net}</code> · broadcast <code>${m.bc}</code> · hôtes <code>${m.first}</code> à <code>${m.last}</code> · <code>${m.hosts}</code> hôtes</li>`).join('')}</ul></details>`:cr.n?'<div class="empty">Aucune erreur. Essaie le niveau au-dessus.</div>':''}
    <div class="actions"><button class="btn primary" id="crAgain">Rejouer</button><button class="btn" id="crBack">Changer de durée</button></div>`;
  $('#crBest').textContent=`Record : ${S.chrono[k]??0} pts`;
  $('#crAgain').onclick=crStart;$('#crBack').onclick=crReset;
}
$('#crGo').onclick=crStart;
$('#crCheck').onclick=()=>crCheck(false);
$('#crSkip').onclick=()=>crCheck(true);
$('#crNext').onclick=crNext;
$('#crStop').onclick=()=>crEnd(true);

function srApply(){
  const c=srMode==='chrono';
  $('#srCard').hidden=c;$('#crCard').hidden=!c;
  if(c)crReset();else{crStopTimer();cr=null;srNew()}
}
chips('srMode',srMode,v=>{srMode=S.pref.srMode=v;save();srApply()});
chips('srLvl',srLvl,v=>{srLvl=S.pref.srLvl=v;save();srApply()});
srNew();srApply();

