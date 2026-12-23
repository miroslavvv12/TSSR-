s=open('live.html',encoding='utf8').read(); css=open('pc.css',encoding='utf8').read()
i=s.rindex('</body>'); s=s[:i]+'<style>\n'+css+'</style>\n'+s[i:]
open('new.html','w',encoding='utf8').write(s)
W='../essai'
mock="""<script>window.claude={use:async n=>{if(n==='user')return{id:async()=>'u1'};if(n==='db')return{doc:p=>({set:async d=>{}}),collection:p=>({onSnapshot:(f)=>{setTimeout(()=>f({metadata:{fromCache:false},docs:[]}),30);return()=>{}}})};return null}};</script>"""
open(W+'/ui_new.html','w',encoding='utf8').write(s.replace('<body>','<body>'+mock,1))
