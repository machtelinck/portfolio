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

## Thèmes 16 à 30

`montage.mjs` calcule les prédicats à partir des cases avant et après chaque demi-coup et de la trajectoire effectivement jouée. Il ne consulte ni le numéro du livret ni l’auteur.

- **16** : triangle du rafleur et des trois pions offerts, avec concurrence majoritaire.
- **17 à 22** : premier chaînon déjà prenable, puis placement par offre en prise, trappe ouverte par prise alliée ou adverse, double rafle liée, déplacement du rafleur, ou placements successifs des chaînons 2 et 3. Pour la trappe, une case du trajet réel doit avoir été libérée, pas simplement une case proche.
- **23 à 27** : distinguer la menace du premier chaînon contre le rafleur d’une vraie concurrence pour prendre les mêmes pièces. Bille de choc et bille de but se distinguent par celle des deux pièces qui vient créer le contact.
- **28 et 29** : dans la lunette renversée, pas de duel mutuel des chaînons ; la règle reconnaît un montage à deux temps sur les exemples testés. Pour la lunette alignée, la règle attend une entrée réellement jouée, puis deux offres prises par des adversaires distincts. La présence d’une lunette dans la position de départ ne suffit pas.
- **30** : la prise adverse place d’abord le premier chaînon en prise, puis une prise suivante vient compléter la rafle.

Ces tests vérifient des mécanismes sur les lignes disponibles : plusieurs motifs peuvent coexister, et un exemple de référence non reconnu reste visible. En particulier, le marchepied III et les notations abrégées non résolues ne sont pas forcés. Pour recalculer la comparaison à partir des traces déjà publiées : `node reindexer.mjs`. Pour exécuter les tests de cette série : `node --test test-trente.mjs`.

## Thèmes 31 à 50

`paliers.mjs` suit les positions **et** l’identité des pièces. Pour un palier, le code vérifie qu’une pièce adverse occupait une case d’atterrissage de la rafle, puis que cette case est restée libre jusqu’à la rafle. Il distingue le tiroir (l’adversaire quitte la case en prenant) de la percée (une prise alliée enlève l’obstacle). Ce modèle ne couvre pas encore tous les trajets de dames ni toutes les variantes du livret.

- **31 à 34** : premier chaînon placé, puis deuxième placé par prise ou après ouverture d’une trappe ; le Canadien vérifie que les deux chaînons sont des dames. Manoury lie deux rafles.
- **35 à 41** : un premier palier libéré en tiroir ou en percée ; les variantes ajoutent des dépendances entre paliers, leur placement ou l’empilement de pièces.
- **42 à 49** : le Philippe libère le palier avant de placer le chaînon ; l’inversé place en prise avant de libérer. Les variantes testent notamment quelle prise réutilise la case quittée, et si elle ouvre le palier en tiroir ou en percée.
- **50** : trois rafles liées par deux ouvertures de cases et le placement de la première victime de la troisième.

Le passage affiché commence à l’action préparatoire observée et marque les cases de palier quand elles se libèrent. Le Bonnard VI est une variante alignée donnée à titre de contraste, pas un positif attendu d’après Doubovy. Lancer `node --test test-cinquante.mjs` pour retrouver les cas et les écarts.
