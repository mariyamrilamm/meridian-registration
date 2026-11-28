<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'POST') {
    http_response_code(405);
    header('Allow: POST');
    echo json_encode([
        'success' => false,
        'message' => 'Only POST requests are allowed.',
    ]);
    exit;
}

$config = require __DIR__ . '/config.php';

function sendJson(array $payload, int $status = 200): void
{
    http_response_code($status);
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function clean($value): string
{
    if (is_array($value)) {
        return '';
    }
    return trim(strip_tags(str_replace("\0", '', (string) $value)));
}

function field(string $key): string
{
    return clean($_POST[$key] ?? '');
}

/* Honeypot: real users never fill this hidden field. */
if (field('website') !== '') {
    sendJson([
        'success' => true,
        'message' => 'Application received.',
        'reference' => '—',
        'submitted_at' => gmdate('Y-m-d\TH:i:s\Z'),
        'persisted' => false,
        'data' => [],
    ]);
}

$errors = [];

$fullName = field('full_name');
if ($fullName === '') {
    $errors['full_name'] = 'Please enter your full name.';
} elseif (strlen($fullName) < 2 || strlen($fullName) > 100) {
    $errors['full_name'] = 'Full name must be between 2 and 100 characters.';
}

$email = field('email');
if ($email === '') {
    $errors['email'] = 'Please enter your email address.';
} elseif (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    $errors['email'] = 'Please enter a valid email address.';
}

$phone = field('phone');
if ($phone === '') {
    $errors['phone'] = 'Please enter your phone number.';
} elseif (!preg_match('/^[0-9+()\- ]{7,20}$/', $phone)) {
    $errors['phone'] = 'Phone number may contain digits, spaces, +, - and brackets (7–20 characters).';
}

$dob = field('dob');
if ($dob !== '') {
    $parsedDob = DateTimeImmutable::createFromFormat('Y-m-d', $dob);
    if (!$parsedDob || $parsedDob->format('Y-m-d') !== $dob || $parsedDob > new DateTimeImmutable('today')) {
        $errors['dob'] = 'Please enter a valid date of birth in the past.';
    }
}

$gender = field('gender');
if (!in_array($gender, ['Female', 'Male', 'Other', 'Prefer not to say'], true)) {
    $errors['gender'] = 'Please select a gender option.';
}

$country = field('country');
if ($country === '') {
    $errors['country'] = 'Please select your country.';
} elseif (strlen($country) > 80) {
    $country = substr($country, 0, 80);
}

$program = field('program');
if (!in_array($program, $config['programs'], true)) {
    $errors['program'] = 'Please choose a valid program.';
}

$qualification = field('qualification');
if (!in_array($qualification, $config['qualifications'], true)) {
    $errors['qualification'] = 'Please choose a valid qualification.';
}

$rawSkills = $_POST['skills'] ?? [];
if (!is_array($rawSkills)) {
    $rawSkills = [];
}
$skills = [];
foreach ($rawSkills as $rawSkill) {
    $skill = clean($rawSkill);
    if (in_array($skill, $config['skills'], true) && !in_array($skill, $skills, true)) {
        $skills[] = $skill;
    }
}
if (!$skills) {
    $errors['skills'] = 'Please choose at least one skill.';
}

if (field('terms') !== '1') {
    $errors['terms'] = 'Please accept the terms to continue.';
}

if ($errors) {
    sendJson([
        'success' => false,
        'message' => 'Please correct the highlighted fields.',
        'errors' => $errors,
    ], 422);
}

$data = [
    'full_name' => $fullName,
    'email' => $email,
    'phone' => $phone,
    'dob' => $dob,
    'gender' => $gender,
    'address' => substr(field('address'), 0, 180),
    'city' => substr(field('city'), 0, 80),
    'postal_code' => substr(field('postal_code'), 0, 20),
    'country' => $country,
    'program' => $program,
    'qualification' => $qualification,
    'skills' => $skills,
    'message' => substr(field('message'), 0, 600),
];

$reference = 'APP-' . gmdate('Ymd') . '-' . strtoupper(bin2hex(random_bytes(3)));
$submittedAt = gmdate('Y-m-d\TH:i:s\Z');
$persisted = false;

if ($config['save_applications']) {
    $dataFile = $config['data_file'];
    $directory = dirname($dataFile);
    if (!is_dir($directory)) {
        @mkdir($directory, 0755, true);
    }
    $record = array_merge($data, [
        'reference' => $reference,
        'submitted_at' => $submittedAt,
    ]);
    $line = json_encode($record, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) . PHP_EOL;
    $persisted = @file_put_contents($dataFile, $line, FILE_APPEND | LOCK_EX) !== false;
}

sendJson([
    'success' => true,
    'message' => 'Your application was submitted successfully.',
    'reference' => $reference,
    'submitted_at' => $submittedAt,
    'persisted' => $persisted,
    'data' => $data,
]);
