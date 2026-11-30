#!/usr/bin/env python3
"""
Conversion des pages V1 (HTML) vers V2 (fragments + pages Astro).

- Le contenu de <main> est conservé tel quel (fidélité), nettoyé des commentaires HTML.
- Les liens internes sont réécrits vers les routes V2 (/fr/...), les ressources vers /assets/...
- Un lien vers une page ou un fichier absent est remplacé par un <span class="link-unavailable"> (jamais inventé).
- Produit un rapport JSON (liens réécrits, liens indisponibles).

Usage : convert_v1_page.py <racine V1> <racine V2>
"""
import json, os, re, sys, urllib.parse

V1, V2 = sys.argv[1], sys.argv[2]
def norm(p): return p.replace('#U00c9', 'É')

# slug FR -> fichier V1
PAGES = {
    'about': 'about.html', 'certifications': 'certifications.html', 'contact': 'contact.html',
    'documentation': 'documentation.html', 'genesis': 'genese.html', 'homelab': 'homelab.html',
    'labs': 'labs.html', 'manifesto': 'manifeste.html', 'notes': 'notes.html', 'profile': 'profil.html',
    'projects': 'projects.html', 'roadmap': 'roadmap.html', 'shadowops': 'shadowops.html',
    'labs/bash': 'labs/bash.html', 'labs/linux': 'labs/linux.html', 'labs/network': 'labs/network.html',
    'labs/python': 'labs/python.html', 'labs/security': 'labs/security.html', 'labs/web': 'labs/web.html',
    'labs/bash/lab-1': 'labs/bash/lab-1.html', 'labs/linux/lab-1': 'labs/linux/lab-1.html',
    'labs/network/lab-1': 'labs/network/lab-1.html', 'labs/python/lab-1': 'labs/python/lab-1.html',
    'labs/security/lab-1': 'labs/security/lab-1.html', 'labs/web/lab-1': 'labs/web/lab-1.html',
    'labs/web/lab-2': 'labs/web/lab-2.html',
    'publications/projet-tfc': 'labs/TFC/presetation.html',
    'publications/stage-pedagogique-ii': 'STAGE PÉDAGOGIQUE/index.html',
    'publications/stage-pedagogique-ii/activites-et-taches': 'STAGE PÉDAGOGIQUE/documents/planification/activites-et-taches-stage-ii.html',
}
FILE2SLUG = {norm(v): k for k, v in PAGES.items()}
FILE2SLUG['index.html'] = ''  # accueil V2 (existant)
FILE2SLUG['map.html'] = 'map'  # page carte (écrite à la main, voir src/pages/fr/map.astro)

def real_path(rel):
    """Chemin réel dans l'archive (le dossier STAGE est stocké avec un nom corrompu)."""
    for cand in (rel, rel.replace('É', '#U00c9')):
        if os.path.exists(os.path.join(V1, cand)): return cand
    return None

def asset_url(rel):
    if rel.startswith('assets/images/'): return '/assets/images/' + rel[len('assets/images/'):]
    if rel.startswith('assets/PDF/'): return '/assets/PDF/' + rel[len('assets/PDF/'):]
    if rel.startswith('STAGE PÉDAGOGIQUE/'): return '/assets/stage/' + rel[len('STAGE PÉDAGOGIQUE/'):]
    return None

report = {'pages': {}, 'unavailable': [], 'rewritten': 0}

def convert_ref(ref, page_rel, slug):
    """Retourne (nouvelle_url | None si indisponible | ref inchangée)."""
    if re.match(r'^(https?:|mailto:|tel:|#|data:|javascript:|//)', ref) or not ref: return ref
    path, _, frag = ref.partition('#'); path = path.partition('?')[0]
    path = urllib.parse.unquote(path)
    base = os.path.dirname(norm(page_rel))
    target = os.path.normpath(os.path.join(base, path)) if path else norm(page_rel)
    target = norm(target).replace('\\', '/')
    suffix = ('#' + frag) if frag else ''
    if target in FILE2SLUG:
        s = FILE2SLUG[target]; report['rewritten'] += 1
        return f'/fr/{s}' + ('/' if s == '' else '') + suffix if s != '' else '/fr/' + suffix
    if target.endswith('.html'):
        return None  # page V1 absente ou non migrée
    rp = real_path(target)
    if rp is None or os.path.isdir(os.path.join(V1, rp)): return None  # absent ou dossier vide
    u = asset_url(target)
    if u: report['rewritten'] += 1; return u + suffix
    return None

