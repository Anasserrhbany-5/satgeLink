<?php
// api/auth.php - Authentication endpoints

require_once 'config.php';

$method = $_SERVER['REQUEST_METHOD'];
$action = isset($_GET['action']) ? $_GET['action'] : '';

$input = json_decode(file_get_contents('php://input'), true);

if ($method === 'POST') {
    if ($action === 'register') {
        register($input, $pdo);
    } elseif ($action === 'login') {
        login($input, $pdo);
    } else {
        sendError('Invalid action', 400);
    }
} else {
    sendError('Method not allowed', 405);
}

function register($input, $pdo) {
    if (!isset($input['email']) || !isset($input['password']) || !isset($input['name']) || !isset($input['role'])) {
        sendError('Missing required fields', 400);
    }

    $email = $input['email'];
    $password = $input['password'];
    $name = $input['name'];
    $role = $input['role'];

    // Validate role
    $validRoles = ['student', 'company', 'encadrant', 'admin'];
    if (!in_array($role, $validRoles)) {
        sendError('Invalid role', 400);
    }

    // Check if email exists
    $stmt = $pdo->prepare('SELECT id FROM utilisateurs WHERE email = ?');
    $stmt->execute([$email]);
    if ($stmt->rowCount() > 0) {
        sendError('Email already registered', 400);
    }

    // Hash password
    $hashedPassword = password_hash($password, PASSWORD_BCRYPT);

    try {
        $stmt = $pdo->prepare('INSERT INTO utilisateurs (email, mot_de_passe, nom, role) VALUES (?, ?, ?, ?)');
        $stmt->execute([$email, $hashedPassword, $name, $role]);
        
        $userId = $pdo->lastInsertId();
        $token = generateToken($userId, $role);

        sendResponse([
            'message' => 'User registered successfully',
            'token' => $token,
            'user' => ['id' => $userId, 'email' => $email, 'name' => $name, 'role' => $role]
        ], 201);
    } catch (Exception $e) {
        sendError('Registration failed', 500);
    }
}

function login($input, $pdo) {
    if (!isset($input['email']) || !isset($input['password'])) {
        sendError('Email and password required', 400);
    }

    $email = $input['email'];
    $password = $input['password'];

    $stmt = $pdo->prepare('SELECT id, email, nom, role, mot_de_passe FROM utilisateurs WHERE email = ?');
    $stmt->execute([$email]);
    $user = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$user || !password_verify($password, $user['mot_de_passe'])) {
        sendError('Invalid credentials', 401);
    }

    $token = generateToken($user['id'], $user['role']);

    sendResponse([
        'message' => 'Login successful',
        'token' => $token,
        'user' => [
            'id' => $user['id'],
            'email' => $user['email'],
            'name' => $user['nom'],
            'role' => $user['role']
        ]
    ]);
}
?>
