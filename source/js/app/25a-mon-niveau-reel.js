/* ---------- Mon niveau réel ----------
   Trois groupes, calculés à partir des preuves de 24a-maitrise.js, jamais d'un temps passé ni d'un avis :
   seul : réussi sans aucune aide, et revérifié depuis peu ; aide : réussi avec une aide, ou seul mais il y a trop longtemps ; pas : aucune pratique réussie.
   Certains savoir-faire ne peuvent pas être prouvés « seul » par l'appli (savHaut sous 3) : elle le dit, et renvoie au vrai travail. */
const REG={seul:['Seul','check'],aide:['Avec de l\'aide','users'],pas:['Pas encore','clock']};
const reGr=m=>m.niv<2?'pas':m.niv>2&&!m.age?'seul':'aide';
const reMax=m=>savHaut(m.s);
/* La dernière réussite qui prouve ce niveau */
const rePr=m=>m.P.filter(p=>mPreuve(p)>=Math.min(m.niv,3)).sort((a,b)=>(b.d||0)-(a.d||0))[0];
/* La preuve, en une phrase. A : les blocages encore vrais */
function reDit(m,A){const p=rePr(m),haut=reMax(m),nom=p?`« ${actNom(p.g,p.id)} »`:'',le=p&&p.d?`, le ${cpJour(p.d)}`:'';
  if(m.niv>2)return m.age?`Réussi seul, mais plus vérifié depuis ${m.age} jours : ${nom}.`:`${m.niv>3?'Réussi seul sur deux cas différents. Le dernier : ':'Réussi seul : '}${nom}${le}.`;
  if(m.niv===2)return`${{1:'Réussi avec une méthode affichée',2:'Réussi avec la commande affichée'}[p.h]||(p.h===0?'Réussi, dans un exercice qui guide':'Réussi, aide non notée')} : ${nom}${le}.${haut<3?' L\'appli ne sait pas prouver mieux : à montrer en vrai.':m.age?` Rien depuis ${m.age} jours.`:''}`;
  if(m.niv===1)return haut<2?'Tu connais la théorie. L\'appli ne sait pas vérifier la pratique : à montrer en vrai.':'Tu connais la théorie, mais tu n\'as réussi aucune pratique.';
  if(A[m.s.id])return`Tu as bloqué dessus ${bloqQuand(A[m.s.id].b)}.`;
  return m.st.v?m.st.p<MQP?`${m.st.p} % de réponses justes aux questions : pas encore su.`:`Seulement ${plur(m.st.v,'question')} faite${m.st.v>1?'s':''}.`:'Jamais essayé.'}

/* ---------- Le stage : des tâches courantes, et les savoir-faire qu'elles demandent. Liste choisie pour l'appli. ---------- */
const REST=[['Prendre un appel et qualifier le ticket',['accueil','tickets']],['Trouver pourquoi un poste n\'a plus de réseau',['diag','ip','dns']],['Débloquer un compte, réinitialiser un mot de passe',['sessions','annuaire']],['Préparer un arrivant : compte, groupe, dossier',['annuaire','groupes','ntfs','partage']],
 ['Préparer un poste : Windows, disque, adresse',['poste','disque','ip']],['Brancher un poste sur le bon VLAN',['cablage','ios','vlan']],['Remplacer un switch et lui remettre sa configuration',['ios','vlan','trunk','sshcisco']],['Mettre en marche un service sur un serveur Linux',['lxfichiers','lxservices','lxreseau','lxssh']],
 ['Vérifier une sauvegarde et restaurer un fichier',['sauvegarde']],['Installer les mises à jour d\'un parc',['misesajour']],['Créer une machine virtuelle et revenir en arrière',['vm','pointscontrole']],['Relire un script avant de le lancer',['posh','scriptia']]];
/* Une tâche vaut son savoir-faire le plus faible. Celui que l'appli ne peut pas prouver ne la baisse pas s'il est au plus haut : il reste « à montrer en vrai ». */
function reTache([t,K],par){const R={seul:0,aide:1,pas:2},M=K.map(k=>par[k]),vrai=M.filter(m=>reMax(m)<3&&m.niv>=reMax(m)),L=M.filter(m=>!vrai.includes(m)),g=L.reduce((a,m)=>R[reGr(m)]>R[a]?reGr(m):a,'seul');
  return{t,g:L.length?g:'aide',vrai,manque:L.filter(m=>reGr(m)!=='seul').sort((a,b)=>R[reGr(b)]-R[reGr(a)])}}
