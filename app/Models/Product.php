<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Product extends Model
{
    use HasFactory;

    protected $fillable = [
        'nama_unit', 'harga', 'jenis_unit', 'tipe_unit', 
        'ukuran', 'alamat', 'kelebihan', 'status_tersedia', 
        'thumbnail', 'gambar'
    ];

    protected $casts = [
        'gambar' => 'array', // Otomatis mengubah JSON database menjadi Array di Laravel
    ];
}
