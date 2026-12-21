<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('units', function (Blueprint $table) {
            if (!Schema::hasColumn('units', 'jenis_unit')) {
                $table->string('jenis_unit')->default('Kost')->after('nama_unit'); // Kost | Ruko
            }
            if (!Schema::hasColumn('units', 'tipe_unit')) {
                $table->string('tipe_unit')->nullable()->after('jenis_unit');
            }
            if (!Schema::hasColumn('units', 'harga')) {
                $table->decimal('harga', 15, 0)->default(0)->after('alamat');
            }
            if (!Schema::hasColumn('units', 'ukuran')) {
                $table->string('ukuran')->nullable()->after('harga');
            }
            if (!Schema::hasColumn('units', 'kelebihan')) {
                $table->text('kelebihan')->nullable()->after('ukuran');
            }
            if (!Schema::hasColumn('units', 'thumbnail')) {
                $table->string('thumbnail')->nullable()->after('foto');
            }
            if (!Schema::hasColumn('units', 'gambar')) {
                $table->json('gambar')->nullable()->after('thumbnail');
            }
            if (!Schema::hasColumn('units', 'status_tersedia')) {
                $table->boolean('status_tersedia')->default(true)->after('status');
            }
        });
    }

    public function down(): void
    {
        Schema::table('units', function (Blueprint $table) {
            $table->dropColumn([
                'jenis_unit',
                'tipe_unit',
                'harga',
                'ukuran',
                'kelebihan',
                'thumbnail',
                'gambar',
                'status_tersedia',
            ]);
        });
    }
};