# 📱 Émulateur mobile dans le navigateur

Affiche une appli web dans un cadre de téléphone Android aux vraies dimensions d'écran, servi par GitHub Pages. Rien à installer sur un téléphone : on ouvre un lien, et c'est tout.

**➡️ Ouvrir l'émulateur : `https://<ton-compte>.github.io/<nom-du-repo>/`**

## Ce que ça fait

- **Visualisation** : choix du modèle (Pixel 8, Galaxy S24, Fold, tablette…), rotation portrait/paysage, zoom, barres Android affichables ou non.
- **Tests utilisateurs** : une liste de tâches à faire réaliser au testeur, avec chronomètre par tâche, comptage des taps (affichés en bleu à l'écran), notes de l'observateur et export des résultats en JSON.
- **Liens directs** : `?device=Galaxy%20S24` pour ouvrir sur un modèle précis, `?app=autre-dossier/` pour charger une autre appli.

## Mise en ligne (une seule fois)

1. Crée un repo sur GitHub et envoie-y ces fichiers sur la branche `main`.
2. Dans le repo : **Settings → Pages → Source : GitHub Actions**.
3. Attends une minute que l'action « Publier sur GitHub Pages » se termine : le lien apparaît dans l'onglet **Actions** et dans Settings → Pages.

Ensuite, chaque modification poussée sur `main` met le site à jour automatiquement.

## Structure

```
index.html            l'émulateur (cadre du téléphone + panneau de test)
app/                  l'appli affichée dans le téléphone — remplace-la par la tienne
tests/scenario.json   les tâches proposées pendant les tests utilisateurs
.github/workflows/    la publication automatique sur GitHub Pages
```

## Mettre ta propre appli

Remplace le contenu de `app/` par ton appli web (HTML/JS, ou la sortie de build d'Expo Web, Flutter Web, React, Vue…). Si ton appli est sur un autre site, tape son adresse dans le champ « Adresse de l'appli » : l'affichage marche, mais le comptage des taps ne fonctionne que pour une appli servie depuis ce même repo.

## Limites

C'est un rendu fidèle de la **taille d'écran** d'Android, pas un vrai système Android : une appli native (APK) ne tourne pas ici, et les fonctions natives (notifications, capteurs, caméra) dépendent de ce que le navigateur permet.
