# noms utilisés mais définis nulle part (script principal et fichiers) : le moteur les signale par une analyse des identifiants globaux lus
import re,sys
s=open('new6.html',encoding='utf-8').read()
import glob
js='\n'.join(re.findall(r'<script>(.*?)</script>',s,re.S))+'\n'.join(open(f,encoding='utf-8').read() for f in glob.glob('js/*.js') if 'qr-' not in f and 'soirs-' not in f)
defs=set(re.findall(r'(?:function|const|let|var|class)\s+([A-Za-z_$][\w$]*)',js))|set(re.findall(r'[,;{(]\s*([A-Za-z_$][\w$]*)\s*=(?![=>])',js))|set(re.findall(r'window\.([A-Za-z_$][\w$]*)\s*=',js))|set(re.findall(r'\b([A-Za-z_$][\w$]*)\s*=>',js))|set(re.findall(r'^\s*(?:async\s+)?([A-Za-z_$][\w$]*)\([^)]*\)\s*\{',js,re.M))
app=set(re.findall(r'(?<![\w$.\'"`-])([a-z][A-Za-z0-9_$]{2,})\(',js))
kw={'function','return','typeof','catch','while','switch','await','super','void'}
for n in sorted(app-defs-kw):
    k=[m.start() for m in re.finditer(r'(?<![\w$.\'"`-])'+re.escape(n)+r'\(',js)]
    print(n,len(k),'|',js[max(0,k[0]-40):k[0]+50].replace('\n',' '))
