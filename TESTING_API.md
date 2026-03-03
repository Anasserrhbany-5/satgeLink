# Guide de Test du Backend

## Prérequis

- MySQL (XAMPP, WAMP, ou installation native)
- PHP 8+
- Node.js et npm
- Postman (optionnel, pour tester les API)

## 1. Configuration et Importation de la Base de Données

### Démarrer MySQL

```bash
# Windows avec XAMPP
# Lancez XAMPP Control Panel et démarrez MySQL

# Ou ligne de commande
mysql -u root -p
```

### Importer database.sql

```bash
# Depuis le répertoire du projet
mysql -u root < database.sql

# Ou avec mot de passe
mysql -u root -p votre_mot_de_passe < database.sql
```

### Vérifier la création

```bash
mysql -u root -e "USE stage_management; SHOW TABLES;"
```

## 2. Démarrer les Services

### Terminal 1: Serveur PHP

```bash
cd c:\Users\anass\mon-projet-react2\api
php -S localhost:8000
```

**Sortie attendue:**
```
Development Server started at http://localhost:8000
```

### Terminal 2: Serveur Vite

```bash
cd c:\Users\anass\mon-projet-react2
npm run dev
```

**Sortie attendue:**
```
Local:        http://localhost:5173/
```

## 3. Utilisateurs de Test

Créés automatiquement lors de l'import de `database.sql`:

### Étudiant
- Email: `etudiant@example.com`
- Mot de passe: `$2y$10$N9qo8uLOickgx2ZMRZoMye.4sxRBc3YQrB5QZqZK0ZHUQtP5XMsO2` (password123)
- Rôle: `student`

### Entreprise
- Email: `entreprise@example.com`
- Mot de passe: `password123` (hashé)
- Rôle: `company`

### Encadrant
- Email: `encadrant@example.com`
- Mot de passe: `password123`
- Rôle: `encadrant`

### Admin
- Email: `admin@example.com`
- Mot de passe: `password123`
- Rôle: `admin`

## 4. Tester l'API avec Postman

### Inscription (POST)

```
URL: http://localhost:8000/api/register.php
Method: POST
Content-Type: application/json

Body:
{
  "email": "nouveau@example.com",
  "password": "password123",
  "name": "Nouveau Utilisateur",
  "role": "student",
  "telephone": "+212600000000",
  "numero_carte_nationale": "AB123456"
}
```

**Réponse attendue (201):**
```json
{
  "message": "User registered successfully",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": 5,
    "email": "nouveau@example.com",
    "name": "Nouveau Utilisateur",
    "role": "student"
  }
}
```

### Connexion (POST)

```
URL: http://localhost:8000/api/auth.php?action=login
Method: POST
Content-Type: application/json

Body:
{
  "email": "etudiant@example.com",
  "password": "password123"
}
```

### Récupérer les Offres (GET)

```
URL: http://localhost:8000/api/offers.php?action=list
Method: GET
```

### Postuler à une Offre (POST)

```
URL: http://localhost:8000/api/candidatures.php?action=postuler
Method: POST
Content-Type: multipart/form-data
Authorization: Bearer {JWT_TOKEN}

Form Data:
- offer_id: 1
- cover_letter: "Texte de la lettre de motivation"
- cv: (fichier PDF/DOCX)
```

## 5. Tester via l'Interface Utilisateur

1. Ouvrez http://localhost:5173/
2. Cliquez sur "S'inscrire"
3. Remplissez le formulaire avec vos données
4. Connectez-vous avec vos identifiants
5. Explorez le tableau de bord et les offres

## 6. Dépannage

### Erreur: "Could not connect to MySQL"
- Vérifiez que MySQL est en cours d'exécution
- Vérifiez les identifiants dans `api/config.php`

### Erreur: "database.sql not found"
- Assurez-vous que vous êtes dans le répertoire du projet
- Vérifiez le chemin du fichier

### Port 8000 déjà utilisé
```bash
php -S localhost:8001
# Puis mettez à jour l'URL de l'API dans React (http://localhost:8001)
```

### Port 5173 déjà utilisé
```bash
npm run dev -- --port 5174
```

## 7. Structure des Endpoints

### Authentification
- `POST /api/register.php` — Inscription
- `POST /api/auth.php?action=login` — Connexion

### Offres
- `GET /api/offers.php?action=list` — Liste les offres
- `POST /api/offers.php?action=create` — Créer une offre (company)
- `PUT /api/offers.php?action=update&id=1` — Modifier (company)
- `DELETE /api/offers.php?action=delete&id=1` — Supprimer (company)

### Candidatures
- `GET /api/candidatures.php?action=list` — Liste des candidatures (student)
- `POST /api/candidatures.php?action=postuler` — Postuler (student + CV)
- `PUT /api/candidatures.php?action=update_status` — Accepter/Refuser (company)

### Stages
- `GET /api/stages.php?action=list` — Liste des stages
- `PUT /api/stages.php?action=update_status&id=1` — Changer le statut

### Évaluations
- `POST /api/evaluations.php?action=create` — Ajouter une évaluation
- `GET /api/evaluations.php?action=list&stage_id=1` — Lister les évaluations

## 8. Notes Importantes

- Tous les JWT tokens expirent après 7 jours
- Les fichiers CV sont stockés dans `/api/uploads/cv/`
- Les données de test incluent 2 offres d'emploi de base
- Les triggers MySQL gèrent automatiquement la création des stages
- Les notes finales sont calculées: 40% évaluation entreprise + 60% évaluation pédagogique

---

**Besoin d'aide?** Consultez `README.md` pour l'architecture complète.
