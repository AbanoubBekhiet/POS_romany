<?php

namespace App\Http\Controllers;

use App\Services\LicenseService;
use Illuminate\Http\Request;

class LicenseController extends Controller
{
    public function __construct(protected LicenseService $licenseService) {}

    /**
     * Show the activation page (used when trial has expired and app is locked).
     */
    public function show()
    {
        return inertia('license/Activate', [
            'license' => $this->licenseService->status(),
        ]);
    }

    /**
     * Handle license key activation POST request.
     */
    public function activate(Request $request)
    {
        $request->validate([
            'key' => ['required', 'string', 'min:10'],
        ], [
            'key.required' => 'يرجى إدخال كود التفعيل.',
            'key.min'      => 'كود التفعيل قصير جداً.',
        ]);

        $result = $this->licenseService->activateKey($request->input('key'));

        if ($result['success']) {
            return back()->with('success', $result['message']);
        }

        return back()->withErrors(['key' => $result['message']]);
    }

    /**
     * Return license status as JSON (for AJAX polling if needed).
     */
    public function status()
    {
        return response()->json($this->licenseService->status());
    }
}
