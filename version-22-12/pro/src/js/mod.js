/* Les parties lourdes (labs, bibliothèque, Windows Server, soirées, atelier, QR codes) sont dans des fichiers à part.
   La page s'affiche sans elles, puis elles arrivent une par une ; une page ouverte avant son fichier l'attend (attend(), dans tab()). */
window.Mod=(()=>{
  const F=__FICHIERS__,P={},OK={};
  const un=n=>P[n]||(P[n]=new Promise((oui,non)=>{const s=document.createElement('script');s.src=F[n];
    s.onload=()=>{OK[n]=true;oui()};s.onerror=()=>{s.remove();delete P[n];non(new Error('Fichier non chargé : '+n))};document.head.appendChild(s)}));
  const charge=L=>Promise.all([].concat(L).map(un)),pret=L=>[].concat(L).every(n=>OK[n]);
  /* f tout de suite si tout est là, sinon à l'arrivée ; rate si la connexion manque */
  const quand=(L,f,rate)=>{if(pret(L))return f();
    charge(L).then(()=>f(),()=>rate?rate():toast('Cette partie n\'a pas pu se charger. Vérifie ta connexion, puis réessaie.'))};
  const repos=f=>window.requestIdleCallback?requestIdleCallback(f,{timeout:3000}):setTimeout(f,200);
  const suite=(L,att)=>{const n=L[0];if(!n)document.body.classList.add('pret');else un(n).then(()=>repos(()=>suite(L.slice(1),att)),()=>setTimeout(()=>suite(L,Math.min(att*2,3e5)),att))};
  addEventListener('load',()=>setTimeout(()=>repos(()=>suite(['labs','clib','winsrv','soirs','atelier'],1e4)),300));
  return{charge,pret,quand}})();
