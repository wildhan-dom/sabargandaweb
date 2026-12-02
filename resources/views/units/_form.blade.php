@csrf

<div class="mb-3">
    <label for="foto" class="form-label">Foto</label>
    <input type="file" name="foto" id="foto"
           class="form-control @error('foto') is-invalid @enderror"
           accept="image/*">
    @error('foto') <div class="invalid-feedback">{{ $message }}</div> @enderror

    @if (!empty($unit?->foto))
        <img src="{{ asset('storage/' . $unit->foto) }}" alt="Foto saat ini"
             class="rounded mt-2" style="width: 120px; height: 90px; object-fit: cover;">
        <div class="form-text">Kosongkan jika tidak ingin mengganti foto.</div>
    @endif
</div>

<div class="mb-3">
    <label for="nama_unit" class="form-label">Nama Unit</label>
    <input type="text" name="nama_unit" id="nama_unit"
           value="{{ old('nama_unit', $unit->nama_unit ?? '') }}"
           class="form-control @error('nama_unit') is-invalid @enderror">
    @error('nama_unit') <div class="invalid-feedback">{{ $message }}</div> @enderror
</div>

<div class="mb-3">
    <label for="alamat" class="form-label">Alamat</label>
    <textarea name="alamat" id="alamat" rows="3"
              class="form-control @error('alamat') is-invalid @enderror">{{ old('alamat', $unit->alamat ?? '') }}</textarea>
    @error('alamat') <div class="invalid-feedback">{{ $message }}</div> @enderror
</div>

<div class="mb-4">
    <label for="status" class="form-label">Status</label>
    <select name="status" id="status" class="form-select @error('status') is-invalid @enderror">
        @foreach (\App\Models\Unit::STATUSES as $value => $label)
            <option value="{{ $value }}"
                @selected(old('status', $unit->status ?? 'tersedia') === $value)>
                {{ $label }}
            </option>
        @endforeach
    </select>
    @error('status') <div class="invalid-feedback">{{ $message }}</div> @enderror
</div>

<div class="d-flex gap-2">
    <button type="submit" class="btn btn-primary">Simpan</button>
    <a href="{{ route('units.index') }}" class="btn btn-outline-secondary">Batal</a>
</div>