<?php

namespace Deployer;

/*
 * Deploys a release that GitHub Actions has already built and tested
 * (.github/workflows/deploy.yml): the workspace, with production vendor/ and
 * compiled assets, is uploaded with rsync. The server needs PHP 8.4 and rsync;
 * no git, Composer or Node.
 *
 * Server layout under DEPLOY_PATH:
 *   current -> releases/N   point the domain's document root at current/public
 *   releases/               the last few releases, for rollback (dep rollback production)
 *   shared/.env             production settings, created once by hand
 *   shared/storage/         logs and framework files, kept between releases
 */

require 'recipe/laravel.php';

set('application', 'sctmg-builder');
set('keep_releases', 5);

// Shared hosting runs PHP as the SSH user, so plain permissions are enough.
set('writable_mode', 'chmod');
set('writable_chmod_mode', '0775');

host('production')
    ->set('hostname', getenv('DEPLOY_HOST') ?: 'sctmg-builder.com')
    ->set('remote_user', getenv('DEPLOY_USER') ?: '')
    ->set('port', (int) (getenv('DEPLOY_PORT') ?: 22))
    ->set('identity_file', '~/.ssh/deploy_key')
    ->set('deploy_path', getenv('DEPLOY_PATH') ?: '~/sctmg-builder')
    // Hosts with several PHP versions often default the command line to an older one.
    ->set('bin/php', getenv('DEPLOY_PHP') ?: 'php');

desc('Uploads the release built and tested on GitHub');
task('deploy:update_code', function () {
    $exclude = [
        '.git',
        '.github',
        '.env',
        'node_modules',
        'tests',
        'public/hot',
        'bootstrap/cache/*.php',
        'storage/logs/*',
        'storage/framework/cache/data/*',
        'storage/framework/sessions/*',
        'storage/framework/views/*',
        'database/database.sqlite',
        'deploy.php',
    ];

    upload(__DIR__.'/', '{{release_path}}', [
        'options' => array_map(fn (string $path): string => "--exclude={$path}", $exclude),
    ]);
});

desc('Loads the card catalog; safe to run on every deploy, and clears its cache');
task('artisan:catalog', artisan('db:seed --class=CardCatalogSeeder --force', ['showOutput' => true]));

// LiteSpeed keeps its PHP workers (lsphp) running with the old release's paths cached, so after the
// switch they keep serving the previous code, which asks for asset files the new release no longer has.
// Stopping them makes LiteSpeed start fresh workers that follow the new `current` symlink.
desc('Restarts the PHP workers so they serve the new release');
task('php:restart', function () {
    run('pkill -u "$(whoami)" lsphp || true');
});
after('deploy:symlink', 'php:restart');
after('rollback', 'php:restart');

desc('Deploys the release');
task('deploy', [
    'deploy:prepare',
    'artisan:migrate',
    'artisan:catalog',
    'artisan:optimize',
    'deploy:publish',
]);
