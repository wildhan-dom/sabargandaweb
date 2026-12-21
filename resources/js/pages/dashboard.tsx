import { Head, Link, router } from '@inertiajs/react';
import {
    Boxes,
    Building2,
    ChevronDown,
    ClipboardCheck,
    Plus,
    Users,
    Wallet,
    Wrench,
} from 'lucide-react';
import { useState } from 'react';
import { dashboard } from '@/routes';

type TrendItem = {
    key: string;
    label: string;
    full_label: string;
    total: number;
    jumlah_tiket: number;
};

type AntreanItem = {
    id: number;
    lokasi_unit: string;
    kategori_kerusakan: string;
    total_biaya: number;
    prioritas: string;
    status: string;
    status_approval: string;
    tanggal_formatted: string;
};

type InventarisBermasalahItem = {
    id: number;
    kode_barang: string;
    nama_barang: string;
    jumlah: number;
    lokasi_penempatan: string;
    kondisi: string;
};

type DashboardProps = {
    role: string;
    userName: string;
    filters: {
        periode: string;
        periode_label: string;
    };
    kpi: {
        unit: {
            total: number;
            tersedia: number;
            terisi: number;
            perawatan: number;
            kost: number;
            ruko: number;
        };
        maintenance: {
            aktif: number;
            pending: number;
            diproses: number;
            prioritas_tinggi: number;
            menunggu_approval: number;
            biaya_periode: number;
        };
        inventaris: {
            total_nilai: number;
            total_item: number;
            perlu_cek: number;
        };
    };
    userStats: {
        total: number;
        admin: number;
        spv: number;
        owner: number;
    } | null;
    trenBiaya: {
        subtitle: string;
        total: number;
        items: TrendItem[];
    };
    kondisiInventaris: {
        baik: number;
        rusak_ringan: number;
        rusak_berat: number;
        hilang: number;
    };
    antreanMaintenance: AntreanItem[];
    inventarisBermasalah: InventarisBermasalahItem[];
};

const kondisiBadgeClass: Record<string, string> = {
    Baik: 'bg-emerald-100 text-emerald-800',
    'Rusak Ringan': 'bg-amber-100 text-amber-800',
    'Rusak Berat': 'bg-red-100 text-red-700',
    Hilang: 'bg-slate-200 text-slate-700',
};

const formatRupiah = (value: number): string =>
    new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        maximumFractionDigits: 0,
    }).format(Number(value) || 0);

const formatRupiahRingkas = (value: number): string => {
    const val = Number(value) || 0;
    if (val === 0) return 'Rp 0';
    if (val >= 1_000_000_000) {
        return `Rp ${(val / 1_000_000_000).toLocaleString('id-ID', { maximumFractionDigits: 1 })} M`;
    }
    if (val >= 1_000_000) {
        return `Rp ${(val / 1_000_000).toLocaleString('id-ID', { maximumFractionDigits: 1 })} jt`;
    }
    if (val >= 1_000) {
        return `Rp ${(val / 1_000).toLocaleString('id-ID', { maximumFractionDigits: 0 })} rb`;
    }
    return `Rp ${val.toLocaleString('id-ID')}`;
};

const getNiceMax = (maxVal: number): number => {
    if (maxVal <= 0) return 6_000_000;
    const magnitude = Math.pow(10, Math.floor(Math.log10(maxVal)));
    const normalized = maxVal / magnitude;
    let step = 9;
    if (normalized <= 1.5) step = 1.5;
    else if (normalized <= 3) step = 3;
    else if (normalized <= 6) step = 6;
    return step * magnitude;
};

