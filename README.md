# ImmoBook

Application de gestion de biens immobiliers pour iPhone et iPad : dépenses, travaux et états des lieux.
Aucun compte ni serveur : les données restent sur l'appareil, jamais dans ce dépôt. L'application fonctionne hors ligne une fois ouverte.

## Mise en ligne

Settings → Pages → *Deploy from a branch* → `main`, dossier `/ (root)`.
Sur iPhone ou iPad : ouvrir l'adresse dans Safari, puis Partager → Sur l'écran d'accueil.
Commencer la saisie depuis l'icône : Safari et l'application installée ont chacun leurs données.

## Organisation

- **Biens** : tout le reste s'y rattache. Supprimer un bien supprime ses fiches.
- **Dépenses** (`depenses`) : `sens` vaut `depense` ou `recette`. Seules celles qui sont réglées comptent dans les totaux.
- **Travaux** (`travaux`) : type, réalisés par (`par`), outils utilisés sans achat (`outils`) ; leur coût est la somme des dépenses rattachées.
- **Achats** : les `articles` d'une dépense (matériaux, outils). Seul le montant de la dépense compte dans les totaux.
- **À déclarer** (`declarer`) : `oui`, `non` ou vide tant que ce n'est pas décidé. L'application additionne, elle ne juge pas de ce qui est déductible.
- **Carnet d'adresses** (`contacts`) : magasins, artisans, organismes, communs à tous les biens. Les anciens noms en texte libre y sont repris à la lecture.
- **Dépenses répétées** (`recurrences`) : les mouvements échus se créent à l'ouverture. Leur identifiant contient la date, pour ne jamais créer deux fois le même.
- **Échéances** (`echeances`) : complétées à l'affichage par les fins de garantie et les fins de dépenses répétées.
- **Documents** : chaque fichier reste joint à une fiche (`docs`) ; l'onglet les réunit par type. Sans type choisi (`cat`), il est déduit de la fiche.
- **États des lieux** (`etats`) : documents de l'agence, comparés côte à côte, avec les différences relevées (`constats`).
- **Rendement** : 12 derniers mois. Brut = loyers / coût d'achat. Net = recettes moins dépenses hors crédit / coût d'achat, avant impôts. Le dépôt de garantie est exclu.
- **Entre deux appareils** : chaque fiche porte sa date de modification (`maj`) et les suppressions sont notées (`supprimes`), ce qui permet de réunir deux sauvegardes.

| Fichier | Rôle |
|---|---|
| `js/donnees.js` | Fiches (localStorage), listes, réunion de deux sauvegardes |
| `js/documents.js` | Photos et PDF (IndexedDB), fichier de sauvegarde |
| `js/calculs.js` | Totaux, répétitions, rendement, export tableur |
| `js/theme.js` | Mode clair, sombre ou automatique |
| `js/vues/` | Un fichier par écran |
| `sw.js` | Hors connexion. À chaque nouveau fichier : compléter `FICHIERS` et changer `CACHE` |

PDF : [PDF.js](https://mozilla.github.io/pdf.js/) (licences dans `lib/pdfjs`).

## Tests

`node --test`
