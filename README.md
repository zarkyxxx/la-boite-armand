# La Boîte Armand

> Là où les idées de jeux Roblox deviennent légendaires.

Site délire entre potes. Il y a longtemps, Armand n'avait pas Claude Code : on lui avait fabriqué
« une boîte » pour utiliser celui de son pote à distance. Dans la boîte, Claude ratait tout
(on l'a retrouvé enfermé dans un cube violet). Une semaine plus tard, Armand a pris Claude Code
et Claude est sorti de la boîte. Aujourd'hui, la boîte sert à **recevoir les idées de jeux d'Armand**.

## Ce que fait le site

- **Aucun compte** : au premier passage, on tape son prénom (gardé dans le navigateur).
- **Déposer une idée** : titre, description, type de jeu, jauge de hype. L'idée vole dans une boîte en 3D.
- **Le mur des idées** : tout le monde voit toutes les idées et leur statut
  (*reçue*, *en construction*, *sortie sur Roblox* avec lien « Jouer »). Rafraîchi toutes les 20 secondes.
- **Le Coffre** (`admin.html`, lien discret en pied de page) : avec le code secret, on change les statuts,
  on ajoute le lien du jeu, on supprime.

## Technique

- HTML / CSS / JavaScript sans framework ni build, hébergé sur GitHub Pages.
- Les idées sont rangées dans une base **Supabase** (projet `boite-armand`), appelée en REST.
- La clé dans `js/config.js` est la clé *publishable* : elle est faite pour être publique.
  La sécurité est dans la base (`supabase/schema.sql`) :
  - tout le monde peut lire et déposer (statut forcé à « reçue ») ;
  - personne ne peut modifier ni supprimer sans le code admin (vérifié côté base, haché en bcrypt,
    blocage après 10 essais ratés en 10 minutes) ;
  - anti-spam : 20 idées max toutes les 10 minutes.
- `.github/workflows/keepalive.yml` interroge la base chaque jour pour éviter la mise en veille
  du plan gratuit Supabase.

## Changer le code du Coffre

Dans Supabase → SQL Editor :

```sql
select private.set_admin_code('ton-nouveau-code');
```

## Tests

```bash
npm test                          # logique (validation, échappement, dates)
ADMIN_CODE=... npm run test:db    # règles de sécurité contre la vraie base (nettoie derrière lui)
```

## Images

Les images de la boîte, de Claude et d'Armand en mode légende ont été générées avec Codex,
à partir des mèmes d'origine.

*Pas affilié à Anthropic ni à Roblox. C'est entre potes.*
