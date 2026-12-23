# Dossier de livraison : administration G-Riel V2

**État : non validé pour la production.** Aucun test contre un vrai Supabase, Cloudflare en ligne, Turnstile, Gemini ou Groq.

## Les sept lots
1. Base sécurisée et API de retours. 2. Authentification et protection de `/admin`. 3. Formulaires général, page, LABS. 4. Boîte de réception. 5. Inventaire et tableau de bord. 6. Assistant et supervision IA. 7. Paramètres, accès, journal, services.

## Intégration
1. Créer une branche depuis V2.
2. Copier `griel-admin-final.zip` à la racine (ou les lots 1 à 7 **dans l’ordre**, les suivants remplaçant des fichiers). Comparer avec `git diff`, surtout `package.json`, `labs.js`, les layouts, `sw.template.js`, les 12 pages de lab.
3. Migrations, dans cet ordre : `001_admin_core`, `002_auth_limit`, `003_feedback_history`, `004_ai`, `005_admin_settings`.
4. Variables (`env.example.txt`), puis déploiement sur un aperçu.
5. `optionnel/` : documentation publique, à publier après validation.

## Tests à effectuer en aperçu
- [ ] Connexion, activation TOTP, déconnexion, expiration, révocation.
- [ ] Lecteur et éditeur refusés sur les actions interdites.
- [ ] `/admin`, `/%61dmin/`, `/admin/inventory.json` sans session.
- [ ] Retour général, de page et LABS, FR et EN, relus dans la boîte ; limite d’envoi.
- [ ] Turnstile avec ses deux clés.
- [ ] Vérification des clés IA, réponse Gemini, bascule Groq (modèle Gemini invalide volontairement : pas de bascule attendue).
- [ ] Assistant dans le navigateur, après `PUBLIC_ASSISTANT_WORKER_URL`.
- [ ] Purge planifiée, sauvegarde et restauration.
- [ ] Ordinateur, tablette, mobile, clavier, lecteur d’écran.
- [ ] Trois pages d’accueil inchangées.

## Limites restantes
- Pas de mode de démonstration local prêt à l’emploi ; `tests/e2e/` contient des scénarios à chemins locaux.
- Comptes créés dans Supabase, pas depuis l’administration. Catégories modifiables seulement en base.
- Aucun envoi d’e-mail.
- PDF comptés mais non listés ; liens créés par script ou externes non contrôlés ; dates de page dépendantes de Git.
- Coûts IA estimés à partir de prix saisis.
- Toutes les requêtes du site passent par une Function (quota).
- Accessibilité et rendu tablette non audités.
