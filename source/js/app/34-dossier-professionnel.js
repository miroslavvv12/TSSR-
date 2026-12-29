/* ---------- Dossier professionnel (DP) ----------
   Rubriques du modèle officiel des titres professionnels : 1. tâches et conditions ; 2. moyens utilisés ; 3. avec qui ;
   4. contexte (entreprise / organisme, période) ; 5. informations complémentaires (facultatif). Exemples rangés par bloc du titre, dans S.dp. */
S.dp=S.dp||[];let dpCur=null;
const DP_R=[['taches','1. Décris les tâches ou opérations que tu as effectuées, et dans quelles conditions','Au « je », dans l\'ordre : la demande, ce que tu as fait étape par étape, comment tu as vérifié, le résultat.'],
 ['moyens','2. Précise les moyens utilisés','Matériel, logiciels, outils, commandes, documentation technique…'],
 ['avec','3. Avec qui as-tu travaillé ?','Tuteur, collègues, utilisateurs, prestataires… et le rôle de chacun.'],
 ['contexte','4. Contexte','Nom de l\'entreprise ou de l\'organisme, service, période (dates).'],
 ['infos','5. Informations complémentaires (facultatif)','Difficultés rencontrées, ce que tu ferais autrement, documents produits…']];
/* ---------- Les simulations ----------
   Un exemple qui a « sim » vient d'une simulation. Il le reste : l'étiquette ne se retire pas, le texte copié commence par elle, et « Copier tout mon dossier » ne le prend pas.
   dpSim range un brouillon (6-brouillon.js) : un par panne, remplacé tant que tu ne l'as pas retouché (mod). Rend son numéro. */
const DP_SIM='SIMULATION : exercice fait dans une situation inventée. Ce n\'est pas une expérience en entreprise.';
const dpNeuf=(b,o)=>{const e=Object.assign({id:'dp'+Date.now()+Math.floor(Math.random()*1e3),b,titre:'',taches:'',moyens:'',avec:'',contexte:'',infos:'',d:new Date().toISOString().slice(0,10)},o||{});S.dp.push(e);save();return e.id};
window.DP_RANGE=dpSim;window.DP_OUVRE=dpOuvre;
function dpSim(e){const x=S.dp.find(y=>y.sim===e.sim);if(!x)return dpNeuf(e.b,e);if(!x.mod){Object.assign(x,e);save()}return x.id}
function dpOuvre(id){dpCur=id;navBtn('dp').click()}
function dpIdeas(){const I=[];const st=k=>parcJson(k).labs||{};
  const C=st('tssr2-cisco'),L=st('tssr2-linux');
  (typeof CiscoLabs!=='undefined'?CiscoLabs.LABS:[]).forEach(l=>{if(l.tasks.length&&C[l.id]&&C[l.id].done)I.push({b:1,t:'Lab Cisco · '+l.titre,taches:l.tasks.map(t=>`- ${t[0]} (${t[1].split('\n')[0]})`).join('\n'),moyens:'Simulateur Cisco de l\'appli : pas de vrai matériel. Commandes Cisco IOS, documentation.'})});
  (typeof LinuxLabs!=='undefined'?LinuxLabs.LABS:[]).forEach(l=>{if(l.tasks.length&&L[l.id]&&L[l.id].done)I.push({b:1,t:'Lab Linux · '+l.titre,taches:l.tasks.map(t=>`- ${t[0]} (${t[1].split('\n')[0]})`).join('\n'),moyens:'Terminal Linux simulé dans l\'appli. Commandes du système, documentation (man).'})});
  if(typeof DEP!=='undefined')DEP.forEach(d=>{if(S.depBest&&S.depBest[d.id]!=null)I.push({b:0,t:'Ticket · '+d.t,taches:`Demande de l'utilisateur : « ${d.user} »\n- Tests réalisés : ${d.tests.filter(x=>x[3]).map(x=>x[0]).join(' ; ')}\n- Cause trouvée : ${(d.cause.find(c=>c[1])||[''])[0]}\n- Action : ${(d.fix.find(c=>c[1])||[''])[0]}\n- Vérification avec l'utilisateur, ticket clôturé.`,moyens:'Scénario de dépannage de l\'appli : pas de vrai poste ni de vraie personne.'})});
  return I}
function dpText(e){return (e.sim?DP_SIM+'\n\n':'')+`${TITRE.blocs[e.b].code} · ${TITRE.blocs[e.b].n}\n${e.sim?'Exercice simulé':'Exemple'} : ${e.titre||'(sans titre)'}\n\n`+DP_R.map(([k,l])=>`${l}\n${(e[k]||'').trim()||'…'}\n`).join('\n')}

