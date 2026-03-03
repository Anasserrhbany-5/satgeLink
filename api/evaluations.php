<?php
// api/evaluations.php - Evaluation endpoints

require_once 'config.php';

$method = $_SERVER['REQUEST_METHOD'];
$stageId = isset($_GET['stageId']) ? $_GET['stageId'] : null;
$id = isset($_GET['id']) ? $_GET['id'] : null;

$input = json_decode(file_get_contents('php://input'), true);

switch ($method) {
    case 'GET':
        $user = requireAuth();
        if ($stageId) {
            getEvaluations($stageId, $user, $pdo);
        } else {
            sendError('Missing stageId', 400);
        }
        break;
    case 'POST':
        $user = requireAuth();
        if (!in_array($user['role'], ['company', 'encadrant'])) {
            sendError('Unauthorized', 403);
        }
        submitEvaluation($input, $user, $pdo);
        break;
    default:
        sendError('Method not allowed', 405);
}

function getEvaluations($stageId, $user, $pdo) {
    $stmt = $pdo->prepare('SELECT * FROM evaluations WHERE stage_id = ?');
    $stmt->execute([$stageId]);
    $evaluations = $stmt->fetchAll(PDO::FETCH_ASSOC);

    sendResponse($evaluations);
}

function submitEvaluation($input, $user, $pdo) {
    if (!isset($input['stage_id']) || !isset($input['note']) || !isset($input['type'])) {
        sendError('Missing required fields', 400);
    }

    // Validate type matches user role
    $validType = ($user['role'] === 'company') ? 'entreprise' : 'pedagogique';
    if ($input['type'] !== $validType) {
        sendError('Invalid evaluation type for your role', 400);
    }

    // Validate note
    $note = (float)$input['note'];
    if ($note < 0 || $note > 20) {
        sendError('Note must be between 0 and 20', 400);
    }

    try {
        $pdo->beginTransaction();

        // Check if evaluation already exists
        $stmt = $pdo->prepare(
            'SELECT id FROM evaluations WHERE stage_id = ? AND type = ?'
        );
        $stmt->execute([$input['stage_id'], $input['type']]);

        if ($stmt->rowCount() > 0) {
            $pdo->rollBack();
            sendError('Evaluation already submitted for this stage', 400);
        }

        $commentaire = isset($input['commentaire']) ? $input['commentaire'] : null;

        // Insert evaluation
        $stmt = $pdo->prepare(
            'INSERT INTO evaluations (stage_id, evaluateur_id, type, note, commentaire, date_evaluation) 
             VALUES (?, ?, ?, ?, ?, NOW())'
        );
        $stmt->execute([
            $input['stage_id'],
            $user['id'],
            $input['type'],
            $note,
            $commentaire
        ]);

        // Calculate final grade if both evaluations exist
        $stmt = $pdo->prepare(
            'SELECT COUNT(*) as count FROM evaluations WHERE stage_id = ?'
        );
        $stmt->execute([$input['stage_id']]);
        $result = $stmt->fetch(PDO::FETCH_ASSOC);

        if ($result['count'] >= 2) {
            // Get both evaluations
            $stmt = $pdo->prepare(
                'SELECT SUM(CASE WHEN type = "entreprise" THEN note ELSE 0 END) as note_entreprise,
                        SUM(CASE WHEN type = "pedagogique" THEN note ELSE 0 END) as note_peda
                 FROM evaluations WHERE stage_id = ?'
            );
            $stmt->execute([$input['stage_id']]);
            $notes = $stmt->fetch(PDO::FETCH_ASSOC);

            // Calculate: 40% company + 60% pedagogical
            $noteFinal = ($notes['note_entreprise'] * 0.4) + ($notes['note_peda'] * 0.6);

            // Update stage with final grade
            $stmt = $pdo->prepare('UPDATE stages SET note_finale = ? WHERE id = ?');
            $stmt->execute([$noteFinal, $input['stage_id']]);
        }

        $pdo->commit();

        sendResponse([
            'message' => 'Evaluation submitted successfully',
            'evaluationId' => $pdo->lastInsertId()
        ], 201);
    } catch (Exception $e) {
        $pdo->rollBack();
        sendError('Failed to submit evaluation: ' . $e->getMessage(), 500);
    }
}
?>
