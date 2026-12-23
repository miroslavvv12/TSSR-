/* ---------- Dérouler (niveau 0) : les commandes défilent une par une, on les recopie ---------- */
let cmdMode=['drill','niv'].includes(S.pref.cmdMode)?S.pref.cmdMode:'mem', dr=null, drN=+S.pref.drN||25, drCat=S.pref.drCat||'cisco';
const drNorm=t=>String(t).trim().replace(/\s+/g,' ').toLowerCase();
function drStart(){const L=CMDS.filter(c=>c[0]===drCat);dr={list:L.slice(0,Math.min(drN,L.length)),i:0,err:0,t0:Date.now()};drRender()}
function drRender(){const B=$('#drBody');
  if(!dr){const tot=CMDS.filter(c=>c[0]===drCat).length;B.innerHTML=`<div><h2>Dérouler les commandes</h2><p class="empty">Niveau 0 : la commande est écrite, avec ce qu'elle fait. Tu la recopies, puis la suivante arrive. Recommence la série autant de fois que tu veux, jusqu'à la connaître par cœur.</p></div>
    <div class="chips" id="drCat">${Object.entries(CATS).map(([k,v])=>`<button class="chip" data-v="${k}">${v.n}</button>`).join('')}</div>
    <div class="chips" id="drN">${[10,25,50].filter(n=>n<tot).map(n=>`<button class="chip" data-v="${n}">${n} commandes</button>`).join('')}<button class="chip" data-v="999">Toutes (${tot})</button></div>
    <div><button class="btn primary" id="drGo">Commencer</button></div>${S.drBest&&S.drBest[drCat]?`<p class="empty" style="margin:0">Meilleure série : ${S.drBest[drCat]}</p>`:''}`;
    chips('drCat',drCat,v=>{drCat=S.pref.drCat=v;save();drRender()});chips('drN',drN>=CMDS.filter(c=>c[0]===drCat).length?'999':String(drN),v=>{drN=+v;S.pref.drN=drN;save()});$('#drGo').onclick=drStart;return}
  const n=dr.list.length;
  if(dr.i>=n){const sec=Math.round((Date.now()-dr.t0)/1000),txt=`${n} commandes en ${Math.floor(sec/60)} min ${sec%60} s, ${dr.err} erreur${dr.err>1?'s':''}`;S.drBest=S.drBest||{};S.drBest[drCat]=txt;save();tally('cmd',dr.err===0);
    B.innerHTML=`<div class="eyebrow">Série terminée</div><div class="drend">${n}/${n}</div><p style="margin:0">${txt}.</p><div class="actions"><button class="btn primary" id="drAgain">Recommencer la série</button><button class="btn" id="drBack">Changer de série</button></div>`;
    $('#drAgain').onclick=drStart;$('#drBack').onclick=()=>{dr=null;drRender()};$('#drAgain').focus();return}
  const c=dr.list[dr.i];
  B.innerHTML=`<div class="drtop"><span class="eyebrow">Commande ${dr.i+1} sur ${n}${c[5]?' · hors cours':''}</span><span class="empty">${dr.err} erreur${dr.err>1?'s':''}</span></div>
    <span class="track"><i style="width:${Math.round(100*dr.i/n)}%"></i></span>
    <div><div class="drps">${esc(c[4]||CATS[c[0]].ps)}</div><div class="drcmd">${esc(c[2][0])}</div></div>
    <div class="drwhat">${esc(c[1])}<br><span class="empty">${esc(c[3])}</span></div>
    <input class="drin" id="drIn" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="send" aria-label="Recopie la commande" placeholder="Recopie ici">
    <div class="drmsg" id="drMsg"></div>
    <div class="actions" style="margin:0"><button class="btn primary" id="drOk">Valider</button><button class="btn" id="drSkip">Passer</button><button class="btn" id="drStop">Arrêter</button></div>`;
  const inp=$('#drIn'),ok=()=>{const v=drNorm(inp.value),t=drNorm(c[2][0]);if(!v)return;
    if(v===t){dr.i++;drRender();return}
    dr.err++;let k=0;while(k<v.length&&v[k]===t[k])k++;inp.classList.add('ko');
    $('#drMsg').innerHTML=`Pas tout à fait : c'est juste jusqu'à « ${esc(t.slice(0,k))} », la suite attendue est <u>${esc(t.slice(k,k+12)||'(rien de plus)')}</u>. Recommence.`;$('.drill .drtop .empty').textContent=`${dr.err} erreur${dr.err>1?'s':''}`;inp.select()};
  inp.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();ok()}};inp.oninput=()=>inp.classList.remove('ko');
  $('#drOk').onclick=ok;$('#drSkip').onclick=()=>{dr.i++;drRender()};$('#drStop').onclick=()=>{dr=null;drRender()};
  if(matchMedia('(pointer:fine)').matches||dr.i>0)inp.focus()}

