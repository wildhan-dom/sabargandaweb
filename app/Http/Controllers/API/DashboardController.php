<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Models\Inventaris;
use App\Models\Maintenance;
use App\Models\Unit;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;

class DashboardController extends Controller
{
    public function index(): JsonResponse
    {
        $now = Carbon::now();

        // Statistik Unit
        $totalUnit = Unit::count();
        $unitTersedia = Unit::where('status', 'tersedia')->count();
        $unitTerisi = Unit::where('status', 'terisi')->count();
        $unitPerawatan = Unit::where('status', 'perawatan')->count();

        // Statistik Maintenance
        $totalMaintenance = Maintenance::count();
        $maintenancePending = Maintenance::where('status', 'Pending')->count();
        $maintenanceDiproses = Maintenance::where('status', 'Diproses')->count();
        $maintenanceSelesai = Maintenance::where('status', 'Selesai')->count();
        $menungguApproval = Maintenance::where('status_approval', 'Menunggu Approval')->count();

        $biayaBulanIni = (float) Maintenance::whereYear('tanggal_laporan', $now->year)
            ->whereMonth('tanggal_laporan', $now->month)
            ->sum('total_biaya');

        // Tren Biaya 6 Bulan Terakhir (aman di MySQL & SQLite)
        $startMonth = Carbon::now()->startOfMonth()->subMonths(5);
        $endMonth = Carbon::now()->endOfMonth();

        $trendRows = Maintenance::whereBetween('tanggal_laporan', [
            $startMonth->toDateString(),
            $endMonth->toDateString(),
        ])->get(['tanggal_laporan', 'total_biaya']);

        $bulanLabels = [
            1 => 'Jan', 2 => 'Feb', 3 => 'Mar', 4 => 'Apr',
            5 => 'Mei', 6 => 'Jun', 7 => 'Jul', 8 => 'Agu',
            9 => 'Sep', 10 => 'Okt', 11 => 'Nov', 12 => 'Des',
        ];

        $groupedTrend = $trendRows->groupBy(
            fn (Maintenance $m) => $m->tanggal_laporan?->format('Y-m')
        );

        $costTrend = [];
        for ($i = 5; $i >= 0; $i--) {
            $dt = Carbon::now()->startOfMonth()->subMonths($i);
            $key = $dt->format('Y-m');
            $rows = $groupedTrend->get($key, collect());

            $costTrend[] = [
                'key'         => $key,
                'label'       => $bulanLabels[$dt->month] . ' ' . $dt->format('y'),
                'total_biaya' => (float) $rows->sum(fn (Maintenance $m) => (float) $m->total_biaya),
                'jumlah'      => $rows->count(),
            ];
        }

        // Rekap Kondisi Inventaris
        $inventarisCounts = Inventaris::selectRaw('kondisi, COUNT(*) as total_item, COALESCE(SUM(jumlah), 0) as total_qty')
            ->groupBy('kondisi')
            ->get()
            ->keyBy('kondisi');

        $inventarisKondisi = collect(array_keys(Inventaris::KONDISI))
            ->map(function (string $kondisi) use ($inventarisCounts) {
                $row = $inventarisCounts->get($kondisi);

                return [
                    'kondisi'    => $kondisi,
                    'total_item' => (int) ($row?->total_item ?? 0),
                    'total_qty'  => (int) ($row?->total_qty ?? 0),
                ];
            })
            ->values()
            ->all();

        $totalInventarisItem = Inventaris::count();
        $totalInventarisQty = (int) Inventaris::sum('jumlah');

        // Antrean Menunggu Approval & Maintenance Terbaru
        $approvalQueue = Maintenance::with('user:id,name,email,role')
            ->where('status_approval', 'Menunggu Approval')
            ->latest('tanggal_laporan')
            ->latest('id')
            ->take(5)
            ->get()
            ->map(fn (Maintenance $m) => MaintenanceControllerApi::formatItem($m))
            ->values()
            ->all();

        $recentMaintenances = Maintenance::with('user:id,name,email,role')
            ->latest('tanggal_laporan')
            ->latest('id')
            ->take(5)
            ->get()
            ->map(fn (Maintenance $m) => MaintenanceControllerApi::formatItem($m))
            ->values()
            ->all();

        return response()->json([
            'status'  => 'success',
            'message' => 'Data dashboard berhasil diambil',
            'data'    => [
                'summary' => [
                    'total_unit'            => $totalUnit,
                    'unit_tersedia'         => $unitTersedia,
                    'unit_terisi'           => $unitTerisi,
                    'unit_perawatan'        => $unitPerawatan,
                    'total_maintenance'     => $totalMaintenance,
                    'maintenance_pending'   => $maintenancePending,
                    'maintenance_diproses'  => $maintenanceDiproses,
                    'maintenance_selesai'   => $maintenanceSelesai,
                    'menunggu_approval'     => $menungguApproval,
                    'biaya_bulan_ini'       => $biayaBulanIni,
                    'total_inventaris_item' => $totalInventarisItem,
                    'total_inventaris_qty'  => $totalInventarisQty,
                ],
                'cost_trend'          => $costTrend,
                'inventaris_kondisi'  => $inventarisKondisi,
                'approval_queue'      => $approvalQueue,
                'recent_maintenances' => $recentMaintenances,
            ],
        ]);
    }
}