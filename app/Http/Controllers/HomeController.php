<?php

namespace App\Http\Controllers;

use App\Support\SiteStats;
use Inertia\Inertia;
use Inertia\Response;

/**
 * The homepage: what the builder is, community numbers, and how to support the site.
 */
class HomeController extends Controller
{
    public function __invoke(SiteStats $stats): Response
    {
        return Inertia::render('Welcome', [
            'stats' => $stats->get(),
        ]);
    }
}
