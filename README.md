# mr-prout

Un jeu d’arcade 2D : avance le plus loin possible à coups de prouts.
Appuie sur **Espace** ou sur le bouton à l’écran pour te propulser.
Tu as trois charges : pose-toi sur le sol pour les récupérer ou attrape
une boîte de haricots en vol pour en gagner une. Les flaques ralentissent ;
une chute dans un trou termine la partie. Après les trois sauts du tuto,
les sections du parcours sont mélangées à chaque partie, sans panneaux.

Après le tutoriel, vise les pastilles en l’air : **T** renforce ton prochain
prout, **F** donne un saut gratuit même à zéro charge, et **S** équipe un slip
qui encaisse une collision avec une poutre. Un prout spécial et un slip
peuvent être équipés ensemble. Évite le slip rouge déchiré marqué **−2** :
il retire jusqu’à deux charges sans te tuer. La flaque brune marquée **!**
provoque un accident et termine immédiatement la partie, même avec un slip blindé.

## Tester en local

À la racine du dépôt, lance `python3 -m http.server 8000`, puis ouvre
<http://localhost:8000>.

## GitHub Pages

Le jeu est statique, sans étape de compilation. Après fusion, la source Pages
peut être réglée sur **Deploy from a branch → main → / (root)**.

## Livraisons

À chaque livraison, augmentez le numéro affiché sous le titre
(`#version` dans `index.html`) et utilisez le même numéro sans le
préfixe `v` dans les paramètres `?v=` de `index.html` et `game.mjs`.
Annoncez ce numéro avec le lien de test. Le numéro affiché dans le jeu
permet de vérifier quelle version GitHub Pages sert.
