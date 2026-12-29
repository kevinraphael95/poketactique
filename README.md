# PokéTactique — puzzle du K.O.

## Lancer le jeu
1. Garde `index.html`, `style.css` et `script.js` dans le même dossier.
2. Ouvre `index.html` dans un navigateur récent.
3. Une connexion Internet est nécessaire pour charger les sprites Pokémon. Le jeu et les calculs fonctionnent localement.

## Principe
- Chaque manche est un puzzle indépendant : un Pokémon allié, une cible et quatre attaques.
- Une seule des quatre attaques peut mettre la cible K.O. en un coup.
- Le joueur choisit une attaque (clic ou touches 1 à 4).
- Après le choix, le jeu indique si la réponse est bonne et explique les dégâts des quatre attaques : puissance, catégorie, efficacité des types et STAB.
- Le joueur passe ensuite au puzzle suivant.
- Le score, la série et le record sont conservés dans le navigateur.

## Calculs
Calcul simplifié au niveau 50, IV 31, EV 0, nature neutre, sans coups critiques ni variation aléatoire. Les dégâts utilisent la puissance, les statistiques offensives/défensives, le STAB et les multiplicateurs de type. Les puzzles sont générés uniquement lorsque l'une des quatre attaques est la seule à atteindre le seuil de K.O.
