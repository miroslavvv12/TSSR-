/* ---------- Mes compétences : les savoir-faire du titre, leur niveau, les preuves, et quoi faire pour monter ---------- */
const CPNOM={eff:'droit effectif',share:'partage et NTFS',move:'copier ou déplacer',build:'construire des droits',mdm:'cas du poste partagé',disk:'disques',sr:'Calculs de sous-réseaux',ports:'Questions sur les ports',ordre:'Couches OSI',reseau:'Pannes et trajets'};
/* Les demandes de l'examen complet (sujets/2-demandes.js) */
const SUJNOM={reseau:'créer un réseau',filtre:'filtrer un réseau',ssh:'administrer un switch',arrivee:'préparer une arrivée',partage:'ouvrir un dossier partagé',adresses:'adresses et noms',site:'publier un site',equipe:'dossier d\'équipe',cron:'sauvegarde planifiée',panne:'répondre à un appel',postes:'mettre des postes en service',depanne:'dépanner une personne',annonce:'prévenir le personnel',depart:'traiter un départ',inventaire:'inventaire du parc',restaure:'restaurer un fichier',script:'relire un script',maj:'mises à jour',surveille:'surveiller un service',journal:'maîtriser un journal',securite:'fermer un accès attaqué',admins:'comptes d\'administration'};
/* Nom d'une activité, sans charger les modules */
function actNom(g,id){const G=REF.genres[g][1],de=(L,t)=>{const x=L.find(y=>y.id===id);return x?x[t]:id},[a,b]=id.split(':'),v=REF.retires[g+':'+id];if(v)return`${G} : ${v[0]} (retiré)`;
  return g==='cisco'||g==='linux'?`${G} : ${de(LABT[g],'titre')}`:g==='net'?`${G} : ${de(LABT.net,'t')}`:g==='ws'||g==='pme'?`${G} : ${de(LABT[g],'t')}`:g==='dep'?`${G} : ${de(DEP,'t')}`:g==='cas'?`${G} : ${de(TssrCas,'t')}`
    :g==='vm'?`${G} : ${de(VMLABS,'titre')}`:g==='parc'?`${G} : ${parcGet(id).x.t}`:g==='exb'?`${G} ${a.slice(1)}, ${b==='pt'?'partie réseau':'ticket '+b.slice(1)}`
    :g==='sujet'?`${G} : ${SUJNOM[id]}`:g==='atelier'?`${G} : ${id[0]==='s'?'séance':'lab'} ${id.slice(1)}`:g==='fenetres'?`${G} : mission ${id[0]==='s'?id.toUpperCase():id.slice(1)}`:g==='soirs'?`${G} ${id}`:g==='jeux'?CPNOM[id]:g==='droits'?`${G} : ${CPNOM[id]}`:G}
function actOuvre(g,id){const va=(t,m,f)=>{navBtn(t).click();if(f)Mod.quand(m,()=>setTimeout(f,0))};
  if(g==='parc')return parcOpen(id);
  if(g==='fenetres')return va('drt','droits',()=>WINSIM_OPEN(id));if(g==='droits')return va('drt');if(g==='nat')return va('natg');if(g==='pme')return va('pme');if(g==='exb')return va('exb');if(g==='sujet')return va('sujets');if(g==='cmd')return planGo('cn');
  if(g==='atelier')return va('atelier','atelier',()=>ECF_OPEN(id));if(g==='soirs'){S.so.cur=+id;save();return va('soirs')}if(g==='jeux')return va(id);
  pracInfo(null,g+':'+id).go()}
