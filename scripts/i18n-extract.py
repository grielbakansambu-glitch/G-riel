#!/usr/bin/env python3
"""Extraction / injection des textes traduisibles des contenus HTML (src/data/pages/fr -> src/data/pages/en).
Sert d'outil de production des traductions anglaises : le balisage, le code (<pre>, <code>, <script>, <style>),
les identifiants et les chemins ne sont jamais touchés ; seuls les nœuds texte et certains attributs (alt, title,
aria-label, placeholder, data-label…) passent par le dictionnaire src/i18n/en-dict.json (clé = texte français normalisé).
Usage : i18n-extract.py extract <out.json>   |   i18n-extract.py build"""
import re,sys,json,os,glob,html
ROOT=os.path.join(os.path.dirname(__file__),'..')
SRC=os.path.join(ROOT,'src/data/pages/fr');DST=os.path.join(ROOT,'src/data/pages/en')
DICT=os.path.join(ROOT,'src/i18n/en-dict.json')
SKIP_TAGS={'pre','code','script','style','kbd','samp','svg','textarea'}
ATTRS=('alt','title','aria-label','placeholder','data-label','data-title','data-caption','data-tooltip','data-description','data-tip')
TAG=re.compile(r'(<!--.*?-->|<[^>]+>)',re.S)
def norm(t): return re.sub(r'\s+',' ',t).strip()
def has_text(t): return re.search(r'[A-Za-zÀ-ÿ]{2,}',t) is not None
def walk(src,fn):
    """Parcourt le HTML ; fn(kind,text)->texte de remplacement. Retourne le HTML transformé."""
    out=[];stack=[]
    for part in TAG.split(src):
        if not part: continue
        if part.startswith('<!--'): out.append(part);continue
        if part.startswith('<'):
            m=re.match(r'</?\s*([a-zA-Z0-9-]+)',part)
            name=m.group(1).lower() if m else ''
            closing=part.startswith('</')
            selfc=part.endswith('/>') or name in ('br','img','input','hr','meta','link','source','path','circle','line','rect','polyline','polygon','use')
            if closing:
                if name in stack:
                    while stack and stack.pop()!=name: pass
            elif not selfc and name in SKIP_TAGS: stack.append(name)
            def rep(a):
                v=a.group(2)
                if '{' in v or not has_text(v): return a.group(0)
                nv=fn('attr',v)
                return f'{a.group(1)}="{nv}"'
            if not stack or closing is False:
                part=re.sub(r'\b('+'|'.join(re.escape(x) for x in ATTRS)+r')="([^"]*)"',rep,part)
            part=re.sub(r'href="/fr/',r'href="/en/',part)
            part=part.replace('/assets/diagrams/architecture.fr.svg','/assets/diagrams/architecture.en.svg')
            out.append(part);continue
        if stack or not has_text(part): out.append(part);continue
        lead=part[:len(part)-len(part.lstrip())];trail=part[len(part.rstrip()):]
        out.append(lead+fn('text',part.strip())+trail)
    return ''.join(out)
def files():
    # notes.html est remplacé par le composant NotesPage (bilingue) : exclu de la traduction par extraction
    return [f for f in sorted(glob.glob(SRC+'/**/*.html',recursive=True)) if not f.endswith('/notes.html')]
if __name__=='__main__':
    cmd=sys.argv[1]
    if cmd=='extract':
        d=json.load(open(DICT,encoding='utf8')) if os.path.exists(DICT) else {}
        pending={};per={}
        for f in files():
            rel=os.path.relpath(f,SRC);s=open(f,encoding='utf8').read().replace('\r','')
            seen=[]
            def fn(kind,t):
                k=norm(html.unescape(t)) if False else norm(t)
                if k not in d and k not in pending: pending[k]=rel
                seen.append(k);return t
            walk(s,fn);per[rel]=len(set(seen))
        json.dump(pending,open(sys.argv[2],'w',encoding='utf8'),ensure_ascii=False,indent=0)
        print('pages',len(per),'chaînes à traduire',len(pending),'caractères',sum(len(k) for k in pending))
    elif cmd=='build':
        d=json.load(open(DICT,encoding='utf8'));miss=set();n=0
        for f in files():
            rel=os.path.relpath(f,SRC);s=open(f,encoding='utf8').read().replace('\r','')
            def fn(kind,t):
                k=norm(t)
                if k in d: return d[k]
                miss.add(k);return t
            out=walk(s,fn)
            dst=os.path.join(DST,rel);os.makedirs(os.path.dirname(dst),exist_ok=True)
            open(dst,'w',encoding='utf8').write(out);n+=1
        print('pages écrites',n,'chaînes sans traduction',len(miss))
        for m in sorted(miss)[:30]: print('  MANQUE:',m[:90])
