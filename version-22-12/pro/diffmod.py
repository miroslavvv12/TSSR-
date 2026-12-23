# lignes qui changent entre la version en ligne et la nouvelle, dans les moteurs (labs, Windows Server, bibliothèque, atelier)
import re,difflib,glob,sys
o=open('../refonte/new5.html',encoding='utf-8').read()
def bloc(nom):
    if nom=='labs': i=o.index('/*LINUX_DEBUT*/')
    elif nom=='winsrv': i=o.index('const WsMis=(()=>{');i=o.rindex('<script>',0,i)+9
    elif nom=='clib': i=o.index('window.CLIB=(function(){')
    elif nom=='atelier': i=o.index('window.ECF_DATA = [');i=o.rindex('<script>',0,i)+9
    elif nom=='soirs': i=o.index('/*SOIRS_DEBUT*/');return o[i:o.index('/*SOIRS_FIN*/',i)]
    return o[i:o.index('</script>',i)]
for nom in sys.argv[1:]:
    a=bloc(nom).split('\n');b=open(glob.glob(f'js/{nom}-*.js')[0],encoding='utf-8').read().split('\n')
    n=0;L=[]
    for l in difflib.unified_diff(a,b,lineterm='',n=0):
        if l[:3] in('---','+++'): continue
        if l[0]=='@': L.append(l)
        elif l[0] in '+-': n+=1;L.append(l[:210])
    print('=====',nom,len(a),len(b),'lignes changées',n);print('\n'.join(L[:int(400)]))
