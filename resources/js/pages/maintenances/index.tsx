import { Head, Link, router, usePage } from '@inertiajs/react';
import { FileDown, Plus, Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import AppLayout from '@/layouts/app-layout';
import type { BreadcrumbItem } from '@/types';

type MaintenanceRow = {
    id: number;
    pelapor: string;
    lokasi_unit: string;
    petugas: string | null;
    tanggal_formatted: string;
    kategori_kerusakan: string;
    prioritas: string;
    total_biaya: number;
    status: string;
    status_approval: string;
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

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Maintenance', href: '/maintenances' },
];

const statusBadge: Record<string, string> = {
    Pending: 'bg-yellow-100 text-yellow-800',
    Diproses: 'bg-blue-100 text-blue-800',
    Selesai: 'bg-green-100 text-green-800',
    Dibatalkan: 'bg-red-100 text-red-800',
};

const priorityBadge: Record<string, string> = {
    Rendah: 'bg-slate-100 text-slate-700',
    Sedang: 'bg-amber-100 text-amber-800',
    Tinggi: 'bg-red-100 text-red-800',
};

function FlashMessage() {
    const flash = usePage<{ flash?: { success?: string | null } }>().props.flash;
    const [message, setMessage] = useState<string | null>(null);

    useEffect(() => {
        if (!flash?.success) return;
        setMessage(flash.success);
        const timer = setTimeout(() => setMessage(null), 5000);
        return () => clearTimeout(timer);
    }, [flash]);

    if (!message) return null;

    return (
        <div
            role="status"
            className="flex items-start justify-between gap-4 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800"
        >
            <span>{message}</span>
            <button
                type="button"
                aria-label="Tutup"
                className="leading-none"
                onClick={() => setMessage(null)}
            >
                &times;
            </button>
        </div>
    );
}

export default function Index({
    maintenances,
    statuses,
    filters,
    role,
}: {
    maintenances: Paginated<MaintenanceRow>;
    statuses: Record<string, string>;
    filters?: { status?: string; search?: string };
    role: string;
}) {
    const [search, setSearch] = useState(filters?.search ?? '');
    const activeStatus = filters?.status ?? '';
    const isAdmin = role === 'admin';
    const isSpv = role === 'spv' || role === 'supervisor';

    const formatRupiah = (val: number) =>
        new Intl.NumberFormat('id-ID', {
            style: 'currency',
            currency: 'IDR',
            maximumFractionDigits: 0,
        }).format(val);

    const applyFilter = (statusVal: string, keyword: string) => {
        router.get(
            '/maintenances',
            {
                ...(statusVal ? { status: statusVal } : {}),
                ...(keyword ? { search: keyword } : {}),
            },
            { preserveState: true, replace: true }
        );
    };

    const handleDelete = (item: MaintenanceRow) => {
        if (
            confirm(
                `Yakin ingin menghapus tiket maintenance "${item.lokasi_unit}"?`
            )
        ) {
            router.delete(`/maintenances/${item.id}`, { preserveScroll: true });
        }
    };

    return (
        <>
            <Head title="Maintenance Unit" />

            <div className="flex flex-1 flex-col gap-4 p-4">
                <FlashMessage />

                <div className="flex flex-wrap items-center justify-between gap-3">
                    <h1 className="text-xl font-bold">Manajemen Maintenance</h1>
                    {isAdmin && (
                        <Link
                            href="/maintenances/create"
                            className="inline-flex h-9 shrink-0 items-center gap-2 whitespace-nowrap rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-xs transition hover:bg-primary/90"
                        >
                            <Plus className="h-4 w-4 shrink-0" />
                            <span>Tambah Tiket</span>
                        </Link>
                    )}
                </div>

                {/* Filter Bar */}
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex flex-wrap gap-1.5">
                        <Button
                            size="sm"
                            variant={activeStatus === '' ? 'default' : 'outline'}
                            onClick={() => applyFilter('', search)}
                        >
                            Semua
                        </Button>
                        {Object.entries(statuses).map(([key, label]) => (
                            <Button
                                key={key}
                                size="sm"
                                variant={
                                    activeStatus === key ? 'default' : 'outline'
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
                            applyFilter(activeStatus, search);
                        }}
                        className="flex gap-2"
                    >
                        <div className="relative">
                            <Search className="text-muted-foreground absolute top-1/2 left-2.5 h-4 w-4 -translate-y-1/2" />
                            <Input
                                type="text"
                                placeholder="Cari unit / petugas / kategori..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                className="h-9 pl-8"
                            />
                        </div>
                        <Button type="submit" size="sm" variant="secondary">
                            Cari
                        </Button>
                    </form>
                </div>

                <div className="overflow-x-auto rounded-xl border">
                    <table className="w-full text-left text-sm">
                        <thead className="bg-muted/50 text-muted-foreground">
                            <tr>
                                <th className="w-12 px-4 py-3 font-medium">No</th>
                                <th className="px-4 py-3 font-medium">Unit &amp; Tanggal</th>
                                <th className="px-4 py-3 font-medium">Petugas</th>
                                <th className="px-4 py-3 font-medium">Kerusakan</th>
                                <th className="px-4 py-3 font-medium">Prioritas</th>
                                <th className="px-4 py-3 font-medium">Biaya</th>
                                <th className="px-4 py-3 font-medium">Status</th>
                                <th className="px-4 py-3 font-medium">Approval</th>
                                <th className="w-56 px-4 py-3 font-medium">Aksi</th>
                            </tr>
                        </thead>
                        <tbody>
                            {maintenances.data.length === 0 && (
                                <tr>
                                    <td
                                        colSpan={9}
                                        className="text-muted-foreground px-4 py-8 text-center"
                                    >
                                        Belum ada data laporan maintenance.
                                    </td>
                                </tr>
                            )}

                            {maintenances.data.map((item, idx) => (
                                <tr key={item.id} className="border-t">
                                    <td className="px-4 py-3">
                                        {(maintenances.from ?? 1) + idx}
                                    </td>
                                    <td className="px-4 py-3">
                                        <span className="block font-medium">
                                            {item.lokasi_unit}
                                        </span>
                                        <span className="text-muted-foreground text-xs">
                                            {item.tanggal_formatted} • Pelapor:{' '}
                                            {item.pelapor}
                                        </span>
                                    </td>
                                    <td className="px-4 py-3">
                                        {item.petugas || (
                                            <span className="text-muted-foreground text-xs italic">
                                                -
                                            </span>
                                        )}
                                    </td>
                                    <td className="px-4 py-3">
                                        {item.kategori_kerusakan}
                                    </td>
                                    <td className="px-4 py-3">
                                        <span
                                            className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                                                priorityBadge[item.prioritas] ??
                                                'bg-gray-100'
                                            }`}
                                        >
                                            {item.prioritas}
                                        </span>
                                    </td>
                                    <td className="px-4 py-3 font-medium">
                                        {formatRupiah(item.total_biaya)}
                                    </td>
                                    <td className="px-4 py-3">
                                        <span
                                            className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                                                statusBadge[item.status] ??
                                                'bg-gray-100'
                                            }`}
                                        >
                                            {item.status}
                                        </span>
                                    </td>
                                    <td className="px-4 py-3 text-xs font-medium">
                                        {item.status_approval}
                                    </td>
                                    <td className="px-4 py-3">
                                        <div className="flex flex-wrap gap-1.5">
                                            <Button asChild size="sm" variant="outline">
                                                <Link href={`/maintenances/${item.id}`}>
                                                    Detail
                                                </Link>
                                            </Button>
                                            <Button asChild size="sm" variant="outline">
                                                <Link
                                                    href={`/maintenances/${item.id}/edit`}
                                                >
                                                    {isAdmin
                                                        ? 'Edit'
                                                        : isSpv
                                                          ? 'Validasi'
                                                          : 'Approval'}
                                                </Link>
                                            </Button>
                                            <a
                                                href={`/maintenances/${item.id}/pdf`}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="border-input bg-background hover:bg-accent inline-flex h-8 items-center rounded-md border px-2.5 text-xs font-medium"
                                                title="Export PDF"
                                            >
                                                <FileDown className="h-3.5 w-3.5" />
                                            </a>
                                            {isAdmin && (
                                                <Button
                                                    size="sm"
                                                    variant="destructive"
                                                    onClick={() => handleDelete(item)}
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

                {maintenances.last_page > 1 && (
                    <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">
                            Halaman {maintenances.current_page} dari{' '}
                            {maintenances.last_page}
                        </span>
                        <div className="flex gap-2">
                            {maintenances.prev_page_url ? (
                                <Button asChild size="sm" variant="outline">
                                    <Link
                                        href={maintenances.prev_page_url}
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
                            {maintenances.next_page_url ? (
                                <Button asChild size="sm" variant="outline">
                                    <Link
                                        href={maintenances.next_page_url}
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