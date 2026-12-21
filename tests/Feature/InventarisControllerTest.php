<?php

namespace Tests\Feature;

use App\Models\Inventaris;
use App\Models\Unit;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class InventarisControllerTest extends TestCase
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

    private function validPayload(array $overrides = []): array
    {
        return array_merge([
            'kode_barang'       => 'INV-' . str_pad((string) random_int(1, 999), 3, '0', STR_PAD_LEFT),
            'nama_barang'       => 'Kasur Queen',
            'kategori'          => 'Furnitur',
            'jumlah'            => 2,
            'kondisi'           => 'Baik',
            'lokasi_penempatan' => 'Kamar A1',
            'tanggal_perolehan' => now()->toDateString(),
            'harga_beli'        => 1200000,
            'keterangan'        => 'Barang kondisi baru',
        ], $overrides);
    }

    private function makeInventaris(array $overrides = []): Inventaris
    {
        return Inventaris::create($this->validPayload($overrides));
    }

    public function test_tc_inv_001_akses_daftar_inventaris_dan_pagination(): void
    {
        $admin = $this->makeUser('admin');
        $supervisor = $this->makeUser('supervisor');
        $owner = $this->makeUser('owner');

        for ($i = 1; $i <= 12; $i++) {
            $this->travel(1)->minutes();
            $this->makeInventaris([
                'kode_barang' => 'INV-' . str_pad((string) $i, 3, '0', STR_PAD_LEFT),
                'nama_barang' => "Barang Ke-{$i}",
            ]);
        }

        foreach ([$admin, $supervisor, $owner] as $user) {
            $this->actingAs($user)
                ->get('/inventaris')
                ->assertOk()
                ->assertInertia(fn (Assert $page) => $page
                    ->component('inventaris/index')
                    ->has('inventaris.data', 10)
                    ->where('inventaris.total', 12)
                    ->where('inventaris.data.0.kode_barang', 'INV-012')
                    ->has('kondisiList')
                );
        }
    }

    public function test_tc_inv_002_filter_berdasarkan_kondisi(): void
    {
        $admin = $this->makeUser('admin');
        $kondisiList = ['Baik', 'Rusak Ringan', 'Rusak Berat', 'Hilang'];

        foreach ($kondisiList as $idx => $kondisi) {
            $this->makeInventaris([
                'kode_barang' => 'INV-K0' . ($idx + 1),
                'kondisi'     => $kondisi,
            ]);
        }

        foreach ($kondisiList as $kondisi) {
            $this->actingAs($admin)
                ->get('/inventaris?kondisi=' . urlencode($kondisi))
                ->assertOk()
                ->assertInertia(fn (Assert $page) => $page
                    ->component('inventaris/index')
                    ->has('inventaris.data', 1)
                    ->where('inventaris.data.0.kondisi', $kondisi)
                );
        }
    }

    public function test_tc_inv_003_filter_kondisi_tidak_valid_diabaikan(): void
    {
        $admin = $this->makeUser('admin');
        $this->makeInventaris(['kode_barang' => 'INV-001', 'kondisi' => 'Baik']);
        $this->makeInventaris(['kode_barang' => 'INV-002', 'kondisi' => 'Rusak Ringan']);

        $this->actingAs($admin)
            ->get('/inventaris?kondisi=TidakAda')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('inventaris/index')
                ->has('inventaris.data', 2)
            );
    }

    public function test_tc_inv_004_pencarian_teks_utama(): void
    {
        $admin = $this->makeUser('admin');

        $this->makeInventaris([
            'kode_barang'       => 'INV-909',
            'nama_barang'       => 'Proyektor Epson',
            'kategori'          => 'Elektronik',
            'lokasi_penempatan' => 'Ruang Rapat Lantai 2',
        ]);

        $this->makeInventaris([
            'kode_barang'       => 'INV-910',
            'nama_barang'       => 'Kursi Kayu',
            'kategori'          => 'Furnitur',
            'lokasi_penempatan' => 'Gudang Belakang',
        ]);

        foreach (['INV-909', 'Proyektor', 'Elektronik', 'Rapat Lantai'] as $keyword) {
            $this->actingAs($admin)
                ->get('/inventaris?search=' . urlencode($keyword))
                ->assertOk()
                ->assertInertia(fn (Assert $page) => $page
                    ->component('inventaris/index')
                    ->has('inventaris.data', 1)
                    ->where('inventaris.data.0.kode_barang', 'INV-909')
                );
        }
    }

    public function test_tc_inv_005_pencarian_berdasarkan_nama_unit(): void
    {
        $admin = $this->makeUser('admin');
        $unit = $this->makeUnit(['nama_unit' => 'Ruko Melati Khusus']);

        $this->makeInventaris([
            'unit_id'     => $unit->id,
            'kode_barang' => 'INV-U01',
            'nama_barang' => 'AC Daikin',
        ]);

        $this->makeInventaris([
            'unit_id'     => null,
            'kode_barang' => 'INV-U02',
            'nama_barang' => 'Sapu Lidi',
        ]);

        $this->actingAs($admin)
            ->get('/inventaris?search=Melati+Khusus')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('inventaris/index')
                ->has('inventaris.data', 1)
                ->where('inventaris.data.0.kode_barang', 'INV-U01')
            );
    }

    public function test_tc_inv_006_buka_form_tambah_dan_suggested_kode(): void
    {
        $admin = $this->makeUser('admin');
        $this->makeUnit(['nama_unit' => 'Kost Melati A1']);
        $this->makeInventaris(['kode_barang' => 'INV-001']);

        $this->actingAs($admin)
            ->get('/inventaris/create')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('inventaris/create')
                ->has('units', 1)
                ->where('suggestedKode', fn ($kode) => str_starts_with((string) $kode, 'INV-') && $kode !== 'INV-001')
            );
    }

    public function test_tc_inv_007_tambah_inventaris_lengkap_dengan_unit_dan_foto(): void
    {
        Storage::fake('public');

        $admin = $this->makeUser('admin');
        $unit = $this->makeUnit();

        $this->actingAs($admin)
            ->post('/inventaris', $this->validPayload([
                'unit_id'     => $unit->id,
                'kode_barang' => 'INV-007',
                'foto_barang' => UploadedFile::fake()->image('tv.jpg', 200, 200),
            ]))
            ->assertRedirect(route('inventaris.index'))
            ->assertSessionHas('success', 'Data inventaris berhasil ditambahkan.');

        $item = Inventaris::where('kode_barang', 'INV-007')->firstOrFail();
        $this->assertSame($unit->id, $item->unit_id);
        $this->assertStringStartsWith('inventaris/', (string) $item->foto_barang);
        $this->assertFileExistsOnPublic($item->foto_barang);
    }

    public function test_tc_inv_008_tambah_inventaris_tanpa_unit_id(): void
    {
        $admin = $this->makeUser('admin');

        // Tanpa key unit_id sama sekali
        $this->actingAs($admin)
            ->post('/inventaris', $this->validPayload([
                'kode_barang' => 'INV-008A',
            ]))
            ->assertRedirect(route('inventaris.index'));

        $this->assertDatabaseHas('inventaris', [
            'kode_barang' => 'INV-008A',
            'unit_id'     => null,
        ]);

        // Dengan key unit_id kosong
        $this->actingAs($admin)
            ->post('/inventaris', $this->validPayload([
                'kode_barang' => 'INV-008B',
                'unit_id'     => '',
            ]))
            ->assertRedirect(route('inventaris.index'));

        $this->assertDatabaseHas('inventaris', [
            'kode_barang' => 'INV-008B',
            'unit_id'     => null,
        ]);
    }

    public function test_tc_inv_009_tambah_inventaris_tanpa_foto(): void
    {
        $admin = $this->makeUser('admin');

        $this->actingAs($admin)
            ->post('/inventaris', $this->validPayload([
                'kode_barang' => 'INV-009',
            ]))
            ->assertRedirect(route('inventaris.index'));

        $item = Inventaris::where('kode_barang', 'INV-009')->firstOrFail();
        $this->assertNull($item->foto_barang);
    }

    public function test_tc_inv_010_validasi_field_wajib_kosong(): void
    {
        $admin = $this->makeUser('admin');

        $this->actingAs($admin)
            ->post('/inventaris', [])
            ->assertSessionHasErrors([
                'kode_barang',
                'nama_barang',
                'kategori',
                'jumlah',
                'kondisi',
                'lokasi_penempatan',
                'tanggal_perolehan',
                'harga_beli',
            ]);

        $this->assertDatabaseCount('inventaris', 0);
    }

    public function test_tc_inv_011_validasi_duplikasi_kode_barang(): void
    {
        $admin = $this->makeUser('admin');
        $this->makeInventaris(['kode_barang' => 'INV-DUP']);

        $this->actingAs($admin)
            ->post('/inventaris', $this->validPayload([
                'kode_barang' => 'INV-DUP',
            ]))
            ->assertSessionHasErrors('kode_barang');

        $this->assertDatabaseCount('inventaris', 1);
    }

    public function test_tc_inv_012_validasi_angka_negatif_dan_desimal(): void
    {
        $admin = $this->makeUser('admin');

        $this->actingAs($admin)
            ->post('/inventaris', $this->validPayload([
                'kode_barang' => 'INV-012A',
                'jumlah'      => -1,
                'harga_beli'  => -10000,
            ]))
            ->assertSessionHasErrors(['jumlah', 'harga_beli']);

        $this->actingAs($admin)
            ->post('/inventaris', $this->validPayload([
                'kode_barang' => 'INV-012B',
                'jumlah'      => 1.5,
            ]))
            ->assertSessionHasErrors('jumlah');
    }

    public function test_tc_inv_013_validasi_unit_id_tidak_ditemukan(): void
    {
        $admin = $this->makeUser('admin');

        $this->actingAs($admin)
            ->post('/inventaris', $this->validPayload([
                'kode_barang' => 'INV-013',
                'unit_id'     => 999999,
            ]))
            ->assertSessionHasErrors('unit_id');
    }

    public function test_tc_inv_014_validasi_kondisi_di_luar_daftar(): void
    {
        $admin = $this->makeUser('admin');

        $this->actingAs($admin)
            ->post('/inventaris', $this->validPayload([
                'kode_barang' => 'INV-014',
                'kondisi'     => 'Hancur',
            ]))
            ->assertSessionHasErrors('kondisi');
    }

    public function test_tc_inv_015_validasi_format_file_foto_barang(): void
    {
        Storage::fake('public');
        $admin = $this->makeUser('admin');

        $this->actingAs($admin)
            ->post('/inventaris', $this->validPayload([
                'kode_barang' => 'INV-015A',
                'foto_barang' => UploadedFile::fake()->create('dokumen.pdf', 100, 'application/pdf'),
            ]))
            ->assertSessionHasErrors('foto_barang');

        $this->actingAs($admin)
            ->post('/inventaris', $this->validPayload([
                'kode_barang' => 'INV-015B',
                'foto_barang' => UploadedFile::fake()->create('catatan.txt', 10, 'text/plain'),
            ]))
            ->assertSessionHasErrors('foto_barang');
    }

    public function test_tc_inv_016_lihat_detail_inventaris(): void
    {
        Storage::fake('public');

        $admin = $this->makeUser('admin');
        $supervisor = $this->makeUser('supervisor');
        $owner = $this->makeUser('owner');
        $unit = $this->makeUnit();

        $this->actingAs($admin)->post('/inventaris', $this->validPayload([
            'unit_id'     => $unit->id,
            'kode_barang' => 'INV-016',
            'foto_barang' => UploadedFile::fake()->image('detail.jpg', 200, 200),
        ]))->assertRedirect(route('inventaris.index'));

        $item = Inventaris::where('kode_barang', 'INV-016')->firstOrFail();

        foreach ([$admin, $supervisor, $owner] as $user) {
            $this->actingAs($user)
                ->get("/inventaris/{$item->id}")
                ->assertOk()
                ->assertInertia(fn (Assert $page) => $page
                    ->component('inventaris/show')
                    ->where('inventaris.id', $item->id)
                    ->where('inventaris.kode_barang', 'INV-016')
                );
        }
    }

    public function test_tc_inv_017_update_penuh_dan_ganti_foto_oleh_admin(): void
    {
        Storage::fake('public');
        $admin = $this->makeUser('admin');

        $this->actingAs($admin)->post('/inventaris', $this->validPayload([
            'kode_barang' => 'INV-017',
            'foto_barang' => UploadedFile::fake()->image('lama.jpg', 200, 200),
        ]))->assertRedirect(route('inventaris.index'));

        $item = Inventaris::where('kode_barang', 'INV-017')->firstOrFail();
        $fotoLama = $item->foto_barang;

        $this->actingAs($admin)->get("/inventaris/{$item->id}/edit")
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('inventaris/edit'));

        $this->actingAs($admin)
            ->put("/inventaris/{$item->id}", $this->validPayload([
                'kode_barang'       => 'INV-017-UPD',
                'nama_barang'       => 'Kasur King Baru',
                'jumlah'            => 5,
                'harga_beli'        => 2500000,
                'lokasi_penempatan' => 'Kamar B2',
                'foto_barang'       => UploadedFile::fake()->image('baru.png', 200, 200),
            ]))
            ->assertRedirect(route('inventaris.index'))
            ->assertSessionHas('success', 'Data inventaris berhasil diperbarui.');

        $item->refresh();
        $this->assertSame('INV-017-UPD', $item->kode_barang);
        $this->assertSame('Kasur King Baru', $item->nama_barang);
        $this->assertSame(5, (int) $item->jumlah);
        $this->assertSame(2500000.0, (float) $item->harga_beli);
        $this->assertFileMissingOnPublic($fotoLama);
        $this->assertFileExistsOnPublic($item->foto_barang);
    }

    public function test_tc_inv_018_update_admin_dengan_remove_foto(): void
    {
        Storage::fake('public');
        $admin = $this->makeUser('admin');

        $this->actingAs($admin)->post('/inventaris', $this->validPayload([
            'kode_barang' => 'INV-018',
            'foto_barang' => UploadedFile::fake()->image('hapus.jpg', 200, 200),
        ]))->assertRedirect(route('inventaris.index'));

        $item = Inventaris::where('kode_barang', 'INV-018')->firstOrFail();
        $fotoLama = $item->foto_barang;

        $this->actingAs($admin)
            ->put("/inventaris/{$item->id}", $this->validPayload([
                'kode_barang' => 'INV-018',
                'remove_foto' => true,
            ]))
            ->assertRedirect(route('inventaris.index'));

        $this->assertNull($item->fresh()->foto_barang);
        $this->assertFileMissingOnPublic($fotoLama);
    }

    public function test_tc_inv_019_update_admin_dengan_kode_barang_sendiri(): void
    {
        $admin = $this->makeUser('admin');
        $item = $this->makeInventaris([
            'kode_barang' => 'INV-019',
            'nama_barang' => 'Nama Awal',
        ]);

        $this->actingAs($admin)
            ->put("/inventaris/{$item->id}", $this->validPayload([
                'kode_barang' => 'INV-019',
                'nama_barang' => 'Nama Diperbarui',
            ]))
            ->assertSessionHasNoErrors()
            ->assertRedirect(route('inventaris.index'));

        $this->assertSame('Nama Diperbarui', $item->fresh()->nama_barang);
    }

    public function test_tc_inv_020_audit_kondisi_dan_keterangan_oleh_supervisor(): void
    {
        $supervisor = $this->makeUser('supervisor');
        $item = $this->makeInventaris([
            'kode_barang' => 'INV-020',
            'kondisi'     => 'Baik',
            'keterangan'  => 'Awal',
        ]);

        $this->actingAs($supervisor)->get("/inventaris/{$item->id}/edit")
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('inventaris/edit'));

        $this->actingAs($supervisor)
            ->put("/inventaris/{$item->id}", [
                'kondisi'    => 'Rusak Ringan',
                'keterangan' => 'Perlu servis',
            ])
            ->assertRedirect(route('inventaris.index'))
            ->assertSessionHas('success', 'Data inventaris berhasil diperbarui.');

        $item->refresh();
        $this->assertSame('Rusak Ringan', $item->kondisi);
        $this->assertSame('Perlu servis', $item->keterangan);
    }

    public function test_tc_inv_021_pembatasan_field_update_oleh_supervisor(): void
    {
        Storage::fake('public');
        $admin = $this->makeUser('admin');
        $supervisor = $this->makeUser('supervisor');

        $this->actingAs($admin)->post('/inventaris', $this->validPayload([
            'kode_barang' => 'INV-021',
            'nama_barang' => 'Barang Asli',
            'harga_beli'  => 1500000,
            'foto_barang' => UploadedFile::fake()->image('asli.jpg', 200, 200),
        ]))->assertRedirect(route('inventaris.index'));

        $item = Inventaris::where('kode_barang', 'INV-021')->firstOrFail();
        $fotoAsli = $item->foto_barang;

        $this->actingAs($supervisor)
            ->put("/inventaris/{$item->id}", [
                'kondisi'     => 'Rusak Berat',
                'keterangan'  => 'Lapor rusak',
                'nama_barang' => 'Manipulasi Nama',
                'harga_beli'  => 1,
                'foto_barang' => UploadedFile::fake()->image('manipulasi.jpg', 200, 200),
            ])
            ->assertRedirect(route('inventaris.index'));

        $item->refresh();
        $this->assertSame('Rusak Berat', $item->kondisi);
        $this->assertSame('Barang Asli', $item->nama_barang);
        $this->assertSame(1500000.0, (float) $item->harga_beli);
        $this->assertSame($fotoAsli, $item->foto_barang);
        $this->assertFileExistsOnPublic($fotoAsli);
    }

    public function test_tc_inv_022_hapus_inventaris_beserta_file_foto(): void
    {
        Storage::fake('public');
        $admin = $this->makeUser('admin');

        $this->actingAs($admin)->post('/inventaris', $this->validPayload([
            'kode_barang' => 'INV-022',
            'foto_barang' => UploadedFile::fake()->image('buang.jpg', 200, 200),
        ]))->assertRedirect(route('inventaris.index'));

        $item = Inventaris::where('kode_barang', 'INV-022')->firstOrFail();
        $fotoPath = $item->foto_barang;

        $this->actingAs($admin)
            ->delete("/inventaris/{$item->id}")
            ->assertRedirect(route('inventaris.index'))
            ->assertSessionHas('success', 'Data inventaris berhasil dihapus.');

        $this->assertDatabaseMissing('inventaris', ['id' => $item->id]);
        $this->assertFileMissingOnPublic($fotoPath);
    }

    public function test_tc_inv_023_pembatasan_supervisor_create_store_destroy(): void
    {
        $supervisor = $this->makeUser('supervisor');
        $item = $this->makeInventaris(['kode_barang' => 'INV-023']);

        $this->actingAs($supervisor)->get('/inventaris/create')->assertForbidden();
        $this->actingAs($supervisor)->post('/inventaris', $this->validPayload(['kode_barang' => 'INV-SPV']))->assertForbidden();
        $this->actingAs($supervisor)->delete("/inventaris/{$item->id}")->assertForbidden();

        $this->assertDatabaseHas('inventaris', ['id' => $item->id]);
    }

    public function test_tc_inv_024_pembatasan_owner_read_only(): void
    {
        $owner = $this->makeUser('owner');
        $item = $this->makeInventaris(['kode_barang' => 'INV-024']);

        $this->actingAs($owner)->get('/inventaris/create')->assertForbidden();
        $this->actingAs($owner)->post('/inventaris', $this->validPayload(['kode_barang' => 'INV-OWN']))->assertForbidden();
        $this->actingAs($owner)->get("/inventaris/{$item->id}/edit")->assertForbidden();
        $this->actingAs($owner)->put("/inventaris/{$item->id}", $this->validPayload(['kode_barang' => 'INV-024']))->assertForbidden();
        $this->actingAs($owner)->delete("/inventaris/{$item->id}")->assertForbidden();

        $this->assertDatabaseHas('inventaris', ['id' => $item->id]);
    }

    public function test_tc_inv_025_pembatasan_guest_customer_dan_user(): void
    {
        $customer = $this->makeUser('customer');
        $regularUser = $this->makeUser('user');

        $this->get('/inventaris')->assertRedirect('/login');
        $this->actingAs($customer)->get('/inventaris')->assertForbidden();
        $this->actingAs($regularUser)->get('/inventaris')->assertForbidden();
    }
}