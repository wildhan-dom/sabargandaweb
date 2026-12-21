<?php

namespace App\Http\Controllers;

use App\Models\Unit;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class UnitController extends Controller
{
    public function index(Request $request): Response
    {
        $query = Unit::query();

        if ($request->filled('search')) {
            $searchTerm = '%' . $request->search . '%';
            $query->where(function ($q) use ($searchTerm) {
                $q->where('nama_unit', 'like', $searchTerm)
                  ->orWhere('jenis_unit', 'like', $searchTerm)
                  ->orWhere('tipe_unit', 'like', $searchTerm)
                  ->orWhere('alamat', 'like', $searchTerm)
                  ->orWhere('kelebihan', 'like', $searchTerm);
            });
        }

        $units = $query->latest()
            ->paginate(10)
            ->withQueryString()
            ->through(fn (Unit $unit) => $this->transform($unit));

        return Inertia::render('units/index', [
            'units'   => $units,
            'isAdmin' => $this->checkIsAdmin(),
            'filters' => $request->only('search'),
            'flash'   => [
                'success' => session('success'),
                'error'   => session('error'),
            ],
        ]);
    }

    public function create(): Response
    {
        $this->authorizeAdmin();

        return Inertia::render('units/create', [
            'statuses'   => Unit::STATUSES,
            'jenisUnits' => Unit::JENIS_UNITS,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $this->authorizeAdmin();

        $data = $request->validate($this->rules(), $this->messages());
        $data['status_tersedia'] = $data['status'] === 'tersedia';

        if ($request->hasFile('thumbnail')) {
            $path = $request->file('thumbnail')->store('units/thumbnails', 'public');
            $data['thumbnail'] = $path;
            $data['foto'] = $path;
        }

        $galleryPaths = [];
        if ($request->hasFile('gambar')) {
            foreach ($request->file('gambar') as $file) {
                $galleryPaths[] = $file->store('units/gallery', 'public');
            }
        }
        $data['gambar'] = $galleryPaths;

        $unit = Unit::create($data);

        return redirect()
            ->route('units.index')
            ->with('success', "Unit \"{$unit->nama_unit}\" berhasil ditambahkan.");
    }

    public function edit(Unit $unit): Response
    {
        $this->authorizeAdmin();

        return Inertia::render('units/edit', [
            'unit'       => $this->transform($unit),
            'statuses'   => Unit::STATUSES,
            'jenisUnits' => Unit::JENIS_UNITS,
        ]);
    }

    public function update(Request $request, Unit $unit): RedirectResponse
    {
        $this->authorizeAdmin();

        $data = $request->validate($this->rules(), $this->messages());
        $data['status_tersedia'] = $data['status'] === 'tersedia';

        if ($request->hasFile('thumbnail')) {
            if ($unit->thumbnail) {
                Storage::disk('public')->delete($unit->thumbnail);
            }
            if ($unit->foto && $unit->foto !== $unit->thumbnail) {
                Storage::disk('public')->delete($unit->foto);
            }
            $path = $request->file('thumbnail')->store('units/thumbnails', 'public');
            $data['thumbnail'] = $path;
            $data['foto'] = $path;
        } else {
            unset($data['thumbnail']);
        }

        $existingGallery = $request->input('existing_gambar', $unit->gambar ?? []);
        if (!is_array($existingGallery)) {
            $existingGallery = [];
        }

        $removedPhotos = array_diff($unit->gambar ?? [], $existingGallery);
        foreach ($removedPhotos as $removed) {
            Storage::disk('public')->delete($removed);
        }

        if ($request->hasFile('gambar')) {
            foreach ($request->file('gambar') as $file) {
                $existingGallery[] = $file->store('units/gallery', 'public');
            }
        }
        $data['gambar'] = array_values($existingGallery);

        $unit->update($data);

        return redirect()
            ->route('units.index')
            ->with('success', "Data unit \"{$unit->nama_unit}\" berhasil diperbarui.");
    }

    public function destroy(Unit $unit): RedirectResponse
    {
        $this->authorizeAdmin();

        if ($unit->thumbnail) {
            Storage::disk('public')->delete($unit->thumbnail);
        }
        if ($unit->foto && $unit->foto !== $unit->thumbnail) {
            Storage::disk('public')->delete($unit->foto);
        }
        foreach ($unit->gambar ?? [] as $photo) {
            Storage::disk('public')->delete($photo);
        }

        $deletedName = $unit->nama_unit;
        $unit->delete();

        return redirect()
            ->route('units.index')
            ->with('success', "Unit \"{$deletedName}\" berhasil dihapus.");
    }

    private function checkIsAdmin(): bool
    {
        return strtolower(trim((string) Auth::user()?->role)) === 'admin';
    }

    private function authorizeAdmin(): void
    {
        if (!$this->checkIsAdmin()) {
            abort(403, 'Hanya Admin yang memiliki akses untuk mengelola data unit.');
        }
    }

    private function rules(): array
    {
        return [
            'thumbnail'         => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:2048'],
            'gambar'            => ['nullable', 'array', 'max:5'],
            'gambar.*'          => ['image', 'mimes:jpg,jpeg,png,webp', 'max:2048'],
            'existing_gambar'   => ['nullable', 'array'],
            'existing_gambar.*' => ['string'],
            'nama_unit'         => ['required', 'string', 'max:255'],
            'jenis_unit'        => ['required', Rule::in(array_keys(Unit::JENIS_UNITS))],
            'tipe_unit'         => ['nullable', 'string', 'max:100'],
            'alamat'            => ['required', 'string'],
            'harga'             => ['required', 'numeric', 'min:0'],
            'ukuran'            => ['required', 'string', 'max:100'],
            'kelebihan'         => ['required', 'string'],
            'status'            => ['required', Rule::in(array_keys(Unit::STATUSES))],
        ];
    }

    private function messages(): array
    {
        return [
            'nama_unit.required'  => 'Nama unit wajib diisi.',
            'harga.required'      => 'Harga sewa wajib diisi.',
            'harga.numeric'       => 'Harga sewa harus berupa angka.',
            'harga.min'           => 'Peringatan: Harga sewa tidak boleh bernilai negatif (minimal Rp 0).',
            'ukuran.required'     => 'Ukuran unit wajib diisi.',
            'alamat.required'     => 'Alamat lengkap wajib diisi.',
            'kelebihan.required'  => 'Kelebihan & fasilitas wajib diisi.',
            'thumbnail.image'     => 'Foto thumbnail utama harus berupa file gambar.',
            'thumbnail.mimes'     => 'Format foto thumbnail harus jpg, jpeg, png, atau webp.',
            'gambar.max'          => 'Galeri foto tambahan maksimal 5 foto.',
            'gambar.*.image'      => 'Semua file galeri harus berupa gambar.',
            'gambar.*.mimes'      => 'Format foto galeri harus jpg, jpeg, png, atau webp.',
        ];
    }

    private function transform(Unit $unit): array
    {
        $thumbPath = $unit->getPrimaryThumbnailPath();

        return [
            'id'              => $unit->id,
            'nama_unit'       => $unit->nama_unit,
            'jenis_unit'      => $unit->jenis_unit ?? 'Kost',
            'tipe_unit'       => $unit->tipe_unit,
            'alamat'          => $unit->alamat,
            'harga'           => (float) $unit->harga,
            'ukuran'          => $unit->ukuran,
            'kelebihan'       => $unit->kelebihan,
            'status'          => $unit->status,
            'status_label'    => Unit::STATUSES[$unit->status] ?? $unit->status,
            'status_tersedia' => $unit->isAvailable(),
            'foto_url'        => $thumbPath ? asset('storage/' . $thumbPath) : null,
            'gambar'          => $unit->gambar ?? [],
            'gambar_urls'     => collect($unit->gambar ?? [])
                ->map(fn (string $path) => [
                    'path' => $path,
                    'url'  => asset('storage/' . $path),
                ])
                ->values()
                ->all(),
        ];
    }
}