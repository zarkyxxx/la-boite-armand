# La Boîte Armand — design (court)

Approuvé par l'utilisateur le 2026-12-13.

## Intention
Site délire entre potes. Histoire : Armand n'avait pas Claude Code, il utilisait celui de son pote à distance
(« la boîte »), le Claude était nul → image « Claude enfermé dans la boîte violette ». Une semaine après,
Armand achète Claude Code → image « Claude sort de la boîte, heureux ». Le site raconte ça, et surtout
sert de **boîte à idées** : Armand y dépose ses idées de jeux Roblox, le propriétaire (zarkyxxx) les voit
et choisit lesquelles il construit.

## Buts
- N'importe qui ouvre le lien, **aucun compte**, tape son prénom au premier lancement (gardé dans le navigateur).
- Déposer une idée : titre, description, type de jeu, jauge de hype → animation « l'idée tombe dans la boîte ».
- Mur des idées visible par tous : auteur, date, statut (reçue / en construction / sortie sur Roblox + lien du jeu).
- Page admin protégée par un code secret : changer les statuts, ajouter le lien du jeu, supprimer.
- Site magnifique : sombre, lueurs orange (Claude) et violet (la prison), étoile façon Claude, animations soignées,
  mèmes d'Armand partout, 6 à 8 nouvelles images générées avec Codex.

## Non-buts / anti-buts
- Pas de lien avec le vrai Claude de l'utilisateur (ce sont juste des textes).
- Pas d'imitation officielle d'Anthropic : mention « pas affilié à Anthropic, c'est entre potes ».
- Pas de « flop » visuel : pas de template générique, pas d'emoji partout, pas de mise en page plate.
- Les nouvelles images d'Armand restent sympas / héroïques, jamais humiliantes.

## Contraintes
- Hébergé sur GitHub Pages du compte `zarkyxxx` (dépôt public `la-boite-armand`).
- GitHub Pages est statique → les idées sont stockées dans **Supabase** (compte créé par l'utilisateur,
  invisible pour les visiteurs).
- Le site est public : photos d'Armand et nom de Dorian visibles par quiconque a le lien (l'utilisateur est prévenu).

## Approches envisagées
1. Mail seul (FormSubmit) — rejeté : les idées doivent être visibles sur le site par les deux.
2. Issues GitHub — rejeté : oblige Armand à avoir un compte GitHub.
3. **Supabase (choisi)** — aucun compte pour les visiteurs, idées en direct sur le mur, admin par code secret.
   Alternative gardée en réserve : Google Sheet + Apps Script.

## Décidé
- HTML/CSS/JS sans framework, appels REST directs à Supabase (PostgREST), rafraîchissement du mur par polling.
- Table `ideas` + RLS : lecture et insertion pour tous (statut forcé à « reçue »), aucune modif/suppression publique.
- Modifs admin via fonctions SQL `security definer` qui vérifient un code secret haché stocké en base.
- Anti-spam léger côté base (limite d'insertions par fenêtre de temps, longueurs max).
- Workflow GitHub Actions qui interroge la base tous les 3 jours (évite la mise en veille).
- Easter egg : si le prénom est « Armand », animation spéciale d'ouverture de la boîte.

## Laissé au constructeur
- Textes exacts, choix des polices, détail des animations, liste précise des types de jeu,
  sujets des images Codex (dans l'esprit des images fournies).
