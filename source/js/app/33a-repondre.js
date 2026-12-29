/* ---------- Répondre à une question écrite (Assistant) ----------
   Cherche dans tout le contenu de l'appli (seIndex). Une réponse n'est donnée que si tous les mots importants de la question y sont,
   et que le plus rare est dans son titre. Sinon : les pages qui en parlent, ou « je ne trouve pas ». Jamais une page qui ressemble de loin.
   repond(q) = {t: texte, liens: [{t, go}]} */
const RP_VIDE=new Set(`le la les un une des de du d l et ou en au aux a on y je j tu il elle ca cela c ce cet cette ces se s sa son ses mon ma mes ton ta tes notre me m te t ne n pas plus que qu qui quoi quel quelle quels quelles dont est es sont etre etait sert servent servir signifie signification veut dire
 definition definis definir explique expliquer explication moi toi svp merci bonjour salut bip comment pourquoi quand combien ou peut peux on dois doit faut faire fait fais sur sous dans avec sans pour par vers entre chez si bien mais donc alors aussi tout tous toute toutes exactement simplement difference utilite utile role commande commandes truc chose avoir ai as`.split(/\s+/));
/* Verbes trop courants pour décider seuls : ils départagent deux réponses, ils n'en excluent aucune */
const RP_FAIBLE=new Set('configurer configuration config parametrer regler reglage mettre place creer ajouter activer utiliser installer lancer changer modifier voir afficher verifier marche fonctionne supprimer enlever retirer trouver donner gerer nouveau nouvelle'.split(' '));
/* Une même idée écrite de plusieurs façons = un seul mot */
const RP_MEME=[[/active directory/g,'ad'],[/mots? de passe|\bmdp\b/g,'motdepasse'],[/machines? virtuelles?|\bvms\b/g,'vm'],[/wi-fi/g,'wifi'],[/sous[- ]reseaux?/g,'sousreseau'],[/pare[- ]?feux?|firewall/g,'parefeu'],[/mises? a jour/g,'maj'],[/controleurs? de domaine/g,'controleurdomaine'],[/tolerance de panne/g,'tolerancepanne'],[/\bdonner (?:les |des )?droits\b/g,'modifier droits'],[/\bconfiguration\b|\bparametrer\b/g,'configurer'],[/\b(?:voir|montrer|consulter|lister)\b/g,'afficher'],[/\b(?:changer|modification)\b/g,'modifier'],[/\b(?:enlever|retirer|effacer)\b/g,'supprimer'],[/\b(?:enregistrer|sauvegarde)\b/g,'sauvegarder']];
/* Un système nommé dans la question : la réponse doit être de ce système-là */
const RP_SYS=new Set(['linux','debian','window','cisco','powershell','ad']);
const rpRac=w=>w.length>4?w.replace(/(?:ees|es|ee|er|ez|e|s|x)$/,''):w.length===4?w.replace(/s$/,''):w;
const rpDec=t=>{let n=nk(String(t).replace(/\bOU\b/g,' uniteorga ').replace(/\b(une|les) ou\b/gi,'$1 uniteorga').replace(/unités? d'organisation/gi,' uniteorga '));for(const[a,b]of RP_MEME)n=n.replace(a,' '+b+' ');return n.split(/[^a-z0-9]+/).filter(Boolean)};
const rpCle=w=>RP_SYS.has(w.replace(/s$/,''))?w.replace(/s$/,''):rpRac(w);
/* Gestes si généraux qu'une réponse peut ne pas les nommer. Les autres (créer, supprimer, afficher…) doivent être dans son titre */
const RP_VAGUE=new Set(['configurer','regler','reglage','mettre','place','gerer','utiliser','marche','fonctionne','donner','trouver','lancer'].map(rpCle));
/* Mots de décor : la réponse doit en parler, mais son titre peut les taire */
const RP_DECOR=new Set('switch routeur poste pc serveur fichier dossier ordinateur machine'.split(' ').map(rpCle));
const RP_DEF=/^(?:que (?:veut|signifie|designe|fait)|qu'est-ce|a quoi sert|quel est le role|quelle est la definition|comment definir)/;
const rpNet=t=>String(t).replace(/\*\*/g,'').replace(/\[\[(.+?)\]\]/g,'$1');
/* Les définitions déjà écrites ailleurs : les mots à connaître des labs, et le texte qui ouvre chaque leçon */
function rpMotsLabs(){const L=[],prend=(M,sys)=>(M||[]).forEach(l=>((l.notion||{}).mots||[]).forEach(([t,d])=>t[0]!=='['&&L.push({ty:'Mot à connaître',ti:t,tx:t+' '+d,body:d,meta:sys})));
  if(typeof WsMis!=='undefined')prend(WsMis.L,'Windows');if(typeof LinuxLabs!=='undefined')prend(LinuxLabs.LABS,'Linux');
  parcAll().forEach(o=>{if(o.x.img)L.push({ty:'Leçon en bref',ti:o.x.t,tx:o.x.t+' '+o.x.img,body:rpNet(o.x.img),gras:(o.x.img.match(/\*\*(.+?)\*\*/g)||[]).flatMap(rpDec).map(rpCle),go:()=>parcOpen(o.id)})});return L}
function rpIndex(){const I=seIndex();if(!I.rp){I.rp=I.filter(e=>e.ty!=='Mon carnet').concat(rpMotsLabs()).map(e=>{const T=rpDec(e.ty==='Glossaire'||e.ty==='Mot à connaître'?e.ti.replace(/(.) ?\(.*?\)/g,'$1'):e.ti).concat(e.ty==='Commande'?rpDec(e.body).slice(0,1):[]).filter(w=>!RP_VIDE.has(w)).map(rpCle),A=new Set([...T,...rpDec(e.ty+' '+(e.meta||'')+' '+e.tx).map(rpCle)]);
    return{e,T:new Set(T),nT:new Set(T).size||1,A,def:e.ty==='Glossaire'||e.ty==='Mot à connaître'||e.ty==='QCM'&&RP_DEF.test(nk(e.ti))}});I.nb={};for(const x of I.rp)for(const w of x.A)I.nb[w]=(I.nb[w]||0)+1}return I}
/* forts : ce dont on parle ; faibles : le geste demandé ; sys : le système nommé ; dit : le mot tel qu'il a été tapé */
function rpMots(q){q=q.replace(/(\S+\s+\S.*?)[\s,]+stp[\s?.!]*$/i,(m,a)=>/(?:\ble|\bdu|quoi|spanning.*)$/i.test(a)?m:a);const forts=[],faibles=[],sys=[],dit={};
  for(const w of rpDec(q)){if(RP_VIDE.has(w))continue;const c=rpCle(w);dit[c]=dit[c]||w;const L=RP_FAIBLE.has(w)?faibles:RP_SYS.has(c)?sys:forts;if(!L.includes(c))L.push(c)}
  if(!forts.length){if(sys.length)forts.push(...sys.splice(0));else forts.push(...faibles.splice(0).filter(w=>/^(?:configuration)$/.test(w)))}return{forts,faibles,sys,dit}}
const RP_DIT={'Glossaire':5,'Mot à connaître':4,'Leçon en bref':0,'Commande':3,'Bibliothèque Cisco':3,'QCM':1,'Question ouverte':0,'Cours ou réalité':-3};
const rpHC=e=>/hors cours/.test(e.meta||'')?'\n(Hors cours.)':'';
/* Dans le texte d'une leçon, on commence à la phrase qui parle du mot */
function rpDepuis(e,forts){const P=e.body.split(/(?<=[.!?]) /),i=P.findIndex(p=>{const S=new Set(rpDec(p).map(rpCle));return forts.every(w=>S.has(w))});return i<0?'':P.slice(i).join(' ')}
function rpTexte(e,forts){if(e.ty==='Leçon en bref')return rpDepuis(e,forts)||e.body;if(e.ty==='Glossaire')return`${e.ti} : ${e.body.replace(/^À (?=[a-zéè]+(?:er|ir|re)\b)/,'sert à ')}${rpHC(e)}`;if(e.ty==='Commande')return`${e.ti}\n${e.body}`;if(e.ty==='QCM')return`${e.ti}\n${e.body.replace(/^Réponse : /,'')}${rpHC(e)}`;return`${e.ti} : ${e.body}${rpHC(e)}`}
function repond(q){const {forts,faibles,sys,dit:mot}=rpMots(q),I=rpIndex(),N=I.rp.length,cite=L=>L.map(w=>'« '+(mot[w]==='motdepasse'?'mot de passe':mot[w])+' »').join(' et ');
  const rien=x=>({t:x+' Essaie avec le mot important, par exemple « c\'est quoi une GPO » ou « comment configurer OSPF ».',liens:[],rien:1});
  if(!forts.length)return rien('Je ne vois pas de quoi parle ta question.');
  const inconnus=forts.filter(w=>!I.nb[w]);if(inconnus.length)return rien(`Je ne trouve pas ${cite(inconnus)} dans l'appli.`);
  const cmd=/\S\s+\S/.test(q.trim())&&I.rp.find(x=>x.e.ty==='Commande'&&nk(x.e.body).startsWith(nk(q.trim())));if(cmd)return{t:rpTexte(cmd.e,forts),liens:[],e:cmd.e};
  const nu=!faibles.length&&q.trim().split(/\s+/).length<3,geste=faibles.filter(w=>!RP_VAGUE.has(w)),def=(nu||/quoi|que (?:veut|signifie)|qu'?est|definition|definis|explique/.test(nk(q)))&&!/^\s*(?:comment|pourquoi)/.test(nk(q)),poids=w=>Math.log(1+N/I.nb[w]),durs=forts.filter(w=>!RP_DECOR.has(w)),clef=durs.length?durs:forts;
  const C=I.rp.filter(x=>forts.every(w=>x.A.has(w))).map(x=>{const d=forts.filter(w=>x.T.has(w)),g=faibles.filter(w=>x.T.has(w)).length,ok=sys.every(w=>x.A.has(w));
    return{x,ok,ti:ok&&clef.every(w=>x.T.has(w)),s:d.reduce((a,w)=>a+2*poids(w),0)+10*d.length/x.nT+3*g+(RP_DIT[x.e.ty]||0)+(def&&x.def?8:0)+(ok&&sys.length?4:0)+6*sys.filter(w=>x.T.has(w)).length}}).sort((a,b)=>b.s-a.s);
  if(!C.length)return rien(forts.length>1?`L'appli ne parle pas de ${cite(forts)} au même endroit.`:`Je ne trouve pas ${cite(forts)} dans l'appli.`);
  /* Une définition se prend dans une vraie définition ; un « comment », dans une réponse dont le titre dit la même chose que la question */
  const part=c=>forts.length/c.x.nT,gras=c=>c.x.e.ty==='Leçon en bref'&&c.ok&&(c.ti&&(rpCle(rpDec(c.x.e.ti).find(w=>!RP_VIDE.has(w)))===forts[0]||rpDepuis(c.x.e,forts))||forts.every(w=>c.x.e.gras.includes(w)));
  const dit=def?C.find(c=>c.ti&&c.x.def&&part(c)>=.5)||C.find(gras)||C.find(c=>c.ti&&c.x.e.ty==='Commande'&&rpCle(rpDec(c.x.e.body)[0]||'')===forts[0])
    :C.find(c=>c.ti&&(c.x.e.ty==='Commande'||c.x.e.ty==='Bibliothèque Cisco'||c.x.e.ty==='QCM'&&!c.x.def&&(faibles.length?faibles.some(w=>c.x.T.has(w)):part(c)>=.5))&&(geste.length?geste.some(w=>c.x.T.has(w)):faibles.length?c.x.e.ty!=='QCM':(forts.length+faibles.length)/c.x.nT>=.3));
  const liens=[],vus=new Set(),lie=c=>{const e=c.x.e;if(!e.go||!c.ok||liens.length>2||vus.has(e.ti)||e.ty==='QCM'||e.ty==='Question ouverte'||e.ty==='Leçon en bref'&&c!==dit)return;vus.add(e.ti);liens.push({t:`${e.ty.replace(' en bref','')} : ${e.ti.replace(/^Fiche · /,'')}`,go:e.go})};
  const RG=['Leçon','Leçon en bref','Fiche','Cours ou réalité'];if(def)C.sort((a,b)=>RG.includes(b.x.e.ty)-RG.includes(a.x.e.ty)||b.s-a.s);
  if(dit){lie(dit);C.filter(c=>c.ti&&c!==dit).forEach(lie);return{t:rpTexte(dit.x.e,forts),liens,e:dit.x.e}}
  C.filter(c=>c.ti).concat(C.filter(c=>!c.ti)).forEach(lie);
  return liens.length?{t:'Je n\'ai pas de réponse courte à te donner. Ces pages en parlent :',liens}:rien('Je n\'ai pas de réponse directe à cette question.')}
window.REPOND=repond;
