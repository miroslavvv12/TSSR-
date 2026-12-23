# ---------- pages : nouveaux rendus ----------
def fonc(nom,neuf=None):
    """fonction de premier niveau du script principal : la rend, et la remplace si neuf est donné"""
    global s
    m=[x.start() for x in re.finditer(r'(?m)^(?:async )?function '+re.escape(nom)+r'\(',s)];assert len(m)==1,(nom,len(m))
    i=m[0];j=s.index('\n',i)+1
    while s[j] in ' \t': j=s.index('\n',j)+1
    if s[j]=='}': j=s.index('\n',j)+1
    t=s[i:j]
    if neuf is not None: s=s[:i]+neuf+s[j:]
    return t
def dans(nom,*L):
    """remplacements exacts à l'intérieur d'une fonction : (avant, après[, nombre])"""
    t=fonc(nom)
    for x in L:
        a,b,n=(x+(1,))[:3];assert t.count(a)==n,(nom,t.count(a),a[:100]);t=t.replace(a,b)
    fonc(nom,t)
# compteur de réponses par jour, pour le calendrier du bilan
fonc('dayCount',"""function dayCount(){const t=today(),A=S.act=S.act||{};if(!S.day||S.day.d!==t){if(S.day&&S.day.n)A[S.day.d]=Math.max(A[S.day.d]||0,S.day.n);S.day={d:t,n:0};const K=Object.keys(A);if(K.length>420)K.sort((a,b)=>a-b).slice(0,K.length-400).forEach(k=>delete A[k])}S.day.n++;A[t]=S.day.n;
  if(S.day.n===goal()){const z=S.dstreak||{last:-9,n:0};if(z.last!==t){z.n=z.last===t-1?z.n+1:1;z.last=t;S.dstreak=z}
    toast(`Objectif du jour atteint${S.dstreak.n>1?`, ${S.dstreak.n} jours d'affilée`:''}. Bravo !`)}}
""")
fonc('goalMark','');rx(r'goalMark\(\);?','')
# accueil
i,j=bloc('<section id="home" hidden>','</section>')
bip=s[i:j];k=bip.index('<div class="buddy" id="hoBuddy"');bip=bip[k:bip.index('<div id="homeCards">')].rstrip()
assert bip.endswith('</div></div>');bip=bip[:-6].replace('class="buddy"','class="buddy hobip"',1)
for a,b in (('▶️ ',ico('play')),('🎯 ',ico('target')),('✨ ',ico('bulb')),('👋 ',ico('info'))): assert bip.count(a)==1,a;bip=bip.replace(a,b)
s=s[:i]+f'''<section id="home" hidden>
  <div class="hogrid">
    <div class="card hosea" id="hoSea"></div>
    <div class="hoside">
      {bip}
      <div class="rack"><div class="rackt"><b>Mon parcours en 8 étapes</b><button class="link" data-h="parc">Tout voir</button></div><div id="hoRack"></div>
        <div class="rlg"><span><i class="ok"></i>leçon maîtrisée</span><span><i class="mi"></i>pratique à finir</span><span><i class="cur"></i>la prochaine</span></div></div>
    </div>
  </div>
  <div class="hocards" id="homeCards"></div>
</section>'''+s[j:]
fonc('homeRender',R('js/accueil.js'))
r("""if(P[p].k&&P[p].k!==k)note(P[p].k);""","""if(P[p].k&&P[p].k!==k)note(P[p].k);""")
dans('hoBipRender',("t=`🎯 Objectif du jour atteint, bravo ! Tu peux continuer pour consolider, ou te reposer : tu l'as bien mérité.`","t=`Objectif du jour atteint, bravo ! Continue si tu veux consolider, ou repose-toi : tu l'as mérité.`"),
 ("t=`Salut ! Je suis Bip. Ta séance du jour est prête, « ${P.lt||P.theme} ». Touche-moi si tu ne sais pas par quoi commencer.`","t='Ta séance est prête. Clique sur moi si tu ne sais pas par quoi commencer.'"),
 (" if(st>=2)t+=` 🔥 ${st} jours d'affilée.`;"," if(st>=2)t+=` ${st} jours d'affilée !`;"))
