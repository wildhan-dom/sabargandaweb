import { Head, Link } from '@inertiajs/react';
import {
    ArrowLeft,
    CheckCircle2,
    MapPin,
    Maximize2,
    MessageCircle,
} from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';

type DetailUnit = {
    id: number;
    nama_unit: string;
    jenis_unit: string;
    tipe_unit: string | null;
    alamat: string;
    harga: number;
    ukuran: string | null;
    kelebihan: string | null;
    status: string;
    status_label: string;
    status_tersedia: boolean;
    foto_url: string | null;
    gallery_urls: string[];
};

export default function CatalogShow({
    unit,
    whatsappUrl,
}: {
    unit: DetailUnit;
    whatsappUrl: string;
}) {
    const photos = [
        ...(unit.foto_url ? [unit.foto_url] : []),
        ...unit.gallery_urls,
    ];
    const [activePhoto, setActivePhoto] = useState<string | null>(photos[0] ?? null);

    const formatRupiah = (angka: number) =>
        new Intl.NumberFormat('id-ID', {
            style: 'currency',
            currency: 'IDR',
            maximumFractionDigits: 0,
        }).format(angka);

    return (
        <div className="min-h-screen bg-slate-50 text-slate-900">
            <Head title={`${unit.nama_unit} - PT Sabar Ganda`} />

            <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
                <Link
                    href="/"
                    className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-[#22396F]"
                >
                    <ArrowLeft className="h-4 w-4" />
                    Kembali ke Katalog
                </Link>

                <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-3">
                    {/* Galeri Foto & Fasilitas */}
                    <div className="space-y-4 lg:col-span-2">
                        <div className="aspect-[16/10] w-full overflow-hidden rounded-2xl border bg-slate-200">
                            {activePhoto ? (
                                <img
                                    src={activePhoto}
                                    alt={unit.nama_unit}
                                    className="h-full w-full object-cover"
                                />
                            ) : (
                                <div className="flex h-full items-center justify-center text-slate-400">
                                    Foto belum tersedia
                                </div>
                            )}
                        </div>

                        {photos.length > 1 && (
                            <div className="flex gap-3 overflow-x-auto pb-2">
                                {photos.map((url, idx) => (
                                    <button
                                        key={idx}
                                        type="button"
                                        onClick={() => setActivePhoto(url)}
                                        className={`h-20 w-28 shrink-0 overflow-hidden rounded-lg border-2 transition ${
                                            activePhoto === url
                                                ? 'border-[#22396F]'
                                                : 'border-transparent opacity-70 hover:opacity-100'
                                        }`}
                                    >
                                        <img
                                            src={url}
                                            alt={`Foto ${idx + 1}`}
                                            className="h-full w-full object-cover"
                                        />
                                    </button>
                                ))}
                            </div>
                        )}

                        <div className="rounded-2xl border bg-white p-6">
                            <h2 className="text-lg font-bold text-slate-900">
                                Fasilitas &amp; Kelebihan Unit
                            </h2>
                            <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-600">
                                {unit.kelebihan || 'Informasi fasilitas belum ditambahkan.'}
                            </p>
                        </div>
                    </div>

                    {/* Panel Informasi & WhatsApp */}
                    <div className="space-y-4">
                        <div className="rounded-2xl border bg-white p-6 shadow-sm">
                            <div className="flex items-center justify-between gap-2">
                                <span className="rounded-md bg-[#22396F]/10 px-2.5 py-1 text-xs font-semibold text-[#22396F]">
                                    {unit.jenis_unit}
                                    {unit.tipe_unit ? ` • ${unit.tipe_unit}` : ''}
                                </span>
                                <span
                                    className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                                        unit.status_tersedia
                                            ? 'bg-emerald-100 text-emerald-800'
                                            : 'bg-slate-200 text-slate-700'
                                    }`}
                                >
                                    {unit.status_label}
                                </span>
                            </div>

                            <h1 className="mt-3 text-2xl font-bold text-slate-900">
                                {unit.nama_unit}
                            </h1>

                            <p className="mt-2 flex items-start gap-2 text-sm text-slate-600">
                                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                                <span>{unit.alamat}</span>
                            </p>

                            <div className="my-5 border-y py-4">
                                <span className="block text-xs text-slate-400">
                                    Harga Sewa
                                </span>
                                <span className="text-2xl font-bold text-[#22396F]">
                                    {formatRupiah(unit.harga)}
                                </span>
                            </div>

                            <div className="space-y-2.5 text-sm text-slate-600">
                                {unit.ukuran && (
                                    <div className="flex items-center gap-2">
                                        <Maximize2 className="h-4 w-4 text-slate-400" />
                                        <span>
                                            Ukuran: <strong>{unit.ukuran}</strong>
                                        </span>
                                    </div>
                                )}
                                <div className="flex items-center gap-2">
                                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                                    <span>Dikelola langsung oleh PT Sabar Ganda</span>
                                </div>
                            </div>

                            <a
                                href={whatsappUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="mt-6 block"
                            >
                                <Button className="h-12 w-full gap-2 bg-emerald-600 font-semibold text-white hover:bg-emerald-700">
                                    <MessageCircle className="h-5 w-5" />
                                    Tanya Unit via WhatsApp
                                </Button>
                            </a>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
CatalogShow.layout = (page: React.ReactNode) => page;