/* Une seule porte pour enregistrer. Fermée tant que tu n'as rien touché : ouvrir l'appli n'est pas une progression, et la synchro
   n'a pas à croire que tu as travaillé ici. Refermée quand la progression vient d'être remplacée (synchro, sauvegarde), jusqu'au rechargement :
   la page qui s'en va ne doit pas réécrire l'ancienne par-dessus. */
window.Porte=(()=>{
  const P=Storage.prototype,met=P.setItem,ote=P.removeItem;let ouverte=false,gel=false;
  const local=s=>{try{return s===localStorage}catch(e){return false}};
  P.setItem=function(k,v){if(local(this)&&(gel||!ouverte&&/^tssr-(?!sync|sauvegardes)/.test(k)))return;met.call(this,k,v)};
  P.removeItem=function(k){if(gel&&local(this))return;ote.call(this,k)};
  const ouvre=()=>{ouverte=true};
  for(const t of ['pointerdown','keydown','click','input','change','drop'])addEventListener(t,e=>{if(e.isTrusted)ouvre()},{capture:true,passive:true});
  /* ecrit : pour la synchro, qui passe toujours */
  return{ouvre,ecrit:(k,v)=>v==null?ote.call(localStorage,k):met.call(localStorage,k,v),recharge(){gel=true;location.reload()}}})();