def clean(main, page_rel, slug):
    main = re.sub(r'<!--[\s\S]*?-->', '', main)
    def sub_attr(m):
        attr, q, val = m.group(1), m.group(2), m.group(3)
        new = convert_ref(val, page_rel, slug)
        if new is None:
            return m.group(0).replace('\x00', '') + '\x01UNAVAILABLE'
        return f'{attr}={q}{new}{q}'
    # liens <a> : gérer les indisponibles
    def sub_a(m):
        attrs, inner = m.group(1), m.group(2)
        hm = re.search(r'href="([^"]*)"', attrs)
        if not hm: return m.group(0)
        new = convert_ref(hm.group(1), page_rel, slug)
        if new is None:
            report['unavailable'].append({'page': page_rel, 'href': hm.group(1), 'text': re.sub(r'\s+', ' ', re.sub(r'<[^>]+>', '', inner)).strip()[:80]})
            cls = re.search(r'class="([^"]*)"', attrs)
            c = ('link-unavailable ' + cls.group(1)).strip() if cls else 'link-unavailable'
            return f'<span class="{c}" aria-disabled="true" title="Contenu non disponible (absent de la V1)">{inner}</span>'
        a2 = attrs.replace(hm.group(0), f'href="{new}"')
        if re.sub(r'<[^>]+>|\s+', '', inner):  # texte visible présent : il fait office de nom accessible (aria-label divergent = WCAG 2.5.3)
            a2 = re.sub(r'\s+aria-label="[^"]*"', '', a2)
        if 'target="_blank"' in a2 and 'rel=' not in a2: a2 += ' rel="noopener noreferrer"'
        return f'<a{a2}>{inner}</a>'
    main = re.sub(r'<a(\s[^>]*)>([\s\S]*?)</a\s*>', sub_a, main)
    # images, sources, poster, srcset simple
    def sub_src(m):
        attr, val = m.group(1), m.group(2)
        new = convert_ref(val, page_rel, slug)
        if new is None:
            report['unavailable'].append({'page': page_rel, 'src': val}); return m.group(0)
        return f'{attr}="{new}"'
    main = re.sub(r'\b(src|poster|data-src)="([^"]*)"', sub_src, main)
    VARS = {'--accent-blue': '--color-brand-blue', '--accent-color': '--color-brand-blue', '--border-color': '--color-border-default',
            '--card-bg': '--color-surface-base', '--primary': '--color-brand-navy', '--text-color': '--color-text-primary', '--text-secondary': '--color-text-secondary'}
    for a, b in VARS.items(): main = main.replace(f'var({a})', f'var({b})')
    # Contrastes WCAG AA : gris et vert inline de la V1 -> tokens V2 conformes (4,5:1 minimum sur les fonds de cartes)
    main = main.replace('color: #64748b;', 'color: var(--color-text-secondary);')
    main = main.replace('color: #16a34a;', 'color: var(--color-text-success);')
    main = re.sub(r'(?<![-a-z])color:\s*#2563eb', 'color: var(--color-text-link)', main)
    main = re.sub(r'var\(--accent-color,\s*#2563eb\)', 'var(--color-text-link)', main)  # variable V1 avec valeur de repli
    for v1, v2 in (('--text-color', '--color-text-primary'), ('--card-bg', '--color-surface-base'), ('--accent-color', '--color-text-link')):
        main = re.sub(r'var\(' + v1 + r',[^)]*\)', f'var({v2})', main)  # variables V1 avec valeur de repli
    main = re.sub(r'\s*onerror="[^"]*"', '', main) if 'activites-taches-original' in main else main
    main = main.replace('src="assets/activites-taches-original.png"', 'src="/assets/stage/documents/planification/activites-taches-original.png"')
    if slug == 'shadowops':
        # Protection des données personnelles : aucun lien WhatsApp (numéros de téléphone des membres) n'est republié,
        # et la copie aria-hidden des cartes (duplication du défilement animé de la V1) est retirée.
        main = re.sub(r'<article\b(?:(?!</article>)[\s\S])*?aria-hidden="true"[\s\S]*?</article>', '', main)
        main = re.sub(r'<div[^>]*>\s*<a\b[^>]*href="https://wa\.me/[^"]*"[\s\S]*?</a\s*>\s*</div>', '', main)
        assert 'wa.me' not in main and not re.search(r'\b\d{9,}\b', main), 'données personnelles résiduelles'
    # Mermaid : le texte du diagramme doit conserver ses <br/> littéraux (sinon le HTML les transforme en éléments)
    main = re.sub(r'(<pre class="mermaid">)([\s\S]*?)(</pre>)', lambda m: m.group(1) + re.sub(r'<br\s*/?>', '&lt;br/&gt;', m.group(2)) + m.group(3), main)
    main = re.sub(r'\s*onclick="copyCode\(this\)"', '', main)  # fonction jamais définie en V1 ; le bouton est géré par labs.js
    main = re.sub(r'\n\s*\n\s*\n+', '\n\n', main).strip() + '\n'
    return main

