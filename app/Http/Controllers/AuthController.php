<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use App\Models\User;
use App\Http\Middleware\EnsureMobileRole;

class AuthController extends Controller
{
    public function login(Request $request)
    {
        // 1. Validasi input
        $request->validate([
            'email' => 'required|string|email',
            'password' => 'required|string',
        ]);

        // 2. Cek email dan password
        if (!Auth::attempt($request->only('email', 'password'))) {
            return response()->json([
                'status' => 'error',
                'message' => 'Email atau password salah'
            ], 401);
        }

        // 3. Ambil data user terlebih dahulu
        $user = User::where('email', $request->email)->firstOrFail();

        // 4. Cek role yang diizinkan untuk aplikasi mobile
        $role = strtolower(trim((string) ($user->role ?? '')));
        if (! in_array($role, EnsureMobileRole::ALLOWED_ROLES, true)) {
            return response()->json([
                'status'  => 'error',
                'message' => 'Akses aplikasi mobile hanya diperuntukkan bagi SPV dan Owner.',
            ], 403);
        }

        // 5. Buatkan token Sanctum
        $token = $user->createToken('auth_token')->plainTextToken;

        return response()->json([
            'status' => 'success',
            'message' => 'Login berhasil',
            'access_token' => $token,
            'token_type' => 'Bearer',
            'user' => $user
        ]);
    }

    public function logout(Request $request)
    {
        // Hapus token yang sedang digunakan oleh user saat ini
        $request->user()->currentAccessToken()->delete();

        return response()->json([
            'status' => 'success',
            'message' => 'Logout berhasil'
        ]);
    }
}