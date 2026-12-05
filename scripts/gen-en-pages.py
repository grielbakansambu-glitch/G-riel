#!/usr/bin/env python3
"""Génère src/pages/en/**.astro à partir de src/pages/fr/**.astro (même structure) : contenu = src/data/pages/en (produit par
i18n-extract.py build), lang="en", titres et descriptions du dictionnaire ci-dessous. Les scripts, imports et identifiants sont conservés."""
import os,re,sys
ROOT=os.path.join(os.path.dirname(__file__),'..');FR=os.path.join(ROOT,'src/pages/fr');EN=os.path.join(ROOT,'src/pages/en')
S=" — G-RIEL IT Garden"
META={
 'about':("About"+S,"About — G-RIEL IT Garden, the Digital Garden of Gabriel Bakansambu."),
 'certifications':("Certifications"+S,"Certifications — G-RIEL IT Garden, the Digital Garden of Gabriel Bakansambu."),
 'contact':("Contact"+S,"Contact — G-RIEL IT Garden, the Digital Garden of Gabriel Bakansambu."),
 'documentation':("Documentation"+S,"Documentation of G-RIEL IT Garden: architecture, organisation, operation and technologies of the personal digital garden."),
 'genesis':("Genesis"+S,"Discover the genesis of G-RIEL IT Garden: a personal digital garden born from experimentation, documentation and a desire to build, master, protect and share."),
 'homelab':("Homelab"+S,"Homelab — G-RIEL IT Garden, the Digital Garden of Gabriel Bakansambu."),
 'labs':("Laboratories"+S,"Explore the G-RIEL IT Garden laboratories: Web, Linux, Bash, Networking, Python and Cybersecurity."),
 'labs/bash':("Bash Laboratories"+S,"Bash Laboratories — G-RIEL IT Garden"),
 'labs/bash/lab-1':("Laboratory: Backup Automation with Bash - G-RIEL IT Garden","Laboratory: Backup Automation with Bash - G-RIEL IT Garden"),
 'labs/linux':("Linux Laboratories"+S,"Linux Laboratories — G-RIEL IT Garden"),
 'labs/linux/lab-1':("Laboratory: User and Permission Management - G-RIEL IT Garden","Laboratory: User and Permission Management - G-RIEL IT Garden"),
 'labs/network':("Networking Laboratories"+S,"Networking Laboratories — G-RIEL IT Garden"),
 'labs/network/lab-1':("Laboratory: Static Routing and Network Topology - G-RIEL IT Garden","Laboratory: Static Routing and Network Topology - G-RIEL IT Garden"),
 'labs/python':("Python Laboratories"+S,"Python Laboratories — G-RIEL IT Garden"),
 'labs/python/lab-1':("Laboratory: System Automation with Python - G-RIEL IT Garden","Laboratory: System Automation with Python - G-RIEL IT Garden"),
 'labs/security':("Cybersecurity Laboratories"+S,"Cybersecurity Laboratories — G-RIEL IT Garden"),
 'labs/security/lab-1':("Laboratory: Introduction to Network Scanning with Nmap - G-RIEL IT Garden","Laboratory: Introduction to Network Scanning with Nmap - G-RIEL IT Garden"),
 'labs/web':("Web Laboratories"+S,"Web Laboratories — G-RIEL IT Garden"),
 'labs/web/lab-1':("Laboratory: Interactive Interface in HTML, CSS and JavaScript - G-RIEL IT Garden","Laboratory: Interactive Interface in HTML, CSS and JavaScript - G-RIEL IT Garden"),
 'labs/web/lab-2':("TaskFlow"+S,"TaskFlow — G-RIEL IT Garden"),
 'manifesto':("Manifesto & Discipline"+S,"Manifesto & Journey — G-RIEL IT Garden, Gabriel Bakansambu."),
 'profile':("Academic Profile & Honours"+S,"Academic profile — G-RIEL IT Garden, Gabriel Bakansambu."),
 'projects':("Projects"+S,"Projects — G-RIEL IT Garden, the Digital Garden of Gabriel Bakansambu."),
 'publications/projet-tfc':("TFC"+S,"Laboratories arising from the construction of the TFC: analysis, modelling, design, development, testing and experimentation."),
 'publications/stage-pedagogique-ii':("Teaching Internship II — Lycée Kivuvu | G-RIEL IT Garden","Documentation of my second teaching internship at Lycée Kivuvu, as part of my training in Computer Science and Technology."),
 'publications/stage-pedagogique-ii/activites-et-taches':("Transcription: Activities and Tasks of Internship II - ISP Mbanza-Ngungu","Transcription: Activities and Tasks of Internship II - ISP Mbanza-Ngungu"),
 'roadmap':("Roadmap"+S,"Roadmap — G-RIEL IT Garden, the Digital Garden of Gabriel Bakansambu."),
 'shadowops':("0x430 Shadow Ops"+S,"0x430 Shadow Ops — Student collective in Computer Science and Technology Didactics. G-RIEL IT Garden, the Digital Garden of Gabriel Bakansambu."),
}
n=0
for slug,(t,d) in META.items():
    src=os.path.join(FR,slug+'.astro')
    s=open(src,encoding='utf8').read().replace('\r','')
    s=s.replace('data/pages/fr/','data/pages/en/').replace('lang="fr"','lang="en"')
    s=re.sub(r'title=\{"[^}]*\}','title={%s}'%repr(t).replace("'",'"') if '"' not in t else 'title={"%s"}'%t,s,count=1)
    s=re.sub(r'description=\{"[^}]*\}','description={"%s"}'%d.replace('"','\\"'),s,count=1)
    s=re.sub(r'// Page migrée depuis la V1 : (.*)',r'// Version anglaise de la page V1 : \1 (contenu : src/data/pages/en, généré par scripts/i18n-extract.py)',s)
    dst=os.path.join(EN,slug+'.astro');os.makedirs(os.path.dirname(dst),exist_ok=True)
    open(dst,'w',encoding='utf8').write(s);n+=1
print('pages EN écrites',n)
