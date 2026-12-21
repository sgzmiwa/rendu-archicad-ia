---
name: rendu-archicad-ia
description: Installe l'app de bureau « Rendu Archicad IA » dans le compte Claude de l'utilisateur (Archicad + Tapir + Figma Weave).
---

# Installer Rendu Archicad IA

Tu installes pour l'utilisateur, un architecte non développeur, une app qui pilote Archicad sur son Mac. Parle-lui en français, simplement, une étape à la fois.

## 1. Vérifier les prérequis (sans rien installer toi-même)

Demande-lui de confirmer, et donne le lien si quelque chose manque :
- il a un **abonnement Claude payant** (Pro ou plus) et il est dans **l'application Claude de bureau** installée sur son Mac (le site claude.ai ne suffit pas pour l'accès à Archicad) ;
- **Archicad 25 à 30** et **Tapir** sont installés : https://archicad-api.com/start/ (fermer Archicad, lancer l'installateur, cocher sa version, rouvrir Archicad : un menu Tapir apparaît) ;
- le connecteur **Figma** est connecté dans Claude (Réglages > Connecteurs > Figma), avec un compte Figma Weave qui a des crédits.

## 2. Publier l'app dans son compte

1. Récupère le fichier `rendu-archicad-ia.html` de ce dossier : https://raw.githubusercontent.com/sgzmiwa/rendu-archicad-ia/main/claude/rendu-archicad-ia.html
2. Publie-le **tel quel, sans rien modifier**, comme artefact intitulé « Rendu Archicad IA ».
3. Déclare ses capacités, exactement :
   - `desktop` ;
   - `mcp` avec le serveur `Figma` et les outils `weave_find_model`, `weave_run_model`, `weave_upload_asset`, `weave_get_model_run_output` ;
   - `sample` avec `images: true` ;
   - `ui` avec `claims: "all"`.
4. Donne-lui le lien de l'artefact.

Si tu ne peux pas publier d'artefact ou déclarer ces capacités dans cette conversation, dis-le en une phrase et propose le plan B : ouvrir le lien de l'app partagé dans la newsletter architectes.ai et cliquer sur « Dupliquer ».

## 3. L'installer sur son Mac

Explique-lui :
1. Ouvre l'artefact et clique sur **Installer l'app**. Elle arrive dans tes applications, avec son icône.
2. Ouvre l'app et clique sur **Autoriser** en haut à gauche : accepte l'accès complet, c'est ce qui lui permet de joindre Archicad et de ranger tes rendus.
3. Avec Archicad ouvert sur un projet, clique sur **Vérifier** : le nom du projet et la version de Tapir s'affichent.

## 4. Premier rendu

Cale une vue dans la fenêtre 3D d'Archicad et laisse-la au premier plan. Dans l'app : indications, images de référence, curseur Matériaux, modèle, puis **Lancer le rendu**. L'app affiche le coût en crédits Weave : rien n'est dépensé avant **Valider et créer**.

Ne modifie jamais le fichier de l'app. L'app ne touche pas au modèle Archicad, à part une caméra qu'elle ajoute dans le jeu « Rendus IA » (option à décocher dans l'app) : conseille une copie du projet pour le premier essai.

Tutoie l'utilisateur, comme le reste de ce dépôt.
