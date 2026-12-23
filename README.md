# Maison Gourmande — Site vitrine immersif

Site vitrine d'une pâtisserie artisanale haut de gamme **fictive** installée à Abidjan (Cocody), réalisé comme projet de portfolio Front-End.

## Aperçu

- **Hero cinématographique** : vidéo plein écran, titre animé, particules de sucre et pétales roses (canvas).
- **La Maison** : composition éditoriale asymétrique, parallaxe, compteurs animés, badge rotatif.
- **Saveurs de Côte d'Ivoire** : texte révélé mot à mot au défilement.
- **Nos Créations** : 24 créations, filtres par catégorie, prix en FCFA, commande directe via WhatsApp, cartes inclinées en 3D au survol.
- **Savoir-faire** : scène épinglée, étapes synchronisées au scroll, gros plans vidéo.
- **Signatures** : défilement horizontal épinglé (desktop).
- **Galerie** : mosaïque asymétrique avec parallaxe et lightbox accessible au clavier.
- **Contact** : formulaire validé en JavaScript, horaires, réseaux sociaux, bouton WhatsApp.

## Technologies

- HTML5 sémantique
- CSS3 (variables, grid, `clamp()`, responsive)
- JavaScript Vanilla
- [GSAP](https://gsap.com/) + ScrollTrigger

Aucun framework, aucun backend, aucune base de données.

## Accessibilité & performance

- Prise en charge de `prefers-reduced-motion`
- Navigation clavier, lien d'évitement, attributs ARIA
- Vidéos chargées uniquement lorsqu'elles sont visibles, images en `loading="lazy"`
- Le site reste lisible si GSAP ne se charge pas

## Lancer le projet en local

```bash
python -m http.server 5500
```

Puis ouvrir http://localhost:5500.

## Structure

```
maison-gourmande/
├── index.html
├── css/style.css
├── js/main.js
└── assets/
    ├── images/
    ├── videos/
    └── icons/
```

## Crédits

- Photographies : [Unsplash](https://unsplash.com/)
- Vidéos : [Pexels](https://www.pexels.com/)

Projet fictif : l'adresse, les numéros de téléphone et l'e-mail sont des données de démonstration.
