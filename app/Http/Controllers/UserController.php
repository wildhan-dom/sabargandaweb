<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Inertia\Inertia;

class UserController extends Controller
{
    private array $allowedRoles = ['admin', 'supervisor', 'owner', 'customer', 'user'];
    private array $manageRoles = ['admin', 'supervisor', 'owner'];

    public function index(Request $request)
    {
        $currentUser = Auth::user();
        
        // Jika customer atau user mencoba akses /users, arahkan ke dashboard
        if (!$currentUser || !in_array($currentUser->role, ['admin', 'supervisor', 'owner'])) {
            return redirect()->route('dashboard');
        }

        $query = User::query();

        if ($request->filled('search')) {
            $searchTerm = '%' . $request->search . '%';
            $query->where(function ($q) use ($searchTerm) {
                $q->where('name', 'like', $searchTerm)
                  ->orWhere('email', 'like', $searchTerm);
            });
        }

        return Inertia::render('users/index', [
            'users' => $query->latest()->paginate(10)->withQueryString(),
            'filters' => $request->only('search'),
            'authUserRole' => $currentUser->role,
            'flash' => [
                'success' => session('success'),
                'error' => session('error'),
            ],
        ]);
    }

    public function create()
    {
        // Hanya admin yang bisa mengakses halaman tambah user
        if (Auth::user()?->role !== 'admin') {
            abort(403, 'Hanya Admin yang dapat menambah user baru.');
        }

        return Inertia::render('users/Create');
    }

    public function store(Request $request)
    {
        // Hanya admin yang bisa menyimpan user baru
        if (Auth::user()?->role !== 'admin') {
            abort(403, 'Hanya Admin yang dapat menambah user baru.');
        }

        $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|string|email|max:255|unique:users',
            'password' => 'required|string|min:8',
            'role' => 'required|string|in:' . implode(',', $this->allowedRoles),
        ]);

        $user = User::create([
            'name' => $request->name,
            'email' => $request->email,
            'password' => Hash::make($request->password),
            'role' => $request->role,
        ]);

        return redirect()
            ->route('users.index')
            ->with('success', "User \"{$user->name}\" berhasil ditambahkan.");
    }

    public function edit(User $user)
    {
        // Admin, supervisor, dan owner bisa membuka halaman edit
        if (!in_array(Auth::user()?->role, $this->manageRoles)) {
            abort(403, 'Anda tidak memiliki akses untuk mengedit user.');
        }

        return Inertia::render('users/Edit', [
            'user' => $user,
        ]);
    }

    public function update(Request $request, User $user)
    {
        // Admin, supervisor, dan owner bisa mengupdate user
        if (!in_array(Auth::user()?->role, $this->manageRoles)) {
            abort(403, 'Anda tidak memiliki akses untuk memperbarui user.');
        }

        $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|string|email|max:255|unique:users,email,' . $user->id,
            'password' => 'nullable|string|min:8',
            'role' => 'required|string|in:' . implode(',', $this->allowedRoles),
        ]);

        $user->name = $request->name;
        $user->email = $request->email;
        $user->role = $request->role;

        if ($request->filled('password')) {
            $user->password = Hash::make($request->password);
        }

        $user->save();

        return redirect()
            ->route('users.index')
            ->with('success', "Data user \"{$user->name}\" berhasil diperbarui.");
    }

    public function destroy(User $user)
    {
        // Admin, supervisor, dan owner bisa menghapus user
        if (!in_array(Auth::user()?->role, $this->manageRoles)) {
            abort(403, 'Anda tidak memiliki akses untuk menghapus user.');
        }

        // Mencegah menghapus akun sendiri yang sedang dipakai login
        if (Auth::id() === $user->id) {
            return back()->with('error', 'Anda tidak dapat menghapus akun sendiri yang sedang aktif.');
        }

        $deletedName = $user->name;
        $user->delete();

        return redirect()
            ->route('users.index')
            ->with('success', "User \"{$deletedName}\" berhasil dihapus.");
    }
}