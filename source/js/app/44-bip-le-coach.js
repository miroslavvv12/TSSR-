/* ---------- Bip, le coach : accueil et QCM (les labs Cisco et Linux ont le leur, dans cisco_sim.js et linux_sim.js) ---------- */
function bip(pre){const r=$('#'+pre+'Buddy');return{r,acts:$('#'+pre+'BudActs'),face:$('#'+pre+'BudFace'),
  say(t,m){$('#'+pre+'Coach').textContent=t;r.dataset.mood=m||'neutral';r.classList.remove('hop');requestAnimationFrame(()=>r.classList.add('hop'))}}}
function bipWire(pre,fn,hello){const b=bip(pre);b.face.onclick=()=>{b.acts.hidden=!b.acts.hidden;b.face.setAttribute('aria-expanded',String(!b.acts.hidden));if(!b.acts.hidden&&hello)b.say(hello,'happy')};$$('#'+pre+'BudActs .chip').forEach(c=>c.onclick=()=>fn(c.dataset.b,b));return b}
var qBip;
function qBipNew(){if(!qBip)qBip=bipWire('q',qBipAct,'Oui ? Je peux te donner un indice, t\'expliquer la réponse ou te dire où tu en es.');qBip.acts.hidden=true;qBip.face.setAttribute('aria-expanded','false');qBip.say(pick(BIP_QIDLE),'neutral')}
function qBipAns(ok,answered,aid){if(!qBip)return;const n=S.streak||0;
  if(ok)qBip.say(aid?'Bien, avec un petit coup de pouce. Elle reviendra demain pour vérifier que c\'est acquis.':pick(BIP_QOK)+(n>=3?` ${n} bonnes réponses de suite !`:' Lis quand même l\'explication pour bien la retenir.'),'happy');
  else if(answered)qBip.say('Pas grave ! Lis pourquoi chaque réponse est juste ou fausse, juste au-dessus : c\'est comme ça qu\'on retient. Cette question reviendra un peu plus tard.','oops');
  else qBip.say('Bonne idée de regarder la réponse plutôt que de deviner au hasard. Elle reviendra bientôt pour que tu la retiennes.','think')}
function qBipAct(a,b){
  if(a==='indice'){if(qDone){b.say('La question est corrigée : regarde l\'explication au-dessus. Pour la suivante, touche « Question suivante ».','neutral');return}qHint();b.say(qHintLvl>=2?'J\'ai écarté deux mauvaises réponses : il en reste deux, à toi de choisir !':'Voici un rappel de cours, au-dessus des réponses. Touche encore « Un indice » et j\'écarte deux mauvaises réponses.','think');return}
  if(a==='explique'){if(!qDone){b.say('Réponds d\'abord (ou touche « Je ne sais pas ») : ensuite je t\'explique. En attendant, tu veux un indice ?','think');return}b.say(`La bonne réponse : ${qCur.o[0]}.\n${qCur.e}`,'neutral');return}
  if(a==='ou'){const d=dayN(),g=goal(),sr=S.ser&&S.ser.qcm,k=sr&&sr.i!=null?sr.i:null;b.say(`Aujourd'hui : ${d} réponse${d>1?'s':''} sur ton objectif de ${g}${d>=g?' : objectif atteint':''}.`+(qMode==='qcm'&&$('#qSer')&&!$('#qSer').hidden?` Série en cours : ${$('#qSer').textContent.replace(/\s+/g,' ').trim()}.`:''),d>=g?'happy':'neutral');return}
  if(a==='astuce')b.say('Astuce : '+pick(BIP_REV),'happy')}
