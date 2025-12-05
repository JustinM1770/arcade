<?php
header('Content-Type: application/json');
require_once 'config.php';

if ($_SERVER['REQUEST_METHOD'] !== 'DELETE') {
    echo json_encode(['success' => false, 'error' => 'Método no permitido']);
    exit;
}

$rfid = isset($_GET['rfid']) ? strtoupper(trim($_GET['rfid'])) : null;

if (!$rfid) {
    echo json_encode(['success' => false, 'error' => 'RFID no proporcionado']);
    exit;
}

try {
    $stmt = $pdo->prepare("DELETE FROM Puntos WHERE rf_id = :rfid");
    $stmt->execute(['rfid' => $rfid]);
    
    if ($stmt->rowCount() > 0) {
        echo json_encode(['success' => true, 'message' => 'Usuario eliminado']);
    } else {
        echo json_encode(['success' => false, 'error' => 'Usuario no encontrado']);
    }
    
} catch(PDOException $e) {
    echo json_encode(['success' => false, 'error' => $e->getMessage()]);
}
?>