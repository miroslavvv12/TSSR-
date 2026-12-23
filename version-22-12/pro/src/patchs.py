# ---------- défilement : le volet actif, plus la fenêtre ----------
rx(r'window\.scrollTo\(\{ ?top: ?0 ?\}\)','vHaut()');rx(r'window\.scrollTo\(0,0\)','vHaut()')
r(',y=scrollY;r.q=r.q||{}',',y=vY();r.q=r.q||{}');r('parcRender();window.scrollTo({top:y})','parcRender();vHaut(y)')
r('const y=scrollY;const n=exNote()','const y=vY();const n=exNote()');r('exRender();scrollTo(0,y)','exRender();vHaut(y)')
r('const sc=window.scrollY,op=','const sc=vY(),op=');r('const sc=window.scrollY;vmRender();window.scrollTo({top:sc})','const sc=vY();vmRender();vHaut(sc)');r('window.scrollTo({top:sc})','vHaut(sc)')
r('if(e.clientY<150)window.scrollBy(0,-10);else if(e.clientY>innerHeight-60)window.scrollBy(0,10);','if(e.clientY<170)vPar(-10);else if(e.clientY>innerHeight-60)vPar(10);')

# ---------- modes de questions ----------
r("""function qApply(){const fc=qMode==='cartes',or=qMode==='oral',bi=qMode==='bilan',fi=qMode==='fiche'||bi||or,ex=qMode==='exam'||fi,o=qMode==='ouv',rv=qMode==='rev'||ex;$('#quiz .qtop').hidden=bi||qMode==='fiche';$('#qFiltres').hidden=rv;$('#exCard').hidden=qMode!=='exam';$('#fiCard').hidden=qMode!=='fiche';$('#biCard').hidden=!bi;$('#orCard').hidden=!or;$('#qEnd').hidden=true;$('#oqEnd').hidden=true;$('#fcEnd').hidden=true;$('#fcCard').hidden=!fc;revCount();$('#qcmCard').hidden=o||ex||fc;$('#qCount').hidden=o||ex||fc;$('#quiz .kb').hidden=o||ex||fc;$('#fcCard .kb').hidden=!fc;$('#oqCard').hidden=!o;$('#oqCount').hidden=!o;
  $$('#quiz [data-score="quiz"]').forEach(e=>e.hidden=o);$$('#quiz [data-score="ouv"]').forEach(e=>e.hidden=!o);qRefresh()}""",
"""/* QCM, cartes, questions ouvertes et révisions partagent la section #quiz ; fiches, examen, entretien et bilan ont la leur. */
const QZ=['qcm','cartes','ouv','rev'];
function qApply(){revCount();if(QZ.includes(qMode)||!qApply.fait){qApply.fait=1;const m=QZ.includes(qMode)?qMode:'qcm',fc=m==='cartes',o=m==='ouv',rv=m==='rev';$('#qFiltres').hidden=rv;$('#qEnd').hidden=true;$('#oqEnd').hidden=true;$('#fcEnd').hidden=true;$('#fcCard').hidden=!fc;$('#qcmCard').hidden=o||fc;$('#qCount').hidden=o||fc;$('#quiz>.kb').hidden=o||fc;$('#oqCard').hidden=!o;$('#oqCount').hidden=!o;
  $$('#quiz [data-score="quiz"]').forEach(e=>e.hidden=o);$$('#quiz [data-score="ouv"]').forEach(e=>e.hidden=!o)}qRefresh()}""")
r("if(qMode!=='exam'||!S.exam||S.exam.done){clearInterval(exTimer);return}","if(!Volet.vu('quiz:exam')||!S.exam||S.exam.done){clearInterval(exTimer);return}")
r("OR.phase!=='q'||qMode!=='oral'","OR.phase!=='q'||!Volet.vu('quiz:oral')")
r("setQMode('qcm');vHaut()","navBtn('quiz:qcm').click()")
# ---------- menu, retour à la leçon, démarrage ----------
r("on=!!o&&!['parc','plan','home'].includes(S.pref.tab);b.hidden=!on","on=!!o&&!['parc','plan','home'].includes(S.pref.tab)&&!Volet.vu('parc');b.hidden=!on")
ote("<script>\n/* Menu : ouvre la section de la page en cours, garde en mémoire les sections ouvertes","</script>\n")
r("errCount();tmTick()}catch(e){}});","errCount();tmTick();Volet.reprise()}catch(e){}});")
# le script principal est dans une fonction : les labs ont besoin de ces aides
r("const vPar=d=>","Object.assign(window,{Volet,toast,vHaut:y=>vHaut(y)});\nconst vPar=d=>")
# ---------- labs : taille du texte, plein écran ----------
i=s.index("<script>\n/* Labs : taille du texte (A− / A+");j=s.index("</script>",i)
s=s[:i]+'<script>\n'+R('js/labs.js')+s[j:]
_t=s.split('<title>',1)[1].replace(R('js/cadre.js'),'')
for m in re.finditer(r'(window\.)?scroll(To|By)\(\s*[0{]|scrollY',_t): print('DEFILEMENT NON REPRIS',_t[max(0,m.start()-80):m.end()+60])
