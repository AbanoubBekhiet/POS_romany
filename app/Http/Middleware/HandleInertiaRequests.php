<?php

namespace App\Http\Middleware;

use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that's loaded on the first page visit.
     *
     * @see https://inertiajs.com/server-side-setup#root-template
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determines the current asset version.
     *
     * @see https://inertiajs.com/asset-versioning
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @see https://inertiajs.com/shared-data
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        return [
            ...parent::share($request),
            'flash' => [
                'success'         => fn () => $request->session()->get('success'),
                'error'           => fn () => $request->session()->get('error'),
                'completed_order' => fn () => $request->session()->get('completed_order'),
                'resumed_cart'    => fn () => $request->session()->get('resumed_cart'),
            ],
            'auth' => [
                'user' => fn () => $request->user() ? [
                    'id'    => $request->user()->id,
                    'name'  => $request->user()->name,
                    'email' => $request->user()->email,
                ] : null,
            ],
            'appSettings' => fn () => $this->getAppSettings(),
        ];
    }

    private function getAppSettings(): array
    {
        try {
            $receiptName    = \App\Models\Setting::where('key', 'receipt_name')->value('value') ?? 'أبو الدهب';
            $receiptLogoVal = \App\Models\Setting::where('key', 'receipt_logo')->value('value');

            $receiptLogoBase64 = null;
            $version = time();
            if ($receiptLogoVal) {
                $disk = \Illuminate\Support\Facades\Storage::disk('public');
                if ($disk->exists($receiptLogoVal)) {
                    $version = $disk->lastModified($receiptLogoVal);
                    $mime = $disk->mimeType($receiptLogoVal);
                    $content = $disk->get($receiptLogoVal);
                    $receiptLogoBase64 = 'data:' . $mime . ';base64,' . base64_encode($content);
                }
            }

            $phone1         = \App\Models\Setting::where('key', 'phone1')->value('value') ?? '';
            $phone2         = \App\Models\Setting::where('key', 'phone2')->value('value') ?? '';
            return [
                'receipt_name'        => $receiptName,
                'receipt_logo_url'    => $receiptLogoVal ? route('settings.logo') . '?v=' . $version : null,
                'receipt_logo_base64' => $receiptLogoBase64,

                'phone1'              => $phone1,
                'phone2'              => $phone2,
            ];
        } catch (\Exception $e) {
            return [
                'receipt_name'        => 'أبو الدهب',
                'receipt_logo_url'    => null,
                'receipt_logo_base64' => null,

                'phone1'              => '',
                'phone2'              => '',
            ];
        }
    }
}
