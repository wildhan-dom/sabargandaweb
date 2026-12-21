import { Head, Link } from '@inertiajs/react';
import { ArrowLeft, FileDown, X } from 'lucide-react';
import { useState } from 'react';
import type { PhotoItem } from '@/components/maintenance-form';
import { Button } from '@/components/ui/button';
import AppLayout from '@/layouts/app-layout';
import type { BreadcrumbItem } from '@/types';

type MaintenanceDetail = {
    id: number;
    pelapor: string;
    lokasi_unit: string;
    petugas: string | null;
    tanggal_formatted: string;
    kategori_kerusakan: string;
    prioritas: string;
    deskripsi_keluhan: string;
    total_biaya: number;
    status: string;
    status_approval: string;
    catatan: string | null;
    foto_kerusakan: PhotoItem[];
    foto_selesai: PhotoItem[];
    foto_nota: PhotoItem[];
};

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Maintenance', href: '/maintenances' },
    { title: 'Detail Laporan', href: '#' },
];

export default function Show({
    maintenance,
}: {
    maintenance: MaintenanceDetail;
}) {
    const [previewImage, setPreviewImage] = useState<string | null>(null);

    const formatRupiah = (val: number) =>
        new Intl.NumberFormat('id-ID', {
            style: 'currency',
            currency: 'IDR',
            maximumFractionDigits: 0,
        }).format(val);

    const renderGallery = (title: string, photos: PhotoItem[]) => (
        <div className="space-y-2">
            <h3 className="text-sm font-semibold text-slate-800">{title}</h3>
            {photos.length === 0 ? (
                <p className="text-muted-foreground text-xs">Tidak ada foto dilampirkan.</p>
            ) : (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {photos.map((p, idx) => (
                        <button
                            key={idx}
                            type="button"
                            onClick={() => setPreviewImage(p.url)}
                            className="overflow-hidden rounded-lg border text-left"
                        >
                            <img
                                src={p.url}
                                alt={`${title} ${idx + 1}`}
                                className="h-32 w-full cursor-zoom-in object-cover transition hover:scale-105"
                            />
                        </button>
                    ))}
                </div>
            )}
        </div>
    );

    return (
        <>
            <Head title={`Detail Maintenance #${maintenance.id}`} />

            <div className="flex flex-1 flex-col gap-4 p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <Button asChild size="sm" variant="outline">
                        <Link href="/maintenances">
                            <ArrowLeft className="mr-1.5 h-4 w-4" />
                            Kembali
                        </Link>
                    </Button>

                    <div className="flex gap-2">
                        <Button asChild size="sm" variant="outline">
                            <Link href={`/maintenances/${maintenance.id}/edit`}>
                                Proses / Edit
                            </Link>
                        </Button>
                        <a
                            href={`/maintenances/${maintenance.id}/pdf`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex h-8 items-center gap-1.5 rounded-md bg-[#22396F] px-3 text-xs font-medium text-white hover:bg-[#1a2c56]"
                        >
                            <FileDown className="h-4 w-4" />
                            Export PDF
                        </a>
                    </div>
                </div>

                <div className="space-y-6 rounded-xl border bg-white p-6 shadow-sm">
                    <div className="grid grid-cols-1 gap-4 border-b pb-4 md:grid-cols-3">
                        <div>
                            <span className="text-muted-foreground block text-xs">
                                Lokasi / Unit
                            </span>
                            <span className="text-base font-bold">
                                {maintenance.lokasi_unit}
                            </span>
                        </div>
                        <div>
                            <span className="text-muted-foreground block text-xs">
                                Petugas
                            </span>
                            <span className="font-medium">
                                {maintenance.petugas || '-'}
                            </span>
                        </div>
                        <div>
                            <span className="text-muted-foreground block text-xs">
                                Tanggal &amp; Pelapor
                            </span>
                            <span className="font-medium">
                                {maintenance.tanggal_formatted} • {maintenance.pelapor}
                            </span>
                        </div>
                        <div>
                            <span className="text-muted-foreground block text-xs">
                                Kategori &amp; Prioritas
                            </span>
                            <span className="font-medium">
                                {maintenance.kategori_kerusakan} ({maintenance.prioritas})
                            </span>
                        </div>
                        <div>
                            <span className="text-muted-foreground block text-xs">
                                Status Pengerjaan &amp; Approval
                            </span>
                            <span className="font-semibold text-[#22396F]">
                                {maintenance.status} ({maintenance.status_approval})
                            </span>
                        </div>
                        <div>
                            <span className="text-muted-foreground block text-xs">
                                Total Biaya Perbaikan
                            </span>
                            <span className="text-base font-bold text-emerald-700">
                                {formatRupiah(maintenance.total_biaya)}
                            </span>
                        </div>
                    </div>

                    <div className="space-y-2">
                        <h3 className="text-sm font-semibold">Deskripsi Keluhan</h3>
                        <p className="whitespace-pre-line text-sm text-slate-700">
                            {maintenance.deskripsi_keluhan}
                        </p>
                    </div>

                    {maintenance.catatan && (
                        <div className="space-y-2">
                            <h3 className="text-sm font-semibold">
                                Catatan Penanganan
                            </h3>
                            <p className="whitespace-pre-line text-sm text-slate-700">
                                {maintenance.catatan}
                            </p>
                        </div>
                    )}

                    <div className="space-y-5 border-t pt-5">
                        {renderGallery('Foto Kerusakan', maintenance.foto_kerusakan)}
                        {renderGallery(
                            'Foto Bukti Selesai',
                            maintenance.foto_selesai
                        )}
                        {renderGallery(
                            'Foto Nota / Kwitansi',
                            maintenance.foto_nota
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
                            alt="Review Foto"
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