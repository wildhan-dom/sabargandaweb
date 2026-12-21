import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    AlertCircle,
    Boxes,
    CheckCircle2,
    Loader2,
    Plus,
    Search,
    Trash2,
    X,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import AppLayout from '@/layouts/app-layout';
import type { BreadcrumbItem } from '@/types';

type InventarisRow = {
    id: number;
    unit_id: number | null;
    nama_unit: string | null;
    kode_barang: string;
    nama_barang: string;
    kategori: string;
    jumlah: number;
    kondisi: string;
    lokasi_penempatan: string;
    tanggal_formatted: string;
    harga_beli: number;
    foto_barang_url: string | null;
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
    message: string;
};

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Inventaris', href: '/inventaris' },
];

const kondisiBadge: Record<string, string> = {
    Baik: 'bg-green-100 text-green-800',
    'Rusak Ringan': 'bg-amber-100 text-amber-800',
    'Rusak Berat': 'bg-red-100 text-red-800',
    Hilang: 'bg-slate-200 text-slate-800',
};

function ToastNotification() {
    const { props } = usePage<{
        flash?: { success?: string | null; error?: string | null };
    }>();
    const flash = props.flash;

    const [toast, setToast] = useState<ToastState | null>(null);
    const [entered, setEntered] = useState(false);
    const [progressStarted, setProgressStarted] = useState(false);

    const idRef = useRef(0);
    const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const removeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const clearTimers = () => {
        if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
        if (removeTimerRef.current) clearTimeout(removeTimerRef.current);
    };

    const dismiss = () => {
        clearTimers();
        setEntered(false);
        removeTimerRef.current = setTimeout(() => {
            setToast(null);
        }, 300);
    };

    useEffect(() => {
        const message = flash?.success ?? flash?.error;
        const type: 'success' | 'error' = flash?.success ? 'success' : 'error';
        if (!message) return;

        clearTimers();
        idRef.current += 1;
        setToast({ id: idRef.current, type, message });
        setEntered(false);
        setProgressStarted(false);

        let raf2 = 0;
        const raf1 = requestAnimationFrame(() => {
            raf2 = requestAnimationFrame(() => {
                setEntered(true);
                setProgressStarted(true);
            });
        });

        hideTimerRef.current = setTimeout(() => {
            setEntered(false);
            removeTimerRef.current = setTimeout(() => {
                setToast(null);
            }, 300);
        }, 3000);

        return () => {
            cancelAnimationFrame(raf1);
            if (raf2) cancelAnimationFrame(raf2);
            clearTimers();
        };
    }, [flash]);

    if (!toast) return null;

    const isSuccess = toast.type === 'success';

    return (
        <div
            key={toast.id}
            role={isSuccess ? 'status' : 'alert'}
            aria-live="polite"
            className={`fixed top-5 right-5 z-[60] w-[calc(100vw-2.5rem)] max-w-sm overflow-hidden rounded-xl border bg-white shadow-xl transition-all duration-300 ease-out ${
                isSuccess ? 'border-emerald-200' : 'border-red-200'
            } ${
                entered
                    ? 'translate-y-0 scale-100 opacity-100'
                    : '-translate-y-3 scale-95 opacity-0'
            }`}
        >
            <div className="flex items-start gap-3 p-4">
                <div
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                        isSuccess
                            ? 'bg-emerald-50 text-emerald-600'
                            : 'bg-red-50 text-red-600'
                    }`}
                >
                    {isSuccess ? (
                        <CheckCircle2 className="h-5 w-5" />
                    ) : (
                        <AlertCircle className="h-5 w-5" />
                    )}
                </div>

                <div className="min-w-0 flex-1 pt-0.5">
                    <p className="text-sm font-semibold text-slate-900">
                        {isSuccess ? 'Berhasil' : 'Gagal'}
                    </p>
                    <p className="mt-0.5 text-sm leading-snug text-slate-600">
                        {toast.message}
                    </p>
                </div>

                <button
                    type="button"
                    aria-label="Tutup notifikasi"
                    onClick={dismiss}
                    className="rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
                >
                    <X className="h-4 w-4" />
                </button>
            </div>

            {/* Progress bar hitung mundur 3 detik */}
            <div className="h-1 w-full bg-slate-100">
                <div
                    className={isSuccess ? 'h-full bg-emerald-500' : 'h-full bg-red-500'}
                    style={{
                        width: progressStarted ? '0%' : '100%',
                        transition: progressStarted ? 'width 3000ms linear' : 'none',
                    }}
                />
            </div>
        </div>
    );
}

function DeleteConfirmModal({
    item,
    isDeleting,
    onCancel,
    onConfirm,
}: {
    item: InventarisRow | null;
    isDeleting: boolean;
    onCancel: () => void;
    onConfirm: () => void;
}) {
    useEffect(() => {
        if (!item) return;

        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape' && !isDeleting) {
                onCancel();
            }
        };

        const prevOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        window.addEventListener('keydown', handleKeyDown);

        return () => {
            document.body.style.overflow = prevOverflow;
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, [item, isDeleting, onCancel]);

    if (!item) return null;

    return (
        <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="delete-modal-title"
            aria-describedby="delete-modal-desc"
            onClick={() => {
                if (!isDeleting) onCancel();
            }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
        >
            <div
                onClick={(e) => e.stopPropagation()}
                className="relative w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
            >
                <button
                    type="button"
                    aria-label="Tutup dialog"
                    disabled={isDeleting}
                    onClick={onCancel}
                    className="absolute top-4 right-4 rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 disabled:pointer-events-none disabled:opacity-40"
                >
                    <X className="h-4 w-4" />
                </button>

                <div className="flex flex-col items-center text-center">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-600 ring-8 ring-red-50/70">
                        <Trash2 className="h-5 w-5" />
                    </div>

                    <h2
                        id="delete-modal-title"
                        className="mt-4 text-lg font-bold text-slate-900"
                    >
                        Hapus Data Inventaris?
                    </h2>

                    <p
                        id="delete-modal-desc"
                        className="mt-1.5 text-sm text-slate-500"
                    >
                        Data inventaris berikut beserta file foto terkait (jika ada)
                        akan dihapus secara permanen dan tidak dapat dikembalikan.
                    </p>
                </div>

                {/* Ringkasan item yang akan dihapus */}
                <div className="mt-5 flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
                    {item.foto_barang_url ? (
                        <img
                            src={item.foto_barang_url}
                            alt={item.nama_barang}
                            className="h-12 w-12 shrink-0 rounded-lg border border-slate-200 object-cover"
                        />
                    ) : (
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-400">
                            <Boxes className="h-5 w-5" />
                        </div>
                    )}

                    <div className="min-w-0 flex-1 text-left">
                        <div className="flex flex-wrap items-center gap-1.5">
                            <span className="rounded bg-[#22396F]/10 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-[#22396F]">
                                {item.kode_barang}
                            </span>
                            <span
                                className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                                    kondisiBadge[item.kondisi] ?? 'bg-gray-100'
                                }`}
                            >
                                {item.kondisi}
                            </span>
                        </div>
                        <p className="mt-1 truncate text-sm font-semibold text-slate-900">
                            {item.nama_barang}
                        </p>
                        <p className="truncate text-xs text-slate-500">
                            {item.lokasi_penempatan} •{' '}
                            {item.nama_unit
                                ? `Unit: ${item.nama_unit}`
                                : 'Gudang / Area Umum'}
                        </p>
                    </div>
                </div>

                <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
                    <Button
                        type="button"
                        variant="outline"
                        disabled={isDeleting}
                        onClick={onCancel}
                        className="w-full sm:w-auto"
                    >
                        Batal
                    </Button>
                    <Button
                        type="button"
                        variant="destructive"
                        disabled={isDeleting}
                        onClick={onConfirm}
                        className="w-full bg-red-600 text-white hover:bg-red-700 sm:w-auto"
                    >
                        {isDeleting ? (
                            <>
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                Menghapus...
                            </>
                        ) : (
                            <>
                                <Trash2 className="mr-2 h-4 w-4" />
                                Ya, Hapus Data
                            </>
                        )}
                    </Button>
                </div>
            </div>
        </div>
    );
}

