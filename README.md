# Rendu Archicad IA

**Un bouton « Rendu » dans Archicad.** Tu cales ta vue 3D, l'IA crée la caméra, capture la vue, écrit le prompt avec tes images de référence et te rend une image réaliste, à comparer en balayage avec la maquette.

![Vue Archicad et rendu IA](images/couverture.jpg)

Deux versions, selon l'IA que tu utilises. Dans les deux cas, il te faut **Archicad 25 à 30** et **[Tapir](https://archicad-api.com/start/)**, l'add-on gratuit qui laisse l'IA piloter Archicad.

> **Copier une phrase :** survole le cadre gris et clique sur l'icône de copie en haut à droite.

---

## Avec Claude

![Vue Archicad et rendu Nano Banana 3](images/claude-avant-apres.jpg)

Il te faut un **abonnement Claude payant** (Pro ou plus), l'**application Claude de bureau installée sur ton Mac** (le site claude.ai ne suffit pas pour piloter Archicad) et un compte **Figma Weave** relié à Claude (Réglages > Connecteurs > Figma).

**1.** Ouvre une conversation dans Claude de bureau et colle :

```text
Installe Rendu Archicad IA en suivant https://github.com/sgzmiwa/rendu-archicad-ia/blob/main/claude/SKILL.md
```

**2.** Claude ajoute l'app à ton compte et te donne son lien. Ouvre-la et clique sur **Installer l'app**.

**3.** Dans l'app, clique sur **Autoriser**, puis sur **Vérifier** avec Archicad ouvert : le nom de ton projet s'affiche.

L'app te montre le coût en crédits avant chaque rendu, et rien n'est dépensé sans ton clic. Le curseur **Matériaux** règle ce qui vient de la maquette et ce qui vient de tes références :

![Curseur Matériaux : maquette ou référence](images/claude-curseur-materiaux.jpg)

Guide illustré : [guides/guide-claude.pdf](guides/guide-claude.pdf)

---

## Avec ChatGPT

![Vue Archicad et rendu ChatGPT](images/chatgpt-avant-apres.jpg)

Il te faut **ChatGPT de bureau avec Codex** et **Python 3.10 ou plus**. Pas de clé API : chacun utilise son propre compte et son quota d'images.

**1.** Dans ChatGPT : **Codex > Local > Ouvrir un dossier** (un dossier vide, par exemple « Atelier Archicad » dans tes Documents).

**2.** Colle :

```text
Récupère https://github.com/sgzmiwa/rendu-archicad-ia, ouvre le dossier chatgpt/atelier-archicad, lis SKILL.md, installe Atelier Archicad et ouvre le panneau dans ChatGPT.
```

**3.** Les fois suivantes, il suffit de :

```text
Ouvre Atelier Archicad.
```

Si Codex dit qu'Archicad est fermé alors qu'il est ouvert, accepte l'autorisation qu'il te demande, ou donne-lui l'**accès complet** dans le sélecteur de permissions, sous la zone de saisie.

**Sans GitHub :** bouton vert **Code > Download ZIP** en haut de cette page, décompresse, ouvre le dossier `chatgpt/atelier-archicad` dans Codex, puis colle :

```text
Lis SKILL.md, installe Atelier Archicad et ouvre le panneau dans ChatGPT.
```

Guide illustré : [guides/guide-chatgpt.pdf](guides/guide-chatgpt.pdf)

---

## Astuces

- **Des traits sur les portes ?** Dans Archicad : Options de vue du modèle, rubrique Portes et fenêtres, désactive les lignes d'ouverture en 3D.
- **Travaille sur une copie** de ton projet pour les premiers essais. L'IA ne modifie pas ton modèle, à part la caméra qu'elle ajoute.
- **Tes données :** la capture et tes références partent chez le service qui fait le rendu (Figma Weave ou OpenAI), jamais ton fichier Archicad.

---

Proposé par [architectes.ai](https://architectes.ai), formations IA pour les architectes. Usage libre, sans garantie.
