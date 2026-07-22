<?php

namespace App\Http\Middleware;

use App\Services\LicenseService;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class LicenseGuard
{
    public function __construct(protected LicenseService $licenseService) {}

    public function handle(Request $request, Closure $next): Response
    {
        // Always let license routes, auth routes, and health check through
        if (
            $request->routeIs('license.*') ||
            $request->routeIs('login') ||
            $request->routeIs('login.post') ||
            $request->routeIs('logout') ||
            $request->routeIs('auth.*') ||
            $request->routeIs('reset-password*') ||
            $request->routeIs('verify-reset-code*') ||
            $request->is('up')
        ) {
            return $next($request);
        }

        // If access is expired and user is not activated, redirect to license activation
        if (!$this->licenseService->hasAccess()) {
            return redirect()->route('license.show');
        }

        return $next($request);
    }
}
