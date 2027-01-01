```text
 ____            _     _           _____ ____  _____        _ _ 
|  _ \ ___  __ _(_)___| |_ _ __ __|_   _|  _ \| ____|   ___| (_)
| |_) / _ \/ _` | / __| __| '__/ _ \| | | |_) |  _|    / __| | |
|  _ <  __/ (_| | \__ \ |_| | |  __/| | |  __/| |___  | (__| | |
|_| \_\___|\__, |_|___/\__|_|  \___||_| |_|   |_____|  \___|_|_|
           |___/
```

# RegistreTPE

[![Node.js](https://img.shields.io/badge/Node.js-5FA04E?style=for-the-badge&logo=nodedotjs&logoColor=white)](https://nodejs.org) [![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)](https://developer.mozilla.org/fr/docs/Web/JavaScript) [![Jasmine](https://img.shields.io/badge/Jasmine-8A4182?style=for-the-badge&logo=jasmine&logoColor=white)](https://jasmine.github.io) [![Vega-Lite](https://img.shields.io/badge/Vega--Lite-2450B2?style=for-the-badge&logo=vega&logoColor=white)](https://vega.github.io/vega-lite/) [![Licence ISC](https://img.shields.io/badge/Licence-ISC-blue?style=for-the-badge)](LICENSE)

[![Issues ouvertes](https://img.shields.io/github/issues-raw/Skycun/GLO2_CIA_FORK?style=flat-square&label=issues%20ouvertes)](https://github.com/Skycun/GLO2_CIA_FORK/issues) [![Issues fermées](https://img.shields.io/github/issues-closed-raw/Skycun/GLO2_CIA_FORK?style=flat-square&label=issues%20ferm%C3%A9es)](https://github.com/Skycun/GLO2_CIA_FORK/issues?q=is%3Aissue+is%3Aclosed) [![Dernier commit](https://img.shields.io/github/last-commit/Skycun/GLO2_CIA_FORK?style=flat-square&label=dernier%20commit)](https://github.com/Skycun/GLO2_CIA_FORK/commits/main) [![Contributeurs](https://img.shields.io/github/contributors/Skycun/GLO2_CIA_FORK?style=flat-square&label=contributeurs)](https://github.com/Skycun/GLO2_CIA_FORK/graphs/contributors) [![Commits](https://img.shields.io/github/commit-activity/t/Skycun/GLO2_CIA_FORK?style=flat-square&label=commits)](https://github.com/Skycun/GLO2_CIA_FORK/commits/main) [![Taille du code](https://img.shields.io/github/languages/code-size/Skycun/GLO2_CIA_FORK?style=flat-square&label=taille%20du%20code)](https://github.com/Skycun/GLO2_CIA_FORK)

Outil en ligne de commande pour gérer une base de prospects. Il importe les contacts des téléphones des commerciaux (`.vcf`) et les exports BaseProspect (`.bp`), repère les doublons et affiche des statistiques. On peut ensuite exporter les prospects vers un smartphone.

Projet réalisé par le groupe CIA et l'équipe JBM pour l'UE GL02 à l'UTT, semestre A26, sujet B.

<img src="docs/images/terminal_recherche.png" alt="Fiche d'un prospect et historique des contacts dans le terminal" width="480">

[Installation](#installation) · [Utilisation](#utilisation) · [Aperçu](#aperçu) · [Documentation](#documentation) · [Tests](#tests) · [Auteurs](#auteurs) · [Licence](#licence)

## Installation

Prérequis : [Node.js](https://nodejs.org) 22 ou plus récent, et Git. Testé sous Windows 11, macOS et Linux (Omarchy 4.5).

```bash
git clone https://github.com/Skycun/GLO2_CIA_FORK.git
cd GLO2_CIA_FORK
npm install
```

Pour vérifier que tout marche :

```bash
node bin/registre.js aide
```

Pour taper `registre` au lieu de `node bin/registre.js`, lancez `npm link` une fois dans le dossier du projet. Les exemples qui suivent supposent que c'est fait.

## Utilisation

```bash
registre importer tests/fixtures/prosp_1.bp --commercial Dupont
registre rechercher --nom parc --detail
registre exporter
```

| Commande | Rôle |
| :--- | :--- |
| `aide [commande]` | Afficher l'aide (`help` marche aussi) |
| `verifier [fichier]` | Contrôler un `.bp` ou un `.vcf` (la base par défaut) |
| `importer <fichiers>` | Ajouter des prospects à la base |
| `rechercher` | Chercher par nom, entreprise ou domaine |
| `doublons` | Trouver et fusionner les doublons |
| `stats` | Afficher les indicateurs et créer des graphiques SVG |
| `exporter` | Créer un fichier `.vcf` ou `.bp` |
| `historique` | Voir les opérations passées |

La base est enregistrée dans `data/base.bp`, dans le dossier où vous lancez la commande.

## Aperçu

`registre stats` affiche un tableau par domaine et crée des graphiques :

<img src="docs/images/terminal_stats.png" alt="Tableau des statistiques dans le terminal" width="640">

| Prospects par domaine | Répartition |
| :---: | :---: |
| ![Histogramme des prospects par domaine](docs/images/stats_histogramme.png) | ![Camembert de la répartition des prospects](docs/images/stats_camembert.png) |

## Documentation

Tout est dans le [wiki](https://github.com/Skycun/GLO2_CIA_FORK/wiki) :

- [Guide utilisateur](https://github.com/Skycun/GLO2_CIA_FORK/wiki/Guide-utilisateur) : prise en main pas à pas et détail des commandes
- [Guide développeur](https://github.com/Skycun/GLO2_CIA_FORK/wiki/Guide-developpeur) : organisation du code, tests, pistes d'évolution
- [Plan de test](https://github.com/Skycun/GLO2_CIA_FORK/wiki/Plan-de-test) : cas testés et résultats

Le [cahier des charges](docs/SujetB_JBM_cc_1.pdf) est dans `docs/`.

## Structure du projet

```text
bin/registre.js    point d'entrée de la commande
src/cli/           lecture des arguments, aide et un fichier par commande
src/core/          lecture et validation des fichiers .bp et .vcf
src/models/        base de travail et journal des opérations
src/services/      import, export, recherche, doublons, statistiques
tests/             tests Jasmine et fichier d'exemple
docs/              cahier des charges et plan de test
```

## Tests

```bash
npm test
```

Les tests utilisent Jasmine. Ils couvrent la lecture et la validation des fichiers (`src/core/`), l'import, l'export, la recherche et les doublons. Les fichiers d'exemple, valides et invalides, sont dans `tests/fixtures/`. Pour essayer le logiciel à la main, `tests/fixtures/prosp_1.bp` contient 4 fiches valides.

## Choix techniques

- Les numéros en `+33` sont convertis en `0...` pour qu'un même contact soit reconnu, qu'il vienne d'un téléphone ou d'un `.bp`. Les numéros étrangers gardent leur indicatif.
- Une note vCard sans date reçoit la date du jour de l'import, car le format `.bp` impose une date.
- Si un contact a plusieurs emails ou téléphones, ceux marqués `WORK` passent en premier.
- Un export n'écrase jamais un fichier existant : un suffixe `_2`, `_3`... est ajouté.
- Les graphiques sont générés en SVG avec Vega-Lite, sans installer de navigateur.

## Auteurs

Le projet a été réalisé par deux équipes d'étudiants de l'UTT :

- **Groupe CIA** (Aroll, Clément, Illias, Malik) : développement de la première version, dans le [dépôt d'origine](https://github.com/Aroll237/GLO2_CIA)
- **Équipe JBM** (Marwa Amezyane, Mohamed Ben Abdallah, Jules Fuselier, Brice Ledanois) : cahier des charges, recette, puis maintenance et évolution dans ce dépôt

## Licence

Code distribué sous licence [ISC](LICENSE) : vous pouvez l'utiliser, le modifier et le redistribuer à condition de garder la mention des auteurs.

Projet universitaire réalisé dans le cadre de l'UE GL02 à l'[Université de technologie de Troyes](https://www.utt.fr).
