# La Boîte Armand — plan de construction

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Site statique « La Boîte Armand » (GitHub Pages) où n'importe qui, sans compte, dépose des idées de jeux Roblox signées de son prénom, affichées sur un mur public ; le propriétaire gère les statuts via une page admin à code secret.

**Architecture:** HTML/CSS/JS en modules ES, sans build ni framework. Les idées vivent dans une table Supabase appelée en REST (PostgREST) avec la clé publishable ; la sécurité repose sur la RLS (lecture + dépôt publics, statut forcé) et des fonctions `security definer` pour l'admin (code haché bcrypt dans un schéma non exposé). Un workflow GitHub Actions garde la base éveillée.

**Tech Stack:** HTML5, CSS (custom properties, keyframes, backdrop-filter), JS ES2022 modules, Canvas 2D (particules), Supabase Postgres + PostgREST, GitHub Pages, GitHub Actions, `node --test` pour les tests, `sharp` (scratchpad) pour convertir les images en WebP.

**Spec:** `docs/superpowers/specs/2026-12-13-boite-armand-design.md`

## Global Constraints
- Aucun compte pour les visiteurs ; prénom demandé au premier lancement, gardé dans `localStorage` (`boite.nom`).
- Statuts : `recue` (« Reçue dans la boîte »), `construction` (« En construction »), `sortie` (« Sortie sur Roblox »).
- Types de jeu : `obby`, `tycoon`, `simulateur`, `horreur`, `pvp`, `roleplay`, `aventure`, `autre`.
- Longueurs : prénom 1–40, titre 3–80, description 10–2000, hype 1–10.
- Mention en pied de page : « Pas affilié à Anthropic ni à Roblox. C'est entre potes. »
- Langue : français. Style : noir, orange `#ff7a1a` (Claude), violet `#8b3dff` (prison), étoile à 8 branches.
- Toute chaîne venant de la base passe par `escapeHtml` avant d'entrer dans le DOM.
- Respect de `prefers-reduced-motion` : particules et grosses animations coupées.
- Aucune clé secrète dans le dépôt (seulement l'URL du projet et la clé publishable).

## Review Focus
- Texte avec `<script>` ou `"` dans un titre/description/prénom → affiché tel quel, jamais exécuté (test `escapeHtml`).
- Base injoignable ou en pause → le mur affiche un message clair, le formulaire garde le texte tapé (pas de perte).
- Double clic sur « Envoyer » → une seule idée créée (bouton désactivé pendant l'envoi).
- Visiteur malin qui POST directement `status: 'sortie'` ou un PATCH → refusé par la RLS (test smoke base).
- Mauvais code admin répété → refusé, et bloqué après 10 échecs en 10 min (test smoke base).

---

### Task 1: Images (Codex + conversion WebP)
**Files:** Create `assets/img/gen/*.webp`, `assets/img/memes/*.webp` (conversion des PNG de `assets/src/`).
- [ ] Générer ~9 images Codex (aura / god-mode / boîte Claude) : hero-boite, armand-dieu, claude-ascension, mascotte-libre, idee-tombe, trone-armand, duo, coffre-admin, boite-vide.
- [ ] Convertir tout en WebP qualité 82, largeur max 1600 px (`sharp`, script dans le scratchpad).
- [ ] Vérifier : chaque fichier < 400 Ko, s'ouvre correctement.

### Task 2: Logique pure + tests
**Files:** Create `js/ideas.js`, `tests/ideas.test.mjs`
**Interfaces — Produces:**
- `GENRES: {id:string,label:string,icon:string}[]`, `STATUSES: Record<'recue'|'construction'|'sortie',{label:string,tone:string}>`
- `validateIdea(input:{author,title,description,genre,hype}) -> {ok:boolean, errors:Record<string,string>, value:{author,title,description,genre,hype:number}}` (trim, bornes du Global Constraints)
- `escapeHtml(s:string) -> string` (`& < > " '`)
- `relativeTime(date:Date|string, now:Date=new Date()) -> string` (« à l'instant », « il y a 5 min », « il y a 3 h », « hier », « il y a 4 j », sinon date `12 déc.`)
- `isArmand(name:string) -> boolean` (insensible casse/accents/espaces)
- [ ] Tests : `escapeHtml('<script>"x"</script>')` === `'&lt;script&gt;&quot;x&quot;&lt;/script&gt;'` ; `validateIdea` rejette titre de 2 caractères, genre inconnu, hype 11, accepte un cas valide et trim ; `relativeTime` pour 30 s, 5 min, 3 h, 1 j, 4 j ; `isArmand(' ARMAND ')` true, `isArmand('Ârmand')` true, `isArmand('Arnaud')` false.
- [ ] `node --test tests/` → FAIL, puis implémenter, puis PASS. Commit.

### Task 3: Base Supabase
**Files:** Create `supabase/schema.sql`, `tests/db.smoke.mjs`, `js/config.js`
**Interfaces — Produces:** table `public.ideas(id uuid, created_at timestamptz, author, title, description, genre, hype smallint, status, game_url)` ; RPC `admin_check(p_code text) -> boolean`, `admin_update_idea(p_code text, p_id uuid, p_status text, p_game_url text) -> void`, `admin_delete_idea(p_code text, p_id uuid) -> void` ; `js/config.js` exporte `SUPABASE_URL`, `SUPABASE_KEY`.
- [ ] Schéma : contraintes CHECK = Global Constraints ; RLS select public, insert public avec `status='recue' and game_url is null` ; trigger anti-spam (max 20 insertions / 10 min) ; schéma `private` (secret bcrypt + journal des échecs, blocage après 10 échecs / 10 min) ; fonctions `security definer set search_path = ''`.
- [ ] Créer le projet Supabase (navigateur, compte de l'utilisateur), exécuter le schéma, poser le code admin.
- [ ] `tests/db.smoke.mjs` (node, fetch) : insert valide → 201 ; insert `status:'sortie'` → refus ; PATCH anonyme → 0 ligne modifiée ; `admin_check('mauvais')` → false ; nettoyage via `admin_delete_idea` avec le code passé en variable d'env `ADMIN_CODE`.
- [ ] Lancer le smoke test → tout PASS. Commit (sans le code admin).

### Task 4: Client API
**Files:** Create `js/api.js`
**Interfaces — Consumes:** `SUPABASE_URL`, `SUPABASE_KEY`. **Produces:** `listIdeas() -> Promise<Idea[]>` (tri `created_at desc`), `createIdea(value) -> Promise<Idea>`, `adminCheck(code)`, `adminUpdate(code,id,{status,game_url})`, `adminDelete(code,id)` ; erreurs levées en `Error` avec message lisible en français.
- [ ] Vérifié par le smoke test de la tâche 3 relancé à travers `api.js` (import en node). Commit.

### Task 5: Page publique + effets
**Files:** Create `index.html`, `css/style.css`, `js/fx.js`, `js/app.js`
**Interfaces — Consumes:** tâches 2 et 4. **Produces (fx.js):** `startEmbers(canvas)`, `revealOnScroll()`, `tilt(el)`, `dropIntoBox(cardEl, boxEl) -> Promise<void>`, `shockwave(x,y)`, `armandEntrance() -> Promise<void>`.
- [ ] Sections : porte d'entrée (prénom), héros, histoire (chapitre 1 violet → chapitre 2 orange → chapitre 3), dépôt d'idée, mur (filtres par statut, rafraîchi toutes les 20 s), musée des mèmes (lightbox), pied de page.
- [ ] Vérifier dans le navigateur : envoi d'une idée → animation → apparaît sur le mur ; `<script>` affiché en texte ; base coupée (mauvaise URL) → message d'erreur et texte conservé ; mobile 375 px lisible. Commit.

### Task 6: Page admin
**Files:** Create `admin.html`, `js/admin.js` (réutilise `css/style.css`)
- [ ] Code demandé → `adminCheck` → gardé en `sessionStorage` ; liste des idées avec sélecteur de statut, champ lien du jeu, bouton supprimer (confirmation).
- [ ] Vérifier dans le navigateur : changer un statut → visible sur le mur public. Commit.

### Task 7: Mise en ligne
**Files:** Create `.github/workflows/keepalive.yml`, `README.md`, `.nojekyll`
- [ ] Workflow : cron quotidien → `GET /rest/v1/ideas?select=id&limit=1` ; le 1er du mois, commit d'un fichier `heartbeat` (évite la désactivation des crons après 60 jours).
- [ ] Créer le dépôt public `zarkyxxx/la-boite-armand`, pousser, activer Pages (branche `main`, racine).
- [ ] Vérifier sur `https://zarkyxxx.github.io/la-boite-armand/` : chargement, envoi d'une idée de test, admin, puis suppression de l'idée de test.
