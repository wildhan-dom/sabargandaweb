<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <title>Laporan Maintenance #{{ $maintenance->id }}</title>
    <style>
        body {
            font-family: DejaVu Sans, sans-serif;
            font-size: 11px;
            color: #1e293b;
            line-height: 1.45;
        }
        .header {
            border-bottom: 2px solid #22396F;
            padding-bottom: 10px;
            margin-bottom: 14px;
        }
        .company {
            font-size: 16px;
            font-weight: bold;
            color: #22396F;
        }
        .subtitle {
            font-size: 10px;
            color: #64748b;
        }
        .title {
            font-size: 13px;
            font-weight: bold;
            text-align: center;
            margin: 12px 0;
            text-transform: uppercase;
        }
        table.meta {
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 14px;
        }
        table.meta td {
            border: 1px solid #cbd5e1;
            padding: 6px 9px;
            vertical-align: top;
        }
        table.meta td.label {
            width: 24%;
            background-color: #f8fafc;
            font-weight: bold;
            color: #334155;
        }
        .section-title {
            font-weight: bold;
            color: #22396F;
            margin: 14px 0 8px;
            border-bottom: 1px solid #cbd5e1;
            padding-bottom: 3px;
            page-break-after: avoid;
        }
        table.photo-grid {
            width: 100%;
            table-layout: fixed;
            border-collapse: separate;
            border-spacing: 10px 10px;
            margin-top: 2px;
        }
        table.photo-grid tr {
            page-break-inside: avoid;
        }
        table.photo-grid td.photo-cell {
            width: 50%;
            vertical-align: top;
            text-align: center;
            border: 1px solid #e2e8f0;
            background-color: #f8fafc;
            padding: 8px;
        }
        table.photo-grid td.photo-empty {
            width: 50%;
            border: none;
            background: transparent;
        }
        .photo-frame {
            height: 170px;
            text-align: center;
            vertical-align: middle;
        }
        .photo-frame img {
            max-width: 100%;
            max-height: 168px;
            width: auto;
            height: auto;
        }
        .photo-caption {
            font-size: 9.5px;
            color: #334155;
            margin-top: 6px;
            line-height: 1.35;
        }
        .footer-sign {
            width: 100%;
            margin-top: 24px;
            border-collapse: collapse;
            page-break-inside: avoid;
        }
        .footer-sign td {
            width: 33.3%;
            text-align: center;
            vertical-align: top;
        }
        .sign-space {
            height: 50px;
        }
    </style>
</head>
<body>
    <div class="header">
        <div class="company">PT SABAR GANDA</div>
        <div class="subtitle">Pengelolaan Properti Kost &amp; Ruko | Laporan Operasional Maintenance</div>
    </div>

    <div class="title">Laporan Pemeliharaan &amp; Perbaikan Unit (#MNT-{{ str_pad($maintenance->id, 4, '0', STR_PAD_LEFT) }})</div>

    <table class="meta">
        <tr>
            <td class="label">Lokasi / Nama Unit</td>
            <td>{{ $maintenance->lokasi_unit }}</td>
            <td class="label">Tanggal Laporan</td>
            <td>{{ \Carbon\Carbon::parse($maintenance->tanggal_laporan)->format('d/m/Y') }}</td>
        </tr>
        <tr>
            <td class="label">Petugas</td>
            <td>{{ $maintenance->petugas ?: '-' }}</td>
            <td class="label">Pelapor (Admin)</td>
            <td>{{ $maintenance->user->name ?? '-' }}</td>
        </tr>
        <tr>
            <td class="label">Kategori Kerusakan</td>
            <td>{{ $maintenance->kategori_kerusakan }}</td>
            <td class="label">Tingkat Prioritas</td>
            <td>{{ $maintenance->prioritas }}</td>
        </tr>
        <tr>
            <td class="label">Status Pengerjaan</td>
            <td><strong>{{ $maintenance->status }}</strong></td>
            <td class="label">Status Approval</td>
            <td><strong>{{ $maintenance->status_approval }}</strong></td>
        </tr>
        <tr>
            <td class="label">Total Biaya Perbaikan</td>
            <td colspan="3"><strong>Rp {{ number_format((float) $maintenance->total_biaya, 0, ',', '.') }}</strong></td>
        </tr>
        <tr>
            <td class="label">Deskripsi Keluhan</td>
            <td colspan="3">{{ $maintenance->deskripsi_keluhan }}</td>
        </tr>
        <tr>
            <td class="label">Catatan Penanganan</td>
            <td colspan="3">{{ $maintenance->catatan ?: '-' }}</td>
        </tr>
    </table>

    @php
        $photoSections = [
            'Lampiran Foto Kerusakan' => $maintenance->foto_kerusakan ?? [],
            'Lampiran Foto Hasil Perbaikan (Selesai)' => $maintenance->foto_selesai ?? [],
            'Lampiran Foto Nota / Kwitansi' => $maintenance->foto_nota ?? [],
        ];
    @endphp

    @foreach($photoSections as $sectionTitle => $items)
        @php
            $validPaths = [];
            if (is_array($items)) {
                foreach ($items as $item) {
                    $rawPath = is_array($item) ? ($item['path'] ?? null) : $item;
                    if (is_string($rawPath) && $rawPath !== '' && file_exists(public_path('storage/' . $rawPath))) {
                        $validPaths[] = public_path('storage/' . $rawPath);
                    }
                }
            }
        @endphp

        @if(count($validPaths) > 0)
            <div class="section-title">{{ $sectionTitle }}</div>
            <table class="photo-grid">
                @foreach(array_chunk($validPaths, 2) as $rowIndex => $photoRow)
                    <tr>
                        @foreach($photoRow as $colIndex => $fullPath)
                            @php
                                $photoNumber = ($rowIndex * 2) + $colIndex + 1;
                            @endphp
                            <td class="photo-cell">
                                <div class="photo-frame">
                                    <img src="{{ $fullPath }}" alt="{{ $sectionTitle }} {{ $photoNumber }}">
                                </div>
                                <div class="photo-caption">
                                    <strong>Foto #{{ $photoNumber }}.</strong> {{ $sectionTitle }}
                                </div>
                            </td>
                        @endforeach

                        @if(count($photoRow) === 1)
                            <td class="photo-empty"></td>
                        @endif
                    </tr>
                @endforeach
            </table>
        @endif
    @endforeach

    <table class="footer-sign">
        <tr>
            <td>Dibuat Oleh,<br><strong>Admin Operasional</strong><div class="sign-space"></div>( _____________________ )</td>
            <td>Diperiksa Oleh,<br><strong>Supervisor (SPV)</strong><div class="sign-space"></div>( _____________________ )</td>
            <td>Diketahui Oleh,<br><strong>Owner</strong><div class="sign-space"></div>( _____________________ )</td>
        </tr>
    </table>
</body>
</html>