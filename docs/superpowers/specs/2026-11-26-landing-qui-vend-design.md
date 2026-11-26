# A — Une landing page qui vend mieux (conception courte)

Demande de Salah : « une suite pro et facile à manipuler », dans l'ordre C → A → B,
puis « Faites toutes les améliorations ». Les choix ci-dessous sont les miens
(feu vert sans questions) ; chacun est noté pour qu'il puisse le corriger.

## Intention

Le vendeur algérien vend un produit en paiement à la livraison. Ce qui fait
acheter sur une landing page : la preuve (avis), la levée des doutes (FAQ,
garanties), l'urgence honnête (offre à date de fin réelle), la bonne taille du
premier coup (guide des tailles) et un bouton « Commander » toujours à portée de
pouce sur téléphone. Le vendeur doit pouvoir tout régler sans aide : assistant à
la création, et liste « Prêt à vendre ».

## Ce qui est construit

1. **Cinq nouvelles sections** (blocs Puck, même forme que les blocs existants :
   schéma zod, config, composant serveur, libellés, icône, tests) :
   - **Avantages** : 2 à 6 éléments (icône d'une liste fermée, titre, texte), en grille.
   - **Avis clients** : 1 à 12 avis (prénom, wilaya, note 1 à 5, texte), note moyenne affichée.
   - **FAQ** : 1 à 12 questions, en `<details>` (aucun JavaScript).
   - **Offre limitée** : titre, texte, date de fin (heure d'Algérie) et compte à rebours ;
     la section disparaît d'elle-même à la date de fin. *Mon choix :* pas de compte à
     rebours « perpétuel » qui repart à zéro — ce serait une fausse urgence.
   - **Guide des tailles** : jusqu'à 5 colonnes et 12 lignes, plus une note ; tableau
     défilant horizontalement sur téléphone.
2. **Thème de la page** (réglages de la racine) : couleur principale (boutons
   automatiques, icônes, accents) et forme des coins (droits, arrondis, ronds).
   Appliqué par variables CSS sur la racine de la page. *Mon choix :* réglage de
   page en A ; il deviendra le thème du site en B, quand il y aura plusieurs pages.
3. **Bouton « Commander » collant sur téléphone** (réglage de la page, actif par
   défaut dans les modèles) : barre en bas d'écran qui mène au formulaire
   `#commande`, masquée quand le formulaire est visible ou absent. Petit composant client.
4. **Modèles mis à jour** : les six modèles gagnent Avantages, Avis, FAQ ; Mode et
   Chaussures gagnent le Guide des tailles ; bouton collant actif ; couleur de thème.
5. **Assistant de création** : la création de site passe en étapes —
   boutique (nom, adresse, langue) → modèle → produit (facultatif : nom, prix,
   prix barré, photo) → livraison (facultatif : un prix domicile et un prix bureau
   pour toutes les wilayas). Le produit créé devient le « Produit de la page ».
6. **Liste « Prêt à vendre »** sur chaque carte de « Mes sites » : produit choisi,
   livraison réglée, téléphone dans le pied de page, site publié — chaque point
   manquant mène à l'endroit où le régler.

## Hors champ

Photos dans les avis, import d'avis, minuteur perpétuel, thème partagé entre pages
(B), traduction des modèles en arabe (étape suivante, juste après A).

## Contraintes

- Aucun code de l'éditeur dans les pages publiques (test `server-graph`).
- Aucun CSS arbitraire : couleurs `#rrggbb` validées, listes fermées (§7).
- Textes fixes vus par l'acheteur en français et en arabe (`blocks/i18n.ts`).
- Ne rien modifier dans `../flowmerce-web-app`.
