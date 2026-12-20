# Atelier des coups — trois premiers motifs de Doubovy

Les diagrammes sont des transcriptions de huit positions du [livret de Nicolas Doubovy, *Coups basiques*, 2019, p. 10–12](http://damier31.free.fr/Doubovy/Coups-basiques-Livret-2019-05-01.pdf#page=10). Les scans et le texte du livret ne sont pas inclus. Ordre des trois thèmes confirmé par le [répertoire FFJD de 2018](https://www.ffjd.fr/forum/sujet.php?id_sujet=64297). À partir des thèmes suivants, les références devront indiquer l'édition : le livret de 2019 a 186 entrées et certains numéros changent.

- `examples.json` : FEN, solution reconstruite, source et thème de référence.
- `prepare.py` : reconstruit les trajets de rafle avec pydraughts et exporte les pièces prises et les positions avant/après, sous forme de `data.mjs`.
- `classifieur.mjs` : n'utilise que les traces de coups. Le nom et le numéro sont renvoyés après reconnaissance du mécanisme, sans table position → thème. La page affiche indépendamment le résultat calculé et l'étiquette du livret.
- `test.mjs` : les huit cas de référence et quatre contrôles (absence de reprise, indépendance de l'étiquette, sensibilité à une offre de deux pièces, rotation avec échange de couleurs).

```sh
python -m pip install pydraughts==0.6.7
python prepare.py
node --test test.mjs
python -m http.server 8000
```

Aller sur http://localhost:8000. Pour essayer un autre FEN et une solution complète en local :

```sh
python prepare.py --fen "W:W34,35,40,45:B3,13,23,25" --pdn "34-30 25x34 40x9 3x14 35-30" > /tmp/trace.json
node --input-type=module -e 'import {readFileSync} from "node:fs"; import {classify} from "./classifieur.mjs"; console.log(classify(JSON.parse(readFileSync("/tmp/trace.json")).moves));'
```

## Périmètre

Le coup direct est reconnu dans sa forme alignée : l'offre finale place le premier chaînon et la reprise démarre en ligne droite. Pour le Napoléon, la règle cherche l'ordre inverse de placement des chaînons, avec une cassure dans le trajet. Pour le double-bis, elle cherche cet ordre de placement après deux offres successives de deux pions. Ce sont des règles étroites : l'origine ancienne du deuxième chaînon, les offres différées et les formes « coup du souffle » de la planche 2 ne sont pas couvertes. Le moteur ne prouve pas le gain et classe la ligne fournie, pas l'intégralité des défenses. Les exemples livrés ont contribué à la mise au point des règles : les tests ne donnent pas une mesure de précision hors échantillon.
