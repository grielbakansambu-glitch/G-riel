#!/usr/bin/env python3
"""Génère les pages Astro FR (à partir des fragments convertis) et les pages EN « traduction en attente »."""
import json, os, sys
V2 = sys.argv[1]
meta = json.load(open(os.path.join(V2, 'src/data/pages/fr/_meta.json'), encoding='utf-8'))
SUFFIX = ' — G-RIEL IT Garden'
# Pages dont le .astro FR est écrit à la main (ne pas écraser) : fonctions spécifiques
HANDWRITTEN = {'map', 'cv'}
extra_titles = {'map': 'Carte du Garden', 'cv': 'Curriculum vitae'}
def js(s): return json.dumps(s, ensure_ascii=False)
def up(slug): return '../' * (slug.count('/') + 2)

SUPABASE_CDN = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.118.0/dist/umd/supabase.js'
MERMAID_CDN = 'https://cdn.jsdelivr.net/npm/mermaid@11.17.2/dist/mermaid.esm.min.mjs'
# Laboratoires : attributs d'enregistrement (repris à l'identique de la V1). Le lab « security » n'avait AUCUN data-lab-slug en V1 :
# aucun slug n'est inventé (cela créerait une ligne dans la base distante) ; lab-2 (en préparation) n'enregistre rien.
LABS = {'labs/bash/lab-1': ('lab-bash-initiation', 'Administration Système / Bash'),
        'labs/linux/lab-1': ('lab-linux-commandline', "Systèmes d'exploitation / Linux"),
        'labs/network/lab-1': ('lab-network-basics', 'Réseaux et Infrastructure'),
        'labs/python/lab-1': ('lab-python-fundamentals', 'Programmation / Python'),
        'labs/security/lab-1': (None, None),
        'labs/web/lab-1': ('lab-interactive-javascript', 'Développement Web / Frontend')}
def extras(slug, u):
    if slug in LABS:
        ls, cat = LABS[slug]
        attrs = (f' data-lab-slug={json.dumps(ls)} data-lab-category={json.dumps(cat, ensure_ascii=False)}' if ls else '')
        return ('lab', attrs, f'  <script is:inline src="{SUPABASE_CDN}"></script>\n  <script>import "{u}scripts/labs.js";</script>\n')
    if slug == 'notes': return ('', '', f'  <script>import "{u}scripts/notes.js";</script>\n')
    if slug.startswith('publications/stage-pedagogique-ii'): return ('', '', f'  <script>import "{u}scripts/stage.js";</script>\n')
    if slug == 'documentation':
        return ('', '', '  <script is:inline type="module">\n    import mermaid from "' + MERMAID_CDN + '";\n    mermaid.initialize({ startOnLoad: false, securityLevel: "strict", theme: "neutral" });\n    await mermaid.run({ querySelector: ".mermaid" });\n  </script>\n')
    return ('', '', '')

slugs_en = []
for slug, m in sorted(meta.items()):
    title = m['title']; desc = m['description'] or title
    fr_path = os.path.join(V2, 'src/pages/fr', slug + '.astro')
    if slug not in HANDWRITTEN:
        os.makedirs(os.path.dirname(fr_path), exist_ok=True)
        u = up(slug)
        kind, attrs, scripts = extras(slug, u)
        wrap_open = f'  <div{attrs}>\n' if kind == 'lab' else ''
        wrap_close = '  </div>\n' if kind == 'lab' else ''
        open(fr_path, 'w', encoding='utf-8', newline='\n').write(f'''---
// Page migrée depuis la V1 : {m['v1']}
import DocLayout from "{u}layouts/DocLayout.astro";
import content from "{u}data/pages/fr/{slug}.html?raw";
---

<DocLayout title={{{js(title)}}} description={{{js(desc)}}} lang="fr">
{wrap_open}  <Fragment set:html={{content}} />
{wrap_close}{scripts}</DocLayout>
''')
    slugs_en.append((slug, title.replace(SUFFIX, '')))
for slug, t in extra_titles.items():
    if slug not in dict(slugs_en): slugs_en.append((slug, t))

for slug, ftitle in slugs_en:
    p = os.path.join(V2, 'src/pages/en', slug + '.astro'); os.makedirs(os.path.dirname(p), exist_ok=True)
    u = up(slug)
    open(p, 'w', encoding='utf-8', newline='\n').write(f'''---
// Version anglaise en attente de traduction validée (aucune traduction improvisée).
import DocLayout from "{u}layouts/DocLayout.astro";
import TranslationPending from "{u}components/TranslationPending.astro";
---

<DocLayout title="Translation pending — G-RIEL IT Garden" description="This page is currently available in French only." lang="en" noindex>
  <TranslationPending frHref="/fr/{slug}/" frTitle={{{js(ftitle)}}} />
</DocLayout>
''')
os.makedirs(os.path.join(V2, 'src/i18n'), exist_ok=True)
open(os.path.join(V2, 'src/i18n/pages.ts'), 'w', encoding='utf-8', newline='\n').write(
'''/**
 * Pages dont la version anglaise n'est pas encore validée (affichage « traduction en attente »).
 * Tant qu'un slug figure ici, aucun hreflang n'est émis pour cette page.
 * Pour publier une traduction validée : créer la vraie page EN, puis retirer le slug de cette liste.
 */
export const EN_PENDING: readonly string[] = [
''' + ''.join(f'  {js(s)},\n' for s, _ in slugs_en) + '];\n')
print(len(slugs_en), 'pages EN en attente ;', len([s for s in meta if s not in HANDWRITTEN]), 'pages FR générées')
