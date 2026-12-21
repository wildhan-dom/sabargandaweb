<?php

namespace App\Http\Controllers;

use App\Models\Inventaris;
use App\Models\Maintenance;
use App\Models\Unit;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    private const BULAN_PENDEK = [
        1  => 'Jan',
        2  => 'Feb',
        3  => 'Mar',
        4  => 'Apr',
        5  => 'Mei',
        6  => 'Jun',
        7  => 'Jul',
        8  => 'Agu',
        9  => 'Sep',
        10 => 'Okt',
        11 => 'Nov',
        12 => 'Des',
    ];

    public function index(Request $request): Response
    {
        $user = $request->user();
        $role = strtolower(trim((string) ($user?->role ?? '')));
        $isAdmin = $role === 'admin';
        $isSpv = in_array($role, ['spv', 'supervisor'], true);
        $isOwner = $role === 'owner';

        if (! $isAdmin && ! $isSpv && ! $isOwner) {
            abort(403, 'Anda tidak memiliki akses ke halaman Dashboard.');
        }

        $periode = $request->string('periode')->toString();
        if (! in_array($periode, ['bulan_ini', 'tahun_ini', 'semua'], true)) {
            $periode = 'bulan_ini';
        }

        $now = Carbon::now();

        // 1. KPI Ketersediaan Unit
        $totalUnit = Unit::count();
        $unitTersedia = Unit::query()
            ->where('status', 'tersedia')
            ->where('status_tersedia', true)
            ->count();
        $unitPerawatan = Unit::query()
            ->where('status', 'perawatan')
            ->count();
        $unitTerisi = max(0, $totalUnit - $unitTersedia - $unitPerawatan);
        $unitKost = Unit::query()->where('jenis_unit', 'Kost')->count();
        $unitRuko = Unit::query()->where('jenis_unit', 'Ruko')->count();

        // 2. KPI Maintenance (real-time untuk antrean aktif & approval)
        $pendingCount = Maintenance::query()->where('status', 'Pending')->count();
        $diprosesCount = Maintenance::query()->where('status', 'Diproses')->count();
        $aktifCount = $pendingCount + $diprosesCount;
        $prioritasTinggiCount = Maintenance::query()
            ->whereIn('status', ['Pending', 'Diproses'])
            ->where('prioritas', 'Tinggi')
            ->count();
        $menungguApprovalCount = Maintenance::query()
            ->where('status_approval', 'Menunggu Approval')
            ->where('status', '!=', 'Dibatalkan')
            ->count();

        // Filter biaya valid (tidak dibatalkan & bukan ditolak / menunggu approval)
        $biayaQuery = Maintenance::query()
            ->where('status', '!=', 'Dibatalkan')
            ->where(function ($q) {
                $q->whereIn('status_approval', ['Tidak Perlu', 'Disetujui'])
                    ->orWhereNull('status_approval');
            });

        $biayaPeriodeQuery = clone $biayaQuery;
        if ($periode === 'bulan_ini') {
            $biayaPeriodeQuery->whereBetween('tanggal_laporan', [
                $now->copy()->startOfMonth()->toDateString(),
                $now->copy()->endOfMonth()->toDateString(),
            ]);
            $periodeLabel = 'Bulan Ini';
        } elseif ($periode === 'tahun_ini') {
            $biayaPeriodeQuery->whereBetween('tanggal_laporan', [
                $now->copy()->startOfYear()->toDateString(),
                $now->copy()->endOfYear()->toDateString(),
            ]);
            $periodeLabel = 'Tahun ' . $now->year;
        } else {
            $periodeLabel = 'Semua Waktu';
        }

        $totalBiayaPeriode = (float) $biayaPeriodeQuery->sum('total_biaya');

        // 3. Tren Biaya Maintenance (driver-agnostic via PHP grouping)
        if ($periode === 'tahun_ini') {
            $trendStart = $now->copy()->startOfYear();
            $trendMonths = 12;
            $trendSubtitle = 'Januari – Desember ' . $now->year;
        } elseif ($periode === 'semua') {
            $trendStart = $now->copy()->startOfMonth()->subMonths(11);
            $trendMonths = 12;
            $trendSubtitle = '12 Bulan Terakhir';
        } else {
            $trendStart = $now->copy()->startOfMonth()->subMonths(5);
            $trendMonths = 6;
            $trendSubtitle = '6 Bulan Terakhir';
        }

        $trendEnd = $trendStart->copy()->addMonths($trendMonths - 1)->endOfMonth();

        $trendRows = (clone $biayaQuery)
            ->whereBetween('tanggal_laporan', [
                $trendStart->toDateString(),
                $trendEnd->toDateString(),
            ])
            ->get(['tanggal_laporan', 'total_biaya']);

        $groupedTrend = [];
        foreach ($trendRows as $row) {
            if (! $row->tanggal_laporan) {
                continue;
            }
            $key = Carbon::parse($row->tanggal_laporan)->format('Y-m');
            if (! isset($groupedTrend[$key])) {
                $groupedTrend[$key] = ['total' => 0.0, 'jumlah_tiket' => 0];
            }
            $groupedTrend[$key]['total'] += (float) $row->total_biaya;
            $groupedTrend[$key]['jumlah_tiket'] += 1;
        }

        $trenBiaya = [];
        $totalBiayaTren = 0.0;
        for ($i = 0; $i < $trendMonths; $i++) {
            $monthDate = $trendStart->copy()->addMonths($i);
            $key = $monthDate->format('Y-m');
            $monthShort = self::BULAN_PENDEK[$monthDate->month] ?? $monthDate->format('M');
            $nilai = (float) ($groupedTrend[$key]['total'] ?? 0);
            $totalBiayaTren += $nilai;

            $trenBiaya[] = [
                'key'          => $key,
                'label'        => $monthShort,
                'full_label'   => $monthShort . ' ' . $monthDate->year,
                'total'        => $nilai,
                'jumlah_tiket' => (int) ($groupedTrend[$key]['jumlah_tiket'] ?? 0),
            ];
        }

        // 4. KPI & Donut Kondisi Inventaris (harga_beli * jumlah)
        $nilaiAsetInventaris = (float) Inventaris::query()
            ->selectRaw('COALESCE(SUM(COALESCE(jumlah, 0) * COALESCE(harga_beli, 0)), 0) as total')
            ->value('total');

        $kondisiRaw = Inventaris::query()
            ->selectRaw('kondisi, COALESCE(SUM(COALESCE(jumlah, 0)), 0) as total')
            ->groupBy('kondisi')
            ->pluck('total', 'kondisi')
            ->all();

        $kondisiInventaris = [
            'baik'         => (int) ($kondisiRaw['Baik'] ?? 0),
            'rusak_ringan' => (int) ($kondisiRaw['Rusak Ringan'] ?? 0),
            'rusak_berat'  => (int) ($kondisiRaw['Rusak Berat'] ?? 0),
            'hilang'       => (int) ($kondisiRaw['Hilang'] ?? 0),
        ];

        $totalItemInventaris = array_sum($kondisiInventaris);
        $inventarisPerluCek = $kondisiInventaris['rusak_ringan']
            + $kondisiInventaris['rusak_berat']
            + $kondisiInventaris['hilang'];

        // 5. Tabel Mini: Antrean Approval & Prioritas Tinggi (maks 5 baris)
        $antreanMaintenance = Maintenance::query()
            ->where('status', '!=', 'Dibatalkan')
            ->where(function ($q) {
                $q->where('status_approval', 'Menunggu Approval')
                    ->orWhere(function ($sub) {
                        $sub->where('prioritas', 'Tinggi')
                            ->whereIn('status', ['Pending', 'Diproses']);
                    });
            })
            ->orderByRaw("CASE WHEN status_approval = 'Menunggu Approval' THEN 0 ELSE 1 END")
            ->orderByDesc('tanggal_laporan')
            ->orderByDesc('id')
            ->limit(5)
            ->get()
            ->map(fn(Maintenance $m) => [
                'id'                 => $m->id,
                'lokasi_unit'        => $m->lokasi_unit,
                'kategori_kerusakan' => $m->kategori_kerusakan,
                'total_biaya'        => (float) $m->total_biaya,
                'prioritas'          => $m->prioritas,
                'status'             => $m->status,
                'status_approval'    => $m->status_approval,
                'tanggal_formatted'  => $m->tanggal_laporan
                    ? Carbon::parse($m->tanggal_laporan)->format('d/m/Y')
                    : '-',
            ])
            ->values()
            ->all();

        // 6. Tabel Mini: Inventaris Perlu Perhatian (maks 5 baris)
        $inventarisBermasalah = Inventaris::query()
            ->with('unit:id,nama_unit')
            ->whereIn('kondisi', ['Rusak Berat', 'Hilang', 'Rusak Ringan'])
            ->orderByRaw("CASE kondisi WHEN 'Rusak Berat' THEN 0 WHEN 'Hilang' THEN 1 WHEN 'Rusak Ringan' THEN 2 ELSE 3 END")
            ->latest('updated_at')
            ->limit(5)
            ->get()
            ->map(fn(Inventaris $item) => [
                'id'                => $item->id,
                'kode_barang'       => $item->kode_barang,
                'nama_barang'       => $item->nama_barang,
                'jumlah'            => (int) $item->jumlah,
                'lokasi_penempatan' => $item->lokasi_penempatan ?: ($item->unit?->nama_unit ?? 'Gudang / Area Umum'),
                'kondisi'           => $item->kondisi,
            ])
            ->values()
            ->all();

        // 7. Ringkasan User (khusus Admin)
        $userStats = null;
        if ($isAdmin) {
            $counts = User::query()
                ->get(['role'])
                ->countBy(fn(User $u) => strtolower(trim((string) $u->role)));

            $adminCount = (int) ($counts['admin'] ?? 0);
            $spvCount = (int) (($counts['spv'] ?? 0) + ($counts['supervisor'] ?? 0));
            $ownerCount = (int) ($counts['owner'] ?? 0);

            $userStats = [
                'total' => $adminCount + $spvCount + $ownerCount,
                'admin' => $adminCount,
                'spv'   => $spvCount,
                'owner' => $ownerCount,
            ];
        }

        return Inertia::render('dashboard', [
            'role' => $isSpv ? 'spv' : ($isOwner ? 'owner' : $role),
            'userName' => $user?->name ?? 'User',
            'filters' => [
                'periode'       => $periode,
                'periode_label' => $periodeLabel,
            ],
            'kpi' => [
                'unit' => [
                    'total'     => $totalUnit,
                    'tersedia'  => $unitTersedia,
                    'terisi'    => $unitTerisi,
                    'perawatan' => $unitPerawatan,
                    'kost'      => $unitKost,
                    'ruko'      => $unitRuko,
                ],
                'maintenance' => [
                    'aktif'             => $aktifCount,
                    'pending'           => $pendingCount,
                    'diproses'          => $diprosesCount,
                    'prioritas_tinggi'  => $prioritasTinggiCount,
                    'menunggu_approval' => $menungguApprovalCount,
                    'biaya_periode'     => $totalBiayaPeriode,
                ],
                'inventaris' => [
                    'total_nilai' => $nilaiAsetInventaris,
                    'total_item'  => $totalItemInventaris,
                    'perlu_cek'   => $inventarisPerluCek,
                ],
            ],
            'userStats' => $userStats,
            'trenBiaya' => [
                'subtitle' => $trendSubtitle,
                'total'    => $totalBiayaTren,
                'items'    => $trenBiaya,
            ],
            'kondisiInventaris'    => $kondisiInventaris,
            'antreanMaintenance'   => $antreanMaintenance,
            'inventarisBermasalah' => $inventarisBermasalah,
        ]);
    }
}
