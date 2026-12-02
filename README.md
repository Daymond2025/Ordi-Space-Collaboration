# Ordi'Space Revendeur & Recruteur

Application web (PWA) partagée par deux entités Ordi'Space. La page de
bienvenue (`/`) propose les deux espaces ; le choix fixe le rôle utilisé pour
la connexion et l'inscription (numéro WhatsApp + code).

## Revendeur (`/boutique`)

Apporteur d'affaire qui revend les produits du catalogue Ordi'Space et touche
une commission sur chaque vente. Reprend la Boutique de l'app Livreur
(catalogue, détail produit, vente par lien, vitrine et affiche QR, centre des
ventes, portefeuille et retraits), sans les missions de livraison.
« Mon compte » : depuis l'avatar du profil Boutique (`/boutique/compte`).

## Recruteur (`/recruteur`)

Écrans repris de l'app « Agent terrain » Daymond, aux couleurs Ordi'Space
(système QR Commerces) :

1. **Scanner** : le recruteur scanne l'affiche QR vierge posée dans le
   commerce, puis le **code de parrainage** du commerçant (son compte client
   Ordi'Space, ex. `ACHAT-KO-2026`), et confirme l'association.
2. **Enregistrer le commerce** : nom, responsable, téléphone, activité, photos
   façade/intérieur, position GPS — 100 FCFA crédités immédiatement.
3. **Portefeuille** : solde instantané (retirable, validé par l'Admin), paie du
   samedi 15 h (2 000 FCFA par tranche de 15 commerces de la semaine, 6 max).

Le QR imprimé pointe vers `<API>/qr/{identifiant}`, qui redirige vers la
plateforme client avec `?parrain=<code du commerçant>`.

## Démarrer en local

```bash
npm install
npm run dev -- -p 3009
```

`NEXT_PUBLIC_API_URL` pointe vers l'API (par défaut `http://127.0.0.1:8000/api/v1`).
L'origine `http://localhost:3009` doit figurer dans `CORS_ALLOWED_ORIGINS` du backend.
