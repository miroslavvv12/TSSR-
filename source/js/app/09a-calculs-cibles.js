/* ---------- Les calculs de sous-réseaux ----------
   Une case fausse compte, une case vide non. Si le réseau est faux, le broadcast et les bornes le sont forcément : seule la première erreur est notée. */
const SRE={
  mask:{n:'Masque décimal mal calculé',F:['mask'],r:'Chaque /8 remplit un octet à 255. Dans l\'octet entamé, additionne 128, 64, 32, 16… autant de fois qu\'il reste de bits : /26, c\'est 24 + 2 bits, soit 128 + 64 = 192.'},
  net:{n:'Adresse du réseau mal calculée',F:['net'],r:'Taille du bloc = 256 moins l\'octet du masque qui n\'est ni 255 ni 0. L\'adresse du réseau est le multiple de cette taille juste en dessous de l\'IP, ou égal.'},
  bc:{n:'Adresse de broadcast mal calculée',F:['bc'],r:'Broadcast = début du bloc suivant, moins 1. Les octets d\'après valent 255.'},
  lim:{n:'Première ou dernière adresse utilisable fausse',F:['first','last'],r:'La première adresse est le réseau lui-même, la dernière est le broadcast : aucune des deux ne se donne à une machine. Première utilisable = réseau + 1, dernière = broadcast − 1.'},
  hosts:{n:'Nombre d\'hôtes mal calculé',F:['hosts'],r:'Bits des machines = 32 moins le préfixe. Nombre d\'hôtes = 2 puissance ce nombre, moins 2 : on retire le réseau et le broadcast.'},
  dec:{n:'Mauvais masque en découpant un réseau',F:['p'],r:'Pour des sous-réseaux : ajoute des bits au préfixe jusqu\'à ce que 2 puissance n suffise. Pour des hôtes : garde assez de bits pour que 2 puissance h, moins 2, suffise ; le préfixe vaut 32 moins h.'},
  gen:{n:'Masque générique mal calculé',F:['w'],r:'Masque générique = 255 moins chaque octet du masque. 255.255.255.240 devient 0.0.0.15.'}};
function srFaute(){const R=srEx.fields.map(f=>{const x=$('#sr_'+f.id).value.trim();return[f.id,x!==''&&!f.check(x)]}),ko=i=>R.some(x=>x[0]===i&&x[1]);
  return ko('mask')?'mask':ko('w')?'gen':ko('net')?'net':ko('bc')?'bc':ko('first')||ko('last')?'lim':ko('p')?'dec':ko('hosts')||ko('h')?'hosts':''}
/* L'exercice : trois calculs justes d'affilée sur le seul point qui bloque. La vérification : trois calculs, plus difficiles, sans faute. */
let srC=null;
function srCible(k,v){srC={k,v,bon:0,n:0,f:0,h:0,fini:''};srNew()}
const srTire=()=>{const x=SRE[srC.k],l=srC.v?'2':'1';for(let i=0;i<200;i++){const E=srC.k==='dec'?exDec(l):srC.k==='gen'?exWild(l):exCalc(l),F=E.fields.filter(f=>x.F.includes(f.id));if(F.length)return Object.assign(E,{fields:F})}return exCalc(l)};
function srBande(){const b=$('#srCib');['#srMode','#srLvl'].forEach(s=>$(s).hidden=!!srC);b.hidden=!srC;/* un calcul difficile ne se saute pas */$('#srNext').hidden=!!srC&&(!!srC.fini||!srDone);if(!srC)return;
  if(srMode==='chrono'){$('#srCard').hidden=false;$('#crCard').hidden=true}const x=SRE[srC.k];
  b.innerHTML=`<h3>${srC.v?'Vérification':'Exercice ciblé'} : ${typo(esc(bMin(x.n)))}</h3>${srC.fini?`<p role="status">${typo(esc(srC.fini))}</p>`:`<p>${srC.v?'Trois calculs, sans faute et sans ouvrir la correction.':'Trois calculs justes d\'affilée.'} ${srC.v?`Calcul ${Math.min(3,srC.n+1)} sur 3.`:`${srC.bon} sur 3.`}</p>`}${srC.v&&!srC.fini?'':`<p><b>La règle.</b> ${typo(esc(x.r))}</p>`}<div class="actions">${srC.fini?'<button class="btn primary" data-erf>Retour à mes erreurs</button>':''}<button class="link" id="srQuit">${srC.fini?'Faire d\'autres calculs':'Quitter cet exercice'}</button></div>`;
  $('#srQuit').onclick=()=>{srC=null;srBande();srApply()}}
function srPas(ok,vu){if(!srC||srC.fini)return;srC.n++;srC.bon=ok?srC.bon+1:0;if(!ok&&!vu)srC.f++;if(vu)srC.h=2;
  if(srC.v?srC.n>2:srC.bon>2)srC.fini=ERREURS.fin('sr:'+srC.k,srC.v,srC.v?srC.h:0,srC.f);srBande()}
