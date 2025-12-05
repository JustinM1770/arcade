<?php
header('Content-Type: application/json');
require_once 'config.php';

if (!isset($_GET['rfid']) || !isset($_GET['score']) || !isset($_GET['action'])) {
    echo json_encode(['success' => false, 'error' => 'Parámetros incompletos']);
    exit;
}

$rfid = strtoupper(trim($_GET['rfid']));
$score = (int)$_GET['score'];
$action = $_GET['action'];

try {
    // Obtener puntuación actual
    $stmt = $pdo->prepare("SELECT score FROM Puntos WHERE rf_id = :rfid");
    $stmt->execute(['rfid' => $rfid]);
    $current = $stmt->fetch(PDO::FETCH_ASSOC);
    
    if (!$current) {
        echo json_encode(['success' => false, 'error' => 'Usuario no encontrado']);
        exit;
    }
    
    $newScore = $current['score'] + $score;
    
    // Verificar que no quede negativo
    if ($newScore < 0) {
        echo json_encode(['success' => false, 'error' => 'Puntos insuficientes']);
        exit;
    }
    
    // Actualizar puntuación
    $stmt = $pdo->prepare("
        UPDATE Puntos 
        SET score = :score, 
            last_sesion = NOW(),
            last_game = :action
        WHERE rf_id = :rfid
    ");
    
    $stmt->execute([
        'score' => $newScore,
        'action' => $action,
        'rfid' => $rfid
    ]);
    
    echo json_encode([
        'success' => true,
        'new_score' => $newScore,
        'action' => $action
    ]);
    
} catch(PDOException $e) {
    echo json_encode(['success' => false, 'error' => $e->getMessage()]);
}
?>