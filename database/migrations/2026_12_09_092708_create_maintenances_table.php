<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('maintenances', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->string('lokasi_unit');
            $table->date('tanggal_laporan');
            $table->string('kategori_kerusakan');
            $table->string('prioritas')->default('Sedang'); // Rendah, Sedang, Tinggi
            $table->text('deskripsi_keluhan');
            $table->json('foto_kerusakan')->nullable();
            $table->json('foto_selesai')->nullable();
            $table->json('foto_nota')->nullable();
            $table->decimal('total_biaya', 15, 0)->default(0);
            $table->string('status')->default('Pending'); // Pending, Diproses, Selesai, Dibatalkan
            $table->string('status_approval')->default('Tidak Perlu'); // Tidak Perlu, Menunggu Approval, Disetujui, Ditolak
            $table->text('catatan')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('maintenances');
    }
};