<?php
// config.php - Database and App Configuration

define('DB_HOST', 'localhost');
define('DB_USER', 'root');
define('DB_PASSWORD', '');
define('DB_NAME', 'stage_management');

define('JWT_SECRET', 'your-super-secret-key-change-in-production');
define('JWT_EXPIRE', 604800); // 7 days in seconds

// Enable error reporting for development
error_reporting(E_ALL);
ini_set('display_errors', 1);

// CORS Headers
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');
header('Content-Type: application/json; charset=utf-8');

if ($_SERVER['REQUEST_METHOD'] == 'OPTIONS') {
    http_response_code(200);
    exit();
}

// Database Connection
try {
    $pdo = new PDO(
        "mysql:host=" . DB_HOST . ";dbname=" . DB_NAME . ";charset=utf8mb4",
        DB_USER,
        DB_PASSWORD,
        array(PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION)
    );
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(['error' => 'Database connection failed']);
    exit();
}

// Helper functions
function sendResponse($data, $statusCode = 200) {
    http_response_code($statusCode);
    echo json_encode($data);
    exit();
}

function sendError($message, $statusCode = 400) {
    sendResponse(['error' => $message], $statusCode);
}

function getAuthToken() {
    $headers = getallheaders();
    if (isset($headers['Authorization'])) {
        $matches = [];
        if (preg_match('/Bearer\s(\S+)/', $headers['Authorization'], $matches)) {
            return $matches[1];
        }
    }
    return null;
}

function verifyToken($token) {
    // Simple JWT verification (for production, use a proper JWT library)
    $parts = explode('.', $token);
    if (count($parts) !== 3) {
        return null;
    }

    list($header, $payload, $signature) = $parts;
    
    $calculatedSignature = hash_hmac(
        'sha256',
        "$header.$payload",
        JWT_SECRET,
        true
    );
    
    $calculatedSignature = rtrim(strtr(base64_encode($calculatedSignature), '+/', '-_'), '=');
    
    if ($signature !== $calculatedSignature) {
        return null;
    }

    $decoded = json_decode(base64_decode(strtr($payload, '-_', '+/')), true);
    
    if (isset($decoded['exp']) && $decoded['exp'] < time()) {
        return null;
    }

    return $decoded;
}

function generateToken($userId, $role) {
    $header = base64_encode(json_encode(['typ' => 'JWT', 'alg' => 'HS256']));
    $payload = base64_encode(json_encode([
        'id' => $userId,
        'role' => $role,
        'iat' => time(),
        'exp' => time() + JWT_EXPIRE
    ]));
    
    $signature = hash_hmac(
        'sha256',
        "$header.$payload",
        JWT_SECRET,
        true
    );
    $signature = rtrim(strtr(base64_encode($signature), '+/', '-_'), '=');

    return "$header.$payload.$signature";
}

function requireAuth() {
    $token = getAuthToken();
    if (!$token) {
        sendError('No token provided', 401);
    }

    $user = verifyToken($token);
    if (!$user) {
        sendError('Invalid or expired token', 403);
    }

    return $user;
}

function requireRole($requiredRole) {
    $user = requireAuth();
    if ($user['role'] !== $requiredRole && !in_array($user['role'], (array)$requiredRole)) {
        sendError('Unauthorized role', 403);
    }
    return $user;
}
?>