BODY_MODE = lambda slug: slug.startswith('labs/') and '/lab-' in slug or slug.endswith('/activites-et-taches')

def extract(path, slug):
    s = open(path, encoding='utf-8', errors='replace').read().replace('\r', '')
    t = re.search(r'<title>([\s\S]*?)</title>', s); d = re.search(r'<meta\s+name="description"\s+content="([^"]*)"', s)
    if BODY_MODE(slug):
        # Pages à éléments interactifs hors <main> (sommaire, fenêtre modale) : tout le <body>, sans scripts.
        b = re.search(r'<body[^>]*>([\s\S]*)</body>', s).group(1)
        b = re.sub(r'<script[\s\S]*?</script>', '', b)
        content = re.sub(r'<(/?)main\b', r'<\1div', b)
    else:
        m = re.search(r'<main[^>]*>([\s\S]*?)</main>', s); content = m.group(1) if m else ''
    return (re.sub(r'\s+', ' ', t.group(1)).strip() if t else ''), (d.group(1).strip() if d else ''), content

# Contenus de l'accueil V1 absents ailleurs : rattachés aux pages spécialisées (accueil V2 inchangé).
INDEX_SECTIONS = {
    'about': ['about-section'],
    'homelab': ['technologies-section', 'homelab-feature-section'],
    'genesis': ['garden-principles-section', 'philosophy-dark-massive'],
    'labs': ['publications-section'],
}

def index_sections(slug):
    s = open(os.path.join(V1, 'index.html'), encoding='utf-8', errors='replace').read().replace('\r', '')
    main = re.search(r'<main[^>]*>([\s\S]*?)</main>', s).group(1)
    out = []
    for cls in INDEX_SECTIONS.get(slug, []):
        m = re.search(r'<section\b[^>]*class="' + re.escape(cls) + r'"[^>]*>[\s\S]*?</section>', main)
        assert m, f'section {cls} introuvable dans index.html'
        out.append(m.group(0))
    return '\n'.join(out)

def main():
    meta = {}
    for slug, f in PAGES.items():
        rp = real_path(f)
        if not rp: report['pages'][slug] = 'ABSENT'; continue
        title, desc, content = extract(os.path.join(V1, rp), slug)
        if slug in INDEX_SECTIONS:
            content = content.rstrip() + '\n\n<!-- Contenu repris de l\'accueil V1 (index.html) -->\n' + index_sections(slug)
        html = clean(content, f, slug)
        out = os.path.join(V2, 'src/data/pages/fr', slug + '.html'); os.makedirs(os.path.dirname(out), exist_ok=True)
        open(out, 'w', encoding='utf-8', newline='\n').write(html)
        meta[slug] = {'v1': f, 'title': title, 'description': desc, 'bytes': len(html.encode())}
        report['pages'][slug] = {'v1': f, 'fragment_bytes': len(html.encode())}
    json.dump(meta, open(os.path.join(V2, 'src/data/pages/fr/_meta.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
    json.dump(report, open('/tmp/convert_report.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
    print(len(meta), 'pages converties ;', report['rewritten'], 'références réécrites ;', len(report['unavailable']), 'références indisponibles')

main()
