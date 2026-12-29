"""Teste les moteurs seuls, dans un Worker : pas de page, pas de document, pas de mémoire du navigateur.

    python outils/tests/moteurs.py
"""
import json, os, re, sys, tempfile, time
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
# « fichier#2 » : la deuxième partie d'une suite trop longue. Les plus longues d'abord.
suites = ['suite(%s,()=>{%s%s\n%s\n});\n' % (json.dumps(f), 'const PARTIE=%s;' % f.split('#')[1] if '#' in f else '', faux, lire(os.path.join(ICI, f.split('#')[0]))) for f in ('test_comparer.js#1', 'test_comparer.js#2', 'test_comparer.js#3', 'test_cisco.js', 'test_cisco_commandes.js', 'test_cisco_complements.js', 'test_securite_switch.js', 'test_administrer.js', 'test_ipv6.js', 'test_vpn.js', 'test_labs_switch.js', 'test_labs_admin.js', 'test_labs_ipv6.js', 'test_labs_vpn.js', 'test_pannes_reseau.js', 'test_labs_pannes.js', 'test_routes.js', 'test_mes_tp.js', 'test_cibles.js', 'test_lecture.js', 'test_inspecteur.js', 'test_dhcp_reseau.js', 'test_linux.js', 'test_labs_linux.js', 'test_labs_ps.js', 'test_droits.js', 'test_gpo.js', 'test_exploit.js', 'test_virtu.js', 'test_parefeu.js', 'test_comptes.js', 'test_entreprise.js', 'test_matinee.js', 'test_technicien.js', 'test_sans_filet.js', 'test_administrateur.js', 'test_brouillon.js', 'test_sujets.js')]
# chaque suite dans son Worker, quatre à la fois : elles ne dépendent pas les unes des autres
avant = moteurs + '\n' + lire(os.path.join(ICI, 'moteurs.js')) + """
let o;const T=[];const suite=(nom,f)=>{o=[];const t=Date.now();try{f()}catch(e){o.push('ÉCHEC '+e.stack)}T.push([nom,Date.now()-t,o.join('\\n')])};
"""
fin = "postMessage(JSON.stringify([T,{n:{},mal:[]}]));"
codes = [s + fin for s in suites] + ["testeMoteurs().then(r=>postMessage(JSON.stringify([T,r])),e=>postMessage(JSON.stringify([T,{n:{},mal:[e.stack]}])));"]
mal = 0
p = cdp.Page(new=True)
try:
    p.go('about:blank')
    p.js("""(()=>{const A=%s,C=%s,R=window.R=C.map(()=>null);let k=0;
      const suivant=()=>{const i=k++;if(i>=C.length)return;const w=new Worker(URL.createObjectURL(new Blob([A,C[i]],{type:'text/javascript'}))),fin=x=>{if(R[i]!==null)return;R[i]=x;w.terminate();suivant()};
        w.onmessage=e=>fin(e.data);w.onerror=e=>fin('PANNE '+e.message+' ligne '+e.lineno)};
      for(let i=0;i<4;i++)suivant();return 1})()""" % (json.dumps(avant), json.dumps(codes)))
    limite = time.time() + 420
    while time.time() < limite and p.js("R.includes(null)"):
        time.sleep(.5)
    for i, r in enumerate(json.loads(p.js("JSON.stringify(R)"))):
        if not r or not r.startswith('['):
            print(r or 'ÉCHEC : trop long, partie %d' % (i + 1))
            mal += 1
            continue
        T, r = json.loads(r)
        for nom, ms, txt in T:
            n = txt.count('ÉCHEC')
            mal += n
            print('-- %s : %s (%d ms)' % (nom, 'ok' if not n else '%d échec(s)' % n, ms))
            if n:
                print(txt[:3000])
        mal += len(r['mal'])
        if r['n'] or r['mal']:
            print(', '.join('%d %s' % (v, k) for k, v in r['n'].items()), '; problèmes :', '\n'.join(sorted({re.sub(r' \{.*', '', x.split(chr(10))[0]) for x in r['mal']})) or 'aucun')
finally:
    cdp.ferme()
print('TOUT EST BON' if not mal else '%d ÉCHEC(S)' % mal)
sys.exit(1 if mal else 0)
