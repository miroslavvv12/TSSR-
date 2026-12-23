# reprend les anciennes règles propres à une page ou à un lab : largeurs mesurées sur le volet, plus de barres de couleur ni de capitales
import re
src=open('all.css',encoding='utf-8').read()
src=src[src.index('/* ######## STYLE 1'):src.index('/* ######## STYLE 9')]
src=re.sub(r'/\*.*?\*/','',src,flags=re.S)
def parse(t):
    out=[];i=0
    while 1:
        j=t.find('{',i)
        if j<0: break
        sel=t[i:j].strip();d=1;k=j+1
        while d: 
            c=t[k];d+=(c=='{')-(c=='}');k+=1
        body=t[j+1:k-1]
        if sel.startswith('@'):
            out.append((sel,parse(body) if not sel.startswith('@keyframes') else body))
        else: out.append((sel,body.strip()))
        i=k
    return out
KEEP=re.compile(r'''(\.ti-|\#tiBody|\#orBody|\.orclock|\.ortip|\.fiche-int|\.seres|\.gllist|\.sehit|\.glterm|\#glLet|\.dpform|\.dpex|\#qrZone|\.qrimg|\.qrvid|\.qrgrid
 |\.fcface|\#fcAct|\.ecfdays|\.ecfck|\.ecfnav|\.errc|\#ecfTimer|\.dec-|\.cnlv|\.cnlog|\.filtres|\.fsum|\.bilanv|\.drill|\.fiche|\.exam|\.niv-aide|\.nivlab|\.couv|\.sync|\.repform|\#repList
 |\.ci-|\#soirs|\#vm\b|\.term|\.rc\b|\.rc-|\#ciDevs|\.hud|\.clock|\.pts|\.streak|\.tbar|\.labpick|\.labview|\.curtask|\.curlinks|\.labnav|\.labtools
 |\.nl-|\#nl|\.hal|\.ticket|\.ctx|\.tests|\.btn\.test|\.log\b|\.cmdline|\.out\b|\.cas|\#casBody|\.ps?bar\b|\.psteps|\.pgrid|\.plec|\.pimg|\.pcode|\.ptab|\.pflow|\.ppie|\.pq|\.pres|\.pside|\#paForm|\#paIn|\#paOut|\.paans
 |\.rz|\.vf|\#vfBody|\#reseau|\.ws-|\#ws|\#clib|\.missed)''',re.X)
DROP=re.compile(r'data-look|(^|\s)(header|\.side|\.backapp|\.card\.sync|main)\b|labfull|^\.wrap|\.opt\.out|\.vfb|\.vfs|\.log-|print|^\.streak$|\.sclist|\.fb\.rzmsg|^\.castx|^\.bilan|\.niv-aide\s*\{')
BP={'1000':764,'1024':788,'1500':1264}
def at(s):
    m=re.fullmatch(r'@media\s*\(\s*min-width:\s*(1000|1024|1500)px\s*\)',s)
    if m: return '@container page (min-width:%dpx)'%BP[m[1]]
    m=re.fullmatch(r'@media\s*\(\s*max-width:\s*(\d+(?:\.\d+)?)px\s*\)',s)
    if m:
        n=float(m[1])
        if n>1000: n=787.98
        elif n>900: return s
        return '@container page (max-width:%spx)'%(('%.2f'%n).rstrip('0').rstrip('.'))
    return s
def decl(b):
    b=re.sub(r'text-transform:uppercase;?','',b);b=re.sub(r'letter-spacing:[^;}]+;?','',b)
    b=re.sub(r'border-left:\d(?:\.\d)?px (?:solid|dashed) var\(--(?:accent|fg|line)\);?','',b)
    b=re.sub(r'border-left-(?:style|width|color):[^;}]+;?','',b)
    def fs(m):
        v=float(m[2]);n=v
        if v<13.5: n=13.5 if 'mono' in m[0] else 14
        return m[1]+('%g'%n)+'px'+m[3]
    b=re.sub(r'(font(?:-size)?:(?:[\w ]*? )?)(\d+(?:\.\d+)?)px((?:/[\d.a-z]+)?[^;}]*)',fs,b)
    b=re.sub(r'(calc\()(1[12](?:\.\d+)?|13)px\*',lambda m:m[1]+'13.5px*',b)
    b=b.replace('border-radius:0 8px 8px 0','border-radius:var(--r)').replace('border-radius:0 6px 6px 0','border-radius:10px')
    b=re.sub(r'border-radius:(8|10)px',r'border-radius:10px',b)
    b=re.sub(r'(border(?:-[a-z]+)?:)1(?:\.5)?px solid var\(--fg\)',r'\1 1px solid var(--line2)',b)
    b=re.sub(r'(border(?:-[a-z]+)?:)(?:1\.5|2|1)px dashed var\(--fg\)',r'\1 1px dashed var(--line2)',b)
    return b.strip().strip(';')
def emit(rs,ind=''):
    o=[]
    for s,b in rs:
        if isinstance(b,list):
            if 'print' in s: continue
            x=emit(b,ind+'  ')
            if x: o.append(ind+at(s)+'{\n'+x+'\n'+ind+'}')
            continue
        if s.startswith('@keyframes'): o.append(ind+s+'{'+b+'}');continue
        parts=[p.strip() for p in re.split(r',(?![^(]*\))',s)]
        p2=[p for p in parts if KEEP.search(p) and not DROP.search(p)]
        if not p2: continue
        d=decl(b)
        if d: o.append(ind+','.join(p2)+'{'+d+'}')
    return '\n'.join(o)
R=parse(src);css=emit(R)
css=re.sub(r'top:70px','top:0',css);css=css.replace('calc(100vh - 86px)','calc(100cqh - 32px)').replace('calc(100vh - 90px)','calc(100cqh - 32px)')
open('src/0_ancien.css','w',encoding='utf-8',newline='\n').write('/* ---------- règles propres aux pages et aux labs (reprises, puis retouchées plus bas) ---------- */\n'+css+'\n')
print(len(css),css.count('\n'))
kf=set(re.findall(r'@keyframes (\w+)',css));print(kf)
