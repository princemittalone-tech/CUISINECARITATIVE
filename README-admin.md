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

## Paiement et suivi des commandes

- Le client règle 100% à l'avance par MTN Mobile Money ou Moov Money, plus 5% de frais de retrait. Codes, numéros et taux se changent dans `/admin`, « Paramètres ».
- « Confirmer l'envoi via WhatsApp » est une déclaration du client, pas une preuve. La commande passe à « Paiement à vérifier » : contrôlez la réception sur votre téléphone, puis appuyez sur « Paiement reçu, confirmer ».
- Le message WhatsApp contient le lien `/suivi#<clé>.<numéro>`. La clé secrète est obligatoire : le numéro de suivi seul n'ouvre rien.
- Après l'envoi WhatsApp, le client arrive dans son espace, ou sur la page de connexion avec sa commande rappelée.
- Vocabulaire : on écrit « aumône » partout sur le site, jamais « don ». Les noms internes (tables, actions, identifiants) gardent `don`.

## Messages WhatsApp au client

- À chaque changement de statut, le client reçoit son numéro de suivi, le statut et le lien de sa commande (statut, preuves, espace).
- Sans configuration, le message s'ouvre déjà écrit : le gérant appuie sur « Envoyer sur WhatsApp ».
- Envoi automatique : compte WhatsApp Business relié à Meta, modèle utilitaire approuvé `statut_commande` en français (texte dans Paramètres), puis `WHATSAPP_TOKEN` et `WHATSAPP_PHONE_ID` dans Vercel. Ne jamais les écrire dans ce dépôt, qui est public.

## Visiteurs

- `assets/js/mesure.js` compte les pages, les boutons, les étapes de commande et les erreurs. Ni cookie, ni adresse IP, ni nom, ni numéro. Le gérant et les navigateurs qui refusent le suivi ne sont pas comptés.
- Pour nommer un bouton dans les données : `data-mesure="Nom clair"`.
- « Copier le rapport » donne un texte à coller à l'agent Product Manager.
