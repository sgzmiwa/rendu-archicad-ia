# Rendu Archicad IA

Un bouton « Rendu » dans Archicad : tu cales ta vue 3D, l'IA crée la caméra, capture la vue, écrit le prompt avec tes images de référence et te rend une image réaliste, à comparer en balayage avec la maquette.

Deux versions, selon l'IA que tu utilises. Dans les deux cas, il te faut **Archicad 25 à 30** et **[Tapir](https://archicad-api.com/start/)**, l'add-on gratuit qui laisse l'IA piloter Archicad.

## Avec Claude

Il te faut l'application **Claude de bureau** (Mac) et un compte **Figma Weave** relié à Claude (Réglages > Connecteurs > Figma).

Ouvre une conversation dans Claude de bureau et colle :

> Installe Rendu Archicad IA en suivant https://github.com/sgzmiwa/rendu-archicad-ia/blob/main/claude/SKILL.md

Claude ajoute l'app à ton compte et te donne son lien. Ouvre-la, clique sur **Installer l'app**, puis **Autoriser**, puis **Vérifier** avec Archicad ouvert.

Guide illustré : [guides/guide-claude.pdf](guides/guide-claude.pdf)

## Avec ChatGPT

Il te faut **ChatGPT de bureau avec Codex** et **Python 3.10 ou plus**. Pas de clé API : chacun utilise son propre compte et son quota d'images.

Dans ChatGPT : **Codex > Local > Ouvrir un dossier** (un dossier vide, par exemple « Atelier Archicad » dans tes Documents), puis colle :

> Récupère https://github.com/sgzmiwa/rendu-archicad-ia, ouvre le dossier chatgpt/atelier-archicad, lis SKILL.md, installe Atelier Archicad et ouvre le panneau dans ChatGPT.

Ensuite, « Ouvre Atelier Archicad » suffit. Si Codex dit qu'Archicad est fermé alors qu'il est ouvert, accepte l'autorisation qu'il te demande, ou donne-lui l'**accès complet** dans le sélecteur de permissions, sous la zone de saisie.

Tu préfères sans GitHub ? Télécharge le dépôt (bouton **Code > Download ZIP**), décompresse-le et ouvre le dossier `chatgpt/atelier-archicad` dans Codex, puis colle : « Lis SKILL.md, installe Atelier Archicad et ouvre le panneau dans ChatGPT. »

Guide illustré : [guides/guide-chatgpt.pdf](guides/guide-chatgpt.pdf)

## Astuces

- Des traits sur les portes ? Dans Archicad : Options de vue du modèle, rubrique Portes et fenêtres, désactive les lignes d'ouverture en 3D.
- Travaille sur une copie de ton projet pour les premiers essais. L'IA ne modifie pas ton modèle, à part la caméra qu'elle ajoute.

---

Proposé par [architectes.ai](https://architectes.ai), formations IA pour les architectes. Usage libre, sans garantie.
