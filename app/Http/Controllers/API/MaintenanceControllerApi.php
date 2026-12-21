<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Models\Maintenance;
use App\Services\MaintenancePdfReport;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response as HttpResponse;
use Illuminate\Support\Facades\URL;
use Illuminate\Validation\Rule;

class MaintenanceControllerApi extends Controller
{
    private const ALLOWED_SORT_COLUMNS = [
        'id',
        'lokasi_unit',
        'petugas',
        'tanggal_laporan',
        'kategori_kerusakan',
        'prioritas',
        'total_biaya',
        'status',
        'status_approval',
        'created_at',
        'updated_at',
    ];

    private const SELECTABLE_COLUMNS = [
        'id',
        'user_id',
        'lokasi_unit',
        'petugas',
        'tanggal_laporan',
        'kategori_kerusakan',
        'prioritas',
        'deskripsi_keluhan',
        'foto_kerusakan',
        'foto_selesai',
        'foto_nota',
        'total_biaya',
        'status',
        'status_approval',
        'catatan',
        'created_at',
        'updated_at',
    ];

    public function index(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'page'            => 'sometimes|integer|min:1',
            'per_page'        => 'sometimes|integer|min:1|max:100',
            'sort_by'         => ['sometimes', 'string', Rule::in(self::ALLOWED_SORT_COLUMNS)],
            'sort_direction'  => 'sometimes|string|in:asc,desc',
            'status'          => ['sometimes', 'nullable', 'string', Rule::in(array_keys(Maintenance::STATUSES))],
            'prioritas'       => ['sometimes', 'nullable', 'string', Rule::in(array_keys(Maintenance::PRIORITIES))],
            'status_approval' => ['sometimes', 'nullable', 'string', Rule::in(array_keys(Maintenance::APPROVAL_STATUSES))],
            'user_id'         => 'sometimes|integer|min:1',
            'tanggal_dari'    => 'sometimes|date_format:Y-m-d',
            'tanggal_sampai'  => 'sometimes|date_format:Y-m-d|after_or_equal:tanggal_dari',
            'q'               => 'sometimes|nullable|string|max:100',
            'search'          => 'sometimes|nullable|string|max:100',
        ]);

        $perPage = (int) ($validated['per_page'] ?? 15);
        $sortBy = $validated['sort_by'] ?? 'tanggal_laporan';
        $sortDirection = $validated['sort_direction'] ?? 'desc';
        $keyword = $validated['q'] ?? $validated['search'] ?? null;

        $query = Maintenance::query()
            ->select(self::SELECTABLE_COLUMNS)
            ->with(['user:id,name,email,role']);

        $this->applyFilters($query, $validated);

        if (! empty($keyword)) {
            $this->applySearchKeyword($query, $keyword);
        }

        $paginator = $query
            ->orderBy($sortBy, $sortDirection)
            ->orderByDesc('id')
            ->paginate($perPage);

        return response()->json([
            'status'  => 'success',
            'message' => 'Data maintenance berhasil diambil',
            'data'    => collect($paginator->items())
                ->map(fn (Maintenance $m) => self::formatItem($m))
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

    public function search(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'q'               => 'required_without:search|nullable|string|min:1|max:100',
            'search'          => 'required_without:q|nullable|string|min:1|max:100',
            'status'          => ['sometimes', 'nullable', 'string', Rule::in(array_keys(Maintenance::STATUSES))],
            'prioritas'       => ['sometimes', 'nullable', 'string', Rule::in(array_keys(Maintenance::PRIORITIES))],
            'status_approval' => ['sometimes', 'nullable', 'string', Rule::in(array_keys(Maintenance::APPROVAL_STATUSES))],
            'user_id'         => 'sometimes|integer|min:1',
            'tanggal_dari'    => 'sometimes|date_format:Y-m-d',
            'tanggal_sampai'  => 'sometimes|date_format:Y-m-d|after_or_equal:tanggal_dari',
            'page'            => 'sometimes|integer|min:1',
            'per_page'        => 'sometimes|integer|min:1|max:100',
            'sort_by'         => ['sometimes', 'string', Rule::in(self::ALLOWED_SORT_COLUMNS)],
            'sort_direction'  => 'sometimes|string|in:asc,desc',
        ]);

        $keyword = $validated['q'] ?? $validated['search'];
        $perPage = (int) ($validated['per_page'] ?? 15);
        $sortBy = $validated['sort_by'] ?? 'tanggal_laporan';
        $sortDirection = $validated['sort_direction'] ?? 'desc';

        $query = Maintenance::query()
            ->select(self::SELECTABLE_COLUMNS)
            ->with(['user:id,name,email,role']);

        $this->applySearchKeyword($query, $keyword);
        $this->applyFilters($query, $validated);

        $paginator = $query
            ->orderBy($sortBy, $sortDirection)
            ->orderByDesc('id')
            ->paginate($perPage);

        $message = $paginator->total() > 0
            ? 'Hasil pencarian maintenance berhasil diambil'
            : 'Data maintenance tidak ditemukan';

        return response()->json([
            'status'  => 'success',
            'message' => $message,
            'data'    => collect($paginator->items())
                ->map(fn (Maintenance $m) => self::formatItem($m))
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

    public function show(Maintenance $maintenance): JsonResponse
    {
        $maintenance->load('user:id,name,email,role');

        return response()->json([
            'status'  => 'success',
            'message' => 'Detail maintenance berhasil diambil',
            'data'    => self::formatItem($maintenance),
        ]);
    }

    public function approval(Request $request, Maintenance $maintenance): JsonResponse
    {
        $validated = $request->validate([
            'status_approval' => ['required', 'string'],
            'catatan'         => ['nullable', 'string', 'max:2000'],
        ]);

        $raw = strtolower(trim($validated['status_approval']));
        $mapped = match (true) {
            str_contains($raw, 'setuju') || str_contains($raw, 'approv') => 'Disetujui',
            str_contains($raw, 'tolak')  || str_contains($raw, 'reject') => 'Ditolak',
            str_contains($raw, 'tunggu') || str_contains($raw, 'pend')   => 'Menunggu',
            default => null,
        };

        if ($mapped === null) {
            return response()->json([
                'status'  => 'error',
                'message' => 'Status approval hanya boleh Menunggu, Disetujui, atau Ditolak.',
            ], 422);
        }

        $maintenance->status_approval = $mapped;

        if (array_key_exists('catatan', $validated)) {
            $maintenance->catatan = $validated['catatan'];
        }

        $maintenance->save();
        $maintenance->refresh()->load('user:id,name,email,role');

        $message = match ($mapped) {
            'Disetujui' => 'Pengajuan maintenance berhasil disetujui.',
            'Ditolak'   => 'Pengajuan maintenance berhasil ditolak.',
            default     => 'Status approval diubah menjadi Menunggu.',
        };

        return response()->json([
            'status'  => 'success',
            'message' => $message,
            'data'    => self::formatItem($maintenance),
        ]);
    }

    public function pdfUrl(Maintenance $maintenance): JsonResponse
    {
        $filename = sprintf(
            'Laporan-Maintenance-%04d-%s.pdf',
            $maintenance->id,
            str($maintenance->lokasi_unit)->slug()
        );

        $signedUrl = URL::temporarySignedRoute(
            'api.maintenances.pdf.download',
            now()->addMinutes(5),
            ['maintenance' => $maintenance->id, 'download' => 1]
        );

        return response()->json([
            'status'  => 'success',
            'message' => 'Link unduh PDF berhasil dibuat.',
            'data'    => [
                'url'                => $signedUrl,
                'filename'           => $filename,
                'expires_in_minutes' => 5,
            ],
        ]);
    }

    public function downloadPdf(Request $request, Maintenance $maintenance, MaintenancePdfReport $pdfService): HttpResponse
    {
        return $pdfService->generate($maintenance, $request->boolean('download', true));
    }

    public static function mediaUrl(?string $rawPath): ?string
    {
        if (! is_string($rawPath) || trim($rawPath) === '') {
            return null;
        }

        $cleanPath = ltrim(str_replace('\\', '/', trim($rawPath)), '/');
        if (str_starts_with($cleanPath, 'storage/')) {
            $cleanPath = substr($cleanPath, 8);
        }

        $encoded = implode('/', array_map('rawurlencode', explode('/', $cleanPath)));

        return url('/api/media/' . $encoded);
    }

    public static function formatItem(Maintenance $m): array
    {
        $mapPhotos = static function (?array $paths): array {
            return collect($paths ?? [])
                ->map(function ($item) {
                    $path = is_array($item) ? ($item['path'] ?? null) : $item;
                    if (! is_string($path) || trim($path) === '') {
                        return null;
                    }

                    return [
                        'path' => $path,
                        'url'  => self::mediaUrl($path),
                    ];
                })
                ->filter()
                ->values()
                ->all();
        };

        return [
            'id'                 => $m->id,
            'pelapor'            => $m->user?->name ?? '-',
            'lokasi_unit'        => $m->lokasi_unit,
            'petugas'            => $m->petugas,
            'tanggal_laporan'    => $m->tanggal_laporan?->format('Y-m-d'),
            'tanggal_formatted'  => $m->tanggal_laporan?->format('d M Y'),
            'kategori_kerusakan' => $m->kategori_kerusakan,
            'prioritas'          => $m->prioritas,
            'deskripsi_keluhan'  => $m->deskripsi_keluhan,
            'total_biaya'        => (float) $m->total_biaya,
            'status'             => $m->status,
            'status_approval'    => $m->status_approval,
            'butuh_approval'     => $m->status_approval !== 'Disetujui',
            'catatan'            => $m->catatan,
            'foto_kerusakan'     => $mapPhotos($m->foto_kerusakan),
            'foto_selesai'       => $mapPhotos($m->foto_selesai),
            'foto_nota'          => $mapPhotos($m->foto_nota),
        ];
    }

    private function applyFilters(Builder $query, array $validated): void
    {
        if (! empty($validated['status'])) {
            $query->where('status', $validated['status']);
        }

        if (! empty($validated['prioritas'])) {
            $query->where('prioritas', $validated['prioritas']);
        }

        if (! empty($validated['status_approval'])) {
            $query->whereRaw('LOWER(status_approval) = ?', [strtolower(trim($validated['status_approval']))]);
        }

        if (! empty($validated['user_id'])) {
            $query->where('user_id', $validated['user_id']);
        }

        if (! empty($validated['tanggal_dari'])) {
            $query->whereDate('tanggal_laporan', '>=', $validated['tanggal_dari']);
        }

        if (! empty($validated['tanggal_sampai'])) {
            $query->whereDate('tanggal_laporan', '<=', $validated['tanggal_sampai']);
        }
    }

    private function applySearchKeyword(Builder $query, string $keyword): void
    {
        $query->where(function (Builder $subQuery) use ($keyword) {
            $subQuery->where('lokasi_unit', 'like', '%' . $keyword . '%')
                ->orWhere('petugas', 'like', '%' . $keyword . '%')
                ->orWhere('kategori_kerusakan', 'like', '%' . $keyword . '%')
                ->orWhere('deskripsi_keluhan', 'like', '%' . $keyword . '%')
                ->orWhere('catatan', 'like', '%' . $keyword . '%')
                ->orWhereHas('user', function (Builder $userQuery) use ($keyword) {
                    $userQuery->where('name', 'like', '%' . $keyword . '%')
                        ->orWhere('email', 'like', '%' . $keyword . '%');
                });
        });
    }
}