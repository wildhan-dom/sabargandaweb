import { Head, Link } from '@inertiajs/react';
import { ArrowLeft, X } from 'lucide-react';
import { useState } from 'react';
import type { InventarisData } from '@/components/inventaris-form';
import { Button } from '@/components/ui/button';
import AppLayout from '@/layouts/app-layout';
import type { BreadcrumbItem } from '@/types';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Inventaris', href: '/inventaris' },
    { title: 'Detail Inventaris', href: '#' },
];

export default function Show({
    inventaris,
    role,
}: {
    inventaris: InventarisData & { tanggal_formatted: string };
    role: string;
}) {
    const [previewImage, setPreviewImage] = useState<string | null>(null);
    const isAdmin = role === 'admin';
    const isSpv = role === 'spv' || role === 'supervisor';

    const formatRupiah = (val: number | string) =>
        new Intl.NumberFormat('id-ID', {
            style: 'currency',
            currency: 'IDR',
            maximumFractionDigits: 0,
        }).format(Number(val));

    return (
        <>
            <Head title={`Detail Inventaris - ${inventaris.kode_barang}`} />

            <div className="flex flex-1 flex-col gap-4 p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <Button asChild size="sm" variant="outline">
                        <Link href="/inventaris">
                            <ArrowLeft className="mr-1.5 h-4 w-4" />
                            Kembali
                        </Link>
                    </Button>

                    {(isAdmin || isSpv) && (
                        <Link
                            href={`/inventaris/${inventaris.id}/edit`}
                            className="inline-flex h-8 items-center rounded-md bg-amber-500 px-3 text-xs font-medium text-white shadow-xs transition hover:bg-amber-600"
                        >
                            {isAdmin ? 'Edit Inventaris' : 'Audit Kondisi'}
                        </Link>
                    )}
                </div>

                <div className="space-y-6 rounded-xl border bg-white p-6 shadow-sm">
                    <div className="grid grid-cols-1 gap-4 border-b pb-4 md:grid-cols-3">
                        <div>
                            <span className="text-muted-foreground block text-xs">
                                Kode Barang
                            </span>
                            <span className="font-mono text-base font-bold">
                                {inventaris.kode_barang}
                            </span>
                        </div>
                        <div>
                            <span className="text-muted-foreground block text-xs">
                                Nama Barang
                            </span>
                            <span className="text-base font-bold">
                                {inventaris.nama_barang}
                            </span>
                        </div>
                        <div>
                            <span className="text-muted-foreground block text-xs">
                                Kategori
                            </span>
                            <span className="font-medium">{inventaris.kategori}</span>
                        </div>
                        <div>
                            <span className="text-muted-foreground block text-xs">
                                Lokasi Penempatan &amp; Unit
                            </span>
                            <span className="font-medium">
                                {inventaris.lokasi_penempatan} (
                                {inventaris.nama_unit || 'Gudang / Area Umum'})
                            </span>
                        </div>
                        <div>
                            <span className="text-muted-foreground block text-xs">
                                Jumlah &amp; Kondisi
                            </span>
                            <span className="font-semibold text-[#22396F]">
                                {inventaris.jumlah} Unit • {inventaris.kondisi}
                            </span>
                        </div>
                        <div>
                            <span className="text-muted-foreground block text-xs">
                                Harga Beli &amp; Tanggal Perolehan
                            </span>
                            <span className="text-base font-bold text-emerald-700">
                                {formatRupiah(inventaris.harga_beli)}
                            </span>
                            <span className="text-muted-foreground block text-xs">
                                Diperoleh: {inventaris.tanggal_formatted}
                            </span>
                        </div>
                    </div>

                    <div className="space-y-2">
                        <h3 className="text-sm font-semibold">Keterangan</h3>
                        <p className="whitespace-pre-line text-sm text-slate-700">
                            {inventaris.keterangan || '-'}
                        </p>
                    </div>

                    <div className="space-y-2 border-t pt-4">
                        <h3 className="text-sm font-semibold">Foto Barang</h3>
                        {!inventaris.foto_barang_url ? (
                            <p className="text-muted-foreground text-xs">
                                Tidak ada foto barang dilampirkan.
                            </p>
                        ) : (
                            <button
                                type="button"
                                onClick={() =>
                                    setPreviewImage(inventaris.foto_barang_url!)
                                }
                                className="overflow-hidden rounded-lg border"
                            >
                                <img
                                    src={inventaris.foto_barang_url}
                                    alt={inventaris.nama_barang}
                                    className="h-44 w-56 cursor-zoom-in object-cover transition hover:scale-105"
                                />
                            </button>
                        )}
                    </div>
                </div>
            </div>

            {previewImage && (
                <div
                    onClick={() => setPreviewImage(null)}
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
                >
                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="relative max-h-[90vh] max-w-4xl overflow-hidden rounded-xl bg-white p-2 shadow-2xl"
                    >
                        <button
                            type="button"
                            onClick={() => setPreviewImage(null)}
                            className="absolute top-3 right-3 rounded-full bg-black p-1.5 text-white hover:bg-neutral-800"
                        >
                            <X className="h-4 w-4" />
                        </button>
                        <img
                            src={previewImage}
                            alt="Review Foto Barang"
                            className="max-h-[82vh] w-auto rounded-lg object-contain"
                        />
                    </div>
                </div>
            )}
        </>
    );
}

Show.layout = (page: React.ReactNode) => (
    <AppLayout breadcrumbs={breadcrumbs}>{page}</AppLayout>
);