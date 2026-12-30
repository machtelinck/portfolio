# Nommer une combinaison

L’API JavaScript expérimentale de Drush Tactics analyse une position de dames internationales et la solution que vous lui donnez. Elle fonctionne dans un navigateur moderne ou avec Node.js depuis une copie du dépôt. Le calcul est local. Aucune clé ni requête de classement vers un serveur n’est nécessaire.

## Dans la console du navigateur

```js
const { nommerCoup } = await import(
  "https://machtelinck.github.io/portfolio/coups/repertoire/api.mjs"
)
const analyse = nommerCoup({
  fen: "W:W34,35,40,45:B3,13,23,25",
  solution: "34-30 25x34 40x9"
})
console.log(analyse.themes)
// [{numero: 1, nom: "Coup direct", debut: 1, fin: 3}]
```

Dans Node.js, utilisez un module et remplacez l’adresse par le chemin local vers `api.mjs`.

## Entrée et limites

- `fen` indique le trait (W ou B), puis les deux camps. Exemple avec une dame blanche en 46, `W:WK46:B32,14`. Les plages comme `31-50` sont acceptées.
- `solution` est une ligne principale, jusqu’à 80 demi-coups, sans commentaires ni variantes. Un déplacement s’écrit `34-30`. Une prise s’écrit `25x34`. Si plusieurs chemins aboutissent à la même case, donnez tous les atterrissages, par exemple `46x28x10`. Le moteur vérifie la prise majoritaire. En cas d’erreur, la fonction lève une exception JavaScript.
- `complete` vaut vrai par défaut. Donnez `false` pour un extrait. Certaines règles en tiennent compte. Les conclusions d’une analyse partielle restent fragiles.
- `transcrire({fen, solution})` expose la trace technique avant classement.

## Résultat

Chaque élément du tableau `themes` donne un numéro et un nom selon le livret de Nicolas Doubovy (2019), avec les bornes du passage lorsqu’elles sont disponibles. Les demi-coups sont numérotés à partir de 1. Le champ `ligne` contient la position après chaque coup, le trajet et les pièces prises.

Plusieurs thèmes peuvent coexister. Une liste vide signifie que les règles actuelles n’ont rien reconnu. La légalité du rejeu ne prouve ni le gain ni l’unicité de la solution. Les noms proposés peuvent confondre préparation et mécanisme principal. Les forçages 182 à 186 sont exclus.

Pour vérifier le rejeu, lancez `node test-api.mjs` dans ce dossier. Pour signaler une erreur, envoyez la position, la solution et le thème proposé à [kmacht@kmacht.cloud](mailto:kmacht@kmacht.cloud).
