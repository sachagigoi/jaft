# Raccourci iPhone « Jaft »

Ce Raccourci ajoute Jaft au menu **Partager** d'Instagram, YouTube, Safari et de toute app qui partage un lien.

## Ce qu'il te faut

- L'adresse de ton app, par exemple `https://jaft.vercel.app`.
- Ta clé personnelle : la valeur de `RAYON_API_TOKEN` dans Vercel.

## Créer le Raccourci (2 minutes)

1. Ouvre l'app **Raccourcis**, appuie sur **+** et nomme le Raccourci **Jaft**.
2. Touche ⓘ (en bas), active **Afficher dans la feuille de partage**, puis dans « Types » ne garde que **URL** et **Texte**.
3. Ajoute l'action **Obtenir le contenu de l'URL** et règle-la ainsi :
   - URL : `https://TON-APP/api/items`
   - Méthode : **POST**
   - En-têtes : `Authorization` = `Bearer TA-CLÉ`
   - Corps de la requête : **JSON**, avec deux champs :
     - `text` (Texte) = la variable **Entrée du raccourci**
     - `origin` (Texte) = `shortcut`
4. Ajoute l'action **Afficher la notification**, avec le texte « Ajouté à Jaft ».
5. Termine.

Pas besoin d'envoyer un champ `url` : Jaft repère le lien dans le texte partagé. Le texte qui accompagne le lien (une légende Instagram, par exemple) est gardé comme note et aide l'IA à classer le contenu.

## Tester

- Dans Instagram, sur un reel : **Partager → Jaft**. Le reel apparaît dans « Derniers ajouts », d'abord avec le statut « À classer ».
- Dans YouTube, sur une vidéo : **Partager → Plus → Jaft**.

Si la notification n'apparaît pas, vérifie l'adresse et la clé. Une clé incorrecte renvoie une erreur 401.
