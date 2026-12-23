import sys
p=sys.argv[1]
s=open(p+'/boot_new.html',encoding='utf-8',newline='').read()
a='function bilan(){'
assert s.count(a)==1
s=s.replace(a,"window.__T=c=>eval(c);window.$1=q=>document.querySelector(q);window.$2=q=>[...document.querySelectorAll(q)];window.go=(t,qm)=>$1(`#navPages [data-tab=\"${t}\"]`+(qm?`[data-qm=\"${qm}\"]`:'')).click();\n"+a)
i=s.rindex('</body>') if '</body>' in s else len(s)
open(p+'/boot_test.html','w',encoding='utf-8',newline='').write(s[:i]+'<script>'+open(p+'/sim.js',encoding='utf-8').read()+'</script>'+s[i:])
