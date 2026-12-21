<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Models\Inventaris;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class InventarisControllerApi extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'search'   => 'sometimes|nullable|string|max:100',
            'kondisi'  => ['sometimes', 'string', Rule::in(array_keys(Inventaris::KONDISI))],
            'page'     => 'sometimes|integer|min:1',
            'per_page' => 'sometimes|integer|min:1|max:100',
        ]);

        $query = Inventaris::with('unit:id,nama_unit')->latest();

        if (! empty($validated['kondisi'])) {
            $query->where('kondisi', $validated['kondisi']);
        }

        if (! empty($validated['search'])) {
            $search = '%' . $validated['search'] . '%';
            $query->where(function ($q) use ($search) {
                $q->where('kode_barang', 'like', $search)
                    ->orWhere('nama_barang', 'like', $search)
                    ->orWhere('kategori', 'like', $search)
                    ->orWhere('lokasi_penempatan', 'like', $search)
                    ->orWhereHas('unit', fn ($u) => $u->where('nama_unit', 'like', $search));
            });
        }

        $perPage = (int) ($validated['per_page'] ?? 15);
        $paginator = $query->paginate($perPage);

        return response()->json([
            'status'  => 'success',
            'message' => 'Data inventaris berhasil diambil',
            'data'    => collect($paginator->items())
                ->map(fn (Inventaris $item) => $this->transform($item))
                ->values()
                ->all(),
            'meta'    => [
                'current_page' => $paginator->currentPage(),
                'per_page'     => $paginator->perPage(),
                'total'        => $paginator->total(),
                'last_page'    => $paginator->lastPage(),
            ],
        ]);
    }

    public function show(Inventaris $inventaris): JsonResponse
    {
        $inventaris->load('unit:id,nama_unit');

        return response()->json([
            'status'  => 'success',
            'message' => 'Detail inventaris berhasil diambil',
            'data'    => $this->transform($inventaris),
        ]);
    }

    public function audit(Request $request, Inventaris $inventaris): JsonResponse
    {
        $role = strtolower(trim((string) ($request->user()?->role ?? '')));

        // Sama seperti web InventarisController: audit hanya untuk SPV/Supervisor
        if (! in_array($role, ['spv', 'supervisor'], true)) {
            return response()->json([
                'status'  => 'error',
                'message' => 'Hanya SPV yang dapat melakukan audit kondisi inventaris.',
            ], 403);
        }

        $validated = $request->validate([
            'kondisi'    => ['required', Rule::in(array_keys(Inventaris::KONDISI))],
            'keterangan' => ['nullable', 'string', 'max:2000'],
        ]);

        $inventaris->update([
            'kondisi'    => $validated['kondisi'],
            'keterangan' => $validated['keterangan'] ?? null,
        ]);

        $inventaris->load('unit:id,nama_unit');

        return response()->json([
            'status'  => 'success',
            'message' => 'Audit kondisi inventaris berhasil disimpan.',
            'data'    => $this->transform($inventaris),
        ]);
    }

    private function transform(Inventaris $item): array
    {
        return [
            'id'                => $item->id,
            'unit_id'           => $item->unit_id,
            'nama_unit'         => $item->unit?->nama_unit,
            'kode_barang'       => $item->kode_barang,
            'nama_barang'       => $item->nama_barang,
            'kategori'          => $item->kategori,
            'jumlah'            => (int) $item->jumlah,
            'kondisi'           => $item->kondisi,
            'lokasi_penempatan' => $item->lokasi_penempatan,
            'tanggal_perolehan' => $item->tanggal_perolehan?->format('Y-m-d'),
            'tanggal_formatted' => $item->tanggal_perolehan?->format('d M Y'),
            'harga_beli'        => (float) $item->harga_beli,
            'foto_barang_url'   => MaintenanceControllerApi::mediaUrl($item->foto_barang),
            'keterangan'        => $item->keterangan,
        ];
    }
}