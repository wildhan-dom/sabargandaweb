<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Maintenance extends Model
{
    public const PRIORITIES = [
        'Rendah' => 'Rendah',
        'Sedang' => 'Sedang',
        'Tinggi' => 'Tinggi',
    ];

    public const STATUSES = [
        'Pending'    => 'Pending',
        'Diproses'   => 'Diproses',
        'Selesai'    => 'Selesai',
        'Dibatalkan' => 'Dibatalkan',
    ];

    public const APPROVAL_STATUSES = [
        'Menunggu'  => 'Menunggu',
        'Disetujui' => 'Disetujui',
        'Ditolak'   => 'Ditolak',
    ];

    protected $fillable = [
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
    ];

    protected $casts = [
        'tanggal_laporan' => 'date:Y-m-d',
        'foto_kerusakan'  => 'array',
        'foto_selesai'    => 'array',
        'foto_nota'       => 'array',
        'total_biaya'     => 'decimal:0',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function evaluateApprovalRequirement(): void
    {
        if (! in_array($this->status_approval, ['Menunggu', 'Disetujui', 'Ditolak'], true)) {
            $this->status_approval = 'Menunggu';
        }
    }

    public function updateStatus(string $status): void
    {
        if (array_key_exists($status, self::STATUSES)) {
            $this->status = $status;
        }
    }

    public function attachPhotos(string $type, array $files): void
    {
        $allowed = ['foto_kerusakan', 'foto_selesai', 'foto_nota'];
        if (! in_array($type, $allowed, true)) {
            return;
        }

        $existing = $this->{$type} ?? [];
        $this->{$type} = array_values(array_merge($existing, $files));
    }
}