<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class RestrictByDomain
{
    public function handle(Request $request, Closure $next): Response
    {
        $adminDomain = strtolower((string) config('app.admin_domain', 'admin.localhost'));
        $host = strtolower($request->getHost());

        // Selain admin.localhost (localhost, 127.0.0.1, dll.), hanya izinkan katalog
        if ($host !== $adminDomain) {
            if (! $request->is('/', 'katalog', 'katalog/*')) {
                abort(404);
            }

            return $next($request);
        }

        // Di admin.localhost, tutup akses /katalog
        if ($request->is('katalog', 'katalog/*')) {
            abort(404);
        }

        return $next($request);
    }
}