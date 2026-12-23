"""Construit une page de test à côté d'une version construite : __T('code') évalue du code dans l'appli, go('page') ouvre une page.

    python outils/tests/page_de_test.py DOSSIER
"""
import os, sys
d = sys.argv[1]
s = open(os.path.join(d, 'entrainement.html'), encoding='utf-8', newline='').read()
a, b = 'function bilan(){', "<script>try{const P="
assert s.count(a) == 1 and s.count(b) == 1
s = s.replace(a, "window.__T=c=>eval(c);window.go=(t,qm)=>document.querySelector(`#navPages [data-tab=\"${t}\"]`+(qm?`[data-qm=\"${qm}\"]`:'')).click();\n" + a)
s = s.replace(b, "<script>window.__er=[];addEventListener('error',e=>__er.push(e.message));if(!/garde/.test(location.search))localStorage.clear();addEventListener('click',()=>window.Porte&&Porte.ouvre(),true);</script>\n" + b)
open(os.path.join(d, 'essai.html'), 'w', encoding='utf-8', newline='').write(s)
