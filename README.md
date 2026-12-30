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
- **Travaux** (`travaux`) : leur coût est la somme des dépenses rattachées.
- **États des lieux** (`etats`) : une sortie reprend les pièces de l'entrée (mêmes identifiants), d'où la comparaison.
- **Entre deux appareils** : chaque fiche porte sa date de modification (`maj`) et les suppressions sont notées (`supprimes`), ce qui permet de réunir deux sauvegardes.

| Fichier | Rôle |
|---|---|
| `js/donnees.js` | Fiches (localStorage), listes, réunion de deux sauvegardes |
| `js/documents.js` | Photos et PDF (IndexedDB), fichier de sauvegarde |
| `js/calculs.js` | Totaux, comparaison, export tableur |
| `js/theme.js` | Mode clair, sombre ou automatique |
| `js/vues/` | Un fichier par onglet |
| `sw.js` | Hors connexion. À chaque nouveau fichier : compléter `FICHIERS` et changer `CACHE` |

## Tests

`node --test`
