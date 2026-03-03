<?php
// api/stages.php - Internship management endpoints

require_once 'config.php';

$method = $_SERVER['REQUEST_METHOD'];
$id = isset($_GET['id']) ? $_GET['id'] : null;
$action = isset($_GET['action']) ? $_GET['action'] : '';

$input = json_decode(file_get_contents('php://input'), true);

switch ($method) {
    case 'GET':
        $user = requireAuth();
        if ($id) {
            getStage($id, $user, $pdo);
        } else {
            getStages($user, $pdo);
        }
        break;
    case 'PUT':
        if ($action === 'status') {
            $user = requireRole('encadrant');
            updateStageStatus($id, $input, $user, $pdo);
        } elseif ($action === 'report') {
            $user = requireRole('student');
            submitReport($id, $input, $user, $pdo);
        } else {
            sendError('Invalid action', 400);
        }
        break;
    default:
        sendError('Method not allowed', 405);
}

function getStages($user, $pdo) {
    if ($user['role'] === 'student') {
        $stmt = $pdo->prepare('SELECT * FROM stages WHERE etudiant_id = ?');
        $stmt->execute([$user['id']]);
    } elseif ($user['role'] === 'company') {
        $stmt = $pdo->prepare('SELECT * FROM stages WHERE entreprise_id = ?');
        $stmt->execute([$user['id']]);
    } elseif ($user['role'] === 'encadrant') {
        $stmt = $pdo->prepare('SELECT * FROM stages WHERE encadrant_id = ?');
        $stmt->execute([$user['id']]);
    } elseif ($user['role'] === 'admin') {
        $stmt = $pdo->prepare('SELECT * FROM stages');
        $stmt->execute([]);
    } else {
        sendError('Unauthorized', 403);
    }

    $stages = $stmt->fetchAll(PDO::FETCH_ASSOC);
    sendResponse($stages);
}

function getStage($id, $user, $pdo) {
    $stmt = $pdo->prepare(
        'SELECT s.* FROM stages s 
         WHERE s.id = ? AND (s.etudiant_id = ? OR s.entreprise_id = ? OR s.encadrant_id = ? OR ? = ?)'
    );
    $stmt->execute([$id, $user['id'], $user['id'], $user['id'], $user['role'], 'admin']);
    $stage = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$stage) {
        sendError('Stage not found or unauthorized', 404);
    }

    sendResponse($stage);
}

function updateStageStatus($id, $input, $user, $pdo) {
    if (!isset($input['statut'])) {
        sendError('Missing statut field', 400);
    }

    $validStatuses = ['en_cours', 'termine', 'cloture'];
    if (!in_array($input['statut'], $validStatuses)) {
        sendError('Invalid status', 400);
    }

    try {
        $stmt = $pdo->prepare('UPDATE stages SET statut = ? WHERE id = ?');
        $stmt->execute([$input['statut'], $id]);

        sendResponse(['message' => 'Stage status updated']);
    } catch (Exception $e) {
        sendError('Failed to update stage status', 500);
    }
}

function submitReport($id, $input, $user, $pdo) {
    if (!isset($input['contenu'])) {
        sendError('Missing contenu field', 400);
    }

    try {
        $stmt = $pdo->prepare(
            'INSERT INTO rapports (stage_id, contenu, date_depot) VALUES (?, ?, NOW())'
        );
        $stmt->execute([$id, $input['contenu']]);

        sendResponse([
            'message' => 'Report submitted successfully',
            'reportId' => $pdo->lastInsertId()
        ], 201);
    } catch (Exception $e) {
        sendError('Failed to submit report', 500);
    }
}
?>
