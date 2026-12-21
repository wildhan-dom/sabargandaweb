<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Models\Unit;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class UnitControllerApi extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'search'     => 'sometimes|nullable|string|max:100',
            'jenis_unit' => ['sometimes', 'string', Rule::in(array_keys(Unit::JENIS_UNITS))],
            'status'     => ['sometimes', 'string', Rule::in(array_keys(Unit::STATUSES))],
            'page'       => 'sometimes|integer|min:1',
            'per_page'   => 'sometimes|integer|min:1|max:100',
        ]);

        $query = Unit::query();

        if (! empty($validated['jenis_unit'])) {
            $query->where('jenis_unit', $validated['jenis_unit']);
        }

        if (! empty($validated['status'])) {
            $query->where('status', $validated['status']);
        }

        if (! empty($validated['search'])) {
            $search = '%' . $validated['search'] . '%';
            $query->where(function ($q) use ($search) {
                $q->where('nama_unit', 'like', $search)
                    ->orWhere('jenis_unit', 'like', $search)
                    ->orWhere('tipe_unit', 'like', $search)
                    ->orWhere('alamat', 'like', $search)
                    ->orWhere('kelebihan', 'like', $search);
            });
        }

        $perPage = (int) ($validated['per_page'] ?? 15);
        $paginator = $query->latest()->paginate($perPage);

        return response()->json([
            'status'  => 'success',
            'message' => 'Data unit berhasil diambil',
            'data'    => collect($paginator->items())
                ->map(fn (Unit $u) => $this->transform($u))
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

    public function show(Unit $unit): JsonResponse
    {
        return response()->json([
            'status'  => 'success',
            'message' => 'Detail unit berhasil diambil',
            'data'    => $this->transform($unit),
        ]);
    }

    private function transform(Unit $unit): array
    {
        $thumbPath = $unit->getPrimaryThumbnailPath();

        return [
            'id'              => $unit->id,
            'nama_unit'       => $unit->nama_unit,
            'jenis_unit'      => $unit->jenis_unit ?? 'Kost',
            'tipe_unit'       => $unit->tipe_unit,
            'alamat'          => $unit->alamat,
            'harga'           => (float) $unit->harga,
            'ukuran'          => $unit->ukuran,
            'kelebihan'       => $unit->kelebihan,
            'status'          => $unit->status,
            'status_label'    => Unit::STATUSES[$unit->status] ?? $unit->status,
            'status_tersedia' => $unit->isAvailable(),
            'foto_url'        => MaintenanceControllerApi::mediaUrl($thumbPath),
            'gambar_urls'     => collect($unit->gambar ?? [])
                ->map(fn (string $path) => [
                    'path' => $path,
                    'url'  => MaintenanceControllerApi::mediaUrl($path),
                ])
                ->values()
                ->all(),
        ];
    }
}