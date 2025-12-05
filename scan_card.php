<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
require_once 'config.php';

$data = json_decode(file_get_contents('php://input'), true);

if (!isset($data['rfid'])) {
    echo json_encode(['success' => false, 'error' => 'RFID requerido']);
    exit;
}

$rfid = strtoupper(trim($data['rfid']));

try {
    $stmt = $pdo->prepare("SELECT * FROM Puntos WHERE rf_id = :rfid");
    $stmt->execute(['rfid' => $rfid]);
    $user = $stmt->fetch(PDO::FETCH_ASSOC);
    
    if ($user) {
        // Guardar en archivo para que el HTML lo detecte
        $cardData = json_encode([
            'rfid' => $rfid,
            'user' => $user['user'],
            'score' => $user['score'],
            'time' => time()
        ]);
        
        $filepath = __DIR__ . '/last_card.txt';
        $result = file_put_contents($filepath, $cardData);
        
        if ($result === false) {
            error_log("Error escribiendo archivo: $filepath");
        }
        
        echo json_encode([
            'success' => true,
            'user' => $user['user'],
            'score' => $user['score'],
            'rfid' => $rfid,
            'file_written' => $result !== false
        ]);
    } else {
        echo json_encode(['success' => false, 'error' => 'Tarjeta no registrada']);
    }
    
} catch(PDOException $e) {
    echo json_encode(['success' => false, 'error' => $e->getMessage()]);
}
