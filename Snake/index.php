<?php
// index.php — serves the Snake game
// Works on any PHP host (Apache, Nginx + PHP-FPM, etc.)
// For static hosting (GitHub Pages), use index.html directly.

// Optional: simple high score API endpoint
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_GET['action']) && $_GET['action'] === 'score') {
    header('Content-Type: application/json');
    $input = json_decode(file_get_contents('php://input'), true);
    $score = intval($input['score'] ?? 0);

    $file = __DIR__ . '/scores.json';
    $scores = [];

    if (file_exists($file)) {
        $scores = json_decode(file_get_contents($file), true) ?? [];
    }

    $scores[] = [
        'score' => $score,
        'time'  => date('c'),
        'ip'    => hash('sha256', $_SERVER['REMOTE_ADDR']) // anonymised
    ];

    // Keep top 100
    usort($scores, fn($a, $b) => $b['score'] - $a['score']);
    $scores = array_slice($scores, 0, 100);

    file_put_contents($file, json_encode($scores, JSON_PRETTY_PRINT));
    echo json_encode(['status' => 'ok', 'rank' => array_search($score, array_column($scores, 'score')) + 1]);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] === 'GET' && isset($_GET['action']) && $_GET['action'] === 'scores') {
    header('Content-Type: application/json');
    $file = __DIR__ . '/scores.json';
    echo file_exists($file) ? file_get_contents($file) : '[]';
    exit;
}

// Default: serve the game
include __DIR__ . '/index.html';