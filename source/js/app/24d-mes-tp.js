/* ---------- « Mes TP » : ce qui est enregistré, et ce que ces labs prouvent ----------
   Clé tssr2-mestp : { L: [TP], ex: { id: passage en cours, comme dans « Monter un réseau » }, r: { id: [titre, savoir-faire] des TP supprimés } }.
   Ces TP viennent des cours de l'élève : ils restent sur ce PC. La clé est dans les sauvegardes (PROG.tout), jamais dans la synchronisation (PROG.cles) ni dans le dépôt.
   Un TP qui a déjà été un lab porte sav (ses savoir-faire) et objs (celui de chaque objectif) : inscrit() les ajoute au référentiel, comme un lab de l'appli.
   Le journal des preuves ne garde que le numéro du TP, jamais son contenu. */
window.MesTp=(()=>{
  const KEY=PROG.nom('mestp'),D={L:[],ex:{},r:{}};try{Object.assign(D,JSON.parse(localStorage.getItem(KEY)||'{}')||{})}catch(e){}
  for(const k of['ex','r'])if(!D[k]||typeof D[k]!=='object')D[k]={};if(!Array.isArray(D.L))D.L=[];
  const garde=()=>{try{localStorage.setItem(KEY,JSON.stringify(D));return true}catch(e){return false}};
  function efface(id){delete REF.activites.net[id];delete REF.objectifs['net:'+id];SAV.forEach(s=>{s.A=s.A.filter(a=>!(a.g==='net'&&a.id===id))});const i=LABT.net.findIndex(x=>x.id===id);if(i>=0)LABT.net.splice(i,1)}
  function inscrit(tp){efface(tp.id);const L=(tp.sav||[]).filter(k=>SAVI[k]);if(!L.length)return;REF.activites.net[tp.id]=L;L.forEach(k=>SAVI[k].A.push({g:'net',id:tp.id}));
    REF.objectifs['net:'+tp.id]=(tp.objs||[]).map(k=>SAVI[k]?k:'-').join(' ');LABT.net.push({id:tp.id,t:String(tp.t),min:+tp.min||30,v:tp.fixe?0:1,tp:1})}
  function tous(){LABT.net.filter(x=>x.tp).map(x=>x.id).forEach(efface);D.L.forEach(inscrit);for(const id in D.r)REF.retires['net:'+id]=D.r[id]}
  const trouve=id=>D.L.find(x=>x.id===id);
  /* Un TP supprimé garde son nom et ses savoir-faire si une réussite l'a cité : ce qui est prouvé le reste. */
  function supprime(id){const tp=trouve(id);if(!tp)return;if((S.pr['net:'+id]||[]).length)D.r[id]=[String(tp.t),(REF.activites.net[id]||[]).slice()];D.L=D.L.filter(x=>x!==tp);delete D.ex[id];garde();tous()}
  PROG.partage(KEY,D,[],()=>{setTimeout(tous)});tous();
  return{D,garde,inscrit,supprime,trouve}})();
