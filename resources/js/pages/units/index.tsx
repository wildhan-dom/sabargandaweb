import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    AlertCircle,
    Building2,
    CheckCircle2,
    Eye,
    MapPin,
    Maximize2,
    Pencil,
    Search,
    Trash2,
    X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import AppLayout from '@/layouts/app-layout';
import type { BreadcrumbItem } from '@/types';

type GalleryItem = {
    path: string;
    url: string;
};

type Unit = {
    id: number;
    nama_unit: string;
    jenis_unit: string;
    tipe_unit: string | null;
    alamat: string;
    harga: number;
    ukuran: string;
    kelebihan: string;
    status: string;
    status_label: string;
    foto_url: string | null;
    gambar_urls?: GalleryItem[];
};

type Paginated<T> = {
    data: T[];
    from: number | null;
    to: number | null;
    total: number;
    current_page: number;
    last_page: number;
    prev_page_url: string | null;
    next_page_url: string | null;
};

type ToastState = {
    id: number;
    type: 'success' | 'error';
    title: string;
    message: string;
} | null;

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Manajemen Unit', href: '/units' },
];

const statusClass: Record<string, string> = {
    tersedia: 'bg-green-100 text-green-800',
    terisi: 'bg-blue-100 text-blue-800',
    perawatan: 'bg-yellow-100 text-yellow-800',
};