/* L'entretien d'embauche : ce qu'on demande souvent pour un premier poste. Liste choisie pour l'appli. */
const RECV=['tickets','diag','annuaire','ntfs','ip','dns','dhcp','vlan','lxservices','vm','sauvegarde','posh'];
/* Les exemples les plus parlants d'abord : une panne ou une demande complète se raconte, un exercice de calcul non */
const REEX=['pme','sujet','ws','linux','cisco','net','vm','cas','fenetres','exb','atelier'];

function reCalc(){const L=savoirs(),par={},G={seul:[],aide:[],pas:[]};L.forEach(m=>{par[m.s.id]=m;G[reGr(m)].push(m)});return{L,par,G,A:bloqActifs()}}
/* La phrase franche du haut de page */
function rePhrase({L,G,par}){const n=G.seul.length,t=L.length,C=maitrise(L).filter(c=>!c.M.some(m=>reGr(m)==='seul')).length;
  if(!n&&!G.aide.length)return G.pas.some(m=>m.niv)?'Pour l\'instant, tu as de la théorie, mais aucune pratique réussie : rien ne prouve encore que tu sais faire.':'Rien n\'est encore prouvé. Cette page se remplira avec tes réussites, pas avec le temps passé.';
  if(!n)return'Tu as réussi des exercices, mais toujours avec une aide. Au travail, tu aurais besoin de quelqu\'un à côté de toi.';
  return`Tu sais faire seul ${n} savoir-faire sur ${t}. ${C===10?'Aucune des 10 compétences du titre n\'est couverte.':C>1?`${C} des 10 compétences du titre n'en ont encore aucun.`:C?'Une des 10 compétences du titre n\'en a encore aucun.':n<t/2?'Chaque compétence du titre en a au moins un, mais la moitié du chemin reste à faire.':'Chaque compétence du titre en a au moins un.'}`}
const reBut=(k,t,c)=>`<button class="btn mini${c||''}" data-act="${k.g}|${esc(k.id)}">${t}</button>`;

/* ---------- À quoi ça te sert : examen, stage, entretien ---------- */
function reExamen(R){const H=parcJson(PROG.nom('sujet')).h||[],C=maitrise(R.L),dp=S.dp.filter(e=>!e.sim&&(e.taches||'').trim()).length;
  return`<div class="re-3">${TITRE.blocs.map((b,i)=>{const X=C.filter(c=>c.b===i),M=R.L.filter(m=>m.s.c.some(c=>TCOMP[c].b===i)),n=g=>M.filter(m=>reGr(m)===g).length,zero=X.filter(c=>!c.M.some(m=>reGr(m)==='seul')),part=c=>c.M.filter(m=>reGr(m)==='seul').length/c.M.length,fai=X.slice().sort((a,b)=>part(a)-part(b))[0],h=H.find(x=>(x.bl||2)===i+1),note=h&&(h.g==null?h.s:h.g);
    return`<section class="re-c"><h4>Bloc ${i+1} : ${esc(b.court.toLowerCase())}</h4><p><b>${n('seul')} seul</b>, ${n('aide')} avec de l'aide, ${n('pas')} pas encore.</p>
     <p>${zero.length?`Aujourd'hui, un jury te trouverait sans preuve sur : ${zero.map(c=>esc(bMin(c.n))).join(', ')}.`:part(fai)<.5?`Le plus fragile : ${esc(bMin(fai.n))}, moins de la moitié en autonomie.`:'Pas de trou visible dans l\'appli.'}</p>
     <p>${h?`Dernier examen complet : ${casFr(note)} sur 20, le ${cpJour(+h.d)}.${note<10?' C\'est insuffisant.':''}`:'Examen complet : jamais passé. Tu ne sais pas encore si tu tiens la durée.'}</p>
     <div class="actions"><button class="btn mini primary" data-comp="${fai.i}">Travailler ${fai.n.length<24?'« '+esc(fai.n)+' »':'le plus fragile'}</button><button class="btn mini" data-p="sujets">Examen complet</button></div></section>`}).join('')}</div>
   <p class="empty">Le jury décide, l'appli ne prédit pas sa décision. Il te questionne aussi sur ton dossier professionnel, qui demande de vrais exemples : ${dp?`tu en as ${dp}`:'tu n\'en as aucun'}.</p>`}
function reStage(R){const T=REST.map(t=>reTache(t,R.par)),o={seul:0,aide:1,pas:2};T.sort((a,b)=>o[a.g]-o[b.g]);
  return`<ul class="re-t">${T.map(x=>`<li data-g="${x.g}"><span class="re-e">${svgI(REG[x.g][1])}${REG[x.g][0]}</span><div><b>${esc(x.t)}</b>${x.manque.length?`<small>À travailler : ${x.manque.slice(0,3).map(m=>`<button class="link" data-sv="${m.s.id}">${typo(esc(bMin(m.s.n)))}</button>`).join(' ; ')}</small>`:''}${x.vrai.length?`<small>À montrer en vrai, l'appli ne peut pas le prouver : ${x.vrai.map(m=>typo(esc(bMin(m.s.n)))).join(' ; ')}</small>`:''}</div></li>`).join('')}</ul>
   <h4>Ce que tu peux dire à ton tuteur</h4><pre class="re-tx" id="reTx">${esc(reTuteur(T))}</pre><div class="actions"><button class="btn mini" data-cp>Copier</button></div>`}
function reTuteur(T){const l=g=>T.filter(x=>x.g===g).map(x=>`- ${x.t}`).join('\n'),P=[];
  if(l('seul'))P.push(`Je sais faire seul, en simulation :\n${l('seul')}`);if(l('aide'))P.push(`J'ai besoin qu'on me montre une fois, ou qu'on vérifie :\n${l('aide')}`);if(l('pas'))P.push(`Je n'ai pas encore réussi, je veux apprendre :\n${l('pas')}`);
  return P.join('\n\n')+'\n\nJe me suis entraîné sur des simulateurs. Je n\'ai pas encore l\'habitude de votre matériel.'}
function reEntretien(R){const vu={},E=R.G.seul.flatMap(m=>m.P.filter(p=>mPreuve(p)>2&&REEX.includes(p.g))).filter(p=>{const k=p.g+':'+p.id;return vu[k]?0:vu[k]=1}).sort((a,b)=>REEX.indexOf(a.g)-REEX.indexOf(b.g)||(b.d||0)-(a.d||0)).slice(0,5),
    D=S.dp.filter(e=>!e.sim&&(e.taches||'').trim()),F=RECV.map(k=>R.par[k]).filter(m=>reGr(m)!=='seul');
  return`<div class="re-2"><section><h4>Tes meilleurs exemples à raconter</h4>${D.length?`<p>Commence par le vrai : ${plur(D.length,'exemple')} dans ton dossier professionnel.</p><ul>${D.slice(0,4).map(e=>`<li>${esc(e.titre||'Sans titre')}</li>`).join('')}</ul>`:'<p>Aucun exemple réel dans ton dossier professionnel. Un recruteur te demandera du concret : note ce que tu fais en stage.</p>'}
     ${E.length?`<p>Ensuite, en disant que c'est une simulation :</p><ul>${E.map(p=>`<li>${typo(esc(actNom(p.g,p.id)))}${p.d?` <small>(${cpJour(p.d)})</small>`:''}</li>`).join('')}</ul><p class="empty">Pour chacun : la demande, ce que tu as vérifié, la cause, puis la preuve que c'était réparé.</p>`:'<p>Aucun exercice complet réussi seul pour l\'instant. Un ticket de « L\'entreprise » fait un bon exemple.</p>'}
     <div class="actions"><button class="btn mini" data-p="dp">Mon dossier</button><button class="btn mini" data-p="quiz:oral">M'entraîner à l'oral</button></div></section>
    <section><h4>Là où il faut rester honnête</h4>${F.length?`<p>Souvent demandé pour un premier poste, et pas encore acquis :</p><ul>${F.map(m=>`<li><button class="link" data-sv="${m.s.id}">${typo(esc(m.s.n))}</button> <small>${REG[reGr(m)][0].toLowerCase()}</small></li>`).join('')}</ul><p>Avec de l'aide : « Je l'ai fait en étant guidé, pas encore seul. » Pas encore : « Je ne l'ai pas pratiqué. Je commencerais par lire la documentation et par tester à part. »</p>`:'<p>Tout ce que l\'appli range parmi les demandes courantes est réussi seul.</p>'}</section></div>
   <h4>Ce que tu peux écrire sur ton CV</h4>${R.G.seul.length?`<pre class="re-tx" id="reTx">${esc(R.G.seul.map(m=>'- '+m.s.n).join('\n'))}</pre><div class="actions"><button class="btn mini" data-cp>Copier</button></div><p class="empty">Seulement ce que tu sais faire seul : tu dois pouvoir le refaire devant quelqu'un.</p>`:'<p>Rien encore : n\'écris que ce que tu pourrais refaire devant quelqu\'un.</p>'}`}

const RETAB={exam:['L\'examen',reExamen],stage:['Le stage',reStage],emb:['L\'entretien d\'embauche',reEntretien]};
function reelRender(){const B=$('#reBody');if(!B)return;const R=reCalc(),b=/^[1-3]$/.test(S.pref.reB)?+S.pref.reB:0,tb=RETAB[S.pref.reT]?S.pref.reT:'exam',dans=m=>!b||m.s.c.some(c=>TCOMP[c].b===b-1),er=erDues();
  const li=m=>`<li><button class="link" data-sv="${m.s.id}">${typo(esc(m.s.n))}</button>${cpBadge(m)}<small>${typo(esc(reDit(m,R.A)))}</small></li>`,rang=m=>R.A[m.s.id]?0:m.niv?1:m.st.v?2:3;
  const col=g=>{let L=R.G[g].filter(dans);if(g==='pas')L=L.map((m,i)=>[rang(m),i,m]).sort((x,y)=>x[0]-y[0]||x[1]-y[1]).map(x=>x[2]);const N=8;
    return`<section class="card re-g" data-g="${g}"><h3>${svgI(REG[g][1])}${REG[g][0]}<b>${L.length}</b></h3>${L.length?`<ul>${L.slice(0,N).map(li).join('')}</ul>${L.length>N?`<details><summary>Voir les ${L.length-N} autres</summary><ul>${L.slice(N).map(li).join('')}</ul></details>`:''}`:`<p class="empty">${{seul:'Rien pour l\'instant. Réussis une pratique sans ouvrir d\'aide.',aide:'Rien ici.',pas:'Plus rien ici.'}[g]}</p>`}</section>`};
  B.innerHTML=`<div class="card re-v"><p class="re-p">${esc(rePhrase(R))}</p>${er.length?`<p>${svgI('alert')}${er.length>1?`${er.length} erreurs reviennent`:'Une erreur revient'} encore : ${er.slice(0,3).map(x=>esc(bMin(x.e.n||''))).join(' ; ')}. <button class="link" data-p="carnet">Les travailler</button></p>`:''}<p class="empty">Tout est prouvé dans des simulateurs, pas sur du vrai matériel. Un savoir-faire réussi seul redevient « avec de l'aide » si tu ne le revérifies pas : après ${MVIEUX[3]} jours, ou ${MVIEUX[4]} s'il est confirmé.</p></div>
   <div class="lbar"><div class="seg" id="reB" role="group" aria-label="Bloc du titre"><button data-v="0">Tout le titre</button>${TITRE.blocs.map((x,i)=>`<button data-v="${i+1}">Bloc ${i+1} : ${esc(x.court.toLowerCase())}</button>`).join('')}</div></div>
   <div class="re-3 re-gs">${['seul','aide','pas'].map(col).join('')}</div>
   <div class="card re-u"><header><h3>Te préparer</h3><div class="seg" id="reT" role="group" aria-label="Te préparer à">${Object.entries(RETAB).map(([k,x])=>`<button data-v="${k}">${x[0]}</button>`).join('')}</div></header><div id="reU">${RETAB[tb][1](R)}</div></div>`;
  chips('reB',b,v=>{S.pref.reB=+v;save();reelRender();$(`#reB [data-v="${v}"]`).focus()});chips('reT',tb,v=>{S.pref.reT=v;save();$('#reU').innerHTML=RETAB[v][1](R);lie($('#reU'))});
  function lie(E){E.querySelectorAll('[data-sv]').forEach(x=>x.onclick=()=>compVoir(x.dataset.sv));E.querySelectorAll('[data-p]').forEach(x=>x.onclick=()=>navBtn(x.dataset.p).click());E.querySelectorAll('[data-comp]').forEach(x=>x.onclick=()=>compOuvre(+x.dataset.comp));
    E.querySelectorAll('[data-cp]').forEach(x=>x.onclick=async()=>{let ok=false;try{await navigator.clipboard.writeText($('#reTx').textContent);ok=true}catch(e){}toast(ok?'Copié.':'Copie impossible ici : sélectionne le texte.')})}
  lie(B)}
/* Le PDF : la phrase et les trois listes, à montrer à un tuteur */
$('#rePdf').onclick=()=>{const R=reCalc(),bl=g=>`<section><h2>${REG[g][0]} : ${R.G[g].length}</h2>${g==='pas'?`<p>${R.G[g].map(m=>typo(esc(m.s.n))).join(' ; ')||'Rien.'}</p>`:R.G[g].map(m=>`<article><h3>${typo(esc(m.s.n))}</h3><p>${typo(esc(reDit(m,R.A)))}</p></article>`).join('')||'<p>Rien.</p>'}</section>`;
  toast('Dans la fenêtre d\'impression, choisis « Enregistrer au format PDF ».');setTimeout(()=>imprime('Mon niveau réel',`${rePhrase(R)} Le ${cpJour(PROG.jour())}. Preuves obtenues dans des simulateurs, pas sur du vrai matériel.`,['seul','aide','pas'].map(bl).join('')),50)};