/* Seulement les pratiques qui peuvent faire monter d'un niveau, ou vérifier un niveau ancien. Ordre : ce qui peut prouver le plus, puis ce qui n'a jamais été réussi, puis l'ordre du référentiel */
function savSuite(m){const fait=a=>m.P.some(p=>p.g===a.g&&p.id===a.id),vrt=a=>serieN(a.g,a.id)||((LABT[a.g]||[]).find(l=>l.id===a.id)||{}).v,exs={},
    T=savPrat(m.s).filter(a=>!actJamais(a)&&(m.niv<2||m.niv<3&&m.age||portee(a)>3)&&!(m.niv>2&&!m.age&&fait(a)&&!vrt(a))
      /* Un sujet d'examen blanc n'est proposé qu'une fois, pas ticket par ticket */
      &&!(a.g==='exb'&&(a.id.endsWith(':pt')||exs[a.id.slice(0,2)]||!(exs[a.id.slice(0,2)]=1)))),
    /* Proposer une panne sous le nom de sa cause la gâcherait : seulement s'il ne reste rien d'autre à faire */
    C=m.s.id==='diag'?T:T.filter(a=>!actPanne(a)),L=C.some(a=>!fait(a))?C:T;
  return L.map((a,i)=>[portee(a)>3?0:1,fait(a)?1:0,i,a]).sort((x,y)=>x[0]-y[0]||x[1]-y[1]||x[2]-y[2]).map(x=>x[3])}
const cpJour=d=>new Date(d*864e5).toLocaleDateString('fr-FR',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});
/* Une phrase : ce qui manque pour le niveau suivant */
function savManque(m){const {s,st,niv}=m,haut=savHaut(s),prat=savSuite(m).length;
  if(m.age)return`Ta dernière preuve de ce niveau a ${m.age} jours. Refais une pratique${niv>2?' sans aide':''} pour vérifier que tu sais toujours le faire.`;
  if(niv===4)return'Prouvé deux fois, sur des cas différents, à plusieurs jours d\'écart.';
  if(niv>=haut)return`L'appli ne sait pas encore prouver plus que « ${MNIV[haut]} » ici : il lui manque ${haut<2?'un exercice pratique':haut<3?'un exercice où tu fais tout toi-même et que l\'appli peut vérifier':'un deuxième cas à résoudre'}.`;
  if(niv===3){const A=m.P.filter(p=>mPreuve(p)>2&&p.d!=null&&plafond(p.g,p.id)>3),d=A.length?Math.min(...A.map(p=>p.d))+MJOURS:null;
    return`Pour « Confirmé » : réussis un autre cas sans aide${d==null?'':d>today()?`, à partir du ${cpJour(d)}`:', dès maintenant'}. Un autre exercice ou une variante conviennent.`}
  if(niv===2)return'Pour « Autonome » : réussis une de ces pratiques sans ouvrir aucun indice.';
  if(prat)return niv?'Pour « Guidé » : réussis une pratique, même avec un indice.':st.n>=MQMIN?'Commence par les questions, ou va droit à la pratique.':'Commence par la pratique : même avec un indice, elle compte.';
  const n=Math.min(MQN,st.n);return`Pour « Notions » : ${n} questions faites, avec ${MQP} % de réponses justes.`}
