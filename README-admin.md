# Espace gérant et espace donateur

Les deux espaces enregistrent leurs données dans une base Postgres en ligne. Le serveur tient dans
un seul fichier, `api/site.js`, que Vercel exécute à l'adresse `/api/site`.

## Mise en service (une seule fois, dans Vercel)

1. Créer une base **Neon** depuis le Marketplace de Vercel et la relier à ce projet, pour Production
   et Preview, sans préfixe. Vercel ajoute alors la variable `DATABASE_URL`.
2. Dans Settings, Environment Variables, ajouter `ADMIN_PASSWORD` : le mot de passe du gérant,
   12 caractères au moins. Ne jamais l'écrire dans ce dépôt, qui est public.
3. Redéployer le site. Les tables se créent seules.

Le site d'essai (Preview) et le site public (Production) ont des tables séparées.
Sans base, le site reste utilisable : les demandes partent par WhatsApp.

## Espace gérant : `/admin`

Commandes et statuts, agenda, formules et prix, cagnottes, galerie, blog, chiffres affichés,
À propos, contacts, réseaux, images, preuves envoyées aux donateurs, avis, export.
Un changement est visible par les visiteurs en moins d'une minute environ. L'état de l'enregistrement
s'affiche en bas du menu. Photos : réduites automatiquement. Vidéos : 4 Mo maximum, sinon un lien
YouTube ou Vimeo.

Changer `ADMIN_PASSWORD` puis redéployer déconnecte tout le monde.

## Espace donateur : `/compte`

Le donateur crée son espace avec un email ou un téléphone et un mot de passe. Les dons faits sur son
appareil s'y ajoutent grâce à une clé secrète. Un don n'est jamais rattaché sur la seule foi d'un
email, car n'importe qui pourrait alors lire les dons d'un autre. Il voit ses dons, leur statut,
ses reçus et ses photos. Mot de passe oublié : le gérant en crée un nouveau dans Paramètres.
