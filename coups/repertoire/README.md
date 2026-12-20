# Atelier expérimental des coups

Les 716 positions sont consultables directement. La référence est l’édition 2019 de Nicolas Doubovy, avec lien vers la page d’origine et crédit relevé quand disponible. Les données publiées représentent uniquement les cases, les lignes reconstruites et les résultats du classifieur ; le PDF, ses images et son texte ne sont pas inclus. L’atelier des dix premiers thèmes n’est pas remplacé.

Pour reconstruire le corpus de travail à partir de la source :
```sh
python -m pip install pymupdf pydraughts==0.6.7
python importer.py chemin/vers/livret.pdf corpus-local.json
node construire.mjs corpus-local.json
python publier_positions.py corpus-local.json
```
Les notations abrégées sont reconstruites à partir des coups légaux. Quand un trajet ne peut pas être retrouvé sans ambiguïté, la position reste consultable mais le rejeu est marqué à transcrire. Un rejeu unique n’est pas une preuve que la solution ou les variantes sont complètes.

Le script `construire.mjs` injecte les 21 lignes déjà transcrites dans le fichier de travail lorsque la position concorde. Les motifs sont calculés sans connaître le thème attendu, uniquement depuis la trace. L’étiquette du livret n’est utilisée qu’ensuite pour la comparaison. Les diagnostics sont distincts : thème retrouvé, écart à revoir, indéterminé (faits non calculés), rejeu à transcrire. Plusieurs motifs détectés peuvent coexister. Pour le nº 1, le don, la prise du pion offert et la rafle sont au début de la ligne. La reprise immédiate du rafleur, puis les coups calmes, relèvent de la suite. S’il survient une autre série de prises, le prototype s’abstient. Le ricochet retardé conserve son test local distinct.
