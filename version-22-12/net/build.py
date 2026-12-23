import sys,shutil
sys.path.insert(0,'.')
import eng
s=open('../ui/new.html',encoding='utf-8').read()
R=lambda f:open(f,encoding='utf-8').read()
def r(a,b):
    global s
    c=s.count(a)
    assert c==1,(c,a[:120])
    s=s.replace(a,b)
eng.patch(r)
r("DHCP activé. . . . . . . . . . . . . . : ${d.dhcp ? 'Oui' : 'Non'}","DHCP activé. . . . . . . . . . . . . . : ${d.dhcp && d.role !== 'srv' ? 'Oui' : 'Non'}")
r("if (!d.dhcp) return { out: \"L'opération a échoué","if (!d.dhcp || d.role === 'srv') return { out: \"L'opération a échoué")
r("if (d.dhcp) { for (const r of Object.values(N.devs)) if (r.leases)","if (d.dhcp && d.role !== 'srv') { for (const r of Object.values(N.devs)) if (r.leases)")
r("d.gw = g; d.dhcp = false; d.arp = {};","d.gw = g; if (d.role !== 'srv') d.dhcp = false; d.arp = {};")
r("arp -d, curl http://<IP>,","arp -d, nslookup <nom>, curl http://<IP ou nom>,")
r('<section id="linux" hidden>',R('sec.html')+'<section id="linux" hidden>')
r('<button data-tab="cisco" data-sec="prat">','<button data-tab="netlab" data-sec="prat"><span class="ic" aria-hidden="true">🖧</span><span class="lb">Monter un réseau</span></button><button data-tab="cisco" data-sec="prat">')
r('    <div class="sclist" id="ciLabs"></div>','    <button class="sc" id="ciToNet" style="border-width:2px"><small>Nouveau</small><b>Monter un réseau toi-même</b><small>Pose les appareils, branche les câbles et suis les paquets sur le plan</small></button>\n    <div class="sclist" id="ciLabs"></div>')
r("cisco:'prat',clib:'prat',linux:'prat',sr:'prat',ports:'memo'","cisco:'prat',netlab:'prat',clib:'prat',linux:'prat',sr:'prat',ports:'memo'")
r("const SYNC_KEYS=['tssr-entrainement','tssr-cisco',","const SYNC_KEYS=['tssr-entrainement','tssr-cisco','tssr-netlab',")
r("const KEYS=['tssr-entrainement','tssr-cisco',","const KEYS=['tssr-entrainement','tssr-cisco','tssr-netlab',")
r("['ciBack','lxBack']","['ciBack','lxBack','nlBack']")
i=s.index("window.CiscoUI = { ctx()"); j=s.index("</script>",i)
s=s[:j]+R('exos.js')+R('ui.js')+s[j:]
i=s.index(".sc[aria-current=\"true\"]{border:2px solid var(--fg)}")
s=s[:i]+R('css.css')+s[i:]
open('new.html','w',encoding='utf-8',newline='').write(s)
WS='../essai/net_test.html'
shutil.copy('new.html',WS); print(len(s))
