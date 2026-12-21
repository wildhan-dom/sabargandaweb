<?php

namespace Tests\Feature;

use App\Models\Inventaris;
use App\Models\Maintenance;
use App\Models\Product;
use App\Models\Unit;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class SabarGandaFinalTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->withoutVite();
    }

    private function assertFileExistsOnPublic(?string $path): void
    {
        $this->assertNotEmpty($path, 'Path file kosong atau gagal tersimpan.');
        $this->assertTrue(Storage::disk('public')->exists($path), "File tidak ditemukan: {$path}");
    }

    private function assertFileMissingOnPublic(?string $path): void
    {
        $this->assertNotEmpty($path, 'Path file kosong.');
        $this->assertFalse(Storage::disk('public')->exists($path), "File seharusnya sudah terhapus: {$path}");
    }

    private function makeUser(string $role, array $overrides = []): User
    {
        return User::factory()->create(array_merge([
            'role'     => $role,
            'email'    => "{$role}-" . uniqid() . '@sabarganda.test',
            'password' => Hash::make('Rahasia123!'),
        ], $overrides));
    }

    private function makeUnit(array $overrides = []): Unit
    {
        return Unit::create(array_merge([
            'nama_unit'       => 'Kost Melati A1',
            'jenis_unit'      => 'Kost',
            'tipe_unit'       => 'VIP',
            'alamat'          => 'Jl. Merdeka No. 10',
            'harga'           => 1500000,
            'ukuran'          => '3x4 m',
            'kelebihan'       => 'AC, WiFi, Kamar mandi dalam',
            'status'          => 'tersedia',
            'status_tersedia' => true,
        ], $overrides));
    }

    public function test_catalog_controller_lengkap(): void
    {
        $kost = $this->makeUnit([
            'nama_unit'  => 'Kost Melati',
            'jenis_unit' => 'Kost',
            'tipe_unit'  => 'VIP',
            'alamat'     => 'Jl. Braga No. 1',
            'gambar'     => ['units/gallery/contoh.jpg'],
        ]);

        $this->makeUnit([
            'nama_unit'  => 'Ruko Utama',
            'jenis_unit' => 'Ruko',
            'tipe_unit'  => '2 Lantai',
            'alamat'     => 'Jl. Asia Afrika No. 2',
        ]);

        $this->get('/')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('catalog/index')
                ->has('units', 2)
            );

        $this->get('/katalog?jenis=Kost')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('catalog/index')
                ->has('units', 1)
                ->where('units.0.nama_unit', 'Kost Melati')
            );

        $this->get('/katalog?search=Asia+Afrika')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('catalog/index')
                ->has('units', 1)
                ->where('units.0.nama_unit', 'Ruko Utama')
            );

        $this->get('/katalog?jenis=Gudang')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('catalog/index')
                ->has('units', 2)
            );

        $this->get("/katalog/{$kost->id}")
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('catalog/show')
                ->where('unit.id', $kost->id)
                ->has('unit.gallery_urls', 1)
                ->where('whatsappUrl', fn ($url) => str_contains((string) $url, 'wa.me/'))
            );
    }

    public function test_dashboard_controller_semua_periode_dan_role(): void
    {
        $admin = $this->makeUser('admin');
        $supervisor = $this->makeUser('supervisor');
        $owner = $this->makeUser('owner');
        $customer = $this->makeUser('customer');

        $this->makeUnit(['nama_unit' => 'Kost A1', 'jenis_unit' => 'Kost', 'status' => 'tersedia', 'status_tersedia' => true]);
        $this->makeUnit(['nama_unit' => 'Ruko B1', 'jenis_unit' => 'Ruko', 'status' => 'terisi', 'status_tersedia' => false]);
        $this->makeUnit(['nama_unit' => 'Kost A2', 'jenis_unit' => 'Kost', 'status' => 'perawatan', 'status_tersedia' => false]);

        // 1. Biaya valid bulan ini
        Maintenance::create([
            'user_id'            => $admin->id,
            'lokasi_unit'        => 'Kost A1',
            'tanggal_laporan'    => now()->toDateString(),
            'kategori_kerusakan' => 'Kran',
            'prioritas'          => 'Sedang',
            'deskripsi_keluhan'  => 'Bocor halus',
            'total_biaya'        => 500000,
            'status'             => 'Selesai',
            'status_approval'    => 'Tidak Perlu',
        ]);

        // 2. Menunggu Approval + Prioritas Tinggi
        Maintenance::create([
            'user_id'            => $admin->id,
            'lokasi_unit'        => 'Ruko B1',
            'tanggal_laporan'    => now()->toDateString(),
            'kategori_kerusakan' => 'Atap',
            'prioritas'          => 'Tinggi',
            'deskripsi_keluhan'  => 'Bocor parah',
            'total_biaya'        => 1500000,
            'status'             => 'Pending',
            'status_approval'    => 'Menunggu Approval',
        ]);

        // 3. Ditolak (masih Diproses)
        Maintenance::create([
            'user_id'            => $admin->id,
            'lokasi_unit'        => 'Kost A2',
            'tanggal_laporan'    => now()->toDateString(),
            'kategori_kerusakan' => 'Cat',
            'prioritas'          => 'Sedang',
            'deskripsi_keluhan'  => 'Cat ulang',
            'total_biaya'        => 2000000,
            'status'             => 'Diproses',
            'status_approval'    => 'Ditolak',
        ]);

        // 4. Dibatalkan
        Maintenance::create([
            'user_id'            => $admin->id,
            'lokasi_unit'        => 'Kost A1',
            'tanggal_laporan'    => now()->toDateString(),
            'kategori_kerusakan' => 'Pagar',
            'prioritas'          => 'Tinggi',
            'deskripsi_keluhan'  => 'Batal dikerjakan',
            'total_biaya'        => 900000,
            'status'             => 'Dibatalkan',
            'status_approval'    => 'Menunggu Approval',
        ]);

        // 5. Tahun lalu disetujui (hanya masuk periode=semua)
        Maintenance::create([
            'user_id'            => $admin->id,
            'lokasi_unit'        => 'Ruko B1',
            'tanggal_laporan'    => now()->subYear()->toDateString(),
            'kategori_kerusakan' => 'Listrik',
            'prioritas'          => 'Sedang',
            'deskripsi_keluhan'  => 'Ganti panel',
            'total_biaya'        => 700000,
            'status'             => 'Selesai',
            'status_approval'    => 'Disetujui',
        ]);

        Inventaris::create([
            'kode_barang'       => 'INV-001',
            'nama_barang'       => 'Lemari',
            'kategori'          => 'Furnitur',
            'jumlah'            => 2,
            'kondisi'           => 'Baik',
            'lokasi_penempatan' => 'Kost A1',
            'tanggal_perolehan' => now()->toDateString(),
            'harga_beli'        => 1000000,
        ]);
        Inventaris::create([
            'kode_barang'       => 'INV-002',
            'nama_barang'       => 'AC Split',
            'kategori'          => 'Elektronik',
            'jumlah'            => 3,
            'kondisi'           => 'Rusak Berat',
            'lokasi_penempatan' => 'Ruko B1',
            'tanggal_perolehan' => now()->toDateString(),
            'harga_beli'        => 500000,
        ]);
        Inventaris::create([
            'kode_barang'       => 'INV-003',
            'nama_barang'       => 'Meja',
            'kategori'          => 'Furnitur',
            'jumlah'            => 1,
            'kondisi'           => 'Rusak Ringan',
            'lokasi_penempatan' => 'Kost A2',
            'tanggal_perolehan' => now()->toDateString(),
            'harga_beli'        => 300000,
        ]);
        Inventaris::create([
            'kode_barang'       => 'INV-004',
            'nama_barang'       => 'Kunci Cadangan',
            'kategori'          => 'Perlengkapan',
            'jumlah'            => 1,
            'kondisi'           => 'Hilang',
            'lokasi_penempatan' => 'Gudang',
            'tanggal_perolehan' => now()->toDateString(),
            'harga_beli'        => 200000,
        ]);

        $this->actingAs($admin)
            ->get('/dashboard')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('dashboard')
                ->where('role', 'admin')
                ->where('filters.periode', 'bulan_ini')
                ->where('kpi.unit.total', 3)
                ->where('kpi.unit.tersedia', 1)
                ->where('kpi.unit.terisi', 1)
                ->where('kpi.unit.perawatan', 1)
                ->where('kpi.unit.kost', 2)
                ->where('kpi.unit.ruko', 1)
                ->where('kpi.maintenance.aktif', 2)
                ->where('kpi.maintenance.pending', 1)
                ->where('kpi.maintenance.diproses', 1)
                ->where('kpi.maintenance.prioritas_tinggi', 1)
                ->where('kpi.maintenance.menunggu_approval', 1)
                ->where('kpi.maintenance.biaya_periode', fn ($v) => (float) $v === 500000.0)
                ->where('kpi.inventaris.total_nilai', fn ($v) => (float) $v === 4000000.0)
                ->where('kpi.inventaris.total_item', 7)
                ->where('kpi.inventaris.perlu_cek', 5)
                ->where('userStats.total', 3)
                ->where('userStats.spv', 1)
                ->has('trenBiaya.items', 6)
                ->has('antreanMaintenance', 1)
                ->has('inventarisBermasalah', 3)
                ->where('inventarisBermasalah.0.kondisi', 'Rusak Berat')
                ->where('inventarisBermasalah.1.kondisi', 'Hilang')
                ->where('inventarisBermasalah.2.kondisi', 'Rusak Ringan')
            );

        $this->actingAs($admin)
            ->get('/dashboard?periode=tahun_ini')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('filters.periode', 'tahun_ini')
                ->where('filters.periode_label', 'Tahun ' . now()->year)
                ->where('kpi.maintenance.biaya_periode', fn ($v) => (float) $v === 500000.0)
                ->has('trenBiaya.items', 12)
            );

        $this->actingAs($admin)
            ->get('/dashboard?periode=semua')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('filters.periode', 'semua')
                ->where('filters.periode_label', 'Semua Waktu')
                ->where('kpi.maintenance.biaya_periode', fn ($v) => (float) $v === 1200000.0)
                ->has('trenBiaya.items', 12)
            );

        $this->actingAs($admin)
            ->get('/dashboard?periode=acak')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('filters.periode', 'bulan_ini')
                ->where('filters.periode_label', 'Bulan Ini')
            );

        $this->actingAs($supervisor)->get('/dashboard')->assertOk()
            ->assertInertia(fn (Assert $page) => $page->where('role', 'spv')->where('userStats', null));
        $this->actingAs($owner)->get('/dashboard')->assertOk()
            ->assertInertia(fn (Assert $page) => $page->where('role', 'owner')->where('userStats', null));

        $this->actingAs($customer)->get('/dashboard')->assertForbidden();
    }

    public function test_user_controller_lengkap(): void
    {
        $admin = $this->makeUser('admin');
        $supervisor = $this->makeUser('supervisor');
        $owner = $this->makeUser('owner');
        $customer = $this->makeUser('customer');
        $regularUser = $this->makeUser('user');
        $target = $this->makeUser('owner', ['name' => 'TargetCari', 'email' => 'target@sabarganda.test']);

        $this->get('/users')->assertRedirect('/login');
        $this->actingAs($customer)->get('/users')->assertRedirect(route('dashboard'));
        $this->actingAs($regularUser)->get('/users')->assertRedirect(route('dashboard'));
        $this->actingAs($customer)->get('/users/create')->assertForbidden();
        $this->actingAs($customer)->get("/users/{$target->id}/edit")->assertForbidden();
        $this->actingAs($customer)->put("/users/{$target->id}", ['name' => 'X', 'email' => 'x@test.com', 'role' => 'owner'])->assertForbidden();
        $this->actingAs($customer)->delete("/users/{$target->id}")->assertForbidden();

        $this->actingAs($supervisor)
            ->get('/users?search=TargetCari')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('users/index')
                ->has('users.data', 1)
                ->where('users.data.0.email', 'target@sabarganda.test')
            );

        $this->actingAs($supervisor)->get('/users/create')->assertForbidden();
        $this->actingAs($owner)->post('/users', [
            'name'     => 'Ilegal',
            'email'    => 'ilegal@sabarganda.test',
            'password' => 'password123',
            'role'     => 'owner',
        ])->assertForbidden();

        $this->actingAs($admin)->get('/users/create')->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('users/Create'));

        $this->actingAs($admin)->post('/users', [
            'name'     => 'Gagal Validasi',
            'email'    => 'target@sabarganda.test',
            'password' => '123',
            'role'     => 'role_ngawur',
        ])->assertSessionHasErrors(['email', 'password', 'role']);

        $this->actingAs($admin)->post('/users', [
            'name'     => 'Staf Baru',
            'email'    => 'stafbaru@sabarganda.test',
            'password' => 'Password123!',
            'role'     => 'supervisor',
        ])->assertRedirect(route('users.index'));

        $this->assertDatabaseHas('users', ['email' => 'stafbaru@sabarganda.test', 'role' => 'supervisor']);

        $this->actingAs($supervisor)->get("/users/{$target->id}/edit")->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('users/Edit'));

        $this->actingAs($owner)->put("/users/{$target->id}", [
            'name'     => 'Target Diubah',
            'email'    => 'target@sabarganda.test',
            'password' => '',
            'role'     => 'supervisor',
        ])->assertRedirect(route('users.index'));

        $target->refresh();
        $this->assertSame('Target Diubah', $target->name);
        $this->assertSame('supervisor', $target->role);
        $this->assertTrue(Hash::check('Rahasia123!', $target->password));

        $this->actingAs($admin)->put("/users/{$target->id}", [
            'name'     => 'Target Pass Baru',
            'email'    => 'target2@sabarganda.test',
            'password' => 'Baru12345!',
            'role'     => 'owner',
        ])->assertRedirect(route('users.index'));

        $this->assertTrue(Hash::check('Baru12345!', $target->fresh()->password));

        $this->actingAs($admin)->delete("/users/{$admin->id}")->assertSessionHas('error');
        $this->assertDatabaseHas('users', ['id' => $admin->id]);

        $this->actingAs($supervisor)->delete("/users/{$target->id}")->assertRedirect(route('users.index'));
        $this->assertDatabaseMissing('users', ['id' => $target->id]);
    }

    public function test_unit_controller_lengkap(): void
    {
        Storage::fake('public');

        $admin = $this->makeUser('admin');
        $supervisor = $this->makeUser('supervisor');
        $owner = $this->makeUser('owner');

        $this->actingAs($owner)->get('/units/create')->assertForbidden();
        $this->actingAs($supervisor)->get('/units/create')->assertForbidden();

        $this->actingAs($admin)->get('/units/create')->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('units/create'));

        $this->actingAs($admin)->post('/units', [
            'nama_unit'  => 'Unit Invalid',
            'jenis_unit' => 'Kost',
            'alamat'     => 'Jl. Uji',
            'harga'      => -5000,
            'ukuran'     => '3x3',
            'kelebihan'  => 'Dekat',
            'status'     => 'tersedia',
            'gambar'     => [
                UploadedFile::fake()->image('1.jpg'),
                UploadedFile::fake()->image('2.jpg'),
                UploadedFile::fake()->image('3.jpg'),
                UploadedFile::fake()->image('4.jpg'),
                UploadedFile::fake()->image('5.jpg'),
                UploadedFile::fake()->image('6.jpg'),
            ],
        ])->assertSessionHasErrors(['harga', 'gambar']);

        $this->actingAs($admin)->post('/units', [
            'nama_unit'  => 'Ruko Test 01',
            'jenis_unit' => 'Ruko',
            'tipe_unit'  => '2 Lantai',
            'alamat'     => 'Jl. Raya Test No. 5',
            'harga'      => 25000000,
            'ukuran'     => '5x10 m',
            'kelebihan'  => 'ParkirLuasStrategis',
            'status'     => 'tersedia',
            'thumbnail'  => UploadedFile::fake()->image('thumb1.jpg', 300, 300),
            'gambar'     => [
                UploadedFile::fake()->image('g1.jpg', 200, 200),
                UploadedFile::fake()->image('g2.jpg', 200, 200),
            ],
        ])->assertRedirect(route('units.index'));

        $unit = Unit::where('nama_unit', 'Ruko Test 01')->firstOrFail();
        $oldThumb = $unit->thumbnail;
        [$g1, $g2] = $unit->gambar;

        $this->assertFileExistsOnPublic($oldThumb);
        $this->assertFileExistsOnPublic($g1);
        $this->assertFileExistsOnPublic($g2);

        $this->actingAs($owner)
            ->get('/units?search=ParkirLuasStrategis')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('units/index')
                ->has('units.data', 1)
            );

        $this->actingAs($owner)->get("/units/{$unit->id}/edit")->assertForbidden();
        $this->actingAs($supervisor)->delete("/units/{$unit->id}")->assertForbidden();

        $this->actingAs($admin)->get("/units/{$unit->id}/edit")->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('units/edit'));

        $this->actingAs($admin)->put("/units/{$unit->id}", [
            'nama_unit'       => 'Ruko Test 01 Updated',
            'jenis_unit'      => 'Ruko',
            'tipe_unit'       => '2 Lantai',
            'alamat'          => 'Jl. Raya Test No. 5',
            'harga'           => 30000000,
            'ukuran'          => '5x10 m',
            'kelebihan'       => 'ParkirLuasStrategis',
            'status'          => 'terisi',
            'thumbnail'       => UploadedFile::fake()->image('thumb2.jpg', 300, 300),
            'existing_gambar' => [$g1],
            'gambar'          => [UploadedFile::fake()->image('g3.jpg', 200, 200)],
        ])->assertRedirect(route('units.index'));

        $unit->refresh();
        $this->assertFalse($unit->isAvailable());
        $this->assertCount(2, $unit->gambar);
        $this->assertContains($g1, $unit->gambar);
        $g3 = collect($unit->gambar)->first(fn ($p) => $p !== $g1);
        $newThumb = $unit->thumbnail;

        $this->assertFileMissingOnPublic($oldThumb);
        $this->assertFileExistsOnPublic($newThumb);
        $this->assertFileExistsOnPublic($g1);
        $this->assertFileMissingOnPublic($g2);
        $this->assertFileExistsOnPublic($g3);

        $this->actingAs($admin)->delete("/units/{$unit->id}")->assertRedirect(route('units.index'));
        $this->assertFileMissingOnPublic($newThumb);
        $this->assertFileMissingOnPublic($g1);
        $this->assertFileMissingOnPublic($g3);
        $this->assertDatabaseMissing('units', ['id' => $unit->id]);
    }

    public function test_inventaris_controller_lengkap(): void
    {
        Storage::fake('public');

        $admin = $this->makeUser('admin');
        $supervisor = $this->makeUser('supervisor');
        $owner = $this->makeUser('owner');
        $customer = $this->makeUser('customer');
        $unit = $this->makeUnit(['nama_unit' => 'Kost Melati Unik']);

        $this->actingAs($customer)->get('/inventaris')->assertForbidden();
        $this->actingAs($supervisor)->get('/inventaris/create')->assertForbidden();
        $this->actingAs($owner)->get('/inventaris/create')->assertForbidden();

        $this->actingAs($admin)->get('/inventaris/create')->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('inventaris/create')
                ->where('suggestedKode', fn ($kode) => str_starts_with((string) $kode, 'INV-'))
            );

        $this->actingAs($admin)->post('/inventaris', [
            'unit_id'           => $unit->id,
            'kode_barang'       => 'INV-100',
            'nama_barang'       => 'Kasur Queen',
            'kategori'          => 'Furnitur',
            'jumlah'            => 2,
            'kondisi'           => 'Baik',
            'lokasi_penempatan' => 'Kamar A1',
            'tanggal_perolehan' => now()->toDateString(),
            'harga_beli'        => 1200000,
            'foto_barang'       => UploadedFile::fake()->image('kasur1.jpg', 200, 200),
        ])->assertRedirect(route('inventaris.index'));

        $item = Inventaris::where('kode_barang', 'INV-100')->firstOrFail();
        $foto1 = $item->foto_barang;
        $this->assertFileExistsOnPublic($foto1);

        $this->actingAs($admin)->post('/inventaris', [
            'kode_barang'       => 'INV-100',
            'nama_barang'       => 'Duplikat',
            'kategori'          => 'Furnitur',
            'jumlah'            => 1,
            'kondisi'           => 'Baik',
            'lokasi_penempatan' => 'Gudang',
            'tanggal_perolehan' => now()->toDateString(),
            'harga_beli'        => 500000,
        ])->assertSessionHasErrors('kode_barang');

        $this->actingAs($owner)->get('/inventaris?kondisi=Baik&search=Melati+Unik')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('inventaris/index')
                ->has('inventaris.data', 1)
            );
        $this->actingAs($owner)->get('/inventaris?kondisi=Rusak+Berat')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->has('inventaris.data', 0));

        $this->actingAs($owner)->get("/inventaris/{$item->id}")->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('inventaris/show'));
        $this->actingAs($owner)->get("/inventaris/{$item->id}/edit")->assertForbidden();
        $this->actingAs($owner)->delete("/inventaris/{$item->id}")->assertForbidden();
        $this->actingAs($supervisor)->delete("/inventaris/{$item->id}")->assertForbidden();

        $this->actingAs($supervisor)->get("/inventaris/{$item->id}/edit")->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('inventaris/edit'));
        $this->actingAs($supervisor)->put("/inventaris/{$item->id}", [
            'kondisi'     => 'Rusak Ringan',
            'keterangan'  => 'Perlu diganti pelapis',
            'nama_barang' => 'Coba Ubah Nama',
            'harga_beli'  => 1,
        ])->assertRedirect(route('inventaris.index'));

        $item->refresh();
        $this->assertSame('Rusak Ringan', $item->kondisi);
        $this->assertSame('Perlu diganti pelapis', $item->keterangan);
        $this->assertSame('Kasur Queen', $item->nama_barang);
        $this->assertSame(1200000.0, (float) $item->harga_beli);

        $this->actingAs($admin)->put("/inventaris/{$item->id}", [
            'unit_id'           => $unit->id,
            'kode_barang'       => 'INV-100',
            'nama_barang'       => 'Kasur King',
            'kategori'          => 'Furnitur',
            'jumlah'            => 3,
            'kondisi'           => 'Baik',
            'lokasi_penempatan' => 'Kamar A2',
            'tanggal_perolehan' => now()->toDateString(),
            'harga_beli'        => 2000000,
            'foto_barang'       => UploadedFile::fake()->image('kasur2.jpg', 200, 200),
        ])->assertRedirect(route('inventaris.index'));

        $item->refresh();
        $foto2 = $item->foto_barang;
        $this->assertSame('Kasur King', $item->nama_barang);
        $this->assertFileMissingOnPublic($foto1);
        $this->assertFileExistsOnPublic($foto2);

        $this->actingAs($admin)->put("/inventaris/{$item->id}", [
            'unit_id'           => $unit->id,
            'kode_barang'       => 'INV-100',
            'nama_barang'       => 'Kasur King',
            'kategori'          => 'Furnitur',
            'jumlah'            => 3,
            'kondisi'           => 'Baik',
            'lokasi_penempatan' => 'Kamar A2',
            'tanggal_perolehan' => now()->toDateString(),
            'harga_beli'        => 2000000,
            'remove_foto'       => true,
        ])->assertRedirect(route('inventaris.index'));

        $this->assertNull($item->fresh()->foto_barang);
        $this->assertFileMissingOnPublic($foto2);

        $this->actingAs($admin)->post('/inventaris', [
            'kode_barang'       => 'INV-101',
            'nama_barang'       => 'Bantal',
            'kategori'          => 'Furnitur',
            'jumlah'            => 1,
            'kondisi'           => 'Baik',
            'lokasi_penempatan' => 'Gudang',
            'tanggal_perolehan' => now()->toDateString(),
            'harga_beli'        => 100000,
            'foto_barang'       => UploadedFile::fake()->image('bantal.jpg', 100, 100),
        ])->assertRedirect(route('inventaris.index'));

        $item2 = Inventaris::where('kode_barang', 'INV-101')->firstOrFail();
        $fotoItem2 = $item2->foto_barang;
        $this->actingAs($admin)->delete("/inventaris/{$item2->id}")->assertRedirect(route('inventaris.index'));
        $this->assertFileMissingOnPublic($fotoItem2);
        $this->assertDatabaseMissing('inventaris', ['id' => $item2->id]);
    }

    public function test_maintenance_controller_lengkap(): void
    {
        Storage::fake('public');

        $admin = $this->makeUser('admin');
        $supervisor = $this->makeUser('supervisor');
        $owner = $this->makeUser('owner');
        $customer = $this->makeUser('customer');
        $this->makeUnit(['nama_unit' => 'Kost A1']);

        $this->actingAs($supervisor)->get('/maintenances/create')->assertForbidden();
        $this->actingAs($owner)->get('/maintenances/create')->assertForbidden();
        $this->actingAs($customer)->get('/maintenances/create')->assertForbidden();

        $this->actingAs($admin)->get('/maintenances/create')->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('maintenances/create'));

        $this->actingAs($admin)->post('/maintenances', [
            'lokasi_unit'        => 'Kost A1',
            'petugas'            => 'Budi',
            'tanggal_laporan'    => now()->toDateString(),
            'kategori_kerusakan' => 'Listrik',
            'prioritas'          => 'Sedang',
            'deskripsi_keluhan'  => 'Lampu mati',
            'total_biaya'        => 1000000,
        ])->assertRedirect(route('maintenances.index'));

        $murah = Maintenance::where('kategori_kerusakan', 'Listrik')->firstOrFail();
        $this->assertSame('Tidak Perlu', $murah->status_approval);

        $this->actingAs($admin)->post('/maintenances', [
            'lokasi_unit'        => 'Ruko B1',
            'petugas'            => 'Andi',
            'tanggal_laporan'    => now()->toDateString(),
            'kategori_kerusakan' => 'PlafonJebolUnik',
            'prioritas'          => 'Tinggi',
            'deskripsi_keluhan'  => 'Plafon roboh',
            'total_biaya'        => 1500000,
            'foto_kerusakan'     => [
                UploadedFile::fake()->image('k1.jpg', 200, 200),
                UploadedFile::fake()->image('k2.jpg', 200, 200),
            ],
            'foto_selesai'       => [UploadedFile::fake()->image('s1.jpg', 200, 200)],
            'foto_nota'          => [UploadedFile::fake()->image('n1.jpg', 200, 200)],
        ])->assertRedirect(route('maintenances.index'));

        $mahal = Maintenance::where('kategori_kerusakan', 'PlafonJebolUnik')->firstOrFail();
        $this->assertSame('Menunggu Approval', $mahal->status_approval);

        [$k1, $k2] = $mahal->foto_kerusakan;
        $s1 = $mahal->foto_selesai[0];
        $n1 = $mahal->foto_nota[0];

        foreach ([$k1, $k2, $s1, $n1] as $path) {
            $this->assertFileExistsOnPublic($path);
        }

        $this->actingAs($admin)->get('/maintenances?status=Pending&search=PlafonJebolUnik')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('maintenances/index')
                ->has('maintenances.data', 1)
            );
        $this->actingAs($admin)->get('/maintenances?status=Selesai')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->has('maintenances.data', 0));

        $this->actingAs($owner)->get("/maintenances/{$mahal->id}")->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('maintenances/show')
                ->has('maintenance.foto_kerusakan', 2)
            );
        $this->actingAs($admin)->get("/maintenances/{$mahal->id}/edit")->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('maintenances/edit'));
        $this->actingAs($customer)->get("/maintenances/{$mahal->id}/edit")->assertForbidden();

        $this->actingAs($admin)->put("/maintenances/{$murah->id}", [
            'total_biaya' => 1250000,
        ])->assertRedirect(route('maintenances.index'));
        $this->assertSame('Menunggu Approval', $murah->fresh()->status_approval);

        $this->actingAs($admin)->put("/maintenances/{$mahal->id}", [
            'existing_foto_kerusakan' => [$k1],
            'foto_kerusakan'          => [UploadedFile::fake()->image('k3.jpg', 200, 200)],
        ])->assertRedirect(route('maintenances.index'));

        $mahal->refresh();
        $k3 = collect($mahal->foto_kerusakan)->first(fn ($p) => $p !== $k1);
        $this->assertFileExistsOnPublic($k1);
        $this->assertFileMissingOnPublic($k2);
        $this->assertFileExistsOnPublic($k3);
        $this->assertFileExistsOnPublic($s1);
        $this->assertFileExistsOnPublic($n1);

        $this->actingAs($supervisor)->put("/maintenances/{$mahal->id}", [
            'status'          => 'Diproses',
            'status_approval' => 'Disetujui',
            'catatan'         => 'Disetujui SPV',
            'lokasi_unit'     => 'Lokasi Palsu',
            'total_biaya'     => 500,
        ])->assertRedirect(route('maintenances.index'));

        $mahal->refresh();
        $this->assertSame('Diproses', $mahal->status);
        $this->assertSame('Disetujui', $mahal->status_approval);
        $this->assertSame('Ruko B1', $mahal->lokasi_unit);
        $this->assertSame(1500000.0, (float) $mahal->total_biaya);

        $this->actingAs($owner)->put("/maintenances/{$mahal->id}", [
            'status'          => 'Selesai',
            'status_approval' => 'Ditolak',
            'catatan'         => 'Cek ulang vendor',
        ])->assertRedirect(route('maintenances.index'));

        $mahal->refresh();
        $this->assertSame('Diproses', $mahal->status);
        $this->assertSame('Ditolak', $mahal->status_approval);
        $this->assertSame('Cek ulang vendor', $mahal->catatan);

        $pdfResponse = $this->actingAs($admin)->get("/maintenances/{$mahal->id}/pdf");
        $pdfResponse->assertOk();
        $this->assertStringContainsString('pdf', strtolower((string) $pdfResponse->headers->get('content-type')));

        $this->actingAs($supervisor)->delete("/maintenances/{$mahal->id}")->assertForbidden();
        $this->actingAs($owner)->delete("/maintenances/{$mahal->id}")->assertForbidden();
        $this->actingAs($admin)->delete("/maintenances/{$mahal->id}")->assertRedirect(route('maintenances.index'));

        foreach ([$k1, $k3, $s1, $n1] as $path) {
            $this->assertFileMissingOnPublic($path);
        }
        $this->assertDatabaseMissing('maintenances', ['id' => $mahal->id]);
    }

    public function test_product_controller_jika_route_terdaftar(): void
    {
        if (! Route::has('products.index')) {
            $this->markTestSkipped('Route products.* belum terdaftar di routes/web.php.');
        }

        Storage::fake('public');
        $admin = $this->makeUser('admin');

        $this->actingAs($admin)->get(route('products.index'))->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('Products/Index'));

        $this->actingAs($admin)->get(route('products.create'))->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('Products/Create'));

        $this->actingAs($admin)->post(route('products.store'), [
            'nama_unit'       => 'Produk Test',
            'harga'           => 1000000,
            'jenis_unit'      => 'Kost',
            'tipe_unit'       => 'Standar',
            'ukuran'          => '3x3 m',
            'alamat'          => 'Jl. Produk',
            'kelebihan'       => 'Bersih',
            'status_tersedia' => '1',
            'thumbnail'       => UploadedFile::fake()->image('prod-thumb.jpg', 200, 200),
            'gambar'          => [UploadedFile::fake()->image('prod-g1.jpg', 200, 200)],
        ])->assertRedirect(route('products.index'));

        $product = Product::where('nama_unit', 'Produk Test')->firstOrFail();
        $thumb = $product->thumbnail;
        $gallery = $product->gambar[0];

        $this->assertFileExistsOnPublic($thumb);
        $this->assertFileExistsOnPublic($gallery);

        $this->actingAs($admin)->delete(route('products.destroy', $product->id))
            ->assertRedirect(route('products.index'));

        $this->assertFileMissingOnPublic($thumb);
        $this->assertFileMissingOnPublic($gallery);
        $this->assertDatabaseMissing('products', ['id' => $product->id]);
    }
}