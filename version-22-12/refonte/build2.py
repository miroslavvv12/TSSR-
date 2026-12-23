"""2e passe : prend new.html (sortie de build.py) et allège les pages. Écrit new2.html et la copie de test."""
import re, shutil
s = open('new.html', encoding='utf-8', newline='').read()
R = lambda f: open(f, encoding='utf-8').read()

def r(a, b, n=1):
    global s
    c = s.count(a)
    assert c == n, (c, a[:140])
    s = s.replace(a, b)

def cut(a, b):
    """Retire le texte de a (compris) à b (non compris)."""
    global s
    assert s.count(a) == 1, (s.count(a), a)
    i = s.index(a)
    s = s[:i] + s[s.index(b, i):]

def cutline(a):
    global s
    assert s.count(a) == 1, (s.count(a), a)
    i = s.index(a)
    s = s[:i] + s[s.index('\n', i) + 1:]

r("tmTick();fatCount()}", "tmTick()}")
cut("/* ---------- 🔋 Mon rythme du soir", "/* ---------- 🖥️ Labs réels guidés")
cut("/* ---------- Plan de révision (PC seulement)", "/* ---------- Carnet d'erreurs (PC)")
cut("/* 🔋 Mon rythme du soir */\n", "/* 🌙 Mes 15 soirs */")
r("try{window.TSSRFatLab()}catch(x){}", "")
r("try{ecfTally(m)}catch(e){}", "")
s, n = re.subn(r"try\{ecfMark\([^{}]*?\)\}catch\(\w\)\{\}", "", s)
assert n == 4, n

# en-têtes de page : le nom est déjà dans l'onglet
for sec, cnt in (('Labs Cisco', 'ciCount'), ('Labs Linux', 'lxCount'), ('Constructeur de réseau', 'nlCount')):
    m = re.search(r'<div class="bar"><span class="eyebrow">' + sec + r'</span>(<span class="empty" id="' + cnt + r'"></span>)</div>\r?\n    <p class="empty" style="margin:0">(.*?)</p>', s)
    assert m, sec
    s = s[:m.start()] + f'<div class="lead"><p>{m[2]}</p>{m[1]}</div>' + s[m.end():]
cutline('    <button class="sc" id="ciToNet"')
r('<span class="eyebrow">Ports et protocoles</span>', '')
r('<span class="eyebrow">Dépannage par scénario</span>', '')
r(" Ta progression est enregistrée sur cet appareil.</p>", "</p>", 2)
r("""<p class="foot">Progression enregistrée sur cet appareil (et dans le code « Transférer ma progression »).<\\/p>""", "")
r("Progression enregistrée sur cet appareil (et dans le code « Transférer ma progression »). Les entreprises", "Les entreprises")
r("<details open><summary>Planning conseillé (", "<details><summary>Planning conseillé (")
cutline("""    <p class="empty" style="margin:0">Tu réponds aux QCM d'un clic ; pour""")
r("$('#curTitle').textContent=cur&&t!=='home'?'· '+cur.querySelector('.lb').textContent.trim():'';navTabs()",
  "const gn=(navGrp(navKey())||{}).g,gb=$(`#sideNav .gb[data-grp=\"${gn}\"] .lb`);$('#curTitle').textContent=gb&&t!=='home'?'· '+gb.textContent:'';navTabs()")
r("G=navGrp(k),T=$('#subTabs');", "G=navGrp(k),T=$('#subTabs');document.body.dataset.pg=k;")

# accueil : salut et Bip sur la même ligne
r('<div class="hello2"><h2 class="hi" id="homeHi">Bonjour</h2><span class="sub">Voici ce que je te propose aujourd\'hui.</span></div>', '<h2 class="hi" id="homeHi">Bonjour</h2>')
r('<span class="lb">Accueil</span> <span class="cnt" id="goalCnt"></span>', '<span class="lb">Accueil</span>')

# rien à revoir : ni bouton ni Bip dans le vide
r("if(!pool.length){$('#qHint').hidden=true;", "$('#qcmCard').classList.toggle('vide',!pool.length);if(!pool.length){$('#qHint').hidden=true;")
r("Rien à revoir aujourd\\'hui. Reviens demain, ou continue en mode QCM pour voir de nouvelles questions.",
  "Rien à revoir aujourd\\'hui. Pour découvrir de nouvelles questions, ouvre l\\'onglet QCM.")

# bilan : résumé en haut ; le détail par compétence est dans « Mon titre »
cut('    <h2>Couverture du titre TSSR', '  </div>\n  <div class="card" id="qcmCard">')
i = s.index("function couverture(){")
j = s.index("\n}\n", i) + 3
s = s[:i] + s[j:]
r("(bilan(),couverture())", "(bilan(),bilanTop())")
r('<h2>Mon bilan : points forts et points faibles</h2>', '<div id="bilanS"></div><h2>Points forts et points faibles</h2>')
r("function bilan(){", R('bilan.js') + "function bilan(){")

# mon titre : accès direct aux mises en situation du bloc
r('data-m="exam">Examen blanc de ce bloc</button></div>', 'data-m="exam">Examen blanc de ce bloc</button><button class="btn" data-cb="${i+1}">Mises en situation de ce bloc</button></div>')
r("  $$('#tiBody [data-q]').forEach(", "  $$('#tiBody [data-cb]').forEach(b=>b.onclick=()=>{const C=casS();C.b=b.dataset.cb;C.cur=null;save();$('#navPages button[data-tab=\"cas\"]').click()});\n  $$('#tiBody [data-q]').forEach(")

# séance du jour : une mise en situation une fois sur trois
r("fin:S.planN%2?'oral':'dep',due", "fin:['cas','oral','dep'][S.planN%3],due")
r("  else add(4,{k:'dep',ic:'🧰'", "  else if(P.fin==='cas')add(4,{k:'cas',ic:'🎓',t:'Une mise en situation type TSSR',sub:'Documents, questions, réponse rédigée. Va jusqu\\'à ta note sur 20.',min:20,ok:c.cas>=1});\n  else add(4,{k:'dep',ic:'🧰'")
r("  if(k==='sr')return nav('sr');\n", "  if(k==='sr')return nav('sr');\n  if(k==='cas'){nav('cas');const x=casNext();return x&&casOpen(x.id)}\n")
r("slice(0,10);save()}\nfunction casRender", "slice(0,10);if(S.plan&&S.plan.d===today())S.plan.c.cas=1;save();planCheck()}\nfunction casRender")

# l'accueil n'affiche plus de rappel de sauvegarde
s, n = re.subn(r"télécharge aussi une sauvegarde dans un fichier chaque semaine \(l'accueil te [^)]*\)", "télécharge aussi une sauvegarde dans un fichier de temps en temps", s)
assert n == 1, n
r("<script>\n/* Téléchargements", R('css2.css') + "<script>\n/* Téléchargements")

open('new2.html', 'w', encoding='utf-8', newline='').write(s)
shutil.copy('new2.html', '../essai/net_test.html')
for w in ('ecfMark', 'ecfTally', 'ecfHome', 'ecfSt(', 'fatS(', 'fatHM', 'fatCount', 'TSSRFatLab', 'couvT', 'couverture()'):
    if w in s:
        print('reste', w, s.count(w))
print(len(s))
