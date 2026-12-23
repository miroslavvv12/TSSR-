import json,collections
s=open('new4.html',encoding='utf-8').read(); o=open('new3.html',encoding='utf-8').read()
def L(s,t):
    m=s.index(t);a=min(i for i in(s.find('[',m),s.find('{',m)) if i>0);return json.JSONDecoder().raw_decode(s[a:])[0]
A,B=L(o,'/*OUV_DEBUT*/'),L(s,'/*OUV_DEBUT*/');ch=[(x,y) for x,y in zip(A,B) if x!=y]
k=collections.Counter()
def w(v,p=''):
    if isinstance(v,dict):
        k[v.get('k')]+=1
        for x,y in ch:
            if x['q'] in json.dumps(v,ensure_ascii=False) and v.get('k'): print('OUV',p,{a:(b if len(str(b))<700 else str(b)[:700]) for a,b in v.items()});print()
        for a,b in v.items(): w(b,p+'/'+str(a))
    elif isinstance(v,list):
        for i,b in enumerate(v): w(b,p+'/'+str(i))
    elif isinstance(v,str):
        for t in ('seul équipement capable','licence GPL','ARPANET','hérite de ses','init (','CNAME','/var/log/syslog','diaphonie','bruits','opérations par seconde','zombie'):
            if t in v:
                i=v.index(t);print('TXT',p,'|',v[max(0,i-90):i+130].replace('\n',' '))
w(L(s,'var SOIRS='));print(k)
