<?php
declare(strict_types=1);

/*
 * Application settings.
 * Keep the allowed option lists in sync with index.html.
 */
return [
    // Set to false on read-only hosts to skip writing to disk.
    'save_applications' => true,
    'data_file' => __DIR__ . '/data/applications.jsonl',

    'programs' => [
        'Computer Science',
        'Information Technology',
        'Business Administration',
        'Nursing',
        'Engineering',
        'Other',
    ],

    'qualifications' => [
        'High School / Equivalent',
        'Diploma',
        'Bachelor\'s Degree',
        'Master\'s Degree',
        'Doctorate',
        'Other',
    ],

    'skills' => [
        'HTML/CSS',
        'JavaScript',
        'PHP',
        'Databases',
        'Communication',
        'Teamwork',
    ],
];
