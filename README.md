# Rendu Archicad IA

**Un bouton « Rendu » dans Archicad.** Tu cales ta vue 3D, l'IA crée la caméra, capture la vue, écrit le prompt avec tes images de référence et te rend une image réaliste, à comparer en balayage avec la maquette.

![Vue Archicad et rendu IA](images/couverture.jpg)

Deux versions **expérimentales**, selon l'IA que tu utilises. Si tu les testes, dis-moi ce que ça donne : contact@architectes.ai.

 Dans les deux cas, il te faut **Archicad 25 à 30** et **[Tapir](https://archicad-api.com/start/)**, l'add-on gratuit qui laisse l'IA piloter Archicad.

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

Il te faut l'**application ChatGPT de bureau** installée sur le même ordinateur qu'Archicad et connectée à ton compte. Pas de clé API : chacun utilise son propre abonnement et son quota d'images.

**1.** Dans Archicad : menu **Tapir > Script Manager**, puis **Add scripts > A GitHub repository**, colle le lien et clique sur **OK** :

```text
https://github.com/sgzmiwa/rendu-archicad-ia/tree/main/chatgpt/atelier-archicad
```

**2.** **Rendu IA** apparaît dans tes scripts : sélectionne-le et clique sur **Run**. Si Tapir propose d'installer uv, accepte. L'atelier s'ouvre dans ton navigateur.

**3.** Cale ta vue dans la fenêtre 3D, puis **Capturer et générer** : l'IA lit la vue et les infos du projet (lieu, pièce, soleil), écrit le prompt, fait le rendu puis le vérifie.

**Sans le lien GitHub :** bouton vert **Code > Download ZIP** en haut de cette page, décompresse, puis **Add scripts > A folder of scripts** et choisis le dossier `chatgpt/atelier-archicad`.

**Ancienne méthode, par Codex :** dans ChatGPT, **Codex > Local > Ouvrir un dossier**, puis colle :

```text
Récupère https://github.com/sgzmiwa/rendu-archicad-ia, ouvre le dossier chatgpt/atelier-archicad, lis SKILL.md, installe Atelier Archicad et ouvre le panneau dans ChatGPT.
```

Guide illustré : [guides/guide-chatgpt.pdf](guides/guide-chatgpt.pdf)

---

## Astuces

- **Des traits sur les portes ?** Dans Archicad : Options de vue du modèle, rubrique Portes et fenêtres, désactive les lignes d'ouverture en 3D.
- **Travaille sur une copie** de ton projet pour les premiers essais. L'IA ne modifie pas ton modèle, à part la caméra qu'elle ajoute.
- **Tes données :** la capture et tes références partent chez le service qui fait le rendu (Figma Weave ou OpenAI), jamais ton fichier Archicad.

---

Proposé par [architectes.ai](https://architectes.ai), formations IA pour les architectes. Usage libre, sans garantie.
