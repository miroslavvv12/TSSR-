"""Compare le vim simulé au vrai : les mêmes touches sur le même texte doivent donner le même texte et le même curseur.

    python outils/tests/vim_vrai.py            les cas de vim_vrai.txt, puis 1500 suites de touches tirées au hasard (toujours les mêmes)
    python outils/tests/vim_vrai.py 5 4000     une autre graine, un autre nombre

Le vrai vim est celui du système, ou celui de Git sous Windows. Il ne lit aucun réglage et n'écrit que dans un dossier temporaire.
"""
import json, os, random, re, shutil, subprocess, sys, tempfile
ICI = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(os.path.dirname(os.path.dirname(ICI)), 'source')
os.environ.setdefault('TSSR_PORT', '9349')
sys.path.insert(0, ICI)
sys.stdout.reconfigure(encoding='utf-8')
import cdp

lire = lambda f: open(f, encoding='utf-8').read()
git = shutil.which('git')
VIM = shutil.which('vim')
if os.name == 'nt':
    C = [os.path.join(os.path.dirname(os.path.dirname(git)), 'usr', 'bin', 'vim.exe')] if git else []
    C += [os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(git))), 'usr', 'bin', 'vim.exe')] if git else []
    VIM = next((x for x in C + [os.path.join(os.environ.get('ProgramFiles', 'C:/Program Files'), 'Git', 'usr', 'bin', 'vim.exe')] if os.path.exists(x)), VIM)
if not VIM:
    print('pas de vrai vim sur cette machine : comparaison impossible, rien n\'est vérifié')
    sys.exit(0)
CAS = []
for l in lire(os.path.join(ICI, 'vim_vrai.txt')).split('\n'):
    if l.strip() and l[0] != '#':
        t, k = l.split(' ⇒ ')
        CAS.append([t.replace('\\n', '\n').replace('\\t', '\t'), k])
FIXES = len(CAS)
R = random.Random(int(sys.argv[1]) if len(sys.argv) > 1 else 1)
TEXTES = ['un deux trois\nquatre, cinq (six)\n\n  sept huit\nneuf', 'port = 80\nnom = "srv web"\n# fin\n\n', 'a\n\n\nb c', 'Listen 80\n<Directory /var/www>\n\tOptions Indexes\n</Directory>\nListen 443\n', 'été à côté\nif (a[1] == {b}) { c(d); }\n', 'x']
MOUV = ['h', 'l', 'j', 'k', 'w', 'b', 'e', 'W', 'B', 'E', '0', '^', '$', 'G', 'gg', '{', '}', 'fe', 't ', 'Fu', 'T ', ';', ',', '%', 'ge', '2w', '3l', '2j', 'n', '*', '/e<CR>', '2G']
OBJ = ['iw', 'aw', 'i"', 'a"', 'ip', 'ap', 'iW']
EDIT = ['x', 'X', 'D', 'p', 'P', 'J', '~', 'rz', 'ihé<Esc>', 'a, <Esc>', 'Afin<Esc>', 'I# <Esc>', 'oneuf<CR>dix<Esc>', 'Ohaut<Esc>', 'dd', 'yy', 'cczz<Esc>', '2dd', '3x', 'yyp', 'ddp', 'u', 'u', '.', '<C-r>', 'sS<Esc>', '>>', '<lt><lt>', '2J', 'Rab<Esc>', 'Snouv<Esc>', '3iab<Esc>', '2oz<Esc>', ':s/e/E/<CR>', ':%s/n/N/g<CR>', ':2d<CR>', ':$<CR>', '2p', 'i<BS><Esc>', 'Cq<Esc>', 'guw', 'g~w', 'vey', 'vjd', 'Vjd', 'VjJ', 'vwc!<Esc>', 'V>', 'xp']
while len(CAS) < FIXES + (int(sys.argv[2]) if len(sys.argv) > 2 else 1500):
    k = ''
    for _ in range(R.randint(1, 6)):
        q = R.random()
        k += R.choice(MOUV) if q < .4 else R.choice(EDIT) if q < .8 else (R.choice('dcy') + R.choice(MOUV + OBJ + OBJ)).replace('*', 'w')
        if re.search(r'c(\d?[^c\s]|[fFtT].|gg|ge|i.|a.|/e<CR>|)$', k) and k[-1] != '>' and q >= .8 and 'c' in k[-8:]:
            k += 'xl<Esc>'
    CAS.append([R.choice(TEXTES), k])
