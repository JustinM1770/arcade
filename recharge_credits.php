<?php
header('Content-Type: application/json');
require_once 'config.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    echo json_encode(['success' => false, 'error' => 'Método no permitido']);
    exit;
}

$data = json_decode(file_get_contents('php://input'), true);

if (!isset($data['rfid']) || !isset($data['amount'])) {
    echo json_encode(['success' => false, 'error' => 'Datos incompletos']);
    exit;
}

$rfid = strtoupper(trim($data['rfid']));
$amount = (int)$data['amount'];

if ($amount <= 0) {
    echo json_encode(['success' => false, 'error' => 'Monto inválido']);
    exit;
}

try {
    $stmt = $pdo->prepare("
        UPDATE Puntos 
        SET score = score + :amount,
            last_sesion = NOW()
        WHERE rf_id = :rfid
    ");
    
    $stmt->execute([
        'amount' => $amount,
        'rfid' => $rfid
    ]);
    
    if ($stmt->rowCount() > 0) {
        // Obtener nuevo saldo
        $stmt = $pdo->prepare("SELECT score FROM Puntos WHERE rf_id = :rfid");
        $stmt->execute(['rfid' => $rfid]);
        $user = $stmt->fetch(PDO::FETCH_ASSOC);
        
        echo json_encode([
            'success' => true,
            'new_score' => (int)$user['score'],
            'recharged' => $amount
        ]);
    } else {
        echo json_encode(['success' => false, 'error' => 'Usuario no encontrado']);
    }
    
} catch(PDOException $e) {
    echo json_encode(['success' => false, 'error' => $e->getMessage()]);
}
?>