const CN_DESC={1:'Les indispensables : changer de mode, afficher, sauvegarder.',2:'Configurer et sécuriser : adresse, mots de passe, lignes, vérifications.',3:'Switch, VLAN, trunk, routage statique, RIP, relais DHCP.',4:'Mises en situation courtes : 4 à 6 commandes à enchaîner.',5:'Mises en situation complètes : 7 à 17 commandes, comme en lab.'};
const cnShape=a=>{const t=norm(a,'cisco').split(' ');const k=[];for(const w of t){if(!/^[a-z-]+$/.test(w))break;k.push(w)}return k.join(' ')};
const CN_COURS=new Set(['exit','end','interface',...CMDS.filter(c=>c[0]==='cisco'&&!c[5]).flatMap(c=>c[2].map(cnShape))]);
const cnHC=a=>!CN_COURS.has(cnShape(a));
S.cn=S.cn||{};S.cnBest=S.cnBest||{};
let cnLvl=+S.pref.cnLvl||1,cnCur=null,cnDone=false,cnRecent=[],cnHint=0,cnSc=null;
const cnKey=x=>x[0]+':'+x[2][0],cnItems=l=>CN1.filter(x=>x[0]===l),cnScen=l=>CN_SC.filter(x=>x.n===l),cnOk=x=>(S.cn[cnKey(x)]||0)>=2;
function cnProg(l){if(l<=3){const L=cnItems(l);return[L.filter(cnOk).length,L.length]}const L=cnScen(l);return[L.filter(x=>S.cnBest[x.id]===x.st.length).length,L.length]}
function cnHead(){return `<h2>Un objectif, tu tapes la commande</h2>
  <div class="cnlv" id="cnLv">${[1,2,3,4,5].map(l=>{const [a,b]=cnProg(l);return `<button class="chip" data-v="${l}">Niveau ${l} · ${a}/${b}</button>`}).join('')}</div>
  <p class="empty" style="margin:0">${CN_DESC[cnLvl]}${cnLvl<=3?' Une commande est « maîtrisée » quand tu la réussis 2 fois de suite, sans indice.':' Une situation est réussie quand toutes les commandes sont justes du premier coup.'}</p>`}