export default function Index({
    units,
    isAdmin,
    filters,
    flash,
}: {
    units: Paginated<Unit>;
    isAdmin: boolean;
    filters?: {
        search?: string;
    };
    flash?: {
        success?: string | null;
        error?: string | null;
    };
}) {
    const { props } = usePage();
    const [search, setSearch] = useState(filters?.search ?? '');
    const [toast, setToast] = useState<ToastState>(null);
    const [selectedUnit, setSelectedUnit] = useState<Unit | null>(null);
    const isFirstRender = useRef(true);

    const formatRupiah = (val: number) =>
        new Intl.NumberFormat('id-ID', {
            style: 'currency',
            currency: 'IDR',
            maximumFractionDigits: 0,
        }).format(val);

    // Tangkap notifikasi flash & tutup otomatis setelah 3 detik
    useEffect(() => {
        const pageFlash = props.flash as
            | { success?: string | null; error?: string | null }
            | undefined;
        const successMsg = flash?.success ?? pageFlash?.success;
        const errorMsg =
            flash?.error ??
            pageFlash?.error ??
            (props.errors as Record<string, string> | undefined)?.error;

        if (successMsg) {
            setToast({
                id: Date.now(),
                type: 'success',
                title: 'Berhasil',
                message: successMsg,
            });
        } else if (errorMsg) {
            setToast({
                id: Date.now(),
                type: 'error',
                title: 'Gagal',
                message: errorMsg,
            });
        }
    }, [flash?.success, flash?.error, props.flash, props.errors]);

    useEffect(() => {
        if (!toast) return;

        const timer = setTimeout(() => {
            setToast(null);
        }, 3000);

        return () => clearTimeout(timer);
    }, [toast]);

    // Tutup modal detail unit saat menekan tombol Escape
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                setSelectedUnit(null);
            }
        };

        if (selectedUnit) {
            window.addEventListener('keydown', handleKeyDown);
        }
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [selectedUnit]);

    // Pencarian real-time dengan debounce 300ms
    useEffect(() => {
        if (isFirstRender.current) {
            isFirstRender.current = false;
            return;
        }

        const timer = setTimeout(() => {
            router.get(
                '/units',
                search.trim() ? { search: search.trim() } : {},
                {
                    preserveState: true,
                    preserveScroll: true,
                    replace: true,
                }
            );
        }, 300);

        return () => clearTimeout(timer);
    }, [search]);

    const handleDelete = (unit: Unit) => {
        if (confirm(`Yakin ingin menghapus unit "${unit.nama_unit}"?`)) {
            router.delete(`/units/${unit.id}`, { preserveScroll: true });
        }
    };

    return (
        <>
            <Head title="Manajemen Unit" />

            {/* Floating Toast Notification (Auto-dismiss 3 detik) */}
            {toast && (
                <div
                    key={toast.id}
                    role="alert"
                    className={`fixed top-5 right-5 z-50 w-full max-w-sm overflow-hidden rounded-xl border bg-white shadow-lg transition-all duration-300 dark:bg-zinc-900 ${
                        toast.type === 'success'
                            ? 'border-emerald-200 dark:border-emerald-800'
                            : 'border-red-200 dark:border-red-800'
                    }`}
                >
                    <style>{`
                        @keyframes toastShrink {
                            from { width: 100%; }
                            to { width: 0%; }
                        }
                    `}</style>

                    <div className="flex items-start gap-3 p-4">
                        <div
                            className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                                toast.type === 'success'
                                    ? 'bg-emerald-100 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400'
                                    : 'bg-red-100 text-red-600 dark:bg-red-950 dark:text-red-400'
                            }`}
                        >
                            {toast.type === 'success' ? (
                                <CheckCircle2 className="h-5 w-5" />
                            ) : (
                                <AlertCircle className="h-5 w-5" />
                            )}
                        </div>

                        <div className="flex-1">
                            <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                                {toast.title}
                            </p>
                            <p className="mt-0.5 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                                {toast.message}
                            </p>
                        </div>

                        <button
                            type="button"
                            onClick={() => setToast(null)}
                            aria-label="Tutup notifikasi"
                            className="rounded-md p-1 text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-600 dark:hover:bg-zinc-800 dark:hover:text-zinc-300"
                        >
                            <X className="h-4 w-4" />
                        </button>
                    </div>

                    <div className="h-1 w-full bg-zinc-100 dark:bg-zinc-800">
                        <div
                            className={`h-full ${
                                toast.type === 'success'
                                    ? 'bg-emerald-500'
                                    : 'bg-red-500'
                            }`}
                            style={{ animation: 'toastShrink 3s linear forwards' }}
                        />
                    </div>
                </div>
            )}

            {/* Modal Detail Unit (View) */}
            {selectedUnit && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
                    onClick={() => setSelectedUnit(null)}
                >
                    <div
                        className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border bg-white p-6 shadow-2xl dark:bg-zinc-900"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-start justify-between gap-4 border-b pb-4">
                            <div>
                                <div className="flex items-center gap-2">
                                    <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">
                                        {selectedUnit.nama_unit}
                                    </h2>
                                    <span
                                        className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                                            statusClass[selectedUnit.status] ??
                                            'bg-gray-100 text-gray-800'
                                        }`}
                                    >
                                        {selectedUnit.status_label}
                                    </span>
                                </div>
                                <p className="text-muted-foreground mt-1 text-xs">
                                    Detail Informasi Unit Properti
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={() => setSelectedUnit(null)}
                                aria-label="Tutup detail unit"
                                className="rounded-lg p-1.5 text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        <div className="mt-4 space-y-5">
                            {/* Foto Utama */}
                            {selectedUnit.foto_url ? (
                                <img
                                    src={selectedUnit.foto_url}
                                    alt={selectedUnit.nama_unit}
                                    className="h-64 w-full rounded-xl border object-cover"
                                />
                            ) : (
                                <div className="bg-muted text-muted-foreground flex h-48 w-full items-center justify-center rounded-xl border text-sm">
                                    Tidak ada foto utama
                                </div>
                            )}

                            {/* Galeri Foto Tambahan */}
                            {selectedUnit.gambar_urls &&
                                selectedUnit.gambar_urls.length > 0 && (
                                    <div>
                                        <p className="mb-2 text-xs font-semibold tracking-wider text-zinc-500 uppercase">
                                            Galeri Foto Tambahan
                                        </p>
                                        <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                                            {selectedUnit.gambar_urls.map(
                                                (item) => (
                                                    <img
                                                        key={item.path}
                                                        src={item.url}
                                                        alt={selectedUnit.nama_unit}
                                                        className="h-16 w-full rounded-lg border object-cover"
                                                    />
                                                )
                                            )}
                                        </div>
                                    </div>
                                )}

                            {/* Informasi Spesifikasi */}
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                                <div className="rounded-xl border bg-zinc-50/70 p-3 dark:bg-zinc-800/50">
                                    <span className="text-muted-foreground text-xs">
                                        Harga Sewa
                                    </span>
                                    <p className="mt-0.5 text-base font-bold text-emerald-600 dark:text-emerald-400">
                                        {formatRupiah(selectedUnit.harga)}
                                    </p>
                                </div>

                                <div className="rounded-xl border bg-zinc-50/70 p-3 dark:bg-zinc-800/50">
                                    <span className="text-muted-foreground flex items-center gap-1 text-xs">
                                        <Building2 className="h-3.5 w-3.5" />
                                        Jenis / Tipe
                                    </span>
                                    <p className="mt-0.5 text-sm font-semibold">
                                        {selectedUnit.jenis_unit}
                                        {selectedUnit.tipe_unit
                                            ? ` — ${selectedUnit.tipe_unit}`
                                            : ''}
                                    </p>
                                </div>

                                <div className="rounded-xl border bg-zinc-50/70 p-3 dark:bg-zinc-800/50">
                                    <span className="text-muted-foreground flex items-center gap-1 text-xs">
                                        <Maximize2 className="h-3.5 w-3.5" />
                                        Ukuran Unit
                                    </span>
                                    <p className="mt-0.5 text-sm font-semibold">
                                        {selectedUnit.ukuran || '-'}
                                    </p>
                                </div>
                            </div>

                            {/* Alamat Lengkap */}
                            <div className="rounded-xl border p-3.5">
                                <span className="text-muted-foreground flex items-center gap-1.5 text-xs font-medium">
                                    <MapPin className="h-3.5 w-3.5" />
                                    Alamat Lengkap
                                </span>
                                <p className="mt-1 text-sm leading-relaxed">
                                    {selectedUnit.alamat || '-'}
                                </p>
                            </div>

                            {/* Kelebihan & Fasilitas */}
                            <div className="rounded-xl border p-3.5">
                                <span className="text-muted-foreground text-xs font-medium">
                                    Kelebihan &amp; Fasilitas
                                </span>
                                <p className="mt-1 text-sm leading-relaxed whitespace-pre-line">
                                    {selectedUnit.kelebihan || '-'}
                                </p>
                            </div>
                        </div>

                        <div className="mt-6 flex justify-end gap-2 border-t pt-4">
                            {isAdmin && (
                                <Button
                                    size="sm"
                                    className="bg-yellow-500 text-white hover:bg-yellow-600"
                                    asChild
                                >
                                    <Link href={`/units/${selectedUnit.id}/edit`}>
                                        Edit Unit Ini
                                    </Link>
                                </Button>
                            )}
                            <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={() => setSelectedUnit(null)}
                            >
                                Tutup
                            </Button>
                        </div>
                    </div>
                </div>
            )}

            <div className="flex flex-1 flex-col gap-4 p-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <h1 className="text-xl font-bold">Manajemen Unit</h1>

                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                        {/* Input Pencarian Unit */}
                        <div className="relative w-full sm:w-64">
                            <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2" />
                            <Input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Cari nama, jenis, atau alamat..."
                                className="pr-8 pl-9"
                            />
                            {search && (
                                <button
                                    type="button"
                                    onClick={() => setSearch('')}
                                    aria-label="Hapus pencarian"
                                    className="text-muted-foreground hover:text-foreground absolute top-1/2 right-2.5 -translate-y-1/2"
                                >
                                    <X className="h-4 w-4" />
                                </button>
                            )}
                        </div>

                        {/* <a
                            href="/katalog"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="border-input bg-background hover:bg-accent hover:text-accent-foreground inline-flex h-8 items-center justify-center rounded-md border px-3 text-xs font-medium shadow-xs transition-colors"
                        >
                            Lihat Katalog Publik
                        </a> */}

                        {isAdmin && (
                            <Button size="sm" asChild>
                                <Link href="/units/create">+ Tambah Unit</Link>
                            </Button>
                        )}
                    </div>
                </div>

                <div className="overflow-x-auto rounded-xl border">
                    <table className="w-full text-left text-sm">
                        <thead className="bg-muted/50 text-muted-foreground">
                            <tr>
                                <th className="w-16 px-4 py-3 text-center font-medium">
                                    No
                                </th>
                                <th className="w-28 px-4 py-3 text-center font-medium">
                                    Foto
                                </th>
                                <th className="px-4 py-3 text-center font-medium">
                                    Nama Unit
                                </th>
                                <th className="px-4 py-3 text-center font-medium">
                                    Jenis / Tipe
                                </th>
                                <th className="px-4 py-3 text-center font-medium">
                                    Harga
                                </th>
                                <th className="px-4 py-3 text-center font-medium">
                                    Alamat
                                </th>
                                <th className="px-4 py-3 text-center font-medium">
                                    Status
                                </th>
                                <th className="w-52 px-4 py-3 text-center font-medium">
                                    Aksi
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            {units.data.length === 0 && (
                                <tr>
                                    <td
                                        colSpan={8}
                                        className="text-muted-foreground px-4 py-8 text-center"
                                    >
                                        {search.trim()
                                            ? `Data unit dengan kata kunci "${search}" tidak ditemukan.`
                                            : 'Belum ada data unit.'}
                                    </td>
                                </tr>
                            )}

                            {units.data.map((unit, index) => (
                                <tr key={unit.id} className="border-t">
                                    <td className="px-4 py-3 text-center">
                                        {(units.from ?? 1) + index}
                                    </td>
                                    <td className="px-4 py-3">
                                        {unit.foto_url ? (
                                            <img
                                                src={unit.foto_url}
                                                alt={unit.nama_unit}
                                                className="mx-auto h-14 w-20 rounded-md object-cover"
                                            />
                                        ) : (
                                            <div className="bg-muted text-muted-foreground mx-auto flex h-14 w-20 items-center justify-center rounded-md text-xs">
                                                Tidak ada
                                            </div>
                                        )}
                                    </td>
                                    <td className="px-4 py-3 font-medium">
                                        {unit.nama_unit}
                                    </td>
                                    <td className="px-4 py-3">
                                        <span className="font-medium">
                                            {unit.jenis_unit}
                                        </span>
                                        {unit.tipe_unit && (
                                            <span className="text-muted-foreground block text-xs">
                                                {unit.tipe_unit} ({unit.ukuran})
                                            </span>
                                        )}
                                    </td>
                                    <td className="px-4 py-3 font-medium">
                                        {formatRupiah(unit.harga)}
                                    </td>
                                    <td className="px-4 py-3">{unit.alamat}</td>
                                    <td className="px-4 py-3 text-center">
                                        <span
                                            className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                                                statusClass[unit.status] ??
                                                'bg-gray-100 text-gray-800'
                                            }`}
                                        >
                                            {unit.status_label}
                                        </span>
                                    </td>
                                    <td className="px-4 py-3">
                                        <div className="flex items-center justify-center gap-1.5">
                                            <Button
                                                type="button"
                                                size="sm"
                                                onClick={() =>
                                                    setSelectedUnit(unit)
                                                }
                                                className="bg-sky-600 text-white hover:bg-sky-700"
                                            >
                                                <Eye className="mr-1 h-3.5 w-3.5" />
                                                View
                                            </Button>

                                            {isAdmin && (
                                                <>
                                                    <Button
                                                        size="sm"
                                                        className="bg-yellow-500 text-white hover:bg-yellow-600"
                                                        asChild
                                                    >
                                                        <Link
                                                            href={`/units/${unit.id}/edit`}
                                                            className="inline-flex items-center"
                                                        >
                                                            <Pencil className="mr-1 h-3.5 w-3.5" />
                                                            Edit
                                                        </Link>
                                                    </Button>
                                                    <Button
                                                        type="button"
                                                        size="sm"
                                                        onClick={() =>
                                                            handleDelete(unit)
                                                        }
                                                        className="bg-red-600 text-white hover:bg-red-700"
                                                    >
                                                        <Trash2 className="mr-1 h-3.5 w-3.5" />
                                                        Hapus
                                                    </Button>
                                                </>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                {units.last_page > 1 && (
                    <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">
                            Halaman {units.current_page} dari {units.last_page} (
                            {units.total} unit)
                        </span>
                        <div className="flex gap-2">
                            {units.prev_page_url ? (
                                <Button size="sm" variant="outline" asChild>
                                    <Link
                                        href={units.prev_page_url}
                                        preserveScroll
                                    >
                                        Sebelumnya
                                    </Link>
                                </Button>
                            ) : (
                                <Button size="sm" variant="outline" disabled>
                                    Sebelumnya
                                </Button>
                            )}
                            {units.next_page_url ? (
                                <Button size="sm" variant="outline" asChild>
                                    <Link
                                        href={units.next_page_url}
                                        preserveScroll
                                    >
                                        Berikutnya
                                    </Link>
                                </Button>
                            ) : (
                                <Button size="sm" variant="outline" disabled>
                                    Berikutnya
                                </Button>
                            )}
                        </div>
                    </div>
                )}
            </div>
        </>
    );
}

Index.layout = (page: React.ReactNode) => (
    <AppLayout breadcrumbs={breadcrumbs}>{page}</AppLayout>
);