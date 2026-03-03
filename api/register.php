<?php
/**
 * Registration API
 * Handles user registration with role-specific data
 * Supports: students, companies, pedagogues
 */

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

require_once 'config.php';

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['error' => 'Method not allowed']);
    exit();
}

try {
    $data = json_decode(file_get_contents('php://input'), true);

    // Validate required fields
    if (empty($data['email']) || empty($data['password']) || empty($data['name']) || empty($data['role'])) {
        http_response_code(400);
        echo json_encode(['error' => 'Missing required fields']);
        exit();
    }

    $email = trim($data['email']);
    $password = $data['password'];
    $name = trim($data['name']);
    $role = trim($data['role']);

    // Validate email format
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        http_response_code(400);
        echo json_encode(['error' => 'Invalid email format']);
        exit();
    }

    // Validate password
    if (strlen($password) < 6) {
        http_response_code(400);
        echo json_encode(['error' => 'Password must be at least 6 characters']);
        exit();
    }

    // Validate role
    $allowed_roles = ['student', 'company', 'encadrant', 'admin'];
    if (!in_array($role, $allowed_roles)) {
        http_response_code(400);
        echo json_encode(['error' => 'Invalid role']);
        exit();
    }

    // Check if email already exists
    $stmt = $pdo->prepare('SELECT id FROM utilisateurs WHERE email = ?');
    $stmt->execute([$email]);
    if ($stmt->fetch()) {
        http_response_code(409);
        echo json_encode(['error' => 'Email already registered']);
        exit();
    }

    // Hash password
    $hashed_password = password_hash($password, PASSWORD_BCRYPT);

    // Start transaction
    $pdo->beginTransaction();

    // Create user
    $stmt = $pdo->prepare('
        INSERT INTO utilisateurs (email, mot_de_passe, nom, role, telephone, numero_carte_nationale)
        VALUES (?, ?, ?, ?, ?, ?)
    ');

    $telephone = $data['telephone'] ?? null;
    $numero_carte_nationale = $data['numero_carte_nationale'] ?? null;

    $stmt->execute([
        $email,
        $hashed_password,
        $name,
        $role,
        $telephone,
        $numero_carte_nationale
    ]);

    $user_id = $pdo->lastInsertId();

    // Handle company-specific data
    if ($role === 'company') {
        $raison_sociale = $data['raison_sociale'] ?? $name;
        $secteur = $data['secteur'] ?? null;
        $localisation = $data['localisation'] ?? null;
        $contact_email = $data['contact_email'] ?? $email;

        $stmt = $pdo->prepare('
            INSERT INTO entreprises (utilisateur_id, raison_sociale, secteur, localisation, contact_email, telephone)
            VALUES (?, ?, ?, ?, ?, ?)
        ');

        $stmt->execute([
            $user_id,
            $raison_sociale,
            $secteur,
            $localisation,
            $contact_email,
            $telephone
        ]);
    }

    $pdo->commit();

    // Generate JWT token
    $token = generateToken($user_id, $role);

    // Return response
    http_response_code(201);
    echo json_encode([
        'message' => 'User registered successfully',
        'token' => $token,
        'user' => [
            'id' => $user_id,
            'email' => $email,
            'name' => $name,
            'role' => $role
        ]
    ]);

} catch (PDOException $e) {
    $pdo->rollBack();
    http_response_code(500);
    echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
    exit();
} catch (Exception $e) {
    $pdo->rollBack();
    http_response_code(500);
    echo json_encode(['error' => 'Server error: ' . $e->getMessage()]);
    exit();
}