export default function Index({
    inventaris,
    kondisiList,
    filters,
    role,
}: {
    inventaris: Paginated<InventarisRow>;
    kondisiList: Record<string, string>;
    filters?: { kondisi?: string; search?: string };
    role: string;
}) {
    const [search, setSearch] = useState(filters?.search ?? '');
    const [deleteTarget, setDeleteTarget] = useState<InventarisRow | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);

    const activeKondisi = filters?.kondisi ?? '';
    const isAdmin = role === 'admin';
    const isSpv = role === 'spv' || role === 'supervisor';

    const formatRupiah = (val: number) =>
        new Intl.NumberFormat('id-ID', {
            style: 'currency',
            currency: 'IDR',
            maximumFractionDigits: 0,
        }).format(val);

    const applyFilter = (kondisiVal: string, keyword: string) => {
        router.get(
            '/inventaris',
            {
                ...(kondisiVal ? { kondisi: kondisiVal } : {}),
                ...(keyword ? { search: keyword } : {}),
            },
            { preserveState: true, replace: true }
        );
    };

    const handleCloseDeleteModal = useCallback(() => {
        if (!isDeleting) {
            setDeleteTarget(null);
        }
    }, [isDeleting]);

    const handleConfirmDelete = () => {
        if (!deleteTarget) return;

        setIsDeleting(true);
        router.delete(`/inventaris/${deleteTarget.id}`, {
            preserveScroll: true,
            onSuccess: () => {
                setDeleteTarget(null);
            },
            onFinish: () => {
                setIsDeleting(false);
            },
        });
    };

    return (
        <>
            <Head title="Manajemen Inventaris" />
            <ToastNotification />

            <DeleteConfirmModal
                item={deleteTarget}
                isDeleting={isDeleting}
                onCancel={handleCloseDeleteModal}
                onConfirm={handleConfirmDelete}
            />

            <div className="flex flex-1 flex-col gap-4 p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <h1 className="text-xl font-bold">Manajemen Inventaris</h1>
                    {isAdmin && (
                        <Link
                            href="/inventaris/create"
                            className="inline-flex h-9 shrink-0 items-center gap-2 whitespace-nowrap rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-xs transition hover:bg-primary/90"
                        >
                            <Plus className="h-4 w-4 shrink-0" />
                            <span>Tambah Inventaris</span>
                        </Link>
                    )}
                </div>

                {/* Filter Kondisi & Search Bar */}
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex flex-wrap gap-1.5">
                        <Button
                            size="sm"
                            variant={activeKondisi === '' ? 'default' : 'outline'}
                            onClick={() => applyFilter('', search)}
                        >
                            Semua
                        </Button>
                        {Object.entries(kondisiList).map(([key, label]) => (
                            <Button
                                key={key}
                                size="sm"
                                variant={
                                    activeKondisi === key ? 'default' : 'outline'
                                }
                                onClick={() => applyFilter(key, search)}
                            >
                                {label}
                            </Button>
                        ))}
                    </div>

                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            applyFilter(activeKondisi, search);
                        }}
                        className="flex gap-2"
                    >
                        <div className="relative">
                            <Search className="text-muted-foreground absolute top-1/2 left-2.5 h-4 w-4 -translate-y-1/2" />
                            <Input
                                type="text"
                                placeholder="Cari kode / nama / kategori / lokasi..."
                                value={search}
                                onChange={(e) => {
                                    const val = e.target.value;
                                    setSearch(val);
                                    applyFilter(activeKondisi, val);
                                }}
                                className="h-9 w-64 pl-8"
                            />
                        </div>
                        <Button type="submit" size="sm" variant="secondary">
                            Cari
                        </Button>
                    </form>
                </div>

                {/* Tabel Inventaris */}
                <div className="overflow-x-auto rounded-xl border bg-white">
                    <table className="w-full text-sm">
                        <thead className="bg-muted/50 text-muted-foreground">
                            <tr>
                                <th className="w-12 px-4 py-3 text-center font-medium">
                                    No
                                </th>
                                <th className="px-4 py-3 text-center font-medium">
                                    Kode
                                </th>
                                <th className="px-4 py-3 text-center font-medium">
                                    Nama Barang &amp; Kategori
                                </th>
                                <th className="px-4 py-3 text-center font-medium">
                                    Lokasi / Unit
                                </th>
                                <th className="px-4 py-3 text-center font-medium">
                                    Jumlah
                                </th>
                                <th className="px-4 py-3 text-center font-medium">
                                    Kondisi
                                </th>
                                <th className="px-4 py-3 text-center font-medium">
                                    Harga Beli
                                </th>
                                <th className="w-52 px-4 py-3 text-center font-medium">
                                    Aksi
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            {inventaris.data.length === 0 && (
                                <tr>
                                    <td
                                        colSpan={8}
                                        className="text-muted-foreground px-4 py-8 text-center"
                                    >
                                        Belum ada data inventaris yang ditemukan.
                                    </td>
                                </tr>
                            )}

                            {inventaris.data.map((item, idx) => (
                                <tr key={item.id} className="border-t">
                                    <td className="px-4 py-3 text-center">
                                        {(inventaris.from ?? 1) + idx}
                                    </td>
                                    <td className="px-4 py-3 text-center font-mono text-xs font-semibold">
                                        {item.kode_barang}
                                    </td>
                                    <td className="px-4 py-3">
                                        <span className="block font-medium">
                                            {item.nama_barang}
                                        </span>
                                        <span className="text-muted-foreground text-xs">
                                            {item.kategori} • Perolehan:{' '}
                                            {item.tanggal_formatted}
                                        </span>
                                    </td>
                                    <td className="px-4 py-3">
                                        <span className="block font-medium">
                                            {item.lokasi_penempatan}
                                        </span>
                                        <span className="text-muted-foreground text-xs">
                                            {item.nama_unit
                                                ? `Unit: ${item.nama_unit}`
                                                : 'Gudang / Area Umum'}
                                        </span>
                                    </td>
                                    <td className="px-4 py-3 text-center font-medium">
                                        {item.jumlah}
                                    </td>
                                    <td className="px-4 py-3 text-center">
                                        <span
                                            className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${
                                                kondisiBadge[item.kondisi] ??
                                                'bg-gray-100'
                                            }`}
                                        >
                                            {item.kondisi}
                                        </span>
                                    </td>
                                    <td className="px-4 py-3 text-right font-medium">
                                        {formatRupiah(item.harga_beli)}
                                    </td>
                                    <td className="px-4 py-3">
                                        <div className="flex flex-wrap items-center justify-center gap-1.5">
                                            <Button asChild size="sm" variant="outline">
                                                <Link href={`/inventaris/${item.id}`}>
                                                    Detail
                                                </Link>
                                            </Button>

                                            {(isAdmin || isSpv) && (
                                                <Link
                                                    href={`/inventaris/${item.id}/edit`}
                                                    className="inline-flex h-8 items-center rounded-md bg-amber-500 px-3 text-xs font-medium text-white shadow-xs transition hover:bg-amber-600"
                                                >
                                                    {isAdmin ? 'Edit' : 'Audit'}
                                                </Link>
                                            )}

                                            {isAdmin && (
                                                <Button
                                                    size="sm"
                                                    variant="destructive"
                                                    onClick={() => setDeleteTarget(item)}
                                                >
                                                    Hapus
                                                </Button>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                {/* Pagination */}
                {inventaris.last_page > 1 && (
                    <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">
                            Menampilkan {inventaris.from ?? 0}–{inventaris.to ?? 0} dari{' '}
                            {inventaris.total} data (Halaman {inventaris.current_page}{' '}
                            dari {inventaris.last_page})
                        </span>
                        <div className="flex gap-2">
                            {inventaris.prev_page_url ? (
                                <Button asChild size="sm" variant="outline">
                                    <Link
                                        href={inventaris.prev_page_url}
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
                            {inventaris.next_page_url ? (
                                <Button asChild size="sm" variant="outline">
                                    <Link
                                        href={inventaris.next_page_url}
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