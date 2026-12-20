# Atelier expérimental des coups

L’index des 716 diagrammes renvoie à la page d’origine dans l’édition 2019 de Nicolas Doubovy. L’index public contient les numéros de référence et le résultat de notre calcul, sans intégralité du texte, des images ou des solutions du livret. L’atelier des dix premiers thèmes n’est pas remplacé.

Pour le rejeu privé complet, récupérer le livret auprès de sa source et créer le corpus local :
```sh
python -m pip install pymupdf pydraughts==0.6.7
python importer.py chemin/vers/livret.pdf corpus-local.json
```
Le JSON s’ouvre sur le site ; il n’est pas téléversé. Les notations abrégées sont reconstruites à partir des coups légaux. Quand un trajet ne peut pas être retrouvé sans ambiguïté, la position reste consultable mais le rejeu est marqué à transcrire. Un rejeu unique n’est pas une preuve que la solution ou les variantes sont complètes.

Pour recalculer l’index (depuis ce dossier) : `node construire.mjs corpus-local.json`. Le script injecte les 21 lignes déjà transcrites dans le fichier de travail lorsque la position concorde. Les motifs sont calculés sans connaître le thème attendu, uniquement depuis la trace. L’étiquette du livret n’est utilisée qu’ensuite pour la comparaison. Les diagnostics sont distincts : thème retrouvé, écart à revoir, indéterminé (faits non calculés), rejeu à transcrire. Plusieurs motifs détectés peuvent coexister. Aucune règle n’a été ajustée à ces résultats.
