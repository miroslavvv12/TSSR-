/* ---------- Niveaux de maîtrise : ils viennent de preuves, jamais du temps passé ----------
   0 Non évalué : moins de 5 questions faites et aucune pratique réussie.
   1 Notions    : au moins 5 questions faites, avec 50 % de réussite ou plus.
   2 Guidé      : une pratique réussie avec un indice (ou réussie avant que l'aide soit notée).
   3 Autonome   : une pratique réussie sans aucune aide.
   4 Confirmé   : deux pratiques différentes réussies sans aide, à 7 jours d'écart au moins.
   Une variante d'un lab (p.v) est un cas différent : réussie sans aide 7 jours après, elle confirme.
   Une preuve : {id, d: jour, h: aide utilisée (0 aucune, 1 méthode, 2 commande ; null = inconnue)}. */
const MNIV=['Non évalué','Notions','Guidé','Autonome','Confirmé'];
/* Nom court des 10 compétences du titre, dans l'ordre de TCOMP */
const MCOURT=['Intelligence artificielle','Déploiement des postes','Assistance technique','Réseau IP','Serveurs Windows et Linux','Virtualisation','Accès et sécurité','Scripts','Continuité et reprise','Supervision et mises à jour'];
window.COMPETENCES=MCOURT;   // lu par les labs, chargés à part
const MACCES=['acl','secu','dep4'],MHORS=['libre','dhcp','dep3'];
function mPreuves(i){const R=[],lab=(k,garde)=>{const L=parcJson(k).labs||{};for(const id in L){const s=L[id];if(!s||!garde(id))continue;
    if(s.pr&&s.pr.length)s.pr.forEach(p=>R.push({id:k+id+(p.v?'#'+p.v:''),d:p.d,h:p.h}));else if(s.done)R.push({id:k+id,d:null,h:null})}};
  if(i===2)Object.keys(S.depBest||{}).forEach(id=>R.push({id:'dep'+id,d:null,h:null}));
  if(i===3)lab('tssr2-cisco',id=>!MACCES.includes(id)&&!MHORS.includes(id));
  if(i===6)lab('tssr2-cisco',id=>MACCES.includes(id));
  lab('tssr2-linux',id=>((LABT.linux.find(l=>l.id===id)||{}).c||[]).includes(i));   // chaque lab Linux dit quelles compétences il prouve
  /* Windows Server : les labs complets ont leurs preuves (pr), les missions comptent pour la compétence 5 du titre */
  const W=parcJson('tssr2-winsrv'),WP=W.pr||{};Object.keys(W.done||{}).forEach(id=>{const l=LABT.ws.find(x=>x.id===id);if(!l||!(l.c||[4]).includes(i))return;if((WP[id]||[]).length)WP[id].forEach(p=>R.push({id:'ws'+id+(p.v?'#'+p.v:''),d:p.d,h:p.h}));else R.push({id:'ws'+id,d:null,h:null})})
  return R}
function mNiveau(P,st){const A=P.filter(p=>p.h===0),loin=A.some(a=>A.some(b=>a.id!==b.id&&a.d!=null&&b.d!=null&&Math.abs(a.d-b.d)>=7));
  return loin?4:A.length?3:P.length?2:st.v>=5&&st.p>=50?1:0}
function maitrise(){return TCOMP.map((c,i)=>{const st=tStats(c.t),P=mPreuves(i);return{i,b:c.b,n:MCOURT[i]||c.n,long:c.n,st,P,niv:mNiveau(P,st)}})}
const mJauge=n=>`<span class="mj" data-n="${n}"><span class="mjb" aria-hidden="true"><i></i><i></i><i></i><i></i></span><span class="mjt">${MNIV[n]}</span></span>`;