function TrenBiayaBarChart({ items }: { items: TrendItem[] }) {
    const [hoveredKey, setHoveredKey] = useState<string | null>(null);
    const maxData = Math.max(...items.map((item) => item.total), 0);
    const niceMax = getNiceMax(maxData);
    const ticks = [niceMax, (niceMax * 2) / 3, niceMax / 3, 0];
    const hasManyBars = items.length > 6;

    return (
        <div className="w-full overflow-x-auto pb-1">
            <div className={hasManyBars ? 'min-w-[580px]' : 'min-w-[360px]'}>
                <div className="relative flex h-56 items-end pt-7">
                    {/* Label & Garis Horizontal Y-Axis */}
                    <div className="pointer-events-none absolute inset-x-0 top-7 bottom-7 flex flex-col justify-between">
                        {ticks.map((tick) => (
                            <div key={tick} className="flex items-center gap-2.5">
                                <span className="w-14 shrink-0 text-right text-[11px] font-medium text-slate-400">
                                    {formatRupiahRingkas(tick)}
                                </span>
                                <div className="h-px flex-1 bg-slate-100" />
                            </div>
                        ))}
                    </div>

                    {/* Batang Grafik */}
                    <div className="relative z-10 flex h-full w-full items-end gap-3 pl-16">
                        {items.map((item) => {
                            const heightPct =
                                niceMax > 0
                                    ? Math.min((item.total / niceMax) * 100, 100)
                                    : 0;
                            const isHovered = hoveredKey === item.key;

                            return (
                                <div
                                    key={item.key}
                                    className="relative flex h-full flex-1 flex-col items-center justify-end"
                                    onMouseEnter={() => setHoveredKey(item.key)}
                                    onMouseLeave={() => setHoveredKey(null)}
                                >
                                    {isHovered && (
                                        <div className="pointer-events-none absolute -top-2 z-20 -translate-y-full rounded-lg bg-slate-900 px-2.5 py-1.5 text-center text-[11px] whitespace-nowrap text-white shadow-md">
                                            <div className="font-semibold">
                                                {item.full_label}
                                            </div>
                                            <div>{formatRupiah(item.total)}</div>
                                            <div className="text-[10px] text-slate-300">
                                                {item.jumlah_tiket} tiket
                                            </div>
                                        </div>
                                    )}

                                    <div className="flex h-[calc(100%-1.75rem)] w-full flex-col items-center justify-end">
                                        {item.total > 0 && (
                                            <span className="mb-1 text-[10px] font-medium text-slate-500">
                                                {formatRupiahRingkas(item.total)}
                                            </span>
                                        )}
                                        <div
                                            className={`w-full rounded-t-md transition-all duration-200 ${
                                                hasManyBars
                                                    ? 'max-w-[34px]'
                                                    : 'max-w-[48px]'
                                            } ${
                                                isHovered
                                                    ? 'bg-[#17284E]'
                                                    : 'bg-[#22396F]'
                                            }`}
                                            style={{
                                                height:
                                                    item.total > 0
                                                        ? `${Math.max(heightPct, 3)}%`
                                                        : '2px',
                                                opacity: item.total > 0 ? 1 : 0.2,
                                            }}
                                        />
                                    </div>

                                    <span className="flex h-7 items-center text-[11px] font-medium text-slate-500">
                                        {item.label}
                                    </span>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>
        </div>
    );
}

function KondisiDonutChart({
    data,
    total,
}: {
    data: DashboardProps['kondisiInventaris'];
    total: number;
}) {
    const segments = [
        { key: 'baik', label: 'Baik', value: data.baik, color: '#10B981' },
        {
            key: 'rusak_ringan',
            label: 'Rusak Ringan',
            value: data.rusak_ringan,
            color: '#F59E0B',
        },
        {
            key: 'rusak_berat',
            label: 'Rusak Berat',
            value: data.rusak_berat,
            color: '#EF4444',
        },
        { key: 'hilang', label: 'Hilang', value: data.hilang, color: '#64748B' },
    ];

    const radius = 62;
    const circumference = 2 * Math.PI * radius;
    const nonZero = segments.filter((s) => s.value > 0);

    let cumulative = 0;
    const arcs = nonZero.map((seg) => {
        const rawLen = total > 0 ? (seg.value / total) * circumference : 0;
        const segGap = nonZero.length > 1 ? Math.min(2, rawLen * 0.25) : 0;
        const dashLen = Math.max(rawLen - segGap, 0);
        const arc = {
            ...seg,
            dashArray: `${dashLen} ${circumference}`,
            dashOffset: -(cumulative + segGap / 2),
        };
        cumulative += rawLen;
        return arc;
    });

    return (
        <div className="flex flex-col items-center justify-center gap-4">
            <div className="relative h-44 w-44">
                <svg
                    viewBox="0 0 180 180"
                    className="h-full w-full -rotate-90"
                    aria-label="Grafik kondisi inventaris"
                >
                    <circle
                        cx="90"
                        cy="90"
                        r={radius}
                        fill="none"
                        stroke="#E2E8F0"
                        strokeWidth="22"
                    />
                    {arcs.map((arc) => (
                        <circle
                            key={arc.key}
                            cx="90"
                            cy="90"
                            r={radius}
                            fill="none"
                            stroke={arc.color}
                            strokeWidth="22"
                            strokeDasharray={arc.dashArray}
                            strokeDashoffset={arc.dashOffset}
                            strokeLinecap="butt"
                        />
                    ))}
                </svg>

                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                    <span className="text-3xl font-bold tracking-tight text-slate-900">
                        {total}
                    </span>
                    <span className="text-xs font-medium text-slate-400">
                        Total Item
                    </span>
                </div>
            </div>

            <div className="grid w-full grid-cols-2 gap-x-3 gap-y-2 text-xs">
                {segments.map((seg) => (
                    <div key={seg.key} className="flex items-center gap-1.5">
                        <span
                            className="h-2.5 w-2.5 shrink-0 rounded-full"
                            style={{ backgroundColor: seg.color }}
                        />
                        <span className="truncate text-slate-600">
                            {seg.label}{' '}
                            <span className="font-semibold text-slate-900">
                                ({seg.value})
                            </span>
                        </span>
                    </div>
                ))}
            </div>
        </div>
    );
}

export default function Dashboard({
    role,
    userName,
    filters,
    kpi,
    userStats,
    trenBiaya,
    kondisiInventaris,
    antreanMaintenance,
    inventarisBermasalah,
}: DashboardProps) {
    const normalizedRole = (role ?? '').toLowerCase().trim();
    const isAdmin = normalizedRole === 'admin';
    const isSpv = normalizedRole === 'spv' || normalizedRole === 'supervisor';
    const isOwner = normalizedRole === 'owner';

    const roleBadgeText = isSpv
        ? 'SPV'
        : isOwner
          ? 'OWNER'
          : isAdmin
            ? 'ADMIN'
            : (normalizedRole || 'STAFF').toUpperCase();

    const handlePeriodeChange = (value: string) => {
        router.get(
            '/dashboard',
            { periode: value },
            { preserveState: true, preserveScroll: true, replace: true }
        );
    };

    return (
        <>
            <Head title="Dashboard" />

            <div className="flex flex-1 flex-col gap-5 bg-[#F8FAFC] p-6">
                {/* Header & Aksi Cepat */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="space-y-1">
                        <div className="flex items-center gap-2">
                            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                                Selamat Datang, {userName}
                            </h1>
                            <span className="inline-flex items-center rounded-md bg-blue-100 px-2 py-0.5 text-[11px] font-semibold text-[#22396F]">
                                {roleBadgeText}
                            </span>
                        </div>

                        {isAdmin && userStats && (
                            <Link
                                href="/users"
                                className="inline-flex items-center gap-1.5 text-xs text-slate-500 transition hover:text-[#22396F]"
                            >
                                <Users className="h-3.5 w-3.5" />
                                <span>
                                    {userStats.total} User terdaftar ({userStats.admin}{' '}
                                    Admin • {userStats.spv} SPV • {userStats.owner}{' '}
                                    Owner)
                                </span>
                            </Link>
                        )}
                    </div>

                    <div className="flex items-center gap-2.5">
                        {/* Filter Periode */}
                        <div className="relative">
                            <select
                                aria-label="Filter Periode"
                                value={filters.periode}
                                onChange={(e) => handlePeriodeChange(e.target.value)}
                                className="h-9 cursor-pointer appearance-none rounded-lg border border-slate-200 bg-white pr-8 pl-3 text-sm font-medium text-slate-700 shadow-xs transition outline-none hover:border-slate-300 focus:border-[#22396F]"
                            >
                                <option value="bulan_ini">Bulan Ini</option>
                                <option value="tahun_ini">Tahun Ini</option>
                                <option value="semua">Semua Waktu</option>
                            </select>
                            <ChevronDown className="pointer-events-none absolute top-1/2 right-2.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        </div>

                        {/* CTA Utama khusus Admin */}
                        {isAdmin && (
                            <Link
                                href="/maintenances/create"
                                className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-[#22396F] px-3.5 text-sm font-semibold text-white shadow-xs transition hover:bg-[#1A2D59]"
                            >
                                <Plus className="h-4 w-4" />
                                <span>Buat Tiket</span>
                            </Link>
                        )}
                    </div>
                </div>

                {/* Baris 1: 4 Kartu KPI */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    {/* Kartu 1: Ketersediaan Unit */}
                    <Link
                        href="/units"
                        className="group rounded-xl border border-slate-200/80 bg-white p-4 shadow-xs transition hover:border-[#22396F]/40"
                    >
                        <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                            <Building2 className="h-4 w-4 text-[#22396F]" />
                            <span>Ketersediaan Unit</span>
                        </div>
                        <div className="mt-2.5 text-2xl font-bold tracking-tight text-slate-900">
                            {kpi.unit.total} Unit
                        </div>
                        <div className="mt-1.5 text-xs text-slate-500">
                            {kpi.unit.terisi} Terisi • {kpi.unit.tersedia} Tersedia
                            {kpi.unit.perawatan > 0
                                ? ` • ${kpi.unit.perawatan} Perawatan`
                                : ''}
                        </div>
                    </Link>

                    {/* Kartu 2: Biaya Maintenance (Owner) / Maintenance Aktif (Admin & SPV) */}
                    {isOwner ? (
                        <Link
                            href="/maintenances"
                            className="group rounded-xl border border-slate-200/80 bg-white p-4 shadow-xs transition hover:border-[#22396F]/40"
                        >
                            <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                                <Wallet className="h-4 w-4 text-[#22396F]" />
                                <span>Biaya Maintenance</span>
                            </div>
                            <div className="mt-2.5 text-2xl font-bold tracking-tight text-slate-900">
                                {formatRupiah(kpi.maintenance.biaya_periode)}
                            </div>
                            <div className="mt-1.5 text-xs text-slate-500">
                                {filters.periode_label} • {kpi.maintenance.aktif}{' '}
                                Tiket Aktif
                            </div>
                        </Link>
                    ) : isAdmin || isSpv ? (
                        <Link
                            href="/maintenances"
                            className="group rounded-xl border border-slate-200/80 bg-white p-4 shadow-xs transition hover:border-[#22396F]/40"
                        >
                            <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                                    <Wrench className="h-4 w-4 text-[#22396F]" />
                                    <span>Maintenance Aktif</span>
                                </div>
                                {kpi.maintenance.prioritas_tinggi > 0 && (
                                    <span className="rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-semibold text-red-700">
                                        {kpi.maintenance.prioritas_tinggi} Tinggi
                                    </span>
                                )}
                            </div>
                            <div className="mt-2.5 text-2xl font-bold tracking-tight text-slate-900">
                                {kpi.maintenance.aktif} Tiket
                            </div>
                            <div className="mt-1.5 text-xs text-slate-500">
                                {kpi.maintenance.pending} Pending •{' '}
                                {kpi.maintenance.diproses} Diproses
                            </div>
                        </Link>
                    ) : null}

                    {/* Kartu 3: Menunggu Approval */}
                    <Link
                        href="/maintenances"
                        className="group rounded-xl border border-slate-200/80 bg-white p-4 shadow-xs transition hover:border-[#22396F]/40"
                    >
                        <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                            <ClipboardCheck className="h-4 w-4 text-[#22396F]" />
                            <span>Menunggu Approval</span>
                        </div>
                        <div className="mt-2.5 text-2xl font-bold tracking-tight text-slate-900">
                            {kpi.maintenance.menunggu_approval} Tiket
                        </div>
                        <div className="mt-1.5 text-xs font-medium text-amber-600">
                            Biaya &gt; Rp 1.000.000
                        </div>
                    </Link>

                    {/* Kartu 4: Nilai Aset Inventaris */}
                    <Link
                        href="/inventaris"
                        className="group rounded-xl border border-slate-200/80 bg-white p-4 shadow-xs transition hover:border-[#22396F]/40"
                    >
                        <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                            <Boxes className="h-4 w-4 text-[#22396F]" />
                            <span>Nilai Aset Inventaris</span>
                        </div>
                        <div className="mt-2.5 truncate text-2xl font-bold tracking-tight text-slate-900">
                            {formatRupiah(kpi.inventaris.total_nilai)}
                        </div>
                        <div className="mt-1.5 text-xs text-slate-500">
                            {kpi.inventaris.total_item} Item •{' '}
                            {kpi.inventaris.perlu_cek} Perlu Cek
                        </div>
                    </Link>
                </div>

                {/* Baris 2: Grafik (2/3 Kiri, 1/3 Kanan) */}
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
                    <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs lg:col-span-2">
                        <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
                            <div>
                                <h2 className="text-base font-bold text-slate-900">
                                    Tren Biaya Maintenance
                                </h2>
                                <p className="text-xs text-slate-400">
                                    {trenBiaya.subtitle}
                                </p>
                            </div>
                            <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-[#22396F]">
                                Total: {formatRupiah(trenBiaya.total)}
                            </span>
                        </div>

                        <TrenBiayaBarChart items={trenBiaya.items} />
                    </div>

                    <div className="flex flex-col justify-between rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs">
                        <div className="mb-3">
                            <h2 className="text-base font-bold text-slate-900">
                                Kondisi Inventaris
                            </h2>
                            <p className="text-xs text-slate-400">
                                Total {kpi.inventaris.total_item} Barang
                            </p>
                        </div>

                        <KondisiDonutChart
                            data={kondisiInventaris}
                            total={kpi.inventaris.total_item}
                        />
                    </div>
                </div>

                {/* Baris 3: Dua Tabel Mini Perlu Perhatian */}
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                    {/* Kiri: Antrean Approval & Prioritas Tinggi */}
                    <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs">
                        <div className="mb-3 flex items-center justify-between gap-2">
                            <h2 className="text-base font-bold text-slate-900">
                                Antrean Approval &amp; Prioritas Tinggi
                            </h2>
                            <Link
                                href="/maintenances"
                                className="shrink-0 text-xs font-semibold text-[#22396F] hover:underline"
                            >
                                Lihat Semua
                            </Link>
                        </div>

                        {antreanMaintenance.length === 0 ? (
                            <p className="py-8 text-center text-xs text-slate-400">
                                Tidak ada tiket yang menunggu approval atau prioritas
                                tinggi.
                            </p>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full text-sm">
                                    <thead>
                                        <tr className="border-b border-slate-100 text-xs font-semibold text-slate-500">
                                            <th className="py-2.5 pr-3 text-left">
                                                Unit
                                            </th>
                                            <th className="px-3 py-2.5 text-left">
                                                Kerusakan
                                            </th>
                                            <th className="px-3 py-2.5 text-right">
                                                Biaya
                                            </th>
                                            <th className="py-2.5 pl-3 text-center">
                                                Status
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {antreanMaintenance.map((item) => {
                                            const isWaiting =
                                                item.status_approval ===
                                                'Menunggu Approval';

                                            return (
                                                <tr
                                                    key={item.id}
                                                    onClick={() =>
                                                        router.visit(
                                                            `/maintenances/${item.id}`
                                                        )
                                                    }
                                                    className="cursor-pointer transition hover:bg-slate-50"
                                                >
                                                    <td className="py-3 pr-3 font-medium text-slate-800">
                                                        {item.lokasi_unit}
                                                    </td>
                                                    <td className="px-3 py-3 text-slate-600">
                                                        {item.kategori_kerusakan}
                                                    </td>
                                                    <td className="px-3 py-3 text-right font-medium whitespace-nowrap text-slate-800">
                                                        {formatRupiah(
                                                            item.total_biaya
                                                        )}
                                                    </td>
                                                    <td className="py-3 pl-3 text-center">
                                                        <span
                                                            className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap ${
                                                                isWaiting
                                                                    ? 'bg-amber-100 text-amber-800'
                                                                    : 'bg-red-100 text-red-700'
                                                            }`}
                                                        >
                                                            {isWaiting
                                                                ? 'Menunggu Approval'
                                                                : 'Tinggi'}
                                                        </span>
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>

                    {/* Kanan: Inventaris Perlu Perhatian */}
                    <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs">
                        <div className="mb-3 flex items-center justify-between gap-2">
                            <h2 className="text-base font-bold text-slate-900">
                                Inventaris Perlu Perhatian
                            </h2>
                            <Link
                                href="/inventaris"
                                className="shrink-0 text-xs font-semibold text-[#22396F] hover:underline"
                            >
                                Lihat Semua
                            </Link>
                        </div>

                        {inventarisBermasalah.length === 0 ? (
                            <p className="py-8 text-center text-xs text-slate-400">
                                Semua barang inventaris dalam kondisi baik.
                            </p>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full text-sm">
                                    <thead>
                                        <tr className="border-b border-slate-100 text-xs font-semibold text-slate-500">
                                            <th className="py-2.5 pr-3 text-left">
                                                Kode
                                            </th>
                                            <th className="px-3 py-2.5 text-left">
                                                Nama Barang
                                            </th>
                                            <th className="px-3 py-2.5 text-left">
                                                Lokasi
                                            </th>
                                            <th className="py-2.5 pl-3 text-center">
                                                Kondisi
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {inventarisBermasalah.map((item) => (
                                            <tr
                                                key={item.id}
                                                onClick={() =>
                                                    router.visit(
                                                        `/inventaris/${item.id}`
                                                    )
                                                }
                                                className="cursor-pointer transition hover:bg-slate-50"
                                            >
                                                <td className="py-3 pr-3 font-mono text-xs font-semibold whitespace-nowrap text-slate-700">
                                                    {item.kode_barang}
                                                </td>
                                                <td className="px-3 py-3 font-medium text-slate-800">
                                                    {item.nama_barang}
                                                    {item.jumlah > 1 && (
                                                        <span className="ml-1 text-xs font-normal text-slate-400">
                                                            (×{item.jumlah})
                                                        </span>
                                                    )}
                                                </td>
                                                <td className="px-3 py-3 text-slate-600">
                                                    {item.lokasi_penempatan}
                                                </td>
                                                <td className="py-3 pl-3 text-center">
                                                    <span
                                                        className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap ${
                                                            kondisiBadgeClass[
                                                                item.kondisi
                                                            ] ??
                                                            'bg-slate-100 text-slate-700'
                                                        }`}
                                                    >
                                                        {item.kondisi}
                                                    </span>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </>
    );
}

Dashboard.layout = {
    breadcrumbs: [
        {
            title: 'Dashboard',
            href: dashboard(),
        },
    ],
};