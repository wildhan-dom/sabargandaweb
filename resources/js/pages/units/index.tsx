import { Head, Link, router, usePage } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import type { BreadcrumbItem } from '@/types';

type Unit = {
    id: number;
    nama_unit: string;
    alamat: string;
    status: string;
    status_label: string;
    foto_url: string | null;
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
    { title: 'Manajemen Unit', href: '/units' },
];

const statusClass: Record<string, string> = {
    tersedia: 'bg-green-100 text-green-800',
    terisi: 'bg-blue-100 text-blue-800',
    perawatan: 'bg-yellow-100 text-yellow-800',
};

// Notifikasi sukses: hilang otomatis setelah 5 detik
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

export default function Index({ units }: { units: Paginated<Unit> }) {
    const handleDelete = (unit: Unit) => {
        if (confirm(`Yakin ingin menghapus unit "${unit.nama_unit}"?`)) {
            router.delete(`/units/${unit.id}`, { preserveScroll: true });
        }
    };

    return (
        <>
            <Head title="Manajemen Unit" />

            <div className="flex flex-1 flex-col gap-4 p-4">
                <FlashMessage />

                <div className="flex items-center justify-between">
                    <h1 className="text-xl font-bold">Manajemen Unit</h1>
                    <Button >
                        <Link href="/units/create">+ Tambah Unit</Link>
                    </Button>
                </div>

                <div className="overflow-x-auto rounded-xl border">
                    <table className="w-full text-left text-sm">
                        <thead className="bg-muted/50 text-muted-foreground">
                            <tr>
                                <th className="w-16 px-4 py-3 font-medium">No</th>
                                <th className="w-28 px-4 py-3 font-medium">Foto</th>
                                <th className="px-4 py-3 font-medium">Nama Unit</th>
                                <th className="px-4 py-3 font-medium">Alamat</th>
                                <th className="px-4 py-3 font-medium">Status</th>
                                <th className="w-40 px-4 py-3 font-medium">Aksi</th>
                            </tr>
                        </thead>
                        <tbody>
                            {units.data.length === 0 && (
                                <tr>
                                    <td
                                        colSpan={6}
                                        className="text-muted-foreground px-4 py-8 text-center"
                                    >
                                        Belum ada data unit.
                                    </td>
                                </tr>
                            )}

                            {units.data.map((unit, index) => (
                                <tr key={unit.id} className="border-t">
                                    <td className="px-4 py-3">
                                        {(units.from ?? 1) + index}
                                    </td>
                                    <td className="px-4 py-3">
                                        {unit.foto_url ? (
                                            <img
                                                src={unit.foto_url}
                                                alt={unit.nama_unit}
                                                className="h-14 w-20 rounded-md object-cover"
                                            />
                                        ) : (
                                            <div className="bg-muted text-muted-foreground flex h-14 w-20 items-center justify-center rounded-md text-xs">
                                                Tidak ada
                                            </div>
                                        )}
                                    </td>
                                    <td className="px-4 py-3 font-medium">
                                        {unit.nama_unit}
                                    </td>
                                    <td className="px-4 py-3">{unit.alamat}</td>
                                    <td className="px-4 py-3">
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
                                        <div className="flex gap-2">
                                            <Button  size="sm" variant="outline">
                                                <Link href={`/units/${unit.id}/edit`}>Edit</Link>
                                            </Button>
                                            <Button
                                                size="sm"
                                                variant="destructive"
                                                onClick={() => handleDelete(unit)}
                                            >
                                                Hapus
                                            </Button>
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
                            Halaman {units.current_page} dari {units.last_page}
                        </span>
                        <div className="flex gap-2">
                            {units.prev_page_url ? (
                                <Button  size="sm" variant="outline">
                                    <Link href={units.prev_page_url} preserveScroll>
                                        Sebelumnya
                                    </Link>
                                </Button>
                            ) : (
                                <Button size="sm" variant="outline" disabled>
                                    Sebelumnya
                                </Button>
                            )}
                            {units.next_page_url ? (
                                <Button  size="sm" variant="outline">
                                    <Link href={units.next_page_url} preserveScroll>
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

Index.layout = { breadcrumbs };