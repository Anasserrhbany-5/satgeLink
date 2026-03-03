# Plateforme de Gestion des Stages et de l'Employabilité

**CITE DES METIERS ET DES COMPÉTENCES – Région RABAT-SALÉ-KÉNITRA**

## 📋 Cahier des Charges
Plateforme web complète de gestion des stages intégrant une base de données MySQL avancée avec triggers, procédures stockées, fonctions et curseurs.

## ✨ Caractéristiques

### Architecture
- **Frontend**: React 19 + Tailwind CSS + Vite
- **Backend**: PHP 8+ + MySQL 5.7+
- **Authentication**: JWT (JSON Web Tokens)
- **Security**: Password hashing with bcrypt

### Fonctionnalités Implémentées

#### 1. **Gestion des Utilisateurs**
- ✅ Inscription et connexion sécurisées
- ✅ 4 rôles: Étudiant, Entreprise, Encadrant, Admin
- ✅ Authentification JWT
- ✅ Contrôle d'accès basé sur les rôles

#### 2. **Gestion des Offres de Stage**
- ✅ Création, modification, suppression d'offres (Entreprise)
- ✅ Filtrage par localisation, domaine, compétences
- ✅ Gestion des places disponibles
- ✅ Statut (active/inactive)

#### 3. **Processus de Candidature**
- ✅ Postulation à une offre
- ✅ Interdiction de double candidature (Trigger)
- ✅ Gestion des statuts: en attente, acceptée, refusée
- ✅ Vérification de l'éligibilité (Fonction)

#### 4. **Gestion des Stages**
- ✅ Création automatique après acceptation (Trigger)
- ✅ Suivi de l'état: en cours, terminé, clôturé
- ✅ Association étudiant-entreprise-encadrant
- ✅ Prévention des stages concurrents (Trigger)

#### 5. **Évaluation et Notation**
- ✅ Évaluation par l'entreprise (40%)
- ✅ Évaluation pédagogique (60%)
- ✅ Calcul automatique de la note finale (Fonction)
- ✅ Disponibilité pour l'étudiant

#### 6. **Traçabilité et Statistiques**
- ✅ Logging de toutes les actions (8 tables)
- ✅ Statistiques par entreprise (Curseur)
- ✅ Archivage automatique des offres (Curseur)
- ✅ Traitement automatique des stages terminés (Curseur)

## 🗄️ Base de Données

### Tables (8)
1. **utilisateurs** - Gestion des comptes
2. **entreprises** - Profils des entreprises
3. **offres_stage** - Offres disponibles
4. **candidatures** - Postulations des étudiants
5. **stages** - Stages actifs/fermés
6. **evaluations** - Notes et commentaires
7. **rapports** - Rapports de stage
8. **logs_systeme** - Audit trail

### Contraintes Avancées MySQL

#### Fonctions Stockées (4+)
- `CalculerNoteFinal()` - Calcul 40% entreprise + 60% pédago
- `VerifierEligibilite()` - Vérification des prérequis
- `VerifierPlacesDisponibles()` - Places restantes
- `TauxAcceptationEntreprise()` - Stats entreprise

#### Procédures Stockées (4+)
- `PostulerOffre()` - Postulation avec validations
- `AccepterCandidature()` - Acceptation + création stage
- `ValiderStage()` - Validation par encadrant
- `CloturerStage()` - Clôture avec calcul note

#### Curseurs (4+)
- `TraiterStagesTermines()` - Auto-archivage
- `GenererStatistiquesEntreprises()` - Stats
- `NotifierEtudiantsResultats()` - Notifications
- `ArchiversOffresExpirees()` - Maintenance

#### Triggers (8+)
1. `before_candidatures_insert` - Validation double candidature
2. `after_candidatures_accept` - Création auto du stage
3. `after_evaluations_insert` - Calcul note finale
4. `before_offres_delete` - Protection supression
5. `after_utilisateurs_insert` - Logging création utilisateur
6. `after_offres_insert` - Logging création offre
7. `after_stages_update` - Logging changements état
8. `before_stages_insert` - Prévention stages concurrents

## 🚀 Installation

### Prérequis
- PHP 8.0+
- MySQL 5.7+
- Node.js 16+
- npm ou yarn

