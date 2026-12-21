<?php

namespace App\Http\Controllers;

use App\Models\Maintenance;
use App\Models\Unit;
use App\Services\MaintenancePdfReport;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response as HttpResponse;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class MaintenanceController extends Controller
{
    public function index(Request $request): Response
    {
        $query = Maintenance::with('user')->latest();

        if ($request->filled('status') && array_key_exists($request->status, Maintenance::STATUSES)) {
            $query->where('status', $request->status);
        }

        if ($request->filled('search')) {
            $search = '%' . $request->search . '%';
            $query->where(function ($q) use ($search) {
                $q->where('lokasi_unit', 'like', $search)
                    ->orWhere('petugas', 'like', $search)
                    ->orWhere('kategori_kerusakan', 'like', $search)
                    ->orWhere('deskripsi_keluhan', 'like', $search);
            });
        }

        $maintenances = $query->paginate(10)
            ->withQueryString()
            ->through(fn(Maintenance $m) => $this->transform($m));

        return Inertia::render('maintenances/index', [
            'maintenances' => $maintenances,
            'statuses'     => Maintenance::STATUSES,
            'filters'      => $request->only(['status', 'search']),
            'role'         => $this->currentRole(),
        ]);
    }

    public function create(): Response
    {
        $this->authorizeRole(['admin']);

        return Inertia::render('maintenances/create', [
            'units'      => Unit::orderBy('nama_unit')->pluck('nama_unit'),
            'priorities' => Maintenance::PRIORITIES,
            'statuses'   => Maintenance::STATUSES,
            'role'       => $this->currentRole(),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $this->authorizeRole(['admin']);

        $data = $request->validate($this->createRules());
        unset($data['foto_kerusakan'], $data['foto_selesai'], $data['foto_nota']);
        $data['user_id'] = Auth::id();
        $data['total_biaya'] = $data['total_biaya'] ?? 0;
        $data['status'] = $data['status'] ?? 'Pending';
        $data['status_approval'] = 'Menunggu';

        $maintenance = new Maintenance($data);
        $maintenance->evaluateApprovalRequirement();

        // Admin dapat upload foto kerusakan maupun bukti selesai & nota sejak pembuatan tiket
        $photoMapping = [
            'foto_kerusakan' => 'maintenances/kerusakan',
            'foto_selesai'   => 'maintenances/selesai',
            'foto_nota'      => 'maintenances/nota',
        ];

        foreach ($photoMapping as $field => $dir) {
            if ($request->hasFile($field)) {
                $paths = [];
                foreach ($request->file($field) as $file) {
                    $paths[] = $file->store($dir, 'public');
                }
                $maintenance->attachPhotos($field, $paths);
            }
        }

        $maintenance->save();

        return redirect()
            ->route('maintenances.index')
            ->with('success', 'Tiket maintenance berhasil dibuat.');
    }

    public function show(Maintenance $maintenance): Response
    {
        $maintenance->load('user');

        return Inertia::render('maintenances/show', [
            'maintenance'      => $this->transform($maintenance),
            'approvalStatuses' => Maintenance::APPROVAL_STATUSES,
            'role'             => $this->currentRole(),
        ]);
    }

    public function edit(Maintenance $maintenance): Response
    {
        $this->authorizeRole(['admin', 'spv', 'supervisor', 'owner']);
        $maintenance->load('user');

        return Inertia::render('maintenances/edit', [
            'maintenance'      => $this->transform($maintenance),
            'units'            => Unit::orderBy('nama_unit')->pluck('nama_unit'),
            'priorities'       => Maintenance::PRIORITIES,
            'statuses'         => Maintenance::STATUSES,
            'approvalStatuses' => Maintenance::APPROVAL_STATUSES,
            'role'             => $this->currentRole(),
        ]);
    }

    public function update(Request $request, Maintenance $maintenance): RedirectResponse
    {
        $role = $this->currentRole();
        $this->authorizeRole(['admin', 'spv', 'supervisor', 'owner']);

        $data = $request->validate($this->updateRules());

        // Role Admin: kelola laporan, petugas, status pengerjaan, biaya perbaikan, dan bukti foto
        if ($role === 'admin') {
            $maintenance->fill([
                'lokasi_unit'        => $data['lokasi_unit'] ?? $maintenance->lokasi_unit,
                'petugas'            => $data['petugas'] ?? $maintenance->petugas,
                'tanggal_laporan'    => $data['tanggal_laporan'] ?? $maintenance->tanggal_laporan,
                'kategori_kerusakan' => $data['kategori_kerusakan'] ?? $maintenance->kategori_kerusakan,
                'prioritas'          => $data['prioritas'] ?? $maintenance->prioritas,
                'deskripsi_keluhan'  => $data['deskripsi_keluhan'] ?? $maintenance->deskripsi_keluhan,
                'total_biaya'        => $data['total_biaya'] ?? $maintenance->total_biaya,
                'catatan'            => $data['catatan'] ?? $maintenance->catatan,
            ]);

            if (!empty($data['status'])) {
                $maintenance->updateStatus($data['status']);
            }

            $maintenance->evaluateApprovalRequirement();

            $maintenance->foto_kerusakan = $this->syncPhotoField(
                $request,
                $maintenance->foto_kerusakan ?? [],
                'existing_foto_kerusakan',
                'foto_kerusakan',
                'maintenances/kerusakan'
            );

            $maintenance->foto_selesai = $this->syncPhotoField(
                $request,
                $maintenance->foto_selesai ?? [],
                'existing_foto_selesai',
                'foto_selesai',
                'maintenances/selesai'
            );

            $maintenance->foto_nota = $this->syncPhotoField(
                $request,
                $maintenance->foto_nota ?? [],
                'existing_foto_nota',
                'foto_nota',
                'maintenances/nota'
            );
        }

        // Role Supervisor (SPV): validateMaintenance() & updateTicketStatus()
        if (in_array($role, ['spv', 'supervisor'], true)) {
            if (!empty($data['status'])) {
                $maintenance->updateStatus($data['status']);
            }
            if (!empty($data['status_approval'])) {
                $maintenance->status_approval = $data['status_approval'];
            }
            if (array_key_exists('catatan', $data)) {
                $maintenance->catatan = $data['catatan'];
            }
        }

        // Role Owner: validasi / approval akhir & catatan monitoring
        if ($role === 'owner') {
            if (!empty($data['status_approval'])) {
                $maintenance->status_approval = $data['status_approval'];
            }
            if (array_key_exists('catatan', $data)) {
                $maintenance->catatan = $data['catatan'];
            }
        }

        $maintenance->save();

        return redirect()
            ->route('maintenances.index')
            ->with('success', 'Data maintenance berhasil diperbarui.');
    }

    public function destroy(Maintenance $maintenance): RedirectResponse
    {
        $this->authorizeRole(['admin']);

        foreach (['foto_kerusakan', 'foto_selesai', 'foto_nota'] as $field) {
            foreach ($maintenance->{$field} ?? [] as $path) {
                $raw = is_array($path) ? ($path['path'] ?? null) : $path;
                if (is_string($raw) && $raw !== '') {
                    Storage::disk('public')->delete($raw);
                }
            }
        }

        $maintenance->delete();

        return redirect()
            ->route('maintenances.index')
            ->with('success', 'Data maintenance berhasil dihapus.');
    }

    public function exportPdf(Maintenance $maintenance, MaintenancePdfReport $pdfService): HttpResponse
    {
        return $pdfService->generate($maintenance);
    }

    private function syncPhotoField(
        Request $request,
        array $currentPaths,
        string $existingInputKey,
        string $fileInputKey,
        string $storageDir
    ): array {
        $normalizedCurrent = collect($currentPaths)
            ->map(fn($item) => is_array($item) ? ($item['path'] ?? null) : $item)
            ->filter(fn($p) => is_string($p) && $p !== '')
            ->values()
            ->all();

        $kept = $request->input($existingInputKey, $normalizedCurrent);
        if (!is_array($kept)) {
            $kept = [];
        }

        foreach (array_diff($normalizedCurrent, $kept) as $removed) {
            Storage::disk('public')->delete($removed);
        }

        if ($request->hasFile($fileInputKey)) {
            foreach ($request->file($fileInputKey) as $file) {
                $kept[] = $file->store($storageDir, 'public');
            }
        }

        return array_values($kept);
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

    private function createRules(): array
    {
        return [
            'lokasi_unit'        => ['required', 'string', 'max:255'],
            'petugas'            => ['nullable', 'string', 'max:150'],
            'tanggal_laporan'    => ['required', 'date'],
            'kategori_kerusakan' => ['required', 'string', 'max:150'],
            'prioritas'          => ['required', Rule::in(array_keys(Maintenance::PRIORITIES))],
            'deskripsi_keluhan'  => ['required', 'string'],
            'total_biaya'        => ['nullable', 'numeric', 'min:0'],
            'status'             => ['nullable', Rule::in(array_keys(Maintenance::STATUSES))],
            'catatan'            => ['nullable', 'string'],
            'foto_kerusakan'     => ['nullable', 'array'],
            'foto_kerusakan.*'   => ['image', 'mimes:jpg,jpeg,png,webp'],
            'foto_selesai'       => ['nullable', 'array'],
            'foto_selesai.*'     => ['image', 'mimes:jpg,jpeg,png,webp'],
            'foto_nota'          => ['nullable', 'array'],
            'foto_nota.*'        => ['image', 'mimes:jpg,jpeg,png,webp'],
        ];
    }

    private function updateRules(): array
    {
        return [
            'lokasi_unit'               => ['sometimes', 'required', 'string', 'max:255'],
            'petugas'                   => ['nullable', 'string', 'max:150'],
            'tanggal_laporan'           => ['sometimes', 'required', 'date'],
            'kategori_kerusakan'        => ['sometimes', 'required', 'string', 'max:150'],
            'prioritas'                 => ['sometimes', 'required', Rule::in(array_keys(Maintenance::PRIORITIES))],
            'deskripsi_keluhan'         => ['sometimes', 'required', 'string'],
            'total_biaya'               => ['nullable', 'numeric', 'min:0'],
            'status'                    => ['sometimes', 'required', Rule::in(array_keys(Maintenance::STATUSES))],
            'status_approval'           => ['nullable', Rule::in(array_keys(Maintenance::APPROVAL_STATUSES))],
            'catatan'                   => ['nullable', 'string'],
            'foto_kerusakan'            => ['nullable', 'array'],
            'foto_kerusakan.*'          => ['image', 'mimes:jpg,jpeg,png,webp'],
            'existing_foto_kerusakan'   => ['nullable', 'array'],
            'existing_foto_kerusakan.*' => ['string'],
            'foto_selesai'              => ['nullable', 'array'],
            'foto_selesai.*'            => ['image', 'mimes:jpg,jpeg,png,webp'],
            'existing_foto_selesai'     => ['nullable', 'array'],
            'existing_foto_selesai.*'   => ['string'],
            'foto_nota'                 => ['nullable', 'array'],
            'foto_nota.*'               => ['image', 'mimes:jpg,jpeg,png,webp'],
            'existing_foto_nota'        => ['nullable', 'array'],
            'existing_foto_nota.*'      => ['string'],
        ];
    }

    private function transform(Maintenance $m): array
    {
        $mapPhotos = fn(?array $paths) => collect($paths ?? [])
            ->map(function ($item) {
                $path = is_array($item) ? ($item['path'] ?? null) : $item;

                if (!is_string($path) || $path === '') {
                    return null;
                }

                return [
                    'path' => $path,
                    'url'  => asset('storage/' . $path),
                ];
            })
            ->filter()
            ->values()
            ->all();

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
            'catatan'            => $m->catatan,
            'foto_kerusakan'     => $mapPhotos($m->foto_kerusakan),
            'foto_selesai'       => $mapPhotos($m->foto_selesai),
            'foto_nota'          => $mapPhotos($m->foto_nota),
        ];
    }
}
