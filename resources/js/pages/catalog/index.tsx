import { Head, Link, router } from '@inertiajs/react';
import { Building2, MapPin, Maximize2, Phone, Search } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

type CatalogUnit = {
    id: number;
    nama_unit: string;
    jenis_unit: string;
    tipe_unit: string | null;
    alamat: string;
    harga: number;
    ukuran: string | null;
    status: string;
    status_label: string;
    status_tersedia: boolean;
    foto_url: string | null;
};

interface CatalogIndexProps {
    units: CatalogUnit[];
    jenisUnits: Record<string, string>;
    filters?: { jenis?: string; search?: string };
}

export default function CatalogIndex({
    units,
    jenisUnits,
    filters,
}: CatalogIndexProps) {
    const [search, setSearch] = useState(filters?.search ?? '');
    const activeJenis = filters?.jenis ?? '';

    const formatRupiah = (angka: number) =>
        new Intl.NumberFormat('id-ID', {
            style: 'currency',
            currency: 'IDR',
            maximumFractionDigits: 0,
        }).format(angka);

    const handleFilter = (jenis: string, keyword: string) => {
        router.get(
            '/katalog',
            {
                ...(jenis ? { jenis } : {}),
                ...(keyword ? { search: keyword } : {}),
            },
            { preserveState: true, preserveScroll: true, replace: true }
        );
    };

    return (
        <div className="min-h-screen bg-slate-50 text-slate-900">
            <Head title="PT Sabar Ganda - Katalog Properti Kost & Ruko" />

            {/* Navbar Murni Publik (Tanpa Tombol Admin/Sidebar) */}
            <header className="sticky top-0 z-30 border-b bg-white/95 backdrop-blur">
                <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6">
                    <Link href="/" className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#22396F] text-sm font-bold text-white">
                            SG
                        </div>
                        <div>
                            <span className="block text-base font-bold leading-none text-[#22396F]">
                                PT Sabar Ganda
                            </span>
                            <span className="text-xs text-slate-500">
                                Hunian &amp; Komersial
                            </span>
                        </div>
                    </Link>

                    <nav className="hidden items-center gap-6 text-sm font-medium text-slate-600 md:flex">
                        <button
                            type="button"
                            onClick={() => handleFilter('', '')}
                            className={`hover:text-[#22396F] ${activeJenis === '' ? 'font-semibold text-[#22396F]' : ''}`}
                        >
                            Semua Properti
                        </button>
                        <button
                            type="button"
                            onClick={() => handleFilter('Kost', '')}
                            className={`hover:text-[#22396F] ${activeJenis === 'Kost' ? 'font-semibold text-[#22396F]' : ''}`}
                        >
                            Kost
                        </button>
                        <button
                            type="button"
                            onClick={() => handleFilter('Ruko', '')}
                            className={`hover:text-[#22396F] ${activeJenis === 'Ruko' ? 'font-semibold text-[#22396F]' : ''}`}
                        >
                            Ruko
                        </button>
                        <a href="#tentang-kami" className="hover:text-[#22396F]">
                            Tentang Kami
                        </a>
                        <a href="#kontak" className="hover:text-[#22396F]">
                            Kontak
                        </a>
                    </nav>
                </div>
            </header>

            {/* Hero Showcase */}
            <section className="bg-gradient-to-br from-[#22396F] to-[#16264b] py-16 text-white">
                <div className="mx-auto max-w-7xl px-4 sm:px-6">
                    <div className="max-w-2xl">
                        <p className="text-xs font-semibold tracking-widest text-blue-200 uppercase">
                            PT Sabar Ganda Property
                        </p>
                        <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-5xl">
                            Temukan Hunian Kost &amp; Ruko Strategis Anda
                        </h1>
                        <p className="mt-4 text-sm leading-relaxed text-slate-200 sm:text-base">
                            Pilihan properti terkelola dengan lokasi prima, fasilitas lengkap, dan proses penyewaan langsung tanpa perantara.
                        </p>
                    </div>

                    {/* Search & Filter Bar */}
                    <div className="mt-8 flex flex-col gap-3 rounded-2xl bg-white p-3 text-slate-900 shadow-xl sm:flex-row sm:items-center">
                        <div className="flex flex-wrap gap-1.5">
                            <button
                                type="button"
                                onClick={() => handleFilter('', search)}
                                className={`rounded-xl px-4 py-2.5 text-sm font-medium transition ${
                                    activeJenis === ''
                                        ? 'bg-[#22396F] text-white'
                                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                                }`}
                            >
                                Semua
                            </button>
                            {Object.entries(jenisUnits).map(([key, label]) => (
                                <button
                                    key={key}
                                    type="button"
                                    onClick={() => handleFilter(key, search)}
                                    className={`rounded-xl px-4 py-2.5 text-sm font-medium transition ${
                                        activeJenis === key
                                            ? 'bg-[#22396F] text-white'
                                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                                    }`}
                                >
                                    {label}
                                </button>
                            ))}
                        </div>

                        <form
                            onSubmit={(e) => {
                                e.preventDefault();
                                handleFilter(activeJenis, search);
                            }}
                            className="flex flex-1 gap-2"
                        >
                            <div className="relative flex-1">
                                <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                                <Input
                                    type="text"
                                    placeholder="Cari nama unit, tipe, atau lokasi..."
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    className="h-10 pl-9"
                                />
                            </div>
                            <Button
                                type="submit"
                                className="h-10 bg-[#22396F] px-6 hover:bg-[#1a2c56]"
                            >
                                Cari
                            </Button>
                        </form>
                    </div>
                </div>
            </section>

            {/* Grid Katalog Unit */}
            <main className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
                <div className="mb-8 flex items-center justify-between">
                    <div>
                        <h2 className="text-2xl font-bold text-slate-900">
                            {activeJenis ? `Katalog Unit ${activeJenis}` : 'Semua Katalog Unit'}
                        </h2>
                        <p className="mt-1 text-sm text-slate-500">
                            Menampilkan {units.length} properti tersedia untuk Anda
                        </p>
                    </div>
                </div>

                {units.length === 0 ? (
                    <div className="rounded-2xl border bg-white p-14 text-center">
                        <Building2 className="mx-auto h-12 w-12 text-slate-300" />
                        <h3 className="mt-3 text-base font-semibold">
                            Unit belum ditemukan
                        </h3>
                        <p className="mt-1 text-sm text-slate-500">
                            Coba ubah kata kunci pencarian atau pilih kategori unit lainnya.
                        </p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 gap-7 sm:grid-cols-2 lg:grid-cols-3">
                        {units.map((unit) => (
                            <Link
                                key={unit.id}
                                href={`/katalog/${unit.id}`}
                                className="group flex flex-col overflow-hidden rounded-2xl border bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg"
                            >
                                <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-200">
                                    {unit.foto_url ? (
                                        <img
                                            src={unit.foto_url}
                                            alt={unit.nama_unit}
                                            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                                        />
                                    ) : (
                                        <div className="flex h-full items-center justify-center text-slate-400">
                                            <Building2 className="h-12 w-12" />
                                        </div>
                                    )}

                                    <span className="absolute top-3 left-3 rounded-lg bg-[#22396F] px-3 py-1 text-xs font-semibold text-white shadow-sm">
                                        {unit.jenis_unit}
                                        {unit.tipe_unit ? ` • ${unit.tipe_unit}` : ''}
                                    </span>

                                    <span
                                        className={`absolute top-3 right-3 rounded-full px-3 py-1 text-xs font-semibold shadow-sm ${
                                            unit.status_tersedia
                                                ? 'bg-emerald-600 text-white'
                                                : 'bg-slate-800 text-white'
                                        }`}
                                    >
                                        {unit.status_label}
                                    </span>
                                </div>

                                <div className="flex flex-1 flex-col justify-between p-5">
                                    <div>
                                        <h3 className="text-lg font-bold text-slate-900 group-hover:text-[#22396F]">
                                            {unit.nama_unit}
                                        </h3>

                                        <p className="mt-2 flex items-start gap-1.5 text-sm text-slate-500 line-clamp-2">
                                            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                                            <span>{unit.alamat}</span>
                                        </p>
                                    </div>

                                    <div className="mt-5 flex items-center justify-between border-t pt-4">
                                        <div>
                                            <span className="block text-xs text-slate-400">
                                                Harga Sewa
                                            </span>
                                            <span className="text-base font-bold text-[#22396F]">
                                                {formatRupiah(unit.harga)}
                                            </span>
                                        </div>

                                        {unit.ukuran && (
                                            <div className="flex items-center gap-1 rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
                                                <Maximize2 className="h-3.5 w-3.5" />
                                                <span>{unit.ukuran}</span>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </Link>
                        ))}
                    </div>
                )}
            </main>

            {/* Section Tentang Kami & Kantor Pemasaran */}
            <section id="tentang-kami" className="border-t bg-white py-14">
                <div className="mx-auto max-w-7xl px-4 sm:px-6">
                    <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
                        <div>
                            <span className="text-xs font-semibold tracking-wider text-[#22396F] uppercase">
                                Tentang PT Sabar Ganda
                            </span>
                            <h3 className="mt-2 text-2xl font-bold text-slate-900">
                                Pengelola Properti Kost &amp; Ruko Terpercaya
                            </h3>
                            <p className="mt-3 text-sm leading-relaxed text-slate-600">
                                PT Sabar Ganda menyediakan unit hunian kost dan ruang usaha komersial (ruko) yang terawat berkala oleh tim operasional kami untuk memastikan kenyamanan dan kelancaran usaha setiap penyewa.
                            </p>
                        </div>

                        <div id="kontak" className="rounded-2xl border bg-slate-50 p-6">
                            <h4 className="text-base font-bold text-slate-900">
                                Kantor Pusat &amp; Pemasaran
                            </h4>
                            <ul className="mt-3 space-y-2 text-sm text-slate-600">
                                <li>
                                    <strong>Kantor Pusat:</strong> Jakarta
                                </li>
                                <li>
                                    <strong>Kantor Pemasaran:</strong> Bandung &amp; Cirebon
                                </li>
                                <li className="flex items-center gap-2 pt-1 font-medium text-[#22396F]">
                                    <Phone className="h-4 w-4" />
                                    <span>Layanan Informasi Unit via WhatsApp pada setiap detail properti</span>
                                </li>
                            </ul>
                        </div>
                    </div>
                </div>
            </section>

            {/* Footer Publik */}
            <footer className="border-t bg-slate-900 py-6 text-center text-xs text-slate-400">
                &copy; {new Date().getFullYear()} PT Sabar Ganda. Seluruh hak cipta dilindungi.
            </footer>
        </div>
    );
}

// Mematikan default AppLayout (sidebar) dari app.tsx agar tampil murni publik
CatalogIndex.layout = (page: React.ReactNode) => page;