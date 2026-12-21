<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Unit extends Model
{
    public const STATUSES = [
        'tersedia'  => 'Tersedia',
        'terisi'    => 'Terisi',
        'perawatan' => 'Perawatan',
    ];

    public const JENIS_UNITS = [
        'Kost' => 'Kost',
        'Ruko' => 'Ruko',
    ];

    protected $fillable = [
        'foto',
        'thumbnail',
        'gambar',
        'nama_unit',
        'jenis_unit',
        'tipe_unit',
        'alamat',
        'harga',
        'ukuran',
        'kelebihan',
        'status',
        'status_tersedia',
    ];

    protected $casts = [
        'gambar'          => 'array',
        'harga'           => 'decimal:0',
        'status_tersedia' => 'boolean',
    ];

    // UML Operation: + isAvailable(): boolean
    public function isAvailable(): bool
    {
        return $this->status === 'tersedia' && (bool) $this->status_tersedia;
    }

    // UML Operation: + getWhatsAppMessage(): string
    public function getWhatsAppMessage(): string
    {
        $hargaFormatted = 'Rp ' . number_format((float) $this->harga, 0, ',', '.');
        $tipe = $this->tipe_unit ? " ({$this->tipe_unit})" : '';

        return "Halo PT Sabar Ganda, saya tertarik dengan unit *{$this->nama_unit}* - {$this->jenis_unit}{$tipe} di {$this->alamat} dengan harga sewa {$hargaFormatted}. Apakah unit ini masih tersedia?";
    }

    // Helper fallback untuk thumbnail agar data lama yang hanya punya 'foto' tetap tampil
    public function getPrimaryThumbnailPath(): ?string
    {
        return $this->thumbnail ?: $this->foto;
    }
}