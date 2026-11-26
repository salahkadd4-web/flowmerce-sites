# B — La boutique complète (conception courte)

Suite de A et de l'arabe (« Faites toutes les améliorations » : feu vert sans
questions ; mes choix sont notés pour que Salah puisse les corriger).

## Intention

Un vendeur qui a plusieurs produits doit pouvoir ouvrir une vraie boutique :
plusieurs pages reliées par un menu, un catalogue, une page par produit, et un
panier qui envoie une seule commande pour plusieurs articles, toujours payée à la
livraison. Aussi simple à régler que la landing page.

## Ce qui est construit, dans l'ordre

1. **Pages du site** (`/sites/[id]/pages`) : liste des pages, création (titre,
   adresse calculée, page vide ou « À propos » / « Contact » / « Conditions »),
   renommage de l'adresse, suppression (jamais l'accueil). Une nouvelle page reprend
   la langue, le thème, l'en-tête et le pied de page de l'accueil. Liens internes
   permis dans les blocs : `/adresse-de-page`.
   *Mon choix :* le thème reste un réglage de page, recopié à la création ; pas de
   thème partagé qui changerait d'un coup toutes les pages publiées.
2. **En-tête (menu)** : nouveau bloc — nom ou logo de la boutique, liens (pages,
   ancres, adresses web), icône du panier sur une boutique, collé en haut si voulu ;
   menu replié sur téléphone (`<details>`, sans JavaScript). Bouton « Reprendre
   l'en-tête et le pied de page de l'accueil » dans l'écran des pages.
3. **Catalogue** : nouveau bloc — grille des produits actifs (tous, ou une
   sélection), photo, nom, prix et prix barré ; chaque carte mène à la page du produit.
4. **Page produit** (`/produit/<id>` sur le site) : en-tête et pied de page de
   l'accueil, fiche produit, puis le formulaire de commande (landing) ou
   « Ajouter au panier » (boutique).
5. **Panier** (boutique) : panier gardé dans le navigateur (par site), page
   `/panier` avec quantités et formulaire de commande à la livraison pour tous les
   articles ; une seule commande, plusieurs lignes. Le serveur recalcule tout.
6. **Modèle « Boutique »** et choix du type de site dans l'assistant (landing page
   ou boutique).

## Hors champ

Paiement en ligne, codes promo, variantes avec photos propres, recherche,
filtres, comptes clients. Domaines personnalisés (Phase 4).

## Contraintes

Mêmes que A : aucun code de l'éditeur chez l'acheteur, aucun CSS ni lien
arbitraire (§7), textes acheteur en français et en arabe, ne rien modifier dans
`../flowmerce-web-app`. Le serveur reste seul juge des prix, du stock et des frais.
