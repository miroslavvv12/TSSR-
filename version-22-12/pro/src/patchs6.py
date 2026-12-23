# ---------- typographie : espaces insécables devant : ; ? ! » et après « (affichage seulement) ----------
_NB=re.compile(r' ([:;?!»])');_nb=lambda t:_NB.sub('\u00a0\\1',t).replace('« ','«\u00a0')
def _dyn(t):
    """>${esc(x)} devient >${typo(esc(x))} dans les éléments de texte"""
    pat=re.compile(r'<(?:p|li|h[1-4]|strong|b|small|summary|em|dt|dd|td)(?: class="[^"<>$]*")?(?: style="[^"<>$]*")?>\$\{(?=esc\()|<div class="(?:q|rq|fq|fa|fe|qq|intro|why)"(?: [^<>$]*)?>\$\{(?=esc\()')
    out=[];k=0;n=0
    for m in pat.finditer(t):
        if m.end()<k or 'pre-line' in m[0] or 'dr-cmd' in m[0]: continue
        i=m.end()+3;d=0;q=None;j=i
        while True:
            c=t[j]
            if q:
                if c=='\\': j+=1
                elif c==q: q=None
            elif c in '\'"`': q=c
            elif c=='(': d+=1
            elif c==')':
                d-=1
                if not d: break
            j+=1
            if j-i>400: break
        if j-i>400 or t[j+1]!='}': continue
        out.append(t[k:m.end()]);out.append('typo('+t[m.end():j+1]+')');k=j+1;n+=1
    return ''.join(out)+t[k:],n
def _fixe(t):
    """texte fixe écrit dans un élément simple"""
    return re.sub(r'(<(p|h[1-4]|li|small|span|b|strong|summary)(?: class="[^"<>$]*")?>)([^<>$`{}]{3,900})(?=<\\?/\2>)',lambda m:m[1]+_nb(m[3]),t)
s,_n=_dyn(s);s=_fixe(s)
# texte du corps de la page, hors scripts et styles
def _corps(t):
    P=re.split(r'(<(?:script|style)\b.*?</(?:script|style)>)',t,flags=re.S)
    return ''.join(x if i%2 else re.sub(r'>([^<]+)(?=<)',lambda m:'>'+_nb(m[1]),x) for i,x in enumerate(P))
_i=s.index('<body');_j=s.index('<script',_i)
s=s[:_i]+_corps(s[_i:])
print('espaces insécables :',_n)
