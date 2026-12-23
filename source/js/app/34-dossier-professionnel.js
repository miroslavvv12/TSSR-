/* ---------- Dossier professionnel (DP) ----------
   Rubriques du modèle officiel des titres professionnels : 1. tâches et conditions ; 2. moyens utilisés ; 3. avec qui ;
   4. contexte (entreprise / organisme, période) ; 5. informations complémentaires (facultatif). Exemples rangés par bloc du titre, dans S.dp. */
S.dp=S.dp||[];let dpCur=null;
const DP_R=[['taches','1. Décris les tâches ou opérations que tu as effectuées, et dans quelles conditions','Au « je », dans l\'ordre : la demande, ce que tu as fait étape par étape, comment tu as vérifié, le résultat.'],
 ['moyens','2. Précise les moyens utilisés','Matériel, logiciels, outils, commandes, documentation technique…'],
 ['avec','3. Avec qui as-tu travaillé ?','Tuteur, collègues, utilisateurs, prestataires… et le rôle de chacun.'],
 ['contexte','4. Contexte','Nom de l\'entreprise ou de l\'organisme, service, période (dates).'],
 ['infos','5. Informations complémentaires (facultatif)','Difficultés rencontrées, ce que tu ferais autrement, documents produits…']];
function dpIdeas(){const I=[];const st=k=>parcJson(k).labs||{};
  const C=st('tssr2-cisco'),L=st('tssr2-linux');
  (typeof CiscoLabs!=='undefined'?CiscoLabs.LABS:[]).forEach(l=>{if(l.tasks.length&&C[l.id]&&C[l.id].done)I.push({b:1,t:'Lab Cisco · '+l.titre,taches:l.tasks.map(t=>`- ${t[0]} (${t[1].split('\n')[0]})`).join('\n'),moyens:'Routeur Cisco 1941 / switch Cisco 2960 (simulateur), câble console, commandes Cisco IOS, documentation.'})});
  (typeof LinuxLabs!=='undefined'?LinuxLabs.LABS:[]).forEach(l=>{if(l.tasks.length&&L[l.id]&&L[l.id].done)I.push({b:1,t:'Lab Linux · '+l.titre,taches:l.tasks.map(t=>`- ${t[0]} (${t[1].split('\n')[0]})`).join('\n'),moyens:'Terminal Linux (bash), commandes du système, documentation (man).'})});
  if(typeof DEP!=='undefined')DEP.forEach(d=>{if(S.depBest&&S.depBest[d.id]!=null)I.push({b:0,t:'Ticket · '+d.t,taches:`Demande de l'utilisateur : « ${d.user} »\n- Tests réalisés : ${d.tests.filter(x=>x[3]).map(x=>x[0]).join(' ; ')}\n- Cause trouvée : ${(d.cause.find(c=>c[1])||[''])[0]}\n- Action : ${(d.fix.find(c=>c[1])||[''])[0]}\n- Vérification avec l'utilisateur, ticket clôturé.`,moyens:'Poste utilisateur, commandes de diagnostic, consoles d\'administration, outil de tickets.'})});
  return I}
function dpText(e){return `${TITRE.blocs[e.b].code} · ${TITRE.blocs[e.b].n}\nExemple : ${e.titre||'(sans titre)'}\n\n`+DP_R.map(([k,l])=>`${l}\n${(e[k]||'').trim()||'…'}\n`).join('\n')}

