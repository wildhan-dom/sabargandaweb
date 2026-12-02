<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
{
    Schema::create('products', function (Blueprint $table) {
        $table->id();
        $table->string('nama_unit');
        $table->integer('harga');
        $table->string('jenis_unit');
        $table->string('tipe_unit')->nullable();
        $table->string('ukuran');
        $table->text('alamat');
        $table->text('kelebihan');
        $table->boolean('status_tersedia')->default(true);
        $table->string('thumbnail')->nullable();
        $table->json('gambar')->nullable(); // Untuk menyimpan multi-gambar galeri
        $table->timestamps();
    });
}

    public function down(): void
    {
        Schema::dropIfExists('products');
    }
};
