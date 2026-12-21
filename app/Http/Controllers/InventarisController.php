<?php

namespace App\Http\Controllers;

use App\Models\Inventaris;
use App\Models\Unit;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class InventarisController extends Controller
{
    public function index(Request $request): Response
    {
        $this->authorizeRole(['admin', 'spv', 'supervisor', 'owner']);

        $query = Inventaris::with('unit')->latest();

        if ($request->filled('kondisi') && array_key_exists($request->kondisi, Inventaris::KONDISI)) {
            $query->where('kondisi', $request->kondisi);
        }

        if ($request->filled('search')) {
            $search = '%' . $request->search . '%';
            $query->where(function ($q) use ($search) {
                $q->where('kode_barang', 'like', $search)
                    ->orWhere('nama_barang', 'like', $search)
                    ->orWhere('kategori', 'like', $search)
                    ->orWhere('lokasi_penempatan', 'like', $search)
                    ->orWhereHas('unit', function ($unitQuery) use ($search) {
                        $unitQuery->where('nama_unit', 'like', $search);
                    });
            });
        }

        $inventaris = $query->paginate(10)
            ->withQueryString()
            ->through(fn(Inventaris $item) => $this->transform($item));

            return Inertia::render('inventaris/index', [
                'inventaris'   => $inventaris,
                'kondisiList'  => Inventaris::KONDISI,
                'filters'      => $request->only(['kondisi', 'search']),
                'role'         => $this->currentRole(),
                'flash'        => [
                    'success' => session('success'),
                    'error'   => session('error'),
                ],
            ]);
    }

    public function create(): Response
    {
        // manageInventaris() -> khusus Admin
        $this->authorizeRole(['admin']);

        return Inertia::render('inventaris/create', [
            'units'         => Unit::orderBy('nama_unit')->get(['id', 'nama_unit']),
            'kondisiList'   => Inventaris::KONDISI,
            'suggestedKode' => $this->generateNextKode(),
            'role'          => $this->currentRole(),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        // manageInventaris() -> khusus Admin
        $this->authorizeRole(['admin']);

        
        $data = $request->validate($this->adminRules());
        $data['unit_id'] = !empty($data['unit_id']) ? $data['unit_id'] : null;
        $data['jumlah'] = $data['jumlah'] ?? 1;
        $data['harga_beli'] = $data['harga_beli'] ?? 0;
        $data['unit_id'] = $data['unit_id'] ?: null;
        $data['jumlah'] = $data['jumlah'] ?? 1;
        $data['harga_beli'] = $data['harga_beli'] ?? 0;

        if ($request->hasFile('foto_barang')) {
            $data['foto_barang'] = $request->file('foto_barang')->store('inventaris', 'public');
        }

        Inventaris::create($data);

        return redirect()
            ->route('inventaris.index')
            ->with('success', 'Data inventaris berhasil ditambahkan.');
    }

    public function show(Inventaris $inventaris): Response
    {
        // monitorInventaris() / detail -> Admin, SPV, Owner
        $this->authorizeRole(['admin', 'spv', 'supervisor', 'owner']);
        $inventaris->load('unit');

        return Inertia::render('inventaris/show', [
            'inventaris' => $this->transform($inventaris),
            'role'       => $this->currentRole(),
        ]);
    }

    public function edit(Inventaris $inventaris): Response
    {
        // Admin (manageInventaris) & SPV (auditInventaris); Owner tidak memiliki akses edit
        $this->authorizeRole(['admin', 'spv', 'supervisor']);
        $inventaris->load('unit');

        return Inertia::render('inventaris/edit', [
            'inventaris'  => $this->transform($inventaris),
            'units'       => Unit::orderBy('nama_unit')->get(['id', 'nama_unit']),
            'kondisiList' => Inventaris::KONDISI,
            'role'        => $this->currentRole(),
        ]);
    }

    public function update(Request $request, Inventaris $inventaris): RedirectResponse
    {
        $role = $this->currentRole();
        $this->authorizeRole(['admin', 'spv', 'supervisor']);

        if ($role === 'admin') {
            
            $data = $request->validate($this->adminRules($inventaris->id));
            $data['unit_id'] = !empty($data['unit_id']) ? $data['unit_id'] : null;
            $data['unit_id'] = !empty($data['unit_id']) ? $data['unit_id'] : null;

            // Hapus foto lama jika Admin memilih opsi hapus foto
            if ($request->boolean('remove_foto') && $inventaris->foto_barang) {
                Storage::disk('public')->delete($inventaris->foto_barang);
                $data['foto_barang'] = null;
            } else {
                unset($data['foto_barang']);
            }

            // Ganti dengan foto baru jika Admin mengunggah file baru
            if ($request->hasFile('foto_barang')) {
                if ($inventaris->foto_barang) {
                    Storage::disk('public')->delete($inventaris->foto_barang);
                }
                $data['foto_barang'] = $request->file('foto_barang')->store('inventaris', 'public');
            }

            $inventaris->update($data);
        } elseif (in_array($role, ['spv', 'supervisor'], true)) {
            // auditInventaris() -> SPV hanya memperbarui kondisi & keterangan
            $data = $request->validate([
                'kondisi'    => ['required', Rule::in(array_keys(Inventaris::KONDISI))],
                'keterangan' => ['nullable', 'string'],
            ]);

            $inventaris->update([
                'kondisi'    => $data['kondisi'],
                'keterangan' => $data['keterangan'] ?? null,
            ]);
        }

        return redirect()
            ->route('inventaris.index')
            ->with('success', 'Data inventaris berhasil diperbarui.');
    }

    public function destroy(Inventaris $inventaris): RedirectResponse
    {
        // manageInventaris() -> khusus Admin
        $this->authorizeRole(['admin']);

        if ($inventaris->foto_barang) {
            Storage::disk('public')->delete($inventaris->foto_barang);
        }

        $inventaris->delete();

        return redirect()
            ->route('inventaris.index')
            ->with('success', 'Data inventaris berhasil dihapus.');
    }

    private function adminRules(?int $ignoreId = null): array
    {
        return [
            'unit_id'           => ['nullable', 'integer', 'exists:units,id'],
            'kode_barang'       => [
                'required',
                'string',
                'max:50',
                Rule::unique('inventaris', 'kode_barang')->ignore($ignoreId),
            ],
            'nama_barang'       => ['required', 'string', 'max:255'],
            'kategori'          => ['required', 'string', 'max:100'],
            'jumlah'            => ['required', 'integer', 'min:0'],
            'kondisi'           => ['required', Rule::in(array_keys(Inventaris::KONDISI))],
            'lokasi_penempatan' => ['required', 'string', 'max:255'],
            'tanggal_perolehan' => ['required', 'date'],
            'harga_beli'        => ['required', 'numeric', 'min:0'],
            'foto_barang'       => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp'],
            'keterangan'        => ['nullable', 'string'],
        ];
    }

    private function generateNextKode(): string
    {
        $lastId = (int) Inventaris::max('id') + 1;
        $candidate = sprintf('INV-%03d', $lastId);

        while (Inventaris::where('kode_barang', $candidate)->exists()) {
            $lastId++;
            $candidate = sprintf('INV-%03d', $lastId);
        }

        return $candidate;
    }

    private function currentRole(): string
    {
        return strtolower(trim((string) Auth::user()?->role));
    }

    private function authorizeRole(array $allowedRoles): void
    {
        if (!in_array($this->currentRole(), $allowedRoles, true)) {
            abort(403, 'Anda tidak memiliki hak akses untuk tindakan ini.');
        }
    }

    private function transform(Inventaris $item): array
    {
        return [
            'id'                  => $item->id,
            'unit_id'             => $item->unit_id,
            'nama_unit'           => $item->unit?->nama_unit,
            'kode_barang'         => $item->kode_barang,
            'nama_barang'         => $item->nama_barang,
            'kategori'            => $item->kategori,
            'jumlah'              => (int) $item->jumlah,
            'kondisi'             => $item->kondisi,
            'lokasi_penempatan'   => $item->lokasi_penempatan,
            'tanggal_perolehan'   => $item->tanggal_perolehan?->format('Y-m-d'),
            'tanggal_formatted'   => $item->tanggal_perolehan?->format('d M Y'),
            'harga_beli'          => (float) $item->harga_beli,
            'foto_barang'         => $item->foto_barang,
            'foto_barang_url'     => $item->foto_barang ? asset('storage/' . $item->foto_barang) : null,
            'keterangan'          => $item->keterangan,
        ];
    }
}