dans('hoBipAct',("Objectif atteint 🎯","Objectif atteint, bravo !"),("d'affilée 🔥.","d'affilée."),("une série de jours 🔥.","une série de jours."),("Touche-moi quand tu veux !","Clique sur moi quand tu veux !"))
dans('qBipAct',("objectif atteint 🎯","objectif atteint"))
dans('qBipAns',("` 🔥 ${n} bonnes réponses de suite !`","` ${n} bonnes réponses de suite !`"))
# parcours
i,j=bloc("const PSEM=['2','3','4','5'];\n","\n");s=s[:i]+s[j:]
fonc('parcHome',R('js/parcours.js'))
NOMS={'🖧':'net','🔌':'router','🐧':'linux','🖥️':'screen','🎓':'case','🧰':'sos','🧮':'calc','🃏':'cards','⌨️':'term','🔢':'hash','🧱':'layers','✍️':'pen','🎤':'mic','⏱️':'timer','📖':'book','❓':'quest','📝':'pen','✅':'award','🔁':'redo','🎯':'target','🛠️':'tools'}
for f in ('pracInfo','planBlock','planParc','planSteps'):
    t=fonc(f)
    for e,n in NOMS.items(): t=t.replace("'%s'"%e,"'%s'"%n)
    assert not re.search('[\U0001F000-\U0001FAFF\u2600-\u27BF\u23e9-\u23ff]',t),f
    fonc(f,t)
dans('parcOne',("${x.ok?'✓':x.ic}</span>","${svgI(x.ok?'check':x.ic)}</span>"),("<div class=\"pcrows\">${o.x.p.map","<div class=\"plsuite\">${o.x.p.map"),
 (" · ~${x.min} min</span></span><button class=\"btn\" data-pp"," </span></span><span class=\"mn\">${x.min} min</span><button class=\"btn\" data-pp"),
 ("<button class=\"btn\" id=\"pcBack\">← Tout le parcours</button><span class=\"empty\">Étape ${n}/${A.length}","<button class=\"btn\" id=\"pcBack\">${svgI('left')}Tout le parcours</button><span class=\"empty\">Étape ${n} sur ${A.length}"),
 ("aria-selected=\"${v===k}\"><span aria-hidden=\"true\">${parcDone(o,v)?'✓':j+1}</span>","aria-selected=\"${v===k}\" class=\"${parcDone(o,v)?'ok':''}\"><span aria-hidden=\"true\">${parcDone(o,v)?'✓':j+1}</span>"),
 ("<b>À la fin, tu sauras</b><ul>${o.x.sais.map(t=>`<li>${r.ok?'✓ ':''}${esc(t)}</li>`).join('')}</ul>","<b>À la fin, tu sauras</b><ul class=\"psav\">${o.x.sais.map(t=>`<li class=\"${r.ok?'ok':''}\">${svgI(r.ok?'check':'right')}<span>${esc(t)}</span></li>`).join('')}</ul>"),
 ("<button class=\"btn\">Envoyer</button>","<button class=\"btn\" aria-label=\"Envoyer\">${svgI('up')}</button>"))
# séance du jour
r('<div id="plBody" style="display:flex;flex-direction:column;gap:14px"></div>','<div id="plBody"></div>')
sj=R('js/seance.js');k=sj.index('function remCard()')
fonc('planRender',sj[:k]);fonc('remCard',sj[k:])
# bilan
i,j=bloc('  <div class="card bilanv" id="biCard">','<div class="niv-aide bilan" id="bilanT"></div>');t=s[i:j];assert t.count('<div')<=5,t[:400]
k=s.index('</div>',j)+6
s=s[:i]+'''  <div id="bilanS"></div>
  <div class="bigr"><div id="bilanA"></div><div id="bilanP"></div><div id="bilanB"></div><div id="bilanE"></div></div>
  <div id="bilanT"></div>'''+s[k:]
b=R('js/bilan.js');k=b.index('function bilan(){')
fonc('bilanTop',b[:k]);fonc('bilan',b[k:]+R('js/bulle.js'))
