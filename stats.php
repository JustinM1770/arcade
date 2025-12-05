<?php
header('Content-Type: application/json');
require_once 'config.php';

try {
    // Total de usuarios
    $stmt = $pdo->query("SELECT COUNT(*) as total FROM Puntos");
    $total = $stmt->fetch(PDO::FETCH_ASSOC)['total'];
    
    // Total de puntos en circulación
    $stmt = $pdo->query("SELECT SUM(score) as total_score FROM Puntos");
    $totalScore = $stmt->fetch(PDO::FETCH_ASSOC)['total_score'];
    
    // Usuario con más puntos
    $stmt = $pdo->query("SELECT user, score FROM Puntos ORDER BY score DESC LIMIT 1");
    $topUser = $stmt->fetch(PDO::FETCH_ASSOC);
    
    // Última actividad
    $stmt = $pdo->query("SELECT user, last_sesion, last_game FROM Puntos ORDER BY last_sesion DESC LIMIT 5");
    $recentActivity = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    echo json_encode([
        'success' => true,
        'stats' => [
            'total_users' => (int)$total,
            'total_score' => (int)$totalScore,
            'top_user' => $topUser,
            'recent_activity' => $recentActivity
        ]
    ]);
    
} catch(PDOException $e) {
    echo json_encode(['success' => false, 'error' => $e->getMessage()]);
}
?>