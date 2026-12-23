# new4.html (en ligne) -> new5.html : Windows Server simulé, étape 1
s=open('new4.html',encoding='utf-8',newline='').read()
R=lambda f:open('../ws/'+f,encoding='utf-8').read()
def r(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:90]); s=s.replace(a,b)
js=''.join(R(f) for f in('ad.js','ps1.js','ps2.js','mis.js','ui.js'))
assert '</script' not in js.lower()
r('<section id="linux" hidden>',R('sec.html').strip()+'\n\n<section id="linux" hidden>')
# la section est placée avant le script A-/A+ des labs ; le moteur vient juste après ce script
a='''  apply(); fitSoon();\n})();\n</script>\n'''
r(a,a+'<script>\n'+js+'</script>\n')
r("'tssr-netlab','tssr-linux','tssr-ciscolib-fav'","'tssr-netlab','tssr-linux','tssr-winsrv','tssr-ciscolib-fav'",2)
r("[...SYNC_KEYS,'tssr-lab-vue',","[...SYNC_KEYS,'tssr-lab-vue','tssr-winsrv-run',")
r("{g:'sys',p:['linux','vm','cmd']}","{g:'sys',p:['winsrv','linux','vm','cmd']}")
b='<button data-tab="linux" data-sec="prat">'
r(b,'<button data-tab="winsrv" data-sec="prat"><span class="ic" aria-hidden="true">🪟</span><span class="lb">Windows Server</span></button>'+b)
r("linux:'prat',sr:'prat'","linux:'prat',winsrv:'prat',sr:'prat'")
r("['ciBack','lxBack','nlBack']","['ciBack','lxBack','nlBack','wsBack']")
r("  I.forEach(e=>e.n=nk(e.tx));return SIDX=I}","  WsMis.L.forEach(m=>I.push({ty:'Windows Server',ti:m.t,tx:'Windows Server Active Directory '+m.t+' '+m.ctx+' '+m.T.map(t=>t.t).join(' '),body:m.ctx,go:()=>{$('#navPages button[data-tab=\"winsrv\"]').click();WinSrv.open(m.id)},gl:'Ouvrir la mission'}));\n  I.forEach(e=>e.n=nk(e.tx));return SIDX=I}")
r("'Lab Cisco','Lab Linux','Dépannage'","'Lab Cisco','Lab Linux','Windows Server','Dépannage'")
r("</style>\n<script>\n/* Téléchargements","</style>\n<style>\n"+R('ws.css')+"</style>\n<script>\n/* Téléchargements")
open('new5.html','w',encoding='utf-8',newline='').write(s);print('ok',len(s))
