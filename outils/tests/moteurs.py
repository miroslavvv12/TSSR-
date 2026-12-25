"""Teste les moteurs seuls, dans un Worker : pas de page, pas de document, pas de mémoire du navigateur.

    python outils/tests/moteurs.py
"""
import json, os, re, sys, tempfile
ICI = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(os.path.dirname(os.path.dirname(ICI)), 'source')
os.environ.setdefault('TSSR_PORT', '9347')
sys.path.insert(0, ICI)
sys.stdout.reconfigure(encoding='utf-8')
import cdp

lire = lambda f: open(f, encoding='utf-8').read()
cdp.HERE = os.path.join(tempfile.gettempdir(), 'tssr-essai', 'moteurs')
os.makedirs(cdp.HERE, exist_ok=True)
moteurs = '\n'.join(lire(os.path.join(SRC, f)) for f in json.loads(lire(os.path.join(SRC, 'moteurs.json'))))
faux = lire(os.path.join(ICI, 'faux_node.js'))
suites = ''.join('suite(%s,()=>{%s\n%s\n});\n' % (json.dumps(f), faux, lire(os.path.join(ICI, f))) for f in ('test_cisco.js', 'test_cisco_commandes.js', 'test_cisco_complements.js', 'test_lecture.js', 'test_comparer.js', 'test_dhcp_reseau.js', 'test_linux.js', 'test_labs_linux.js', 'test_labs_ps.js', 'test_droits.js', 'test_gpo.js', 'test_exploit.js', 'test_virtu.js'))
code = moteurs + '\n' + lire(os.path.join(ICI, 'moteurs.js')) + """
let o;const T=[];const suite=(nom,f)=>{o=[];const t=Date.now();try{f()}catch(e){o.push('ÉCHEC '+e.stack)}T.push([nom,Date.now()-t,o.join('\\n')])};
""" + suites + "testeMoteurs().then(r=>postMessage(JSON.stringify([T,r])),e=>postMessage(JSON.stringify([T,{n:{},mal:[e.stack]}])));"
mal = 0
p = cdp.Page(new=True)
try:
    p.go('about:blank')
    r = p.js("new Promise(oui=>{const w=new Worker(URL.createObjectURL(new Blob([%s],{type:'text/javascript'})));w.onmessage=e=>oui(e.data);w.onerror=e=>oui('PANNE '+e.message+' ligne '+e.lineno)})" % json.dumps(code))
    if not r.startswith('['):
        print(r)
        mal += 1
    else:
        T, r = json.loads(r)
        for nom, ms, txt in T:
            n = txt.count('ÉCHEC')
            mal += n
            print('-- %s : %s (%d ms)' % (nom, 'ok' if not n else '%d échec(s)' % n, ms))
            if n:
                print(txt[:3000])
        mal += len(r['mal'])
        print(', '.join('%d %s' % (v, k) for k, v in r['n'].items()), '; problèmes :', '\n'.join(sorted({re.sub(r' \{.*', '', x.split(chr(10))[0]) for x in r['mal']})) or 'aucun')
finally:
    cdp.ferme()
print('TOUT EST BON' if not mal else '%d ÉCHEC(S)' % mal)
sys.exit(1 if mal else 0)