let cpOuv=null;
function cpBadge(m){return m.s.hc?'<span class="cp-hc">hors cours</span>':''}
function cpDetail(m,par){const {s,st,P}=m,L=savSuite(m),AIDE_N=['sans aide','avec une méthode','avec la commande'],lien=(a,c)=>`<button class="btn${c||''}" data-act="${a.g}|${esc(a.id)}">${typo(esc(actNom(a.g,a.id)))}</button>`;
  const pre=s.pre.map(k=>par[k]),pr=P.slice().sort((a,b)=>(b.d||0)-(a.d||0));
  return`<p class="cp-suite">${typo(esc(savManque(m)))}</p>
   ${L.length||st.n?`<div class="cp-bt">${L.slice(0,3).map((a,i)=>lien(a,i?'':' primary')).join('')}${st.n?`<button class="btn" data-qs="${s.id}">${st.n} question${st.n>1?'s':''}</button>`:''}</div>`:''}
   <dl class="cp-dl"><dt>À savoir avant</dt><dd>${pre.length?`<ul class="cp-pre">${pre.map(x=>`<li><button class="link" data-sv="${x.s.id}">${typo(esc(x.s.n))}</button>${mJauge(x.niv)}</li>`).join('')}</ul>`:'Rien : tu peux commencer ici.'}</dd>
   <dt>Preuves</dt><dd>${pr.length?`<ul class="cp-pr">${pr.slice(0,8).map(p=>`<li><b>${typo(esc(actNom(p.g,p.id)))}</b>${p.v?', variante':''} <span>${p.d?cpJour(+p.d):'date non notée'}${plafond(p.g,p.id)>1?`, ${p.h==null?'aide non notée':p.h===0&&p.m&&!serieN(p.g,p.id)?'une aide ouverte le même jour':AIDE_N[p.h]}`:''}. Prouve « ${MNIV[mPreuve(p)]} ».</span></li>`).join('')}</ul>${pr.length>8?`<p>Et ${pr.length-8} autres.</p>`:''}`:'Aucune pratique ni leçon réussie pour l\'instant.'}</dd>
   <dt>Questions</dt><dd>${st.n?st.v?`${st.p} % de réponses justes, ${plur(st.v,'question')} faite${st.v>1?'s':''} sur ${st.n}.`:`Aucune faite sur ${st.n}.`:'L\'appli n\'en a pas encore sur ce point.'}</dd>
   <dt>Mon carnet</dt><dd><ul>${S.nt.filter(e=>NTG[e.k]&&e.sv.includes(s.id)).map(e=>`<li><button class="link" data-nt="${esc(e.id)}">${ntTitre(e)}</button></li>`).join('')}<li><button class="link" data-nt="+">Écrire une fiche</button></li></ul></dd></dl>`}
