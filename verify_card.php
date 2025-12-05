<?php
header('Content-Type: application/json');
require_once 'config.php';

if (!isset($_GET['rfid'])) {
    echo json_encode(['success' => false, 'error' => 'RFID no proporcionado']);
    exit;
}

$rfid = strtoupper(trim($_GET['rfid']));

try {
    $stmt = $pdo->prepare("SELECT * FROM Puntos WHERE rf_id = :rfid");
    $stmt->execute(['rfid' => $rfid]);
    $user = $stmt->fetch(PDO::FETCH_ASSOC);
    
    if ($user) {
        echo json_encode([
            'success' => true,
            'user' => $user['user'],
            'score' => (int)$user['score'],
            'last_sesion' => $user['last_sesion'],
            'last_game' => $user['last_game']
        ]);
    } else {
        echo json_encode(['success' => false, 'error' => 'Tarjeta no registrada']);
    }
} catch(PDOException $e) {
    echo json_encode(['success' => false, 'error' => $e->getMessage()]);
}
?>