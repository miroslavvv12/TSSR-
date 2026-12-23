"""3e passe : new2.html -> new3.html. Ajoute « Mon parcours » et la séance du soir qui le suit."""
import json, re, shutil
s = open('new2.html', encoding='utf-8', newline='').read()
R = lambda f: open(f, encoding='utf-8').read()


def r(a, b, n=1):
    global s
    c = s.count(a)
    assert c == n, (c, a[:140])
    s = s.replace(a, b)


def between(a, b, new):
    """Remplace le texte de a (compris) à b (non compris)."""
    global s
    assert s.count(a) == 1, (s.count(a), a)
    i = s.index(a)
    s = s[:i] + new + s[s.index(b, i):]


# données et pages
r("<script>\n" + R('cas.js')[:60], "<script>\n" + R('parc1.js') + R('parc2.js') + R('parc3.js') + "</script>\n<script>\n" + R('cas.js')[:60])
r('<section id="plan" hidden>', '<section id="parc" hidden><div id="parcBody"></div></section>\n\n<section id="plan" hidden>')
r("</style>\n<script>\n/* Téléchargements", "</style>\n" + R('css3.css') + "<script>\n/* Téléchargements")

# menu : une rubrique « Mon parcours » avec deux onglets
r("{g:'plan',p:['plan']}", "{g:'plan',p:['parc','plan']}")
m = re.search(r'<button class="gb" data-grp="plan".*?</button>', s)
b = m[0].replace('📅', '🧭').replace('<span class="lb">Séance du jour</span>', '<span class="lb">Mon parcours</span>')
assert b != m[0]
r(m[0], b)
r('<div id="navPages" hidden>', '<div id="navPages" hidden><button data-tab="parc" data-sec="titre"><span class="ic" aria-hidden="true">🧭</span><span class="lb">Parcours</span></button>')
r("if(t==='cas')casRender();", "if(t==='cas')casRender();if(t==='parc')parcRender();")
r("$('#curTitle').textContent=gb&&t!=='home'?'· '+gb.textContent:'';navTabs()}", "$('#curTitle').textContent=gb&&t!=='home'?'· '+gb.textContent:'';navTabs();parcBack()}")
r('  <a id="backApp" class="backapp" href="./" hidden>← Mes cours</a>', '  <button id="parcBack" class="parcback" type="button" hidden>← <span class="lg">Revenir à </span>ma leçon</button>\n  <a id="backApp" class="backapp" href="./" hidden>← Mes cours</a>')

# code
r('function bilan(){', R('parc_ui.js') + "$('#parcBack').onclick=()=>{const o=parcGet(S.parc.back);if(o)parcOpen(o.id,parcRow(o.id).s)};\nfunction bilan(){")
between("function plan(){const t=today()", "function planCheck(){", R('plan3.js'))
between("function planRender(){", "function qRefresh(){", R('plan3_ui.js'))
r("  if(k==='sr')return nav('sr');\n  if(k==='cas')", "  const [kk,oid]=k.split('@');if(oid){const o=parcGet(oid);if(kk==='les')return parcOpen(oid,parcRow(oid).l?'e':'l');if(kk==='ver')return parcOpen(oid,'q');if(kk==='tes')return parcOpen(oid,'t');return kk==='p:w'?parcOpen(oid,'w'):pracGo(o,kk.slice(2))}\n  if(k==='sr')return nav('sr');\n  if(k==='cas')")
r("<p class=\"empty\">${nx?`Prochaine étape : ${esc(nx.t)}`:'Séance terminée", "<p class=\"empty\">${nx?nx.k.startsWith('les')&&nx.oid===P.les?'On commence par la leçon.':`Prochaine étape : ${esc(nx.t)}`:'Séance terminée")
r("||TssrCas.find(x=>!(casS().r[x.id]||{}).n?.length)||null}", "||parcAll().flatMap(o=>(o.x.p||[]).filter(k=>k.startsWith('cas:')).map(k=>TssrCas.find(x=>x.id===k.slice(4)))).find(x=>x&&!((casS().r[x.id]||{}).n||[]).length)||TssrCas.find(x=>!(casS().r[x.id]||{}).n?.length)||null}")
r("sur le thème « ${P.theme} »", "« ${P.lt||P.theme} »")
r("toast('📅 Soirée de révision terminée, bravo ! Repose-toi.')", "toast('Séance du soir terminée, bravo ! Repose-toi.')")

# accueil
r("const A=card('plan','--c-titre','Séance du jour',`<h3>${esc(P.theme)}</h3>${bar(k,L.length)}",
  "const pa=parcAll(),pn=pa.filter(o=>parcSt(o).ok).length,A=card('plan','--c-titre','Séance de ce soir',`<h3>${esc(P.lt||P.theme)}</h3>${bar(k,L.length)}<p style=\"margin:0\">Ton niveau : <strong>${esc(parcLvl())}</strong> · ${pn}/${pa.length} étapes. <button class=\"link\" data-h=\"parc\">Voir tout le parcours</button></p>")
r("!['plan','home','search','cas'].includes(lt)", "!['plan','parc','home','search','cas'].includes(lt)")
r("else{casS().cur=null;save();casRender()}}else nav(k)", "else{casS().cur=null;save();casRender()}}else if(k==='parc'){if(S.parc)S.parc.cur=null;nav('parc')}else nav(k)")
r("addEventListener('DOMContentLoaded',()=>{try{planCheck();", "addEventListener('DOMContentLoaded',()=>{try{if(S.pref.tab==='parc')parcRender();planCheck();")

# recherche
r("  if(typeof TssrCas!=='undefined')TssrCas.forEach(x=>I.push(", "  parcAll().forEach(o=>I.push({ty:'Leçon',ti:o.x.t,tx:o.x.t+' '+(o.proj?o.x.d+' '+o.x.l:o.x.sais.join(' ')+' '+JSON.stringify(o.x.b).replace(/[\\[\\]{}\"*]/g,' ')),body:o.proj?o.x.d:o.x.sais.join(' · '),go:()=>parcOpen(o.id),gl:o.proj?'Ouvrir le projet':'Ouvrir la leçon'}));\n  if(typeof TssrCas!=='undefined')TssrCas.forEach(x=>I.push(")
r("const ORD=['Mise en situation',", "const ORD=['Leçon','Mise en situation',")

# contrôle des numéros de questions cités par les leçons
i = s.index('/*QUIZ_DEBUT*/') + 14
Q = json.JSONDecoder().raw_decode(s[i:])[0]
T = {}
for q in Q:
    T.setdefault(q['t'], []).append(q)
src = R('parc1.js') + R('parc2.js') + R('parc3.js')
for v in re.findall(r"\bv: \{('.*?)\}, p:", src):
    for t, L in re.findall(r"'([^']+)': \[([0-9, ]+)\]", v):
        assert t in T, t
        assert max(map(int, L.split(','))) < len(T[t]), (t, L)
for t in re.findall(r"\bth: '([^']+)'", src):
    assert t in T, t

open('new3.html', 'w', encoding='utf-8', newline='').write(s)
shutil.copy('new3.html', '../essai/net_test.html')
print(len(s), 'leçons', len(re.findall(r"^\{id: '", src, re.M)))
