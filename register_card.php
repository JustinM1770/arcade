<?php
header('Content-Type: application/json');
require_once 'config.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    echo json_encode(['success' => false, 'error' => 'Método no permitido']);
    exit;
}

$data = json_decode(file_get_contents('php://input'), true);

if (!isset($data['rfid']) || !isset($data['user'])) {
    echo json_encode(['success' => false, 'error' => 'Datos incompletos']);
    exit;
}

$rfid = strtoupper(trim($data['rfid']));
$user = trim($data['user']);
$initialScore = isset($data['score']) ? (int)$data['score'] : 0;

try {
    // Verificar si ya existe
    $stmt = $pdo->prepare("SELECT Id FROM Puntos WHERE rf_id = :rfid");
    $stmt->execute(['rfid' => $rfid]);
    
    if ($stmt->fetch()) {
        echo json_encode(['success' => false, 'error' => 'Tarjeta ya registrada']);
        exit;
    }
    
    // Insertar nueva tarjeta
    $stmt = $pdo->prepare("
        INSERT INTO Puntos (rf_id, user, score, last_sesion, last_game) 
        VALUES (:rfid, :user, :score, NOW(), 'registered')
    ");
    
    $stmt->execute([
        'rfid' => $rfid,
        'user' => $user,
        'score' => $initialScore
    ]);
    
    echo json_encode([
        'success' => true,
        'id' => $pdo->lastInsertId(),
        'message' => 'Tarjeta registrada exitosamente'
    ]);
    
} catch(PDOException $e) {
    echo json_encode(['success' => false, 'error' => $e->getMessage()]);
}
?>