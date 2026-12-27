# G-RIEL IT Garden — V2

<p align="center">
  <strong>Un jardin numérique personnel</strong>
</p>

<p align="center">
  Apprendre · Construire · Documenter · Évoluer
</p>

<p align="center">
  <a href="https://g-riel.pages.dev">
    🌱 Explorer G-RIEL IT Garden
  </a>
</p>

---

## 🌿 Présentation

**G-RIEL IT Garden** est un jardin numérique personnel créé par Gabriel Bakansambu, étudiant en Informatique et Technologie à l'ISP Mbanza-Ngungu, en République démocratique du Congo.

C'est un espace évolutif consacré à l'apprentissage, à la documentation des connaissances, à l'expérimentation technologique et au partage de ressources et de réalisations.

Le jardin rassemble des notes personnelles, des laboratoires techniques, des projets, des publications académiques et des réflexions.

Il ne s'agit pas d'un portfolio classique ni d'une simple vitrine de réalisations. Son objectif est de conserver le processus d'apprentissage, de construction, de compréhension et de documentation.

## 🌱 Une approche : le jardin numérique

Un jardin numérique considère les connaissances comme quelque chose qui grandit avec le temps.

Un contenu peut être incomplet, révisé, enrichi, réorganisé ou consulté à nouveau à mesure que la compréhension évolue.

G-RIEL IT Garden adopte cette approche en proposant un espace où l'apprentissage et l'expérimentation coexistent avec une documentation plus structurée.

Sa ligne directrice :

> Apprendre. Construire. Documenter. Évoluer.

## 🧭 Les espaces du jardin

Le jardin comprend plusieurs espaces complémentaires :

| Espace | Description |
|---|---|
| Notes | Documentation personnelle, réflexions et traces d'apprentissage. |
| Projets | Présentation de projets et de travaux pratiques. |
| Laboratoires | Expérimentations techniques et explorations pratiques. |
| Home Lab | Documentation liée aux systèmes et aux environnements techniques. |
| Publications | Documents académiques et pédagogiques. |
| Carte interactive | Exploration visuelle des contenus du jardin. |

### Fonctionnalités

- **Recherche :** recherche plein texte dans les contenus indexés.
- **Assistant G-RIEL :** assistant intégré au jardin.
- **Interface bilingue :** contenus disponibles en français et en anglais.
- **Progressive Web App :** possibilité d'installer le jardin sur les appareils compatibles.
- **Espaces interactifs :** outils et fonctionnalités destinés à enrichir l'exploration des contenus.

Le jardin et ses fonctionnalités peuvent continuer à évoluer.

## 🏗️ Une nouvelle génération : V2

La version 2 représente une nouvelle génération architecturale de G-RIEL IT Garden.

Après plusieurs expérimentations et une première reconstruction autonome en HTML, CSS et JavaScript, cette version introduit une architecture basée sur **Astro**.

L'objectif est d'améliorer l'organisation, la maintenabilité, la navigation et l'évolution du jardin tout en préservant son identité initiale.

Cette évolution ne consiste pas uniquement à changer de technologie : elle permet de mieux structurer les contenus et de développer de nouveaux espaces.

## 🛠️ Technologies

| Technologie | Utilisation |
|---|---|
| Astro 7 | Architecture du site |
| HTML5 | Structure des pages |
| CSS3 | Présentation visuelle |
| JavaScript | Fonctionnalités interactives |
| Pagefind | Recherche plein texte |
| Git | Gestion des versions |
| GitHub | Hébergement du code source |
| Cloudflare Pages | Déploiement du site |
| Supabase | Services de données distants pour certaines fonctionnalités |

D'autres outils interviennent dans la génération des contenus, l'optimisation des images, les diagrammes et les processus de production.

## 🚀 Installation et développement

### Prérequis

- Node.js ≥ 22.12
- npm

### Cloner le dépôt

```bash
git clone <repository-url>
cd <repository-directory>
```

### Installer les dépendances

```bash
npm ci
```

### Lancer le serveur de développement

```bash
npm run dev
```

Le serveur local est accessible à l'adresse :

```text
http://localhost:4321
```

### Construire le projet

```bash
npm run build
```

Le processus génère le site statique et ses ressources de production, notamment les index de recherche, la carte interactive, le sitemap et le service worker.

### Prévisualiser la version de production

```bash
npm run preview
```

Cette commande permet de prévisualiser le contenu généré dans le dossier `dist/`.

## 📁 Organisation du projet

| Dossier | Description |
|---|---|
| `src/pages/fr` | Routes françaises |
| `src/pages/en` | Routes anglaises |
| `src/data/pages/fr` | Contenus français principaux |
| `src/data/pages/en` | Contenus anglais générés |
| `src/i18n` | Ressources d'internationalisation |
| `src/layouts` | Gabarits partagés des pages |
| `src/styles` | Styles globaux et propres aux espaces |
| `src/scripts` | Fonctionnalités interactives et utilitaires |
| `src/components` | Composants Astro réutilisables |
| `public/assets` | Images, PDF et diagrammes |
| `scripts` | Scripts de construction et de production |
| `functions` | Fonctions Cloudflare Pages |
| `docs` | Documentation technique |

## 🌍 Gestion des langues

Le jardin est disponible en français et en anglais.

Le français constitue la source principale des contenus. Les contenus anglais sont générés à travers le système d'internationalisation du projet.

Après toute modification d'un contenu français, les contenus anglais doivent être régénérés avec :

```bash
python3 scripts/i18n-extract.py build
```

Pour plus d'informations, consulter :

```text
docs/I18N.md
```

## ⚙️ Notes techniques

- Le fichier `public/assets/PDF/isp/s1/angla-1.pdf` est servi par Cloudflare R2 à travers les fonctions du projet. Il n'est pas directement stocké dans `public/`.
- Certaines fonctionnalités de retour des laboratoires utilisent Supabase comme service distant.
- Les images optimisées peuvent être régénérées à l'aide du script prévu à cet effet.
- Les diagrammes Mermaid peuvent être régénérés avec les outils de construction correspondants.

La documentation du dossier `docs/` contient des informations complémentaires relatives au déploiement, à l'internationalisation et au développement.

## 👤 Auteur

**Gabriel Bakansambu Basikila**

Étudiant en Informatique et Technologie  
ISP Mbanza-Ngungu  
République démocratique du Congo

G-RIEL IT Garden est un projet personnel indépendant qui documente un parcours continu d'apprentissage, d'expérimentation et de partage des connaissances.

## 🌐 Explorer le jardin

**Site Web :** https://g-riel.pages.dev

## 📜 Licence et utilisation

G-RIEL IT Garden est un projet personnel principalement destiné à l'apprentissage, à l'expérimentation, à la documentation et au partage de certaines ressources.

Veuillez consulter les ressources individuelles et les fichiers du dépôt pour connaître leurs conditions d'utilisation respectives.

© 2026 Gabriel Bakansambu Basikila