TOUCHE = r'<(Esc|CR|BS|Del|Tab|Up|Down|Left|Right|Home|End|C-.|lt)>'
viml = lambda k: '"' + re.sub(TOUCHE.replace('<', '\x01', 1), r'\\<\1>', re.sub(TOUCHE, '\x01\\1>', k).replace('\\', '\\\\').replace('"', '\\"')) + '"'
with tempfile.TemporaryDirectory(prefix='tssr-vim-') as d:
    d = d.replace('\\', '/')
    with open(d + '/s.vim', 'w', encoding='utf-8', newline='\n') as f:
        f.write('scriptencoding utf-8\nset nocompatible encoding=utf-8 backspace=indent,eol,start nojoinspaces noswapfile viminfo= belloff=all nomore cmdheight=5 report=9999 shiftwidth=8 noexpandtab\nlet s:r=[]\n'
                'func! J(t,k)\n enew!\n setlocal ul=-1\n call setline(1,a:t)\n setlocal ul=1000\n call setreg(\'"\',"Z","c")\n let @/=""\n call setcharsearch({"char":""})\n call cursor(1,1)\n try\n  silent! call feedkeys(a:k,"tx")\n catch\n endtry\n call add(s:r,[getline(1,"$"),line("."),charcol(".")])\nendfunc\n')
        for t, k in CAS:
            f.write('call J(json_decode(%s),%s)\n' % ("'" + json.dumps(t.split('\n'), ensure_ascii=False).replace("'", "''") + "'", viml(k + '<Esc><Esc>')))
        f.write('call writefile([json_encode(s:r)],"%s/r.json")\nqa!\n' % d)
    r = subprocess.run([VIM, '-u', 'NONE', '-i', 'NONE', '-n', '-N', '--not-a-term', '-S', d + '/s.vim'], capture_output=True, stdin=subprocess.DEVNULL, timeout=90, env={**os.environ, 'LC_ALL': 'C.UTF-8', 'LANG': 'C.UTF-8', 'TERM': 'dumb'})
    if not os.path.exists(d + '/r.json'):
        print('le vrai vim n\'a rien rendu :', r.stdout.decode('utf-8', 'replace')[-600:], r.stderr.decode('utf-8', 'replace')[-600:])
        sys.exit(1)
    VRAI = json.loads(lire(d + '/r.json'))
code = '\n'.join(lire(os.path.join(SRC, f)) for f in json.loads(lire(os.path.join(SRC, 'moteurs.json'))) if 'linux' in f) + """
const V=LinuxSim.vim,S=%s,R=%s,mal=[];
S.forEach(([t,k],i)=>{let r;try{const v=V.neuf({nom:'f',d:t+'\\n'},()=>({}));v.R['"']={t:['Z']};V.tape(v,k+'<Esc><Esc>');r=[v.L,v.y+1,v.x+1]}catch(x){r=[String(x&&x.stack||JSON.stringify(x)),0,0]}if(JSON.stringify(r)!==JSON.stringify(R[i]))mal.push(`ÉCHEC ${JSON.stringify(t)} ⇒ ${k}\\n   vrai   ${JSON.stringify(R[i])}\\n   simulé ${JSON.stringify(r)}`)});
postMessage(JSON.stringify(mal))""" % (json.dumps(CAS), json.dumps(VRAI))
cdp.HERE = os.path.join(tempfile.gettempdir(), 'tssr-essai', 'vim_vrai')
os.makedirs(cdp.HERE, exist_ok=True)
p = cdp.Page(new=True)
try:
    p.go('about:blank')
    r = p.js("new Promise(oui=>{const w=new Worker(URL.createObjectURL(new Blob([%s],{type:'text/javascript'})));w.onmessage=e=>oui(e.data);w.onerror=e=>oui(JSON.stringify(['PANNE '+e.message+' ligne '+e.lineno]))})" % json.dumps(code))
finally:
    cdp.ferme()
mal = json.loads(r)
mal.sort(key=len)
print('\n'.join(mal[:45]))
print('%d suites de touches sur %d donnent le même résultat que le vrai vim' % (len(CAS) - len(mal), len(CAS)))
print('TOUT EST BON' if not mal else '%d ÉCHEC(S)' % len(mal))
sys.exit(1 if mal else 0)
