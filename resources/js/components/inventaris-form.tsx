import { Link, useForm } from '@inertiajs/react';
import { Eye, Trash2, Upload, X } from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export type UnitOption = {
    id: number;
    nama_unit: string;
};

export type InventarisData = {
    id?: number;
    unit_id: number | null;
    nama_unit?: string | null;
    kode_barang: string;
    nama_barang: string;
    kategori: string;
    jumlah: number;
    kondisi: string;
    lokasi_penempatan: string;
    tanggal_perolehan: string;
    harga_beli: number | string;
    foto_barang?: string | null;
    foto_barang_url?: string | null;
    keterangan: string | null;
};

interface InventarisFormProps {
    inventaris?: InventarisData;
    units?: UnitOption[];
    kondisiList?: Record<string, string>;
    suggestedKode?: string;
    role: string;
}

function formatRibuan(value: number | string): string {
    const digits = String(value ?? '').replace(/\D/g, '');
    if (!digits) return '';
    return digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

export default function InventarisForm({
    inventaris,
    units = [],
    kondisiList = {
        Baik: 'Baik',
        'Rusak Ringan': 'Rusak Ringan',
        'Rusak Berat': 'Rusak Berat',
        Hilang: 'Hilang',
    },
    suggestedKode = '',
    role,
}: InventarisFormProps) {
    const isEdit = Boolean(inventaris?.id);
    const isAdmin = role === 'admin';
    const isSpv = role === 'spv' || role === 'supervisor';

    const today = new Date().toISOString().slice(0, 10);

    const [hargaDisplay, setHargaDisplay] = useState<string>(() => {
        const initial = Math.round(Number(inventaris?.harga_beli ?? 0));
        return initial > 0 ? formatRibuan(initial) : '';
    });

    const [previewModalUrl, setPreviewModalUrl] = useState<string | null>(null);
    const [newPhotoPreview, setNewPhotoPreview] = useState<string | null>(null);

    const { data, setData, post, transform, processing, errors } = useForm({
        unit_id: inventaris?.unit_id ? String(inventaris.unit_id) : '',
        kode_barang: inventaris?.kode_barang ?? suggestedKode,
        nama_barang: inventaris?.nama_barang ?? '',
        kategori: inventaris?.kategori ?? '',
        jumlah: inventaris?.jumlah ?? 1,
        kondisi: inventaris?.kondisi ?? 'Baik',
        lokasi_penempatan: inventaris?.lokasi_penempatan ?? '',
        tanggal_perolehan: inventaris?.tanggal_perolehan ?? today,
        harga_beli: Math.round(Number(inventaris?.harga_beli ?? 0)),
        foto_barang: null as File | null,
        remove_foto: false,
        keterangan: inventaris?.keterangan ?? '',
    });

    useEffect(() => {
        if (!data.foto_barang) {
            setNewPhotoPreview(null);
            return;
        }
        const objectUrl = URL.createObjectURL(data.foto_barang);
        setNewPhotoPreview(objectUrl);
        return () => URL.revokeObjectURL(objectUrl);
    }, [data.foto_barang]);

    const handleHargaChange = (rawInput: string) => {
        const digitsOnly = rawInput.replace(/\D/g, '');
        const numericValue = digitsOnly ? parseInt(digitsOnly, 10) : 0;
        setHargaDisplay(formatRibuan(digitsOnly));
        setData('harga_beli', numericValue);
    };

    const handleUnitChange = (selectedUnitId: string) => {
        setData('unit_id', selectedUnitId);
        if (selectedUnitId && !data.lokasi_penempatan) {
            const matched = units.find((u) => String(u.id) === selectedUnitId);
            if (matched) {
                setData('lokasi_penempatan', matched.nama_unit);
            }
        }
    };

    const activePhotoUrl =
        newPhotoPreview ?? (!data.remove_foto ? inventaris?.foto_barang_url ?? null : null);

    const submit = (e: FormEvent) => {
        e.preventDefault();

        if (isEdit && inventaris?.id) {
            transform((formData) => ({
                ...formData,
                _method: 'put',
            }));

            post(`/inventaris/${inventaris.id}`, {
                forceFormData: true,
                preserveScroll: true,
            });
        } else {
            transform((formData) => formData);

            post('/inventaris', {
                forceFormData: true,
                preserveScroll: true,
            });
        }
    };

    return (
        <>
            <form
                onSubmit={submit}
                className="space-y-6 rounded-xl border bg-white p-6 shadow-sm"
            >
                {isSpv && (
                    <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800">
                        Mode Audit Supervisor: Anda hanya dapat memperbarui status{' '}
                        <strong>Kondisi Barang</strong> dan <strong>Keterangan</strong>.
                    </div>
                )}

                {/* Baris 1: Kode Barang, Nama Barang, Kategori */}
                <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
                    <div className="space-y-2">
                        <label className="text-sm font-medium">Kode Barang</label>
                        <Input
                            type="text"
                            value={data.kode_barang}
                            onChange={(e) => setData('kode_barang', e.target.value)}
                            placeholder="Contoh: INV-001"
                            disabled={!isAdmin}
                            required
                        />
                        {errors.kode_barang && (
                            <p className="text-sm text-red-600">{errors.kode_barang}</p>
                        )}
                    </div>

                    <div className="space-y-2">
                        <label className="text-sm font-medium">Nama Barang</label>
                        <Input
                            type="text"
                            value={data.nama_barang}
                            onChange={(e) => setData('nama_barang', e.target.value)}
                            placeholder="Contoh: AC Split 1 PK, Kasur Springbed..."
                            disabled={!isAdmin}
                            required
                        />
                        {errors.nama_barang && (
                            <p className="text-sm text-red-600">{errors.nama_barang}</p>
                        )}
                    </div>

                    <div className="space-y-2">
                        <label className="text-sm font-medium">Kategori</label>
                        <Input
                            list="kategori-options"
                            type="text"
                            value={data.kategori}
                            onChange={(e) => setData('kategori', e.target.value)}
                            placeholder="Elektronik, Furnitur, Sanitasi..."
                            disabled={!isAdmin}
                            required
                        />
                        <datalist id="kategori-options">
                            <option value="Elektronik" />
                            <option value="Furnitur" />
                            <option value="Sanitasi" />
                            <option value="Keamanan" />
                            <option value="Peralatan Umum" />
                        </datalist>
                        {errors.kategori && (
                            <p className="text-sm text-red-600">{errors.kategori}</p>
                        )}
                    </div>
                </div>

                {/* Baris 2: Unit Terkait, Lokasi Penempatan, Tanggal Perolehan */}
                <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
                    <div className="space-y-2">
                        <label className="text-sm font-medium">
                            Unit Terkait (Opsional)
                        </label>
                        <select
                            className="border-input bg-background flex h-9 w-full rounded-md border px-3 py-1 text-sm disabled:opacity-60"
                            value={data.unit_id}
                            onChange={(e) => handleUnitChange(e.target.value)}
                            disabled={!isAdmin}
                        >
                            <option value="">
                                -- Tidak Terikat Unit (Gudang / Area Umum) --
                            </option>
                            {units.map((u) => (
                                <option key={u.id} value={u.id}>
                                    {u.nama_unit}
                                </option>
                            ))}
                        </select>
                        {errors.unit_id && (
                            <p className="text-sm text-red-600">{errors.unit_id}</p>
                        )}
                    </div>

                    <div className="space-y-2">
                        <label className="text-sm font-medium">Lokasi Penempatan</label>
                        <Input
                            type="text"
                            value={data.lokasi_penempatan}
                            onChange={(e) =>
                                setData('lokasi_penempatan', e.target.value)
                            }
                            placeholder="Contoh: Kamar 01, Ruko A, Gudang Utama"
                            disabled={!isAdmin}
                            required
                        />
                        {errors.lokasi_penempatan && (
                            <p className="text-sm text-red-600">
                                {errors.lokasi_penempatan}
                            </p>
                        )}
                    </div>

                    <div className="space-y-2">
                        <label className="text-sm font-medium">Tanggal Perolehan</label>
                        <Input
                            type="date"
                            value={data.tanggal_perolehan}
                            onChange={(e) =>
                                setData('tanggal_perolehan', e.target.value)
                            }
                            disabled={!isAdmin}
                            required
                        />
                        {errors.tanggal_perolehan && (
                            <p className="text-sm text-red-600">
                                {errors.tanggal_perolehan}
                            </p>
                        )}
                    </div>
                </div>

                {/* Baris 3: Jumlah, Harga Beli (Rp), Kondisi */}
                <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
                    <div className="space-y-2">
                        <label className="text-sm font-medium">Jumlah (Unit/Pcs)</label>
                        <Input
                            type="number"
                            min={0}
                            value={data.jumlah}
                            onChange={(e) =>
                                setData('jumlah', Math.max(0, Number(e.target.value)))
                            }
                            disabled={!isAdmin}
                            required
                        />
                        {errors.jumlah && (
                            <p className="text-sm text-red-600">{errors.jumlah}</p>
                        )}
                    </div>

                    <div className="space-y-2">
                        <label className="text-sm font-medium">Harga Beli (Rp)</label>
                        <div className="relative">
                            <span className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm font-medium">
                                Rp
                            </span>
                            <Input
                                type="text"
                                inputMode="numeric"
                                value={hargaDisplay}
                                onChange={(e) => handleHargaChange(e.target.value)}
                                placeholder="0"
                                className="pl-9 font-medium"
                                disabled={!isAdmin}
                                required
                            />
                        </div>
                        {errors.harga_beli && (
                            <p className="text-sm text-red-600">{errors.harga_beli}</p>
                        )}
                    </div>

                    <div className="space-y-2">
                        <label className="text-sm font-medium">
                            Kondisi Barang {isSpv ? '(Audit SPV)' : ''}
                        </label>
                        <select
                            className="border-input bg-background flex h-9 w-full rounded-md border px-3 py-1 text-sm disabled:opacity-60"
                            value={data.kondisi}
                            onChange={(e) => setData('kondisi', e.target.value)}
                            disabled={!isAdmin && !isSpv}
                        >
                            {Object.entries(kondisiList).map(([key, label]) => (
                                <option key={key} value={key}>
                                    {label}
                                </option>
                            ))}
                        </select>
                        {errors.kondisi && (
                            <p className="text-sm text-red-600">{errors.kondisi}</p>
                        )}
                    </div>
                </div>

                {/* Upload & Preview Foto Barang */}
                <div className="space-y-3 rounded-lg border border-slate-200 bg-slate-50/50 p-4">
                    <label className="block text-sm font-medium text-slate-800">
                        Foto Barang
                    </label>

                    {isAdmin && (
                        <div>
                            <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-black px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-neutral-800">
                                <Upload className="h-4 w-4 shrink-0" />
                                <span>
                                    {activePhotoUrl ? 'Ganti Gambar' : 'Upload Gambar'}
                                </span>
                                <input
                                    type="file"
                                    accept="image/*"
                                    className="hidden"
                                    onChange={(e) => {
                                        const file = e.target.files?.[0] ?? null;
                                        if (file) {
                                            setData((prev) => ({
                                                ...prev,
                                                foto_barang: file,
                                                remove_foto: false,
                                            }));
                                        }
                                        e.target.value = '';
                                    }}
                                />
                            </label>
                        </div>
                    )}

                    {errors.foto_barang && (
                        <p className="text-xs text-red-600">{errors.foto_barang}</p>
                    )}

                    {!activePhotoUrl ? (
                        <p className="text-muted-foreground text-xs">
                            Belum ada foto barang yang diunggah.
                        </p>
                    ) : (
                        <div className="relative h-32 w-40 overflow-hidden rounded-lg border bg-white shadow-xs">
                            <img
                                src={activePhotoUrl}
                                alt={data.nama_barang || 'Foto Barang'}
                                onClick={() => setPreviewModalUrl(activePhotoUrl)}
                                className="h-full w-full cursor-zoom-in object-cover"
                            />
                            <button
                                type="button"
                                onClick={() => setPreviewModalUrl(activePhotoUrl)}
                                className="absolute bottom-1.5 left-1.5 inline-flex items-center gap-1 rounded bg-black/80 px-2 py-0.5 text-[10px] font-medium text-white hover:bg-black"
                            >
                                <Eye className="h-3 w-3" />
                                <span>Review</span>
                            </button>
                            {isAdmin && (
                                <button
                                    type="button"
                                    onClick={() => {
                                        setData((prev) => ({
                                            ...prev,
                                            foto_barang: null,
                                            remove_foto: true,
                                        }));
                                    }}
                                    title="Hapus Foto"
                                    className="absolute top-1.5 right-1.5 rounded bg-red-600 p-1 text-white hover:bg-red-700"
                                >
                                    <Trash2 className="h-3 w-3" />
                                </button>
                            )}
                        </div>
                    )}
                </div>

                {/* Keterangan */}
                <div className="space-y-2">
                    <label className="text-sm font-medium">Keterangan</label>
                    <textarea
                        rows={3}
                        className="border-input bg-background w-full rounded-md border px-3 py-2 text-sm disabled:opacity-60"
                        value={data.keterangan}
                        onChange={(e) => setData('keterangan', e.target.value)}
                        placeholder="Spesifikasi, nomor seri, catatan kondisi, atau lokasi detail..."
                        disabled={!isAdmin && !isSpv}
                    />
                    {errors.keterangan && (
                        <p className="text-sm text-red-600">{errors.keterangan}</p>
                    )}
                </div>

                <div className="flex justify-end gap-2 border-t pt-4">
                    <Button type="button" variant="outline" asChild>
                        <Link href="/inventaris">Batal</Link>
                    </Button>
                    <Button type="submit" disabled={processing}>
                        {processing
                            ? 'Menyimpan...'
                            : isEdit
                              ? 'Simpan Perubahan'
                              : 'Simpan Inventaris'}
                    </Button>
                </div>
            </form>

            {/* Modal Lightbox Review Foto */}
            {previewModalUrl && (
                <div
                    onClick={() => setPreviewModalUrl(null)}
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
                >
                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="relative max-h-[90vh] max-w-4xl overflow-hidden rounded-xl bg-white p-2 shadow-2xl"
                    >
                        <button
                            type="button"
                            onClick={() => setPreviewModalUrl(null)}
                            className="absolute top-3 right-3 rounded-full bg-black p-1.5 text-white hover:bg-neutral-800"
                        >
                            <X className="h-4 w-4" />
                        </button>
                        <img
                            src={previewModalUrl}
                            alt="Review Foto Barang"
                            className="max-h-[82vh] w-auto rounded-lg object-contain"
                        />
                    </div>
                </div>
            )}
        </>
    );
}