### 1. Configuration Base de Données

```bash
# Importer le script SQL
mysql -u root -p < database.sql
```

### 2. Configuration Backend (PHP)

```bash
# Éditer api/config.php
define('DB_HOST', 'localhost');
define('DB_USER', 'root');
define('DB_PASSWORD', '');
define('DB_NAME', 'stage_management');
```

### 3. Installation Frontend

```bash
# Installer dépendances React
npm install

# Lancer en développement
npm run dev
```

### 4. Serveur PHP

```bash
# Option 1: PHP Built-in Server
php -S localhost:8000

# Option 2: Apache
# Placer le dossier dans htdocs et configurer VirtualHost
```

## 📚 API Endpoints

### Authentification
```bash
POST   /api/auth.php?action=register    # Inscription
POST   /api/auth.php?action=login       # Connexion
```

### Offres de Stage
```bash
GET    /api/offers.php                  # Lister
GET    /api/offers.php?id=1            # Détails
POST   /api/offers.php                  # Créer (Company)
PUT    /api/offers.php?id=1            # Modifier (Company)
DELETE /api/offers.php?id=1            # Supprimer (Company)
```

### Candidatures
```bash
GET    /api/candidatures.php            # Lister
POST   /api/candidatures.php?action=apply  # Postuler
PUT    /api/candidatures.php?id=1&action=accept    # Accepter
PUT    /api/candidatures.php?id=1&action=reject    # Refuser
```

### Stages
```bash
GET    /api/stages.php                  # Lister
GET    /api/stages.php?id=1            # Détails
PUT    /api/stages.php?id=1&action=status  # Changer statut
PUT    /api/stages.php?id=1&action=report  # Déposer rapport
```

### Évaluations
```bash
GET    /api/evaluations.php?stageId=1  # Lister
POST   /api/evaluations.php            # Soumettre
```

## 🔒 Sécurité

- ✅ Hashage des mots de passe (bcrypt)
- ✅ JWT pour authentification stateless
- ✅ Validations côté serveur
- ✅ Transactions SQL pour cohérence
- ✅ Parameterized queries (PDO)
- ✅ CORS configuré
- ✅ Logs d'audit complets

## 📖 Documentation

### Diagramme UML
Voir `UML_Diagram.pdf`

### Présentation
Voir `Presentation.pptx`

## 👥 Rôles et Permissions

### Étudiant
- Créer/gérer profil
- Consulter offres
- Postuler à offres
- Suivre candidatures
- Déposer rapport
- Consulter évaluations

### Entreprise
- Créer/modifier offres
- Consulter candidatures
- Accepter/refuser candidats
- Évaluer stagiaires

### Encadrant Pédagogique
- Valider stages
- Suivre avancement
- Attribuer note
- Consulter rapports

### Admin
- Gérer tous les comptes
- Paramétrer le système
- Consulter statistiques
- Archiver données

## 🧪 Tests

### Comptes de Test (Tous: `password123`)
- **Étudiant**: etudiant@example.com
- **Entreprise**: entreprise@example.com
- **Encadrant**: encadrant@example.com
- **Admin**: admin@example.com

## 📊 Statistiques

Le système génère automatiquement:
- Taux d'acceptation par entreprise
- Nombre de stages par domaine
- Performance des étudiants
- Logs d'audit complets

## 🔄 Processus Automatisés

### Creation automatique de stage
Après acceptation d'une candidature → Trigger `after_candidatures_accept`

### Calcul automatique de note
Après chaque évaluation → Trigger `after_evaluations_insert`

### Archivage automatique
Offres > 6 mois sans candidat accepté → Curseur `ArchiversOffresExpirees()`

### Clôture de stages
Après date fin → Curseur `TraiterStagesTermines()`

## 📝 Livrables

- ✅ Code source complet (Frontend + Backend)
- ✅ Script SQL documenté
- ✅ Diagramme UML
- ✅ Documentation README
- ✅ Présentation PPT

## 🤝 Support

Pour toute question ou problème:
1. Consulter la documentation
2. Vérifier les logs système
3. Tester avec les procédures stockées

## 📄 Licence

Projet académique - CITE DES METIERS ET DES COMPÉTENCES

---

**Version**: 1.0  
**Date**: Janvier 2026
