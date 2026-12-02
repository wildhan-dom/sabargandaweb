<?php

namespace App\Http\Controllers\API; //[cite: 1]

use App\Http\Controllers\Controller; //[cite: 1]
use App\Models\User; //[cite: 1]
use Illuminate\Http\JsonResponse; //[cite: 1]
use Illuminate\Http\Request; //[cite: 1]

class DashboardController extends Controller
{
    public function index(): JsonResponse //[cite: 1]
    {
        // Total user tetap mengambil dari database
        $totalUser = User::count(); //[cite: 1]
        
        // Mempertahankan data dummy
        $totalRuangan = 45; //[cite: 1]
        $totalBooking = 128; //[cite: 1]
        $ruanganTersedia = 12; //[cite: 1]

        return response()->json([
            'status' => 'success', //[cite: 1]
            'message' => 'Data dashboard berhasil diambil', //[cite: 1]
            'data' => [
                'total_user'       => $totalUser, //[cite: 1]
                'total_ruangan'    => $totalRuangan, //[cite: 1]
                'total_booking'    => $totalBooking, //[cite: 1]
                'ruangan_tersedia' => $ruanganTersedia //[cite: 1]
            ]
        ], 200); //[cite: 1]
    }
}