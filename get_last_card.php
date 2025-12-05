<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');

$file = 'last_card.txt';

if (file_exists($file)) {
    echo file_get_contents($file);
} else {
    echo json_encode(['time' => 0]);
}
