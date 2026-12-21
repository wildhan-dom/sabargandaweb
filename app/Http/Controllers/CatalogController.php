<?php

namespace App\Http\Controllers;

use App\Models\Unit;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class CatalogController extends Controller
{
    // UML Guest: + browseCatalog(): List<Unit>
    public function index(Request $request): Response
    {
        $query = Unit::query();

        if ($request->filled('jenis') && array_key_exists($request->jenis, Unit::JENIS_UNITS)) {
            $query->where('jenis_unit', $request->jenis);
        }

        if ($request->filled('search')) {
            $search = '%' . $request->search . '%';
            $query->where(function ($q) use ($search) {
                $q->where('nama_unit', 'like', $search)
                  ->orWhere('alamat', 'like', $search)
                  ->orWhere('tipe_unit', 'like', $search);
            });
        }

        $units = $query->latest()->get()->map(function (Unit $unit) {
            $thumbPath = $unit->getPrimaryThumbnailPath();

            return [
                'id'              => $unit->id,
                'nama_unit'       => $unit->nama_unit,
                'jenis_unit'      => $unit->jenis_unit ?? 'Kost',
                'tipe_unit'       => $unit->tipe_unit,
                'alamat'          => $unit->alamat,
                'harga'           => (float) $unit->harga,
                'ukuran'          => $unit->ukuran,
                'status'          => $unit->status,
                'status_label'    => Unit::STATUSES[$unit->status] ?? $unit->status,
                'status_tersedia' => $unit->isAvailable(),
                'foto_url'        => $thumbPath ? asset('storage/' . $thumbPath) : null,
            ];
        });

        return Inertia::render('catalog/index', [
            'units'      => $units,
            'jenisUnits' => Unit::JENIS_UNITS,
            'filters'    => $request->only(['jenis', 'search']),
        ]);
    }

    // UML Guest: + viewUnitDetail(id: int): Unit & + inquireViaWhatsApp(unit: Unit): void
    public function show(Unit $unit): Response
    {
        $thumbPath = $unit->getPrimaryThumbnailPath();
        $galleryUrls = collect($unit->gambar ?? [])
            ->map(fn (string $path) => asset('storage/' . $path))
            ->values()
            ->all();

        $whatsappNumber = '6281234567890'; // sesuaikan nomor WA PT Sabar Ganda
        $whatsappUrl = 'https://wa.me/' . $whatsappNumber . '?text=' . urlencode($unit->getWhatsAppMessage());

        return Inertia::render('catalog/show', [
            'unit' => [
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
                'foto_url'        => $thumbPath ? asset('storage/' . $thumbPath) : null,
                'gallery_urls'    => $galleryUrls,
            ],
            'whatsappUrl' => $whatsappUrl,
        ]);
    }
}