function compRender(){const B=$('#cpBody');if(!B)return;const L=savoirs(),par={};L.forEach(m=>par[m.s.id]=m);const M=maitrise(L),c=M[+S.pref.cp]||M[3],tot=[0,0,0,0,0];L.forEach(m=>tot[m.niv]++);const vf=L.filter(m=>m.age).length;
  B.innerHTML=`<p class="cp-tot"><b>${L.length} savoir-faire</b>${[4,3,2,1,0].map(n=>`<span>${mJauge(n)}<b>${tot[n]}</b></span>`).join('')}${vf?`<span>${mVerif({age:1})}<b>${vf}</b></span>`:''}</p>
  ${bloqListe()}<div class="cp-g"><nav class="card cp-nav" aria-label="Les 10 compétences du titre">${TITRE.blocs.map((b,i)=>`<h3>Bloc ${i+1} : ${esc(b.court.toLowerCase())}</h3>${M.filter(m=>m.b===i).map(m=>`<button data-cp="${m.i}"${m===c?' aria-current="true"':''} title="${esc(mRepTxt(m))}"><span class="t">${esc(m.n)}</span>${mRep(m)}</button>`).join('')}`).join('')}</nav>
   <div class="card cp-l"><header><h3>${typo(esc(c.long))}</h3><p>${c.aut} savoir-faire sur ${c.M.length} en autonomie. ${esc(mRepTxt(c).replace(/^./,x=>x.toUpperCase()))}.</p></header>
    ${c.M.map(m=>`<details class="cp-s" data-s="${m.s.id}"${m.s.id===cpOuv?' open':''}><summary><span class="n">${typo(esc(m.s.n))}${cpBadge(m)}</span>${mVerif(m)}${mJauge(m.niv)}</summary><div class="cp-d"></div></details>`).join('')}</div></div>
  <details class="card cp-reg"><summary>Comment le niveau est calculé</summary>
   <dl><dt>Notions</dt><dd>${MQN} questions ou plus avec ${MQP} % de réponses justes, ou le test de la leçon réussi.</dd><dt>Guidé</dt><dd>Une pratique réussie avec un indice, ou sans que l'aide soit notée.</dd><dt>Autonome</dt><dd>Une pratique où tu fais tout toi-même, réussie sans ouvrir d'aide. Si tu as ouvert une aide du même exercice dans la journée, refais-le un autre jour.</dd><dt>Confirmé</dt><dd>Deux cas différents réussis sans aide, à ${MJOURS} jours d'écart au moins.</dd><dt>À vérifier</dt><dd>La dernière preuve de ce niveau a plus de ${MVIEUX[3]} jours (${MVIEUX[4]} pour « Confirmé »). Le niveau reste : une réussite suffit à le vérifier.</dd></dl>
   <p>Un QCM ne prouve jamais plus que « Notions ». Un dépannage à choix, une mise en situation ou un lab où les commandes sont données ne prouvent jamais plus que « Guidé ».</p>
   <p>Les 10 compétences sont celles du titre (RNCP 42463). Leur découpage en savoir-faire est celui de l'appli, pas un document officiel. « Hors cours » : aucune question ne vient de tes cours.</p>
   <p>Exercices tirés au hasard (sous-réseaux, ports, OSI, droits) : il faut une série juste d'affilée, ${serieN('jeux','sr')} calculs ou ${serieN('jeux','ports')} ports par exemple. Le niveau « Facile » des sous-réseaux s'arrête à « Guidé ».</p>
   <p>Atelier : une étape cochée à la main, sans vérification, compte comme « Guidé ». Examen blanc ECF : l'appli vérifie seulement la qualification, la priorité et l'escalade des tickets, pas ce que tu fais sur ta VM.</p></details>`;
  const remplit=d=>{const e=d.querySelector('.cp-d');if(!e.firstChild){e.innerHTML=cpDetail(par[d.dataset.s],par);
    e.querySelectorAll('[data-act]').forEach(b=>b.onclick=()=>actOuvre(...b.dataset.act.split('|')));e.querySelectorAll('[data-nt]').forEach(b=>b.onclick=()=>b.dataset.nt==='+'?CARNET.neuf({sv:[d.dataset.s]}):ntOuvre(b.dataset.nt));e.querySelectorAll('[data-qs]').forEach(b=>b.onclick=()=>goQuiz('sv:'+b.dataset.qs,'qcm'));
    e.querySelectorAll('[data-sv]').forEach(b=>b.onclick=()=>compVoir(b.dataset.sv))}};
  B.querySelectorAll('.cp-s').forEach(d=>{if(d.open)remplit(d);d.ontoggle=()=>{if(d.open){remplit(d);cpOuv=d.dataset.s;B.querySelectorAll('.cp-s[open]').forEach(x=>{if(x!==d)x.open=false})}else if(cpOuv===d.dataset.s)cpOuv=null}});
  B.querySelectorAll('.cp-nav button').forEach(b=>b.onclick=()=>{S.pref.cp=+b.dataset.cp;cpOuv=null;save();compRender();const n=$(`#cpBody .cp-nav [data-cp="${b.dataset.cp}"]`);if(n)n.focus()})}
/* Ouvre la page sur une compétence du titre, ou sur un savoir-faire */
function compOuvre(i){S.pref.cp=i;cpOuv=null;save();navBtn('comp').click()}
window.SAVOIR_NOM=id=>SAVI[id].n;window.SAVOIR_HC=id=>SAVI[id].hc;window.SAVOIR_VOIR=id=>compVoir(id);
function compVoir(id){const s=SAVI[id];if(!s.c.includes(+S.pref.cp))S.pref.cp=s.c[0];cpOuv=id;save();if(S.pref.tab==='comp')compRender();else navBtn('comp').click();
  const d=$(`#cpBody .cp-s[data-s="${id}"]`);if(d){d.scrollIntoView({block:'nearest'});d.querySelector('summary').focus()}}