function cnBind(){chips('cnLv',String(cnLvl),v=>{cnLvl=+v;S.pref.cnLvl=cnLvl;save();cnCur=null;cnSc=null;cnRender()})}
function cnHintTxt(a){const w=a.split(' ');return cnHint===1?`Elle commence par « ${w[0]} » (${w.length} mot${w.length>1?'s':''}).`:`Début : « ${w.slice(0,Math.ceil(w.length/2)).join(' ')} … »`}
function cnRender(){const B=$('#cnBody');
  if(cnLvl<=3){
    if(!cnCur){const L=cnItems(cnLvl);let c=L.filter(x=>!cnOk(x)&&!cnRecent.includes(cnKey(x)));const allOk=L.every(cnOk);
      if(!c.length)c=L.filter(x=>!cnRecent.includes(cnKey(x)));if(!c.length)c=L;cnCur=allOk?pick(c):c[0];cnDone=false;cnHint=0}
    const x=cnCur,hc=cnHC(x[2][0]),[a,b]=cnProg(cnLvl);
    B.innerHTML=cnHead()+`<div class="bar"><span class="eyebrow">Niveau ${cnLvl} · ${a}/${b} maîtrisées${hc?' · hors cours':''}</span></div>
     <div class="q">${typo(esc(x[1]))}</div>
     <div class="console" id="cnCon"><span class="ps">${esc(x[4])}</span><input type="text" id="cnIn" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="send" aria-label="Ta commande"></div>
     <div class="hint-box" id="cnHB" ${cnHint?'':'hidden'}>${cnHint?esc(cnHintTxt(x[2][0])):''}</div>
     <div class="fb" id="cnFb" hidden></div>
     <div class="actions"><button class="btn primary" id="cnOkB">Vérifier</button><button class="btn" id="cnHi">Indice</button><button class="btn" id="cnGive">Je ne sais pas</button><button class="btn next" id="cnNx" hidden>Suivante →</button></div>`;
    cnBind();const inp=$('#cnIn');
    const show=(ok,given)=>{if(cnDone)return;cnDone=true;const k=cnKey(x);S.cn[k]=ok&&!cnHint?(S.cn[k]||0)+1:0;tally('cmd',ok);save();
      cnRecent.push(k);cnRecent=cnRecent.slice(-2);$('#cnCon').className='console '+(ok?'ok':'ko');const fb=$('#cnFb');fb.hidden=false;fb.className='fb '+(ok?'ok':'ko');
      fb.innerHTML=`<span class="verdict ${ok?'ok':'ko'}">${ok?cheer(true):given?'Réponse :':'Pas tout à fait.'}</span><div>Réponse : <code>${esc(x[2][0])}</code>${x[2].length>1?` <span class="empty">(aussi : ${x[2].slice(1).map(esc).join(', ')})</span>`:''}</div><div>${esc(x[3])}</div>${hc?'<div class="empty">Hors cours : syntaxe Cisco IOS standard, à comparer avec ton cours.</div>':''}`;
      $('#cnNx').hidden=false;$('#cnOkB').hidden=true;$('#cnGive').hidden=true;$('#cnHi').hidden=true;$('#cnNx').focus()};
    $('#cnOkB').onclick=()=>{const v=inp.value;if(!v.trim())return inp.focus();show(x[2].some(a=>matches(v,a,'cisco')),false)};
    $('#cnGive').onclick=()=>show(false,true);
    $('#cnHi').onclick=()=>{cnHint=Math.min(2,cnHint+1);const h=$('#cnHB');h.hidden=false;h.textContent=cnHintTxt(x[2][0]);inp.focus()};
    $('#cnNx').onclick=()=>{cnCur=null;cnRender()};
    inp.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();cnDone?$('#cnNx').click():$('#cnOkB').click()}};
    if(matchMedia('(pointer:fine)').matches)inp.focus();return}
  // niveaux 4 et 5 : mises en situation
  if(!cnSc){B.innerHTML=cnHead()+`<div class="sclist">${cnScen(cnLvl).map(x=>{const bst=S.cnBest[x.id];return `<button class="sc" data-id="${x.id}"><span class="tag">${x.st.length} commandes</span><b>${typo(esc(x.t))}</b><small>${bst==null?'Pas encore fait':bst===x.st.length?'✓ Réussie sans faute':`Meilleur : ${bst}/${x.st.length} du premier coup`}</small></button>`}).join('')}</div>`;
    cnBind();$$('#cnBody .sc').forEach(b=>b.onclick=()=>{const x=CN_SC.find(y=>y.id===b.dataset.id);cnSc={x,i:0,good:0,fail:false,log:[],hint:0};cnRender()});return}
  const Z=cnSc,x=Z.x;
  if(Z.i>=x.st.length){const bst=S.cnBest[x.id];if(!Z.saved){Z.saved=1;S.cnBest[x.id]=Math.max(bst||0,Z.good);save()}
    B.innerHTML=cnHead()+`<span class="eyebrow">Situation terminée</span><div class="cheer" aria-hidden="true">${svgI(Z.good===x.st.length?'cup':Z.good>=x.st.length/2?'thumb':'redo')}</div><div class="drend" style="font:700 36px/1.1 var(--f-ui)">${Z.good}/${x.st.length}</div><p style="margin:0">commandes justes du premier coup.</p>
     <div class="cnlog">${Z.log.join('\n')}</div><div class="actions"><button class="btn primary" id="cnAgain">Recommencer</button><button class="btn" id="cnList">Autres situations</button></div>`;
    cnBind();$('#cnAgain').onclick=()=>{cnSc={x,i:0,good:0,fail:false,log:[],hint:0};cnRender()};$('#cnList').onclick=()=>{cnSc=null;cnRender()};return}
  const s0=x.st[Z.i],hc=cnHC(s0[2][0]);
  B.innerHTML=cnHead()+`<div><button class="btn mini" id="cnList">${svgI('left')}Toutes les situations</button></div><span class="eyebrow">${esc(x.t)} · commande ${Z.i+1}/${x.st.length}${hc?' · hors cours':''}</span>
   <p class="empty" style="margin:0">${typo(esc(x.ctx))}</p>${Z.log.length?`<div class="cnlog" id="cnLog">${Z.log.join('\n')}</div>`:''}
   <div class="q">${typo(esc(s0[0]))}</div>
   <div class="console" id="cnCon"><span class="ps">${esc(s0[1])}</span><input type="text" id="cnIn" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="send" aria-label="Ta commande"></div>
   <div class="hint-box" id="cnHB" hidden></div><div class="fb" id="cnFb" hidden></div>
   <div class="actions"><button class="btn primary" id="cnOkB">Valider</button><button class="btn" id="cnHi">Indice</button><button class="btn" id="cnGive">Je ne sais pas</button></div>`;
  cnBind();$('#cnList').onclick=()=>{cnSc=null;cnRender()};const lg=$('#cnLog');if(lg)lg.scrollTop=lg.scrollHeight;
  const inp=$('#cnIn'),miss=given=>{if(!Z.fail){Z.fail=true;tally('cmd',false)}const fb=$('#cnFb');fb.hidden=false;fb.className='fb ko';$('#cnCon').className='console ko';
    fb.innerHTML=`<span class="verdict ko">${given?'Voici la commande :':'Pas tout à fait.'}</span><div><code>${esc(s0[2][0])}</code></div>${s0[3]?`<div>${esc(s0[3])}</div>`:''}<div class="empty">Recopie-la pour continuer.</div>`;inp.select()};
  $('#cnOkB').onclick=()=>{const v=inp.value;if(!v.trim())return inp.focus();
    if(s0[2].some(a=>matches(v,a,'cisco'))){if(!Z.fail){Z.good++;tally('cmd',true)}Z.log.push(`<span class="ps">${esc(s0[1])}</span>${Z.fail?'<span class="bad"></span>':''}${esc(v.trim())}${Z.fail?'  ✗':'  ✓'}`);Z.i++;Z.fail=false;Z.hint=0;cnRender()}
    else miss(false)};
  $('#cnGive').onclick=()=>miss(true);
  $('#cnHi').onclick=()=>{Z.hint=Math.min(2,Z.hint+1);cnHint=Z.hint;const h=$('#cnHB');h.hidden=false;h.textContent=cnHintTxt(s0[2][0]);inp.focus()};
  inp.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();$('#cnOkB').click()}};
  if(matchMedia('(pointer:fine)').matches||Z.i>0)inp.focus()}
