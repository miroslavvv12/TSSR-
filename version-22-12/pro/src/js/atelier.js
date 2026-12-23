function stepHTML(s,step,i,openId){
  const o=sst(s,step.id), H=step.ind;
  const meta=[`${step.min} min`,step.guide?'guidé':'',step.skip?'facultative':'',o.h?`${o.h} indice${o.h>1?'s':''} sur 3`:'',o.sol?'solution vue':''].filter(Boolean).join(' · ');
  const hints=H.slice(0,o.h).map((h,k)=>`<div class="ecf-hint"><b>Indice ${k+1}${k===0?' : la piste':k===1?' : la méthode':' : la structure à compléter'}<\/b>${h}<\/div>`).join('');
  const next=o.h<3?`<button class="btn mini ecf-hbtn" data-a="hint">${svgI('bulb')}Ouvrir l’indice ${o.h+1}<\/button>`:'';
  const solBtn=o.sol?'':`<button class="btn mini ecf-solbtn" data-a="sol" ${o.h<3?'disabled title="Ouvre d’abord les 3 indices"':''}>${o.h<3?`Solution après ${3-o.h} indice${3-o.h>1?'s':''} de plus`:'Voir la solution'}<\/button>`;
  const inj=step.panne?`<details class="ecf-inj"><summary>Panne à introduire (lis-la, applique-la, puis referme ce cadre)<\/summary><div>${variant(s,step).inj}<\/div><\/details>`:'';
  return `<details class="card pas ecf-step" data-id="${step.id}" ${step.id===openId?'open':''}>
  <summary><span class="exn${o.ok?' ok':''}">${o.ok?svgI('check')+'<span class="sr-only">Réussie. <\/span>':i+1}<\/span><span>${esc(step.titre)}<small>${meta}<\/small><\/span><\/summary>
  <div class="pasc">
   <p class="ecf-obj">${esc(step.obj)}<\/p>
   ${step.bonus?`<p class="ecf-bonus"><b>Bonus.<\/b> ${esc(step.bonus)}<\/p>`:''}
   ${step.guide?guideHTML(step.guide):''}
   <h4>${step.guide?'4. À toi de jouer (seul, avec les indices si besoin)':'Consigne'}<\/h4><div class="ecf-cons">${step.consigne}<\/div>
   ${inj}
   ${hints?`<div class="ecf-hints">${hints}<\/div>`:''}
   ${next||solBtn?`<div class="actions">${next}${solBtn}<\/div>`:''}
   ${o.sol?`<h4>Solution<\/h4><div class="ecf-sol">${solHTML(s,step)}<\/div>`:''}
   <h4>Test de validation<\/h4><div class="ecf-test">${step.test}<\/div>
   <label class="ecf-done"><input type="checkbox" data-a="ok" ${o.ok?'checked':''}>Étape réussie<\/label>
  <\/div><\/details>`;
}
