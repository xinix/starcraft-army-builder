<?php

namespace App\Http\Controllers;

use App\Http\Resources\ArmyListResource;
use App\Models\ArmyList;
use App\Support\Army\ArmyValidator;
use App\Support\Army\CardCatalog;
use App\Support\Army\Roster;
use BaconQrCode\Renderer\Color\Rgb;
use BaconQrCode\Renderer\Image\SvgImageBackEnd;
use BaconQrCode\Renderer\ImageRenderer;
use BaconQrCode\Renderer\RendererStyle\Fill;
use BaconQrCode\Renderer\RendererStyle\RendererStyle;
use BaconQrCode\Writer;
use Illuminate\Http\Request;
use Illuminate\Http\Response as HttpResponse;
use Inertia\Inertia;
use Inertia\Response;

/**
 * The public, read-only view of a shared army list. Routes resolve the list by its share token,
 * so a revoked link (token set to null) returns 404.
 */
class SharedArmyListController extends Controller
{
    /**
     * Show the shared list.
     */
    public function show(Request $request, ArmyList $armyList, CardCatalog $catalog): Response
    {
        $armyList->load(['user', 'faction', 'tacticalCards', 'units.unit', 'units.composition', 'units.upgrades', 'missions', 'deployments']);

        return Inertia::render('armies/Shared', [
            'catalog' => $catalog->toArray(),
            'armyList' => (new ArmyListResource($armyList))->resolve(),
            'shared' => [
                'author' => $armyList->user->name,
                'updated_at' => $armyList->updated_at?->toIso8601String(),
                'url' => $armyList->shareUrl(),
                'qr_url' => route('armies.shared.qr', $armyList->share_token),
                'play_url' => route('armies.shared.play', $armyList->share_token),
                'print_url' => route('armies.shared.print', $armyList->share_token),
                'is_own' => $request->user()?->is($armyList->user) ?? false,
                'is_valid' => app(ArmyValidator::class)->validate(Roster::fromArmyList($armyList)) === [],
            ],
        ]);
    }

    /**
     * The QR code for the public link, as an SVG image.
     */
    public function qr(ArmyList $armyList): HttpResponse
    {
        $svg = (new Writer(
            new ImageRenderer(
                // Dark modules on white with a quiet zone scan reliably, whatever the page around it looks like.
                new RendererStyle(320, 4, null, null, Fill::uniformColor(new Rgb(255, 255, 255), new Rgb(4, 7, 12))),
                new SvgImageBackEnd,
            )
        ))->writeString((string) $armyList->shareUrl());

        return response($svg, 200, [
            'Content-Type' => 'image/svg+xml',
            'Cache-Control' => 'public, max-age=3600',
        ]);
    }
}
