<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Inventaris extends Model
{
    protected $table = 'inventaris';

    public const KONDISI = [
        'Baik'         => 'Baik',
        'Rusak Ringan' => 'Rusak Ringan',
        'Rusak Berat'  => 'Rusak Berat',
        'Hilang'       => 'Hilang',
    ];

    protected $fillable = [
        'unit_id',
        'kode_barang',
        'nama_barang',
        'kategori',
        'jumlah',
        'kondisi',
        'lokasi_penempatan',
        'tanggal_perolehan',
        'harga_beli',
        'foto_barang',
        'keterangan',
    ];

    protected $casts = [
        'unit_id'           => 'integer',
        'jumlah'            => 'integer',
        'tanggal_perolehan' => 'date:Y-m-d',
        'harga_beli'        => 'decimal:2',
    ];

    public function unit(): BelongsTo
    {
        return $this->belongsTo(Unit::class);
    }

    public function isLayakPakai(): bool
    {
        return in_array($this->kondisi, ['Baik', 'Rusak Ringan'], true);
    }
}