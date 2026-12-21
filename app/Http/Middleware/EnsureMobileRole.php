<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureMobileRole
{
    public const ALLOWED_ROLES = ['spv', 'supervisor', 'owner'];

    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();
        $role = strtolower(trim((string) ($user?->role ?? '')));

        if (! $user || ! in_array($role, self::ALLOWED_ROLES, true)) {
            return response()->json([
                'status'  => 'error',
                'message' => 'Akses aplikasi mobile hanya diperuntukkan bagi SPV dan Owner.',
            ], 403);
        }

        return $next($request);
    }
}