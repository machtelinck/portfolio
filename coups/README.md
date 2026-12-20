# Atelier des coups — répertoire Doubovy nº 1 à 10

Sources : [Nicolas Doubovy, *Coups basiques*, 2019, p. 10–19](http://damier31.free.fr/Doubovy/Coups-basiques-Livret-2019-05-01.pdf#page=10) et [répertoire FFJD, 2018](https://www.ffjd.fr/forum/sujet.php?id_sujet=64297). Les numéros 1–10 concordent. Les définitions ont été reformulées ; ni les illustrations ni le texte du livret ne sont inclus.

## Lire les définitions et le code

- `themes.mjs` : pour chaque thème, définition fonctionnelle en français, critère vérifiable, limite et page de la source. Les fiches sont également visibles dans l’atelier.
- `classifieur.mjs` : trois règles de reprise directe et un moteur commun pour les familles majoritaires, avec comparaison des alternatives, ordre des chaînons et géométrie.
- `test.mjs` : 43 tests, dont 21 diagrammes du livret, variantes de contrôle et tests d'abstention. L'étiquette attendue n'entre jamais dans le moteur.
- `examples.json` : FEN, ligne reconstituée et contrôlée, référence et étiquette attendue. `prepare.py` exporte la trace validée dans `data.mjs` avec pydraughts : prises, trajets, cases et options écartées par la prise majoritaire.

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

Pour isoler les prises moins longues, `prepare.py` utilise une méthode interne de pydraughts, d'où la version fixée. Le moteur ne cherche pas la solution, ne démontre pas le gain et classe uniquement la ligne fournie. Les 21 diagrammes ont servi à mettre au point les règles et ne mesurent pas la précision hors échantillon. Le coup direct doit commencer par don, prise, rafle. La planche 1-I est reconnue : la reprise noire du rafleur et le dernier coup calme ne font pas partie du motif. La planche 1-II reste un écart : le premier sacrifice n’est pas suivi d’une reprise immédiate.
