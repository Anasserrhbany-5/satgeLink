<?php
/**
 * Candidatures API
 * Handles internship applications with CV file upload
 */

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');

require_once 'config.php';

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

$action = $_GET['action'] ?? null;
$token = getAuthToken();
$user = $token ? verifyToken($token) : null;

// CV upload directory
$cv_upload_dir = __DIR__ . '/uploads/cv/';
if (!is_dir($cv_upload_dir)) {
    mkdir($cv_upload_dir, 0755, true);
}

// Get all candidatures for current user
if ($_SERVER['REQUEST_METHOD'] === 'GET' && $action === 'list') {
    requireAuth();
    
    try {
        $stmt = $pdo->prepare('
            SELECT c.id, c.etudiant_id, c.offre_id, c.statut, c.cv_path, c.date_candidature,
                   o.titre, o.localisation, e.nom as company_name
            FROM candidatures c
            JOIN offres_stage o ON c.offre_id = o.id
            JOIN utilisateurs e ON o.entreprise_id = e.id
            WHERE c.etudiant_id = ?
            ORDER BY c.date_candidature DESC
        ');
        $stmt->execute([$user['id']]);
        $candidatures = $stmt->fetchAll();

        http_response_code(200);
        echo json_encode($candidatures);
    } catch (PDOException $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Database error']);
        exit();
    }
}

// Apply to offer with CV upload
elseif ($_SERVER['REQUEST_METHOD'] === 'POST' && $action === 'postuler') {
    requireAuth();
    
    try {
        $offer_id = $_POST['offer_id'] ?? null;
        $cover_letter = $_POST['cover_letter'] ?? null;
        
        if (!$offer_id) {
            http_response_code(400);
            echo json_encode(['error' => 'Missing offer_id']);
            exit();
        }

        // Check if file uploaded
        if (!isset($_FILES['cv']) || $_FILES['cv']['error'] === UPLOAD_ERR_NO_FILE) {
            http_response_code(400);
            echo json_encode(['error' => 'CV file is required']);
            exit();
        }

        $file = $_FILES['cv'];

        // Validate file
        $allowed_mimes = ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
        if (!in_array($file['type'], $allowed_mimes)) {
            http_response_code(400);
            echo json_encode(['error' => 'Invalid file type. Only PDF, DOC, and DOCX allowed']);
            exit();
        }

        $max_size = 5 * 1024 * 1024; // 5MB
        if ($file['size'] > $max_size) {
            http_response_code(400);
            echo json_encode(['error' => 'File too large. Maximum 5MB']);
            exit();
        }

        // Check if offer exists
        $stmt = $pdo->prepare('SELECT id FROM offres_stage WHERE id = ? AND statut = "active"');
        $stmt->execute([$offer_id]);
        if (!$stmt->fetch()) {
            http_response_code(404);
            echo json_encode(['error' => 'Offer not found or inactive']);
            exit();
        }

        // Check for duplicate application
        $stmt = $pdo->prepare('
            SELECT id FROM candidatures 
            WHERE etudiant_id = ? AND offre_id = ? AND statut != "refusee"
        ');
        $stmt->execute([$user['id'], $offer_id]);
        if ($stmt->fetch()) {
            http_response_code(409);
            echo json_encode(['error' => 'Already applied to this offer']);
            exit();
        }

        // Generate unique filename
        $file_ext = pathinfo($file['name'], PATHINFO_EXTENSION);
        $filename = 'cv_' . $user['id'] . '_' . $offer_id . '_' . time() . '.' . $file_ext;
        $filepath = $cv_upload_dir . $filename;

        // Move uploaded file
        if (!move_uploaded_file($file['tmp_name'], $filepath)) {
            http_response_code(500);
            echo json_encode(['error' => 'Failed to upload CV']);
            exit();
        }

        $cv_path = 'uploads/cv/' . $filename;

        // Start transaction
        $pdo->beginTransaction();

        // Create candidature
        $stmt = $pdo->prepare('
            INSERT INTO candidatures (etudiant_id, offre_id, statut, cv_path, cover_letter)
            VALUES (?, ?, "en_attente", ?, ?)
        ');

        $stmt->execute([$user['id'], $offer_id, $cv_path, $cover_letter]);
        $candidature_id = $pdo->lastInsertId();

        $pdo->commit();

        http_response_code(201);
        echo json_encode([
            'message' => 'Application submitted successfully',
            'candidature_id' => $candidature_id,
            'cv_path' => $cv_path
        ]);

    } catch (Exception $e) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        http_response_code(500);
        echo json_encode(['error' => 'Error: ' . $e->getMessage()]);
        exit();
    }
}

// Update candidature status (company only)
elseif ($_SERVER['REQUEST_METHOD'] === 'PUT' && $action === 'update_status') {
    requireAuth();
    requireRole(['company', 'admin']);

    try {
        $data = json_decode(file_get_contents('php://input'), true);
        $candidature_id = $data['candidature_id'] ?? null;
        $status = $data['status'] ?? null;

        if (!$candidature_id || !$status) {
            http_response_code(400);
            echo json_encode(['error' => 'Missing required fields']);
            exit();
        }

        $allowed_statuses = ['acceptee', 'refusee'];
        if (!in_array($status, $allowed_statuses)) {
            http_response_code(400);
            echo json_encode(['error' => 'Invalid status']);
            exit();
        }

        // Get candidature and verify company owns the offer
        $stmt = $pdo->prepare('
            SELECT c.id, c.etudiant_id, o.entreprise_id
            FROM candidatures c
            JOIN offres_stage o ON c.offre_id = o.id
            WHERE c.id = ?
        ');
        $stmt->execute([$candidature_id]);
        $candidature = $stmt->fetch();

        if (!$candidature || $candidature['entreprise_id'] != $user['id']) {
            http_response_code(403);
            echo json_encode(['error' => 'Not authorized']);
            exit();
        }

        $pdo->beginTransaction();

        // Update candidature status
        $stmt = $pdo->prepare('UPDATE candidatures SET statut = ? WHERE id = ?');
        $stmt->execute([$status, $candidature_id]);

        // If accepted, create stage
        if ($status === 'acceptee') {
            $stmt = $pdo->prepare('
                SELECT o.duree FROM offres_stage o
                JOIN candidatures c ON c.offre_id = o.id
                WHERE c.id = ?
            ');
            $stmt->execute([$candidature_id]);
            $offer = $stmt->fetch();

            $start_date = date('Y-m-d');
            $end_date = date('Y-m-d', strtotime('+' . $offer['duree'] . ' months'));

            $stmt = $pdo->prepare('
                INSERT INTO stages (etudiant_id, entreprise_id, offre_id, date_debut, date_fin)
                SELECT c.etudiant_id, o.entreprise_id, c.offre_id, ?, ?
                FROM candidatures c
                JOIN offres_stage o ON c.offre_id = o.id
                WHERE c.id = ?
            ');
            $stmt->execute([$start_date, $end_date, $candidature_id]);
        }

        $pdo->commit();

        http_response_code(200);
        echo json_encode(['message' => 'Status updated successfully']);

    } catch (Exception $e) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        http_response_code(500);
        echo json_encode(['error' => 'Error: ' . $e->getMessage()]);
        exit();
    }
}

// Download CV
elseif ($_SERVER['REQUEST_METHOD'] === 'GET' && $action === 'download_cv') {
    $candidature_id = $_GET['candidature_id'] ?? null;
    
    if (!$candidature_id) {
        http_response_code(400);
        echo json_encode(['error' => 'Missing candidature_id']);
        exit();
    }

    try {
        $stmt = $pdo->prepare('SELECT cv_path, offre_id FROM candidatures WHERE id = ?');
        $stmt->execute([$candidature_id]);
        $candidature = $stmt->fetch();

        if (!$candidature || !$candidature['cv_path']) {
            http_response_code(404);
            echo json_encode(['error' => 'CV not found']);
            exit();
        }

        $file_path = __DIR__ . '/' . $candidature['cv_path'];
        
        if (!file_exists($file_path)) {
            http_response_code(404);
            echo json_encode(['error' => 'File not found']);
            exit();
        }

        header('Content-Type: application/octet-stream');
        header('Content-Disposition: attachment; filename="' . basename($file_path) . '"');
        header('Content-Length: ' . filesize($file_path));
        readfile($file_path);
        exit();

    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Error downloading CV']);
        exit();
    }
}

else {
    http_response_code(404);
    echo json_encode(['error' => 'Endpoint not found']);
    exit();
}

function getCandidatures($user, $pdo) {
    if ($user['role'] === 'student') {
        $stmt = $pdo->prepare('SELECT * FROM candidatures WHERE etudiant_id = ?');
        $stmt->execute([$user['id']]);
    } elseif ($user['role'] === 'company') {
        $stmt = $pdo->prepare(
            'SELECT c.* FROM candidatures c 
             JOIN offres_stage o ON c.offre_id = o.id 
             WHERE o.entreprise_id = ?'
        );
        $stmt->execute([$user['id']]);
    } else {
        sendError('Unauthorized', 403);
    }

    $candidatures = $stmt->fetchAll(PDO::FETCH_ASSOC);
    sendResponse($candidatures);
}

function applyToOffer($input, $user, $pdo) {
    if (!isset($input['offre_id'])) {
        sendError('Missing offre_id', 400);
    }

    try {
        $pdo->beginTransaction();

        // Check if already applied
        $stmt = $pdo->prepare('SELECT id FROM candidatures WHERE etudiant_id = ? AND offre_id = ?');
        $stmt->execute([$user['id'], $input['offre_id']]);
        if ($stmt->rowCount() > 0) {
            $pdo->rollBack();
            sendError('Already applied to this offer', 400);
        }

        // Check available places
        $stmt = $pdo->prepare(
            'SELECT (o.nombre_places - COUNT(c.id)) as available 
             FROM offres_stage o 
             LEFT JOIN candidatures c ON o.id = c.offre_id AND c.statut = "acceptee" 
             WHERE o.id = ?'
        );
        $stmt->execute([$input['offre_id']]);
        $result = $stmt->fetch(PDO::FETCH_ASSOC);

        if ($result['available'] <= 0) {
            $pdo->rollBack();
            sendError('No available places', 400);
        }

        // Insert candidature
        $stmt = $pdo->prepare(
            'INSERT INTO candidatures (etudiant_id, offre_id, statut) VALUES (?, ?, "en_attente")'
        );
        $stmt->execute([$user['id'], $input['offre_id']]);

        $pdo->commit();

        sendResponse([
            'message' => 'Application submitted successfully',
            'candidatureId' => $pdo->lastInsertId()
        ], 201);
    } catch (Exception $e) {
        $pdo->rollBack();
        sendError('Failed to submit application', 500);
    }
}

function acceptCandidature($id, $user, $pdo) {
    try {
        $pdo->beginTransaction();

        // Get candidature details
        $stmt = $pdo->prepare(
            'SELECT c.* FROM candidatures c 
             JOIN offres_stage o ON c.offre_id = o.id 
             WHERE c.id = ? AND o.entreprise_id = ?'
        );
        $stmt->execute([$id, $user['id']]);
        $candidature = $stmt->fetch(PDO::FETCH_ASSOC);

        if (!$candidature) {
            $pdo->rollBack();
            sendError('Candidature not found or unauthorized', 404);
        }

        // Update candidature status
        $stmt = $pdo->prepare('UPDATE candidatures SET statut = "acceptee" WHERE id = ?');
        $stmt->execute([$id]);

        // Trigger will auto-create stage (if using triggers)
        // Otherwise, create stage manually
        $stmt = $pdo->prepare('SELECT * FROM offres_stage WHERE id = ?');
        $stmt->execute([$candidature['offre_id']]);
        $offer = $stmt->fetch(PDO::FETCH_ASSOC);

        $stmt = $pdo->prepare(
            'INSERT INTO stages (etudiant_id, entreprise_id, offre_id, date_debut, date_fin) 
             VALUES (?, ?, ?, DATE_ADD(NOW(), INTERVAL 0 DAY), DATE_ADD(NOW(), INTERVAL ? MONTH))'
        );
        $stmt->execute([
            $candidature['etudiant_id'],
            $user['id'],
            $candidature['offre_id'],
            $offer['duree']
        ]);

        $pdo->commit();

        sendResponse(['message' => 'Candidature accepted']);
    } catch (Exception $e) {
        $pdo->rollBack();
        sendError('Failed to accept candidature', 500);
    }
}

function rejectCandidature($id, $user, $pdo) {
    try {
        $stmt = $pdo->prepare(
            'UPDATE candidatures SET statut = "refusee" 
             WHERE id = ? AND offre_id IN (SELECT id FROM offres_stage WHERE entreprise_id = ?)'
        );
        $stmt->execute([$id, $user['id']]);

        if ($stmt->rowCount() === 0) {
            sendError('Candidature not found or unauthorized', 404);
        }

        sendResponse(['message' => 'Candidature rejected']);
    } catch (Exception $e) {
        sendError('Failed to reject candidature', 500);
    }
}
?>