function cmdModeApply(){$('#drCard').hidden=cmdMode!=='drill';$('#cnCard').hidden=cmdMode!=='niv';$('#cmdMem').hidden=cmdMode!=='mem';if(cmdMode==='drill')drRender();if(cmdMode==='niv')cnRender()}
chips('cmdMode',cmdMode,v=>{cmdMode=S.pref.cmdMode=v;save();cmdModeApply()});
let cmdCat=S.pref.cmdCat||'all', cmdCur=-1, cmdDone=false;
$('#cmdCat').innerHTML=[['all','Tout'],...Object.entries(CATS).map(([k,v])=>[k,v.n])].map(([k,n])=>`<button class="chip" data-v="${k}">${n}</button>`).join('');
chips('cmdCat',cmdCat,v=>{cmdCat=S.pref.cmdCat=v;save();cmdNew()});
function cmdNew(){
  if(serDone('cmd')){serEnd('cmd','#cmdCard','#cmdEnd',i=>CMDS[i]&&[CMDS[i][1],CMDS[i][2][0]],cmdNew);return}
  const pool=CMDS.map((c,i)=>i).filter(i=>(cmdCat==='all'||CMDS[i][0]===cmdCat)&&(i!==cmdCur||false));
  const w=pool.map(i=>1+3*(S.miss[i]||0));let r=Math.random()*w.reduce((a,b)=>a+b,0),k=0;while(r>=w[k]){r-=w[k];k++}
  cmdCur=pool[Math.min(k,pool.length-1)];const rv=serPop('cmd',i=>CMDS[i]?i:null);if(rv!=null)cmdCur=rv;cmdDone=false;serBar('cmd','#cmdSer',true);
  const [cat,q,,,ps,hc]=CMDS[cmdCur];
  $('#cmdEyebrow').textContent=CATS[cat].n+(hc?' · hors cours':'')+((S.miss[cmdCur]||0)>0?' · à retravailler':'');
  $('#cmdQ').textContent=q;$('#cmdPs').textContent=ps||CATS[cat].ps;
  const inp=$('#cmdIn');inp.value='';$('#cmdConsole').className='console';$('#cmdFb').hidden=true;
  if(matchMedia('(pointer:fine)').matches&&inp.offsetParent)inp.focus();
}
function cmdShow(ok,given){
  const [cat,,ans,why,,hc]=CMDS[cmdCur];
  if(!cmdDone){cmdDone=true;tally('cmd',ok);serRec('cmd',ok,cmdCur);S.miss[cmdCur]=ok?Math.max(0,(S.miss[cmdCur]||0)-1):(S.miss[cmdCur]||0)+1;save()}
  $('#cmdConsole').className='console '+(ok?'ok':'ko');
  const fb=$('#cmdFb');fb.className='fb '+(ok?'ok':'ko');fb.hidden=false;
  fb.innerHTML=`<span class="verdict ${ok?'ok':'ko'}">${ok?cheer(true):given?'Réponse :':'Pas tout à fait.'}</span>
    <div>Réponse attendue : <code>${esc(ans[0])}</code>${ans.length>1?`<br><span class="empty">Aussi accepté : ${ans.slice(1).map(a=>`<code>${esc(a)}</code>`).join(' ')}</span>`:''}</div>
    ${why?`<div>${esc(why)}</div>`:''}
    ${cat==='cisco'?`<div>Où la taper : ${esc(modeOf(CMDS[cmdCur][4]||CATS.cisco.ps))}. Exemple : <code>${esc((CMDS[cmdCur][4]||CATS.cisco.ps)+' '+ans[0])}</code></div>`:''}
    ${hc?`<div class="empty">Hors cours : cette commande n'est pas encore dans tes cours. ${hc===2?'Syntaxe Cisco IOS standard, à comparer avec ton cours quand tu l\'auras.':'Sa syntaxe a été vérifiée sur la documentation Microsoft (learn.microsoft.com).'}</div>`:''}`;
}
// Nom du mode Cisco d'après l'invite
function modeOf(ps){const m=ps.match(/\(([^)]*)\)/),k=m?m[1]:'';return 'invite '+ps+' = '+(ps.endsWith('>')?'mode utilisateur':!m?'mode privilégié':k==='config'?'mode de configuration globale':k==='config-if'?'mode de configuration d\'une interface':k==='config-subif'?'mode de configuration d\'une sous-interface':k==='config-line'?'mode de configuration d\'une ligne':k==='config-router'?'mode de configuration du protocole de routage':k==='config-vlan'?'mode de configuration d\'un VLAN':k==='dhcp-config'?'mode de configuration d\'un pool DHCP':k==='config-if-range'?'mode de configuration de plusieurs ports':'mode '+k)}
function cmdCheck(){const v=$('#cmdIn').value;if(!v.trim())return;const [cat,,ans]=CMDS[cmdCur];cmdShow(ans.some(a=>matches(v,a,cat)),false)}
$('#cmdCheck').onclick=cmdCheck;$('#cmdGive').onclick=()=>cmdShow(false,true);$('#cmdNext').onclick=cmdNew;
$('#cmdIn').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();cmdDone&&$('#cmdFb').hidden===false?cmdNew():cmdCheck()}};
cmdNew();cmdModeApply();

