-- ====================================
-- STAGE MANAGEMENT PLATFORM DATABASE
-- CAHIER DES CHARGES: CITE DES METIERS
-- ====================================

DROP DATABASE IF EXISTS stage_management;
CREATE DATABASE stage_management CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE stage_management;

-- ====================================
-- 1. TABLES PRINCIPALES
-- ====================================

CREATE TABLE utilisateurs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(255) UNIQUE NOT NULL,
  mot_de_passe VARCHAR(255) NOT NULL,
  nom VARCHAR(255) NOT NULL,
  telephone VARCHAR(20),
  numero_carte_nationale VARCHAR(50),
  role ENUM('student', 'company', 'encadrant', 'admin') NOT NULL DEFAULT 'student',
  date_creation TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  date_modification TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_email (email),
  INDEX idx_role (role)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE entreprises (
  id INT AUTO_INCREMENT PRIMARY KEY,
  utilisateur_id INT NOT NULL UNIQUE,
  raison_sociale VARCHAR(255) NOT NULL,
  secteur VARCHAR(100),
  localisation VARCHAR(255),
  contact_email VARCHAR(255),
  telephone VARCHAR(20),
  date_creation TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (utilisateur_id) REFERENCES utilisateurs(id) ON DELETE CASCADE,
  INDEX idx_secteur (secteur)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE offres_stage (
  id INT AUTO_INCREMENT PRIMARY KEY,
  entreprise_id INT NOT NULL,
  titre VARCHAR(255) NOT NULL,
  description LONGTEXT NOT NULL,
  localisation VARCHAR(255) NOT NULL,
  duree INT NOT NULL COMMENT 'Duration in months',
  competences JSON,
  nombre_places INT NOT NULL CHECK(nombre_places > 0),
  domaine VARCHAR(100),
  statut ENUM('active', 'inactive') DEFAULT 'active',
  date_creation TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  date_modification TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (entreprise_id) REFERENCES utilisateurs(id) ON DELETE CASCADE,
  INDEX idx_statut (statut),
  INDEX idx_entreprise (entreprise_id),
  INDEX idx_localisation (localisation)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE candidatures (
  id INT AUTO_INCREMENT PRIMARY KEY,
  etudiant_id INT NOT NULL,
  offre_id INT NOT NULL,
  statut ENUM('en_attente', 'acceptee', 'refusee') DEFAULT 'en_attente',
  cv_path VARCHAR(255),
  cover_letter LONGTEXT,
  date_candidature TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  date_modification TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (etudiant_id) REFERENCES utilisateurs(id) ON DELETE CASCADE,
  FOREIGN KEY (offre_id) REFERENCES offres_stage(id) ON DELETE CASCADE,
  UNIQUE KEY unique_candidature (etudiant_id, offre_id),
  INDEX idx_statut (statut),
  INDEX idx_etudiant (etudiant_id),
  INDEX idx_offre (offre_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE stages (
  id INT AUTO_INCREMENT PRIMARY KEY,
  etudiant_id INT NOT NULL,
  entreprise_id INT NOT NULL,
  encadrant_id INT,
  offre_id INT NOT NULL,
  statut ENUM('en_cours', 'termine', 'cloture') DEFAULT 'en_cours',
  date_debut DATE NOT NULL,
  date_fin DATE NOT NULL,
  note_finale DECIMAL(5,2),
  date_creation TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  date_modification TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (etudiant_id) REFERENCES utilisateurs(id) ON DELETE CASCADE,
  FOREIGN KEY (entreprise_id) REFERENCES utilisateurs(id) ON DELETE CASCADE,
  FOREIGN KEY (encadrant_id) REFERENCES utilisateurs(id) ON DELETE SET NULL,
  FOREIGN KEY (offre_id) REFERENCES offres_stage(id) ON DELETE CASCADE,
  INDEX idx_etudiant (etudiant_id),
  INDEX idx_entreprise (entreprise_id),
  INDEX idx_statut (statut),
  CHECK(date_fin >= date_debut)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE evaluations (
  id INT AUTO_INCREMENT PRIMARY KEY,
  stage_id INT NOT NULL,
  evaluateur_id INT NOT NULL,
  type ENUM('entreprise', 'pedagogique') NOT NULL,
  note DECIMAL(5,2) NOT NULL CHECK(note >= 0 AND note <= 20),
  commentaire LONGTEXT,
  date_evaluation TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (stage_id) REFERENCES stages(id) ON DELETE CASCADE,
  FOREIGN KEY (evaluateur_id) REFERENCES utilisateurs(id) ON DELETE CASCADE,
  UNIQUE KEY unique_evaluation (stage_id, type),
  INDEX idx_stage (stage_id),
  INDEX idx_evaluateur (evaluateur_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE rapports (
  id INT AUTO_INCREMENT PRIMARY KEY,
  stage_id INT NOT NULL,
  contenu LONGTEXT NOT NULL,
  date_depot TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (stage_id) REFERENCES stages(id) ON DELETE CASCADE,
  INDEX idx_stage (stage_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE logs_systeme (
  id INT AUTO_INCREMENT PRIMARY KEY,
  utilisateur_id INT,
  action VARCHAR(255) NOT NULL,
  table_modifiee VARCHAR(100),
  id_enregistrement INT,
  details JSON,
  date_action TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (utilisateur_id) REFERENCES utilisateurs(id) ON DELETE SET NULL,
  INDEX idx_date (date_action),
  INDEX idx_utilisateur (utilisateur_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ====================================
-- 2. FONCTIONS STOCKEES (Minimum 4)
-- ====================================

DELIMITER //

-- FONCTION 1: Calculer la note finale d'un stage
CREATE FUNCTION CalculerNoteFinal(stageId INT)
RETURNS DECIMAL(5,2)
READS SQL DATA
COMMENT 'Calculate final grade: 40% company eval + 60% pedagogical eval'
BEGIN
  DECLARE noteEntreprise DECIMAL(5,2);
  DECLARE notePedagogique DECIMAL(5,2);
  DECLARE noteFinal DECIMAL(5,2);

  SELECT COALESCE(note, 0) INTO noteEntreprise 
  FROM evaluations 
  WHERE stage_id = stageId AND type = 'entreprise' 
  LIMIT 1;

  SELECT COALESCE(note, 0) INTO notePedagogique 
  FROM evaluations 
  WHERE stage_id = stageId AND type = 'pedagogique' 
  LIMIT 1;

  IF noteEntreprise = 0 AND notePedagogique = 0 THEN
    RETURN NULL;
  END IF;

  SET noteFinal = (noteEntreprise * 0.4) + (notePedagogique * 0.6);
  RETURN noteFinal;
END//

-- FONCTION 2: Verifier l'eligibilite d'un etudiant
CREATE FUNCTION VerifierEligibilite(etudiantId INT)
RETURNS BOOLEAN
READS SQL DATA
COMMENT 'Check if student is eligible for new internship (no concurrent internships)'
BEGIN
  DECLARE countStagesEnCours INT;

  SELECT COUNT(*) INTO countStagesEnCours 
  FROM stages 
  WHERE etudiant_id = etudiantId AND statut IN ('en_cours', 'termine');

  IF countStagesEnCours > 0 THEN
    RETURN FALSE;
  END IF;

  RETURN TRUE;
END//

-- FONCTION 3: Verifier les places disponibles
CREATE FUNCTION VerifierPlacesDisponibles(offreId INT)
RETURNS INT
READS SQL DATA
COMMENT 'Return number of available places for an offer'
BEGIN
  DECLARE placesDisponibles INT;

  SELECT (o.nombre_places - COALESCE(COUNT(c.id), 0))
  INTO placesDisponibles
  FROM offres_stage o
  LEFT JOIN candidatures c ON o.id = c.offre_id AND c.statut = 'acceptee'
  WHERE o.id = offreId
  GROUP BY o.id;

  RETURN COALESCE(placesDisponibles, 0);
END//

-- FONCTION 4: Calculer le taux d'acceptation d'une entreprise
CREATE FUNCTION TauxAcceptationEntreprise(entrepriseId INT)
RETURNS DECIMAL(5,2)
READS SQL DATA
COMMENT 'Calculate company acceptance rate'
BEGIN
  DECLARE totalCandidatures INT;
  DECLARE acceptees INT;
  DECLARE taux DECIMAL(5,2);

  SELECT COUNT(*) INTO totalCandidatures
  FROM candidatures c
  JOIN offres_stage o ON c.offre_id = o.id
  WHERE o.entreprise_id = entrepriseId;

  SELECT COUNT(*) INTO acceptees
  FROM candidatures c
  JOIN offres_stage o ON c.offre_id = o.id
  WHERE o.entreprise_id = entrepriseId AND c.statut = 'acceptee';

  IF totalCandidatures = 0 THEN
    RETURN 0;
  END IF;

  SET taux = (acceptees * 100.0) / totalCandidatures;
  RETURN taux;
END//

DELIMITER ;

-- ====================================
-- 3. PROCEDURES STOCKEES (Minimum 4)
-- ====================================

DELIMITER //

-- PROCEDURE 1: Postuler a une offre avec validations
CREATE PROCEDURE PostulerOffre(
  IN p_etudiantId INT,
  IN p_offreId INT,
  OUT p_resultat INT,
  OUT p_message VARCHAR(255)
)
COMMENT 'Apply to an offer with validation checks'
BEGIN
  DECLARE v_placesDisponibles INT;
  DECLARE v_countExisting INT;

  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    SET p_resultat = -1;
    SET p_message = 'Database error occurred';
    ROLLBACK;
  END;

  START TRANSACTION;

  -- Verifier if already applied (not failed/refused)
  SELECT COUNT(*) INTO v_countExisting 
  FROM candidatures 
  WHERE etudiant_id = p_etudiantId AND offre_id = p_offreId AND statut != 'refusee';

  IF v_countExisting > 0 THEN
    ROLLBACK;
    SET p_resultat = -2;
    SET p_message = 'Already applied to this offer';
  ELSE
    -- Check student eligibility
    IF NOT VerifierEligibilite(p_etudiantId) THEN
      ROLLBACK;
      SET p_resultat = -3;
      SET p_message = 'Student has concurrent internship';
    ELSE
      -- Check available places
      SET v_placesDisponibles = VerifierPlacesDisponibles(p_offreId);

      IF v_placesDisponibles <= 0 THEN
        ROLLBACK;
        SET p_resultat = -4;
        SET p_message = 'No available places';
      ELSE
        INSERT INTO candidatures (etudiant_id, offre_id, statut)
        VALUES (p_etudiantId, p_offreId, 'en_attente');
        
        INSERT INTO logs_systeme (utilisateur_id, action, table_modifiee, id_enregistrement)
        VALUES (p_etudiantId, 'Student applied to offer', 'candidatures', LAST_INSERT_ID());

        SET p_resultat = LAST_INSERT_ID();
        SET p_message = 'Application submitted successfully';
        COMMIT;
      END IF;
    END IF;
  END IF;
END//

-- PROCEDURE 2: Accepter une candidature et creer le stage
CREATE PROCEDURE AccepterCandidature(
  IN p_candidatureId INT,
  IN p_entrepriseId INT,
  OUT p_resultat INT,
  OUT p_message VARCHAR(255)
)
COMMENT 'Accept a candidature and auto-create internship'
BEGIN
  DECLARE v_etudiantId INT;
  DECLARE v_offreId INT;
  DECLARE v_duree INT;

  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    SET p_resultat = -1;
    SET p_message = 'Database error';
    ROLLBACK;
  END;

  START TRANSACTION;

  SELECT c.etudiant_id, c.offre_id INTO v_etudiantId, v_offreId
  FROM candidatures c
  JOIN offres_stage o ON c.offre_id = o.id
  WHERE c.id = p_candidatureId AND o.entreprise_id = p_entrepriseId;

  IF v_etudiantId IS NULL THEN
    ROLLBACK;
    SET p_resultat = -2;
    SET p_message = 'Candidature not found';
  ELSE
    -- Update candidature
    UPDATE candidatures SET statut = 'acceptee' WHERE id = p_candidatureId;

    -- Get offer duration
    SELECT duree INTO v_duree FROM offres_stage WHERE id = v_offreId;

    -- Create stage
    INSERT INTO stages (etudiant_id, entreprise_id, offre_id, date_debut, date_fin)
    VALUES (v_etudiantId, p_entrepriseId, v_offreId, CURDATE(), DATE_ADD(CURDATE(), INTERVAL v_duree MONTH));

    INSERT INTO logs_systeme (utilisateur_id, action, table_modifiee, id_enregistrement)
    VALUES (p_entrepriseId, 'Accepted candidature', 'stages', LAST_INSERT_ID());

    SET p_resultat = LAST_INSERT_ID();
    SET p_message = 'Candidature accepted and stage created';
    COMMIT;
  END IF;
END//

-- PROCEDURE 3: Valider et assigner un stage a un encadrant
CREATE PROCEDURE ValiderStage(
  IN p_stageId INT,
  IN p_encadrantId INT,
  OUT p_resultat INT,
  OUT p_message VARCHAR(255)
)
COMMENT 'Validate internship and assign to pedagogue'
BEGIN
  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    SET p_resultat = -1;
    SET p_message = 'Database error';
    ROLLBACK;
  END;

  START TRANSACTION;

  UPDATE stages 
  SET encadrant_id = p_encadrantId, statut = 'en_cours'
  WHERE id = p_stageId;

  IF ROW_COUNT() = 0 THEN
    ROLLBACK;
    SET p_resultat = -2;
    SET p_message = 'Stage not found';
  ELSE
    INSERT INTO logs_systeme (utilisateur_id, action, table_modifiee, id_enregistrement)
    VALUES (p_encadrantId, 'Validated stage', 'stages', p_stageId);

    SET p_resultat = p_stageId;
    SET p_message = 'Stage validated';
    COMMIT;
  END IF;
END//

-- PROCEDURE 4: Cloturer un stage et calculer la note finale
CREATE PROCEDURE CloturerStage(
  IN p_stageId INT,
  OUT p_noteFinal DECIMAL(5,2),
  OUT p_message VARCHAR(255)
)
COMMENT 'Close internship and calculate final grade'
BEGIN
  DECLARE v_noteFinal DECIMAL(5,2);

  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    SET p_message = 'Database error';
    ROLLBACK;
  END;

  START TRANSACTION;

  SET v_noteFinal = CalculerNoteFinal(p_stageId);

  UPDATE stages 
  SET statut = 'cloture', note_finale = v_noteFinal
  WHERE id = p_stageId;

  IF ROW_COUNT() = 0 THEN
    ROLLBACK;
    SET p_message = 'Stage not found';
    SET p_noteFinal = NULL;
  ELSE
    INSERT INTO logs_systeme (action, table_modifiee, id_enregistrement)
    VALUES (CONCAT('Stage closed with grade: ', v_noteFinal), 'stages', p_stageId);

    SET p_noteFinal = v_noteFinal;
    SET p_message = 'Stage closed successfully';
    COMMIT;
  END IF;
END//

DELIMITER ;

-- ====================================
-- 4. CURSEURS (Minimum 4)
-- ====================================

DELIMITER //

-- CURSEUR 1: Traiter automatiquement les stages termines
CREATE PROCEDURE TraiterStagesTermines()
COMMENT 'Process finished internships: calculate grades, archive, close'
BEGIN
  DECLARE done INT DEFAULT FALSE;
  DECLARE v_stageId INT;
  DECLARE v_noteFinal DECIMAL(5,2);
  DECLARE v_message VARCHAR(255);

  DECLARE cur_stages CURSOR FOR 
    SELECT id FROM stages 
    WHERE statut = 'termine' AND date_fin <= CURDATE()
    AND NOT EXISTS (SELECT 1 FROM logs_systeme WHERE action LIKE '%cloture%' AND id_enregistrement = stages.id);

  DECLARE CONTINUE HANDLER FOR NOT FOUND SET done = TRUE;

  OPEN cur_stages;

  read_loop: LOOP
    FETCH cur_stages INTO v_stageId;
    IF done THEN
      LEAVE read_loop;
    END IF;

    CALL CloturerStage(v_stageId, v_noteFinal, v_message);
  END LOOP;

  CLOSE cur_stages;
END//

-- CURSEUR 2: Generer des statistiques par entreprise
CREATE PROCEDURE GenererStatistiquesEntreprises()
COMMENT 'Generate statistics for all companies'
BEGIN
  DECLARE done INT DEFAULT FALSE;
  DECLARE v_entrepriseId INT;
  DECLARE v_taux DECIMAL(5,2);

  DECLARE cur_companies CURSOR FOR 
    SELECT DISTINCT entreprise_id FROM offres_stage;

  DECLARE CONTINUE HANDLER FOR NOT FOUND SET done = TRUE;

  OPEN cur_companies;

  read_loop: LOOP
    FETCH cur_companies INTO v_entrepriseId;
    IF done THEN
      LEAVE read_loop;
    END IF;

    SET v_taux = TauxAcceptationEntreprise(v_entrepriseId);
    
    INSERT INTO logs_systeme (action, table_modifiee, id_enregistrement)
    VALUES (CONCAT('Company stats - Acceptance rate: ', v_taux, '%'), 'entreprises', v_entrepriseId);
  END LOOP;

  CLOSE cur_companies;
END//

-- CURSEUR 3: Notifier les etudiants avec resultats
CREATE PROCEDURE NotifierEtudiantsResultats()
COMMENT 'Process notifications for students with results'
BEGIN
  DECLARE done INT DEFAULT FALSE;
  DECLARE v_etudiantId INT;
  DECLARE v_noteFinal DECIMAL(5,2);

  DECLARE cur_students CURSOR FOR 
    SELECT DISTINCT s.etudiant_id, s.note_finale
    FROM stages s
    WHERE s.note_finale IS NOT NULL AND s.statut = 'cloture'
    AND NOT EXISTS (
      SELECT 1 FROM logs_systeme 
      WHERE action = 'Notified student of results' 
      AND utilisateur_id = s.etudiant_id
    );

  DECLARE CONTINUE HANDLER FOR NOT FOUND SET done = TRUE;

  OPEN cur_students;

  read_loop: LOOP
    FETCH cur_students INTO v_etudiantId, v_noteFinal;
    IF done THEN
      LEAVE read_loop;
    END IF;

    INSERT INTO logs_systeme (utilisateur_id, action, details)
    VALUES (v_etudiantId, 'Notified student of results', JSON_OBJECT('note', v_noteFinal));
  END LOOP;

  CLOSE cur_students;
END//

-- CURSEUR 4: Archiver les offres expirees
CREATE PROCEDURE ArchiversOffresExpirees()
COMMENT 'Archive expired offers that are no longer active'
BEGIN
  DECLARE done INT DEFAULT FALSE;
  DECLARE v_offreId INT;

  DECLARE cur_offers CURSOR FOR 
    SELECT o.id FROM offres_stage o
    WHERE o.statut = 'active'
    AND DATE_ADD(o.date_creation, INTERVAL 6 MONTH) < NOW()
    AND NOT EXISTS (SELECT 1 FROM candidatures c WHERE c.offre_id = o.id AND c.statut = 'acceptee');

  DECLARE CONTINUE HANDLER FOR NOT FOUND SET done = TRUE;

  OPEN cur_offers;

  read_loop: LOOP
    FETCH cur_offers INTO v_offreId;
    IF done THEN
      LEAVE read_loop;
    END IF;

    UPDATE offres_stage SET statut = 'inactive' WHERE id = v_offreId;
    INSERT INTO logs_systeme (action, table_modifiee, id_enregistrement)
    VALUES ('Archived expired offer', 'offres_stage', v_offreId);
  END LOOP;

  CLOSE cur_offers;
END//

DELIMITER ;

-- ====================================
-- 5. DECLENCHEURS / TRIGGERS (Minimum 8)
-- ====================================

DELIMITER //

-- TRIGGER 1: Avant insertion candidature - Verifier les contraintes
CREATE TRIGGER before_candidatures_insert
BEFORE INSERT ON candidatures
FOR EACH ROW
BEGIN
  DECLARE v_countExisting INT;
  DECLARE v_eligibilite BOOLEAN;

  -- Prevent double application
  SELECT COUNT(*) INTO v_countExisting
  FROM candidatures
  WHERE etudiant_id = NEW.etudiant_id 
  AND offre_id = NEW.offre_id
  AND statut != 'refusee';

  IF v_countExisting > 0 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Student already applied for this offer';
  END IF;

  -- Check student eligibility
  SET v_eligibilite = VerifierEligibilite(NEW.etudiant_id);
  IF NOT v_eligibilite THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Student has concurrent internship';
  END IF;
END//

-- TRIGGER 2: Apres acceptation candidature - Creer le stage
CREATE TRIGGER after_candidatures_accept
AFTER UPDATE ON candidatures
FOR EACH ROW
BEGIN
  DECLARE v_duree INT;

  IF NEW.statut = 'acceptee' AND OLD.statut != 'acceptee' THEN
    SELECT o.duree INTO v_duree
    FROM offres_stage o
    WHERE o.id = NEW.offre_id;

    INSERT INTO stages (
      etudiant_id,
      entreprise_id,
      offre_id,
      date_debut,
      date_fin
    )
    SELECT 
      NEW.etudiant_id,
      o.entreprise_id,
      NEW.offre_id,
      CURDATE(),
      DATE_ADD(CURDATE(), INTERVAL v_duree MONTH)
    FROM offres_stage o
    WHERE o.id = NEW.offre_id;

    INSERT INTO logs_systeme (action, table_modifiee, id_enregistrement)
    VALUES ('Auto-created stage from candidature', 'stages', LAST_INSERT_ID());
  END IF;
END//

-- TRIGGER 3: Apres insertion evaluation - Mise a jour de la note finale
CREATE TRIGGER after_evaluations_insert
AFTER INSERT ON evaluations
FOR EACH ROW
BEGIN
  DECLARE v_noteFinal DECIMAL(5,2);
  DECLARE v_count INT;

  -- Check if both evaluations exist
  SELECT COUNT(*) INTO v_count
  FROM evaluations
  WHERE stage_id = NEW.stage_id;

  IF v_count >= 2 THEN
    SET v_noteFinal = CalculerNoteFinal(NEW.stage_id);
    
    UPDATE stages 
    SET note_finale = v_noteFinal
    WHERE id = NEW.stage_id;
  END IF;
END//

-- TRIGGER 4: Avant suppression offre - Verifier les contraintes
CREATE TRIGGER before_offres_delete
BEFORE DELETE ON offres_stage
FOR EACH ROW
BEGIN
  DECLARE v_countCandidatures INT;

  SELECT COUNT(*) INTO v_countCandidatures
  FROM candidatures
  WHERE offre_id = OLD.id AND statut = 'acceptee';

  IF v_countCandidatures > 0 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Cannot delete offer with accepted candidatures';
  END IF;
END//

-- TRIGGER 5: Apres insertion utilisateur - Logger la creation
CREATE TRIGGER after_utilisateurs_insert
AFTER INSERT ON utilisateurs
FOR EACH ROW
BEGIN
  INSERT INTO logs_systeme (utilisateur_id, action, table_modifiee, id_enregistrement)
  VALUES (NEW.id, 'User account created', 'utilisateurs', NEW.id);
END//

-- TRIGGER 6: Apres insertion offre - Logger la creation
CREATE TRIGGER after_offres_insert
AFTER INSERT ON offres_stage
FOR EACH ROW
BEGIN
  INSERT INTO logs_systeme (utilisateur_id, action, table_modifiee, id_enregistrement)
  VALUES (NEW.entreprise_id, 'Offer created', 'offres_stage', NEW.id);
END//

-- TRIGGER 7: Apres modification stage - Logger les changements
CREATE TRIGGER after_stages_update
AFTER UPDATE ON stages
FOR EACH ROW
BEGIN
  IF NEW.statut != OLD.statut THEN
    INSERT INTO logs_systeme (action, table_modifiee, id_enregistrement, details)
    VALUES (
      CONCAT('Stage status changed from ', OLD.statut, ' to ', NEW.statut),
      'stages',
      NEW.id,
      JSON_OBJECT('old_status', OLD.statut, 'new_status', NEW.statut)
    );
  END IF;
END//

-- TRIGGER 8: Avant insertion stage - Prevenir les stages concurrents
CREATE TRIGGER before_stages_insert
BEFORE INSERT ON stages
FOR EACH ROW
BEGIN
  DECLARE v_countConcurrent INT;

  SELECT COUNT(*) INTO v_countConcurrent
  FROM stages
  WHERE etudiant_id = NEW.etudiant_id
  AND statut IN ('en_cours', 'termine')
  AND (NEW.date_debut BETWEEN date_debut AND date_fin
       OR NEW.date_fin BETWEEN date_debut AND date_fin
       OR (date_debut BETWEEN NEW.date_debut AND NEW.date_fin));

  IF v_countConcurrent > 0 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Student already has a concurrent internship';
  END IF;
END//

DELIMITER ;

-- ====================================
-- 6. DONNEES DE TEST
-- ====================================

INSERT INTO utilisateurs (email, mot_de_passe, nom, role) VALUES
('etudiant@example.com', '$2y$10$N9qo8uLOickgx2ZMRZoMye.4sxRBc3YQrB5QZqZK0ZHUQtP5XMsO2', 'Ahmed Benani', 'student'),
('entreprise@example.com', '$2y$10$N9qo8uLOickgx2ZMRZoMye.4sxRBc3YQrB5QZqZK0ZHUQtP5XMsO2', 'Tech Solutions', 'company'),
('encadrant@example.com', '$2y$10$N9qo8uLOickgx2ZMRZoMye.4sxRBc3YQrB5QZqZK0ZHUQtP5XMsO2', 'Dr. Professeur', 'encadrant'),
('admin@example.com', '$2y$10$N9qo8uLOickgx2ZMRZoMye.4sxRBc3YQrB5QZqZK0ZHUQtP5XMsO2', 'Admin User', 'admin');

INSERT INTO entreprises (utilisateur_id, raison_sociale, secteur, localisation, contact_email, telephone)
VALUES (2, 'Tech Solutions Inc', 'Informatique', 'Rabat', 'contact@techsolutions.ma', '+212536291000');

INSERT INTO offres_stage (entreprise_id, titre, description, localisation, duree, competences, nombre_places, domaine) VALUES
(2, 'Développeur FullStack', 'Rejoignez notre équipe innovation pour développer des applications modernes', 'Rabat', 4, '["React", "Node.js", "MongoDB", "Docker"]', 3, 'informatique'),
(2, 'Data Analyst', 'Analysez les données pour optimiser nos processus métiers', 'Salé', 6, '["Python", "SQL", "Tableau", "Excel"]', 2, 'data');

COMMIT;
