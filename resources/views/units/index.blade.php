@extends('layouts.app')

@section('title', 'Manajemen Unit')

@section('content')
    <div class="d-flex justify-content-between align-items-center mb-3">
        <h1 class="h4 fw-bold mb-0">Manajemen Unit</h1>
        <a href="{{ route('units.create') }}" class="btn btn-primary">+ Tambah Unit</a>
    </div>

    <div class="card shadow-sm">
        <div class="table-responsive">
            <table class="table table-hover align-middle mb-0">
                <thead class="table-light">
                    <tr>
                        <th style="width: 60px">No</th>
                        <th style="width: 110px">Foto</th>
                        <th>Nama Unit</th>
                        <th>Alamat</th>
                        <th>Status</th>
                        <th style="width: 160px">Aksi</th>
                    </tr>
                </thead>
                <tbody>
                    @forelse ($units as $unit)
                        <tr>
                            <td>{{ $units->firstItem() + $loop->index }}</td>
                            <td>
                                @if ($unit->foto)
                                    <img src="{{ asset('storage/' . $unit->foto) }}"
                                         alt="{{ $unit->nama_unit }}"
                                         class="rounded"
                                         style="width: 80px; height: 60px; object-fit: cover;">
                                @else
                                    <div class="bg-secondary-subtle text-secondary small rounded d-flex align-items-center justify-content-center"
                                         style="width: 80px; height: 60px;">
                                        Tidak ada
                                    </div>
                                @endif
                            </td>
                            <td class="fw-semibold">{{ $unit->nama_unit }}</td>
                            <td>{{ $unit->alamat }}</td>
                            <td>
                                @php
                                    $badge = match ($unit->status) {
                                        'tersedia'  => 'success',
                                        'terisi'    => 'primary',
                                        default     => 'warning',
                                    };
                                @endphp
                                <span class="badge text-bg-{{ $badge }}">
                                    {{ \App\Models\Unit::STATUSES[$unit->status] ?? $unit->status }}
                                </span>
                            </td>
                            <td>
                                <a href="{{ route('units.edit', $unit) }}" class="btn btn-sm btn-warning">Edit</a>

                                <form action="{{ route('units.destroy', $unit) }}" method="POST" class="d-inline"
                                      onsubmit="return confirm('Yakin ingin menghapus unit ini?')">
                                    @csrf
                                    @method('DELETE')
                                    <button type="submit" class="btn btn-sm btn-danger">Hapus</button>
                                </form>
                            </td>
                        </tr>
                    @empty
                        <tr>
                            <td colspan="6" class="text-center text-muted py-4">Belum ada data unit.</td>
                        </tr>
                    @endforelse
                </tbody>
            </table>
        </div>
    </div>

    <div class="mt-3">
        {{ $units->links() }}
    </div>
@endsection