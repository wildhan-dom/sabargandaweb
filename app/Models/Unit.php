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

    protected $fillable = ['foto', 'nama_unit', 'alamat', 'status'];
}