<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        DB::table('maintenances')
            ->whereRaw('LOWER(TRIM(status_approval)) IN (?, ?)', ['tidak perlu', 'menunggu approval'])
            ->update(['status_approval' => 'Menunggu']);

        DB::statement("ALTER TABLE maintenances MODIFY status_approval VARCHAR(255) NOT NULL DEFAULT 'Menunggu'");
    }

    public function down(): void
    {
        DB::statement("ALTER TABLE maintenances MODIFY status_approval VARCHAR(255) NOT NULL DEFAULT 'Tidak Perlu'");
    }
};