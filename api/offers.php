<?php
// api/offers.php - Offer management endpoints

require_once 'config.php';

$method = $_SERVER['REQUEST_METHOD'];
$action = isset($_GET['action']) ? $_GET['action'] : '';
$id = isset($_GET['id']) ? $_GET['id'] : null;

$input = json_decode(file_get_contents('php://input'), true);

switch ($method) {
    case 'GET':
        if ($action === 'list' || !$action) {
            getAllOffers($pdo);
        } elseif ($id) {
            getOffer($id, $pdo);
        } else {
            getAllOffers($pdo);
        }
        break;
    case 'POST':
        $user = requireRole('company');
        createOffer($input, $user, $pdo);
        break;
    case 'PUT':
        $user = requireRole('company');
        updateOffer($id, $input, $user, $pdo);
        break;
    case 'DELETE':
        $user = requireRole('company');
        deleteOffer($id, $user, $pdo);
        break;
    default:
        sendError('Method not allowed', 405);
}

function getAllOffers($pdo) {
    $query = 'SELECT * FROM offres_stage WHERE statut = "active"';
    $params = [];

    if (isset($_GET['search'])) {
        $query .= ' AND (titre LIKE ? OR description LIKE ?)';
        $search = '%' . $_GET['search'] . '%';
        $params[] = $search;
        $params[] = $search;
    }

    if (isset($_GET['location'])) {
        $query .= ' AND localisation = ?';
        $params[] = $_GET['location'];
    }

    if (isset($_GET['domain'])) {
        $query .= ' AND domaine = ?';
        $params[] = $_GET['domain'];
    }

    $stmt = $pdo->prepare($query);
    $stmt->execute($params);
    $offers = $stmt->fetchAll(PDO::FETCH_ASSOC);

    sendResponse($offers);
}

function getOffer($id, $pdo) {
    $stmt = $pdo->prepare('SELECT * FROM offres_stage WHERE id = ?');
    $stmt->execute([$id]);
    $offer = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$offer) {
        sendError('Offer not found', 404);
    }

    if ($offer['competences']) {
        $offer['competences'] = json_decode($offer['competences'], true);
    }

    sendResponse($offer);
}

function createOffer($input, $user, $pdo) {
    $required = ['titre', 'description', 'localisation', 'duree', 'nombre_places', 'domaine'];
    foreach ($required as $field) {
        if (!isset($input[$field])) {
            sendError("Missing field: $field", 400);
        }
    }

    try {
        $competences = isset($input['competences']) ? json_encode($input['competences']) : json_encode([]);

        $stmt = $pdo->prepare(
            'INSERT INTO offres_stage (entreprise_id, titre, description, localisation, duree, competences, nombre_places, domaine) 
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
        );
        $stmt->execute([
            $user['id'],
            $input['titre'],
            $input['description'],
            $input['localisation'],
            $input['duree'],
            $competences,
            $input['nombre_places'],
            $input['domaine']
        ]);

        sendResponse([
            'message' => 'Offer created successfully',
            'offerId' => $pdo->lastInsertId()
        ], 201);
    } catch (Exception $e) {
        sendError('Failed to create offer', 500);
    }
}

function updateOffer($id, $input, $user, $pdo) {
    // Check if offer belongs to company
    $stmt = $pdo->prepare('SELECT entreprise_id FROM offres_stage WHERE id = ?');
    $stmt->execute([$id]);
    $offer = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$offer || $offer['entreprise_id'] != $user['id']) {
        sendError('Unauthorized or offer not found', 403);
    }

    try {
        $updates = [];
        $params = [];

        if (isset($input['titre'])) {
            $updates[] = 'titre = ?';
            $params[] = $input['titre'];
        }
        if (isset($input['description'])) {
            $updates[] = 'description = ?';
            $params[] = $input['description'];
        }
        if (isset($input['nombre_places'])) {
            $updates[] = 'nombre_places = ?';
            $params[] = $input['nombre_places'];
        }

        if (empty($updates)) {
            sendError('No fields to update', 400);
        }

        $params[] = $id;
        $query = 'UPDATE offres_stage SET ' . implode(', ', $updates) . ' WHERE id = ?';
        
        $stmt = $pdo->prepare($query);
        $stmt->execute($params);

        sendResponse(['message' => 'Offer updated successfully']);
    } catch (Exception $e) {
        sendError('Failed to update offer', 500);
    }
}

function deleteOffer($id, $user, $pdo) {
    try {
        // Check if offer belongs to company and has no accepted candidatures
        $stmt = $pdo->prepare(
            'SELECT o.id FROM offres_stage o 
             WHERE o.id = ? AND o.entreprise_id = ? 
             AND NOT EXISTS (SELECT 1 FROM candidatures c WHERE c.offre_id = o.id AND c.statut = "acceptee")'
        );
        $stmt->execute([$id, $user['id']]);

        if ($stmt->rowCount() === 0) {
            sendError('Cannot delete offer or unauthorized', 403);
        }

        $stmt = $pdo->prepare('UPDATE offres_stage SET statut = "inactive" WHERE id = ?');
        $stmt->execute([$id]);

        sendResponse(['message' => 'Offer deleted successfully']);
    } catch (Exception $e) {
        sendError('Failed to delete offer', 500);
    }
}
?>
