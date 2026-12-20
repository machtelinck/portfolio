# Atelier expérimental des coups

Les 716 positions sont consultables directement. La référence est l’édition 2019 de Nicolas Doubovy, avec lien vers la page d’origine et crédit relevé quand disponible. Les données publiées représentent uniquement les cases, les lignes reconstruites et les résultats du classifieur ; le PDF, ses images et son texte ne sont pas inclus. L’atelier des dix premiers thèmes n’est pas remplacé.

Pour reconstruire le corpus de travail à partir de la source :
```sh
python -m pip install pymupdf pydraughts==0.6.7
python importer.py chemin/vers/livret.pdf corpus-local.json
python relire_abreviations.py corpus-local.json > corpus-relu.json
node construire.mjs corpus-relu.json
python publier_positions.py corpus-relu.json
```
Les notations abrégées sont reconstruites à partir des coups légaux. Quand un trajet ne peut pas être retrouvé sans ambiguïté, la position reste consultable mais le rejeu est marqué à transcrire. Un rejeu unique n’est pas une preuve que la solution ou les variantes sont complètes.

Le script `construire.mjs` injecte les 21 lignes déjà transcrites dans le fichier de travail lorsque la position concorde. Les motifs sont calculés sans connaître le thème attendu, uniquement depuis la trace. L’étiquette du livret n’est utilisée qu’ensuite pour la comparaison. Les diagnostics sont distincts : thème retrouvé, écart à revoir, indéterminé (faits non calculés), rejeu à transcrire. Plusieurs motifs détectés peuvent coexister. Pour le nº 1, le don, la prise du pion offert et la rafle sont au début de la ligne. La reprise immédiate du rafleur, puis les coups calmes, relèvent de la suite. S’il survient une autre série de prises, le prototype s’abstient. Le ricochet retardé conserve son test local distinct.

## Thèmes 1 à 15

La pièce qui vient de prendre peut être reprise au deuxième chaînon du coup direct ; le Jarnac peut donc se superposer. Pour les nos 10 à 15, les offres concurrentes proviennent des trajectoires légales brutes exportées par pydraughts, celles qui perdent à la majorité comprises. Le code étudie le collage, les deux premiers chaînons, la prise locale du rafleur avant la réponse et les changements de direction. Les virages du nº 14 et les chevrons du nº 15 sont des critères de travail, pas des preuves d’équivalence sur un corpus indépendant. Un Jarnac inversé différé ne peut être reconnu que si les pièces concernées n’ont pas bougé entre le placement et la rafle.

`geometrie.mjs` distingue les lunettes simples ou bicolores et les entrées réellement observées ; l’existence d’une lunette ne suffit pas à étiqueter une combinaison. Source : [nomenclature FFJD](https://www.ffjd.fr/Web/index.php?cours=0&page=tactique).
