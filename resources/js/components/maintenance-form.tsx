import { Link, useForm } from '@inertiajs/react';
import { Eye, Trash2, Upload, X } from 'lucide-react';
import { FormEvent, useEffect, useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export type PhotoItem = {
    path: string;
    url: string;
};

export type MaintenanceData = {
    id?: number;
    lokasi_unit: string;
    petugas?: string | null;
    tanggal_laporan: string;
    kategori_kerusakan: string;
    prioritas: string;
    deskripsi_keluhan: string;
    total_biaya: number | string;
    status: string;
    status_approval: string;
    catatan: string | null;
    foto_kerusakan?: PhotoItem[];
    foto_selesai?: PhotoItem[];
    foto_nota?: PhotoItem[];
};

interface MaintenanceFormProps {
    maintenance?: MaintenanceData;
    units?: string[];
    priorities?: Record<string, string>;
    statuses?: Record<string, string>;
    approvalStatuses?: Record<string, string>;
    role: string;
}

// Format otomatis titik ribuan setiap kali angka ditambahkan: 150000 -> "150.000"
function formatRibuan(value: number | string): string {
    const digits = String(value ?? '').replace(/\D/g, '');
    if (!digits) return '';
    return digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

export default function MaintenanceForm({
    maintenance,
    units = [],
    priorities = { Rendah: 'Rendah', Sedang: 'Sedang', Tinggi: 'Tinggi' },
    statuses = {
        Pending: 'Pending',
        Diproses: 'Diproses',
        Selesai: 'Selesai',
        Dibatalkan: 'Dibatalkan',
    },
    approvalStatuses = {
        'Tidak Perlu': 'Tidak Perlu',
        'Menunggu Approval': 'Menunggu Approval',
        Disetujui: 'Disetujui',
        Ditolak: 'Ditolak',
    },
    role,
}: MaintenanceFormProps) {
    const isEdit = Boolean(maintenance?.id);
    const isAdmin = role === 'admin';
    const isSpv = role === 'spv' || role === 'supervisor';
    const isOwner = role === 'owner';

    const today = new Date().toISOString().slice(0, 10);

    const [biayaDisplay, setBiayaDisplay] = useState<string>(() => {
        const initial = Number(maintenance?.total_biaya ?? 0);
        return initial > 0 ? formatRibuan(initial) : '';
    });

    const [previewImage, setPreviewImage] = useState<string | null>(null);

    const { data, setData, post, transform, processing, errors } = useForm({
        lokasi_unit: maintenance?.lokasi_unit ?? '',
        petugas: maintenance?.petugas ?? '',
        tanggal_laporan: maintenance?.tanggal_laporan ?? today,
        kategori_kerusakan: maintenance?.kategori_kerusakan ?? '',
        prioritas: maintenance?.prioritas ?? 'Sedang',
        deskripsi_keluhan: maintenance?.deskripsi_keluhan ?? '',
        total_biaya: Number(maintenance?.total_biaya ?? 0),
        status: maintenance?.status ?? 'Pending',
        status_approval: maintenance?.status_approval ?? 'Tidak Perlu',
        catatan: maintenance?.catatan ?? '',
        foto_kerusakan: [] as File[],
        existing_foto_kerusakan: (maintenance?.foto_kerusakan ?? []).map((p) => p.path),
        foto_selesai: [] as File[],
        existing_foto_selesai: (maintenance?.foto_selesai ?? []).map((p) => p.path),
        foto_nota: [] as File[],
        existing_foto_nota: (maintenance?.foto_nota ?? []).map((p) => p.path),
    });

    const newKerusakanPreviews = useMemo(
        () => data.foto_kerusakan.map((file) => ({ file, url: URL.createObjectURL(file) })),
        [data.foto_kerusakan]
    );
    const newSelesaiPreviews = useMemo(
        () => data.foto_selesai.map((file) => ({ file, url: URL.createObjectURL(file) })),
        [data.foto_selesai]
    );
    const newNotaPreviews = useMemo(
        () => data.foto_nota.map((file) => ({ file, url: URL.createObjectURL(file) })),
        [data.foto_nota]
    );

    useEffect(() => {
        return () => {
            newKerusakanPreviews.forEach((p) => URL.revokeObjectURL(p.url));
            newSelesaiPreviews.forEach((p) => URL.revokeObjectURL(p.url));
            newNotaPreviews.forEach((p) => URL.revokeObjectURL(p.url));
        };
    }, [newKerusakanPreviews, newSelesaiPreviews, newNotaPreviews]);

    const handleBiayaChange = (rawInput: string) => {
        const digitsOnly = rawInput.replace(/\D/g, '');
        const numericValue = digitsOnly ? parseInt(digitsOnly, 10) : 0;
        setBiayaDisplay(formatRibuan(digitsOnly));
        setData('total_biaya', numericValue);
    };

    const removeExistingPhoto = (
        field:
            | 'existing_foto_kerusakan'
            | 'existing_foto_selesai'
            | 'existing_foto_nota',
        pathToRemove: string
    ) => {
        setData(
            field,
            data[field].filter((p) => p !== pathToRemove)
        );
    };

    const removeNewFile = (
        field: 'foto_kerusakan' | 'foto_selesai' | 'foto_nota',
        indexToRemove: number
    ) => {
        setData(
            field,
            data[field].filter((_, idx) => idx !== indexToRemove)
        );
    };

    const handleAddFiles = (
        field: 'foto_kerusakan' | 'foto_selesai' | 'foto_nota',
        fileList: FileList | null
    ) => {
        if (!fileList) return;
        const incoming = Array.from(fileList);
        setData(field, [...data[field], ...incoming]);
    };

    const submit = (e: FormEvent) => {
        e.preventDefault();

        if (isEdit && maintenance?.id) {
            transform((formData) => ({
                ...formData,
                _method: 'put',
            }));

            post(`/maintenances/${maintenance.id}`, {
                forceFormData: true,
                preserveScroll: true,
            });
        } else {
            transform((formData) => formData);

            post('/maintenances', {
                forceFormData: true,
                preserveScroll: true,
            });
        }
    };

    const renderPhotoSection = ({
        label,
        canUpload,
        fileField,
        existingField,
        existingItems,
        newPreviews,
        errorMessage,
    }: {
        label: string;
        canUpload: boolean;
        fileField: 'foto_kerusakan' | 'foto_selesai' | 'foto_nota';
        existingField:
            | 'existing_foto_kerusakan'
            | 'existing_foto_selesai'
            | 'existing_foto_nota';
        existingItems?: PhotoItem[];
        newPreviews: { file: File; url: string }[];
        errorMessage?: string;
    }) => {
        const filteredExisting = (existingItems ?? []).filter((item) =>
            data[existingField].includes(item.path)
        );

        return (
            <div className="space-y-3 rounded-lg border border-slate-200 bg-slate-50/50 p-4">
                <label className="block text-sm font-medium text-slate-800">
                    {label}
                </label>

                {/* Tombol Upload Gambar Hitam Teks Putih (Admin) */}
                {canUpload && (
                    <div>
                        <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-black px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-neutral-800">
                            <Upload className="h-4 w-4 shrink-0" />
                            <span>Upload Gambar</span>
                            <input
                                type="file"
                                multiple
                                accept="image/*"
                                className="hidden"
                                onChange={(e) => {
                                    handleAddFiles(fileField, e.target.files);
                                    e.target.value = '';
                                }}
                            />
                        </label>
                    </div>
                )}

                {errorMessage && (
                    <p className="text-xs text-red-600">{errorMessage}</p>
                )}

                {/* Grid Review Gambar (Tersimpan + Baru Dipilih) untuk Admin & SPV */}
                {filteredExisting.length === 0 && newPreviews.length === 0 ? (
                    <p className="text-muted-foreground text-xs">
                        Belum ada gambar yang diunggah.
                    </p>
                ) : (
                    <div className="flex flex-wrap gap-3 pt-1">
                        {filteredExisting.map((item) => (
                            <div
                                key={item.path}
                                className="group relative h-24 w-28 overflow-hidden rounded-lg border bg-white shadow-xs"
                            >
                                <img
                                    src={item.url}
                                    alt="Preview tersimpan"
                                    onClick={() => setPreviewImage(item.url)}
                                    className="h-full w-full cursor-zoom-in object-cover"
                                />
                                <button
                                    type="button"
                                    onClick={() => setPreviewImage(item.url)}
                                    title="Review Gambar"
                                    className="absolute bottom-1 left-1 inline-flex items-center gap-1 rounded bg-black/80 px-1.5 py-0.5 text-[10px] font-medium text-white hover:bg-black"
                                >
                                    <Eye className="h-3 w-3" />
                                    <span>Review</span>
                                </button>
                                {canUpload && (
                                    <button
                                        type="button"
                                        onClick={() =>
                                            removeExistingPhoto(existingField, item.path)
                                        }
                                        title="Hapus Gambar"
                                        className="absolute top-1 right-1 rounded bg-red-600 p-1 text-white hover:bg-red-700"
                                    >
                                        <Trash2 className="h-3 w-3" />
                                    </button>
                                )}
                            </div>
                        ))}

                        {newPreviews.map((item, idx) => (
                            <div
                                key={`${item.file.name}-${idx}`}
                                className="group relative h-24 w-28 overflow-hidden rounded-lg border-2 border-black bg-white shadow-xs"
                            >
                                <img
                                    src={item.url}
                                    alt={item.file.name}
                                    onClick={() => setPreviewImage(item.url)}
                                    className="h-full w-full cursor-zoom-in object-cover"
                                />
                                <span className="absolute top-1 left-1 rounded bg-black px-1.5 py-0.5 text-[10px] font-medium text-white">
                                    Baru
                                </span>
                                <button
                                    type="button"
                                    onClick={() => setPreviewImage(item.url)}
                                    title="Review Gambar"
                                    className="absolute bottom-1 left-1 inline-flex items-center gap-1 rounded bg-black/80 px-1.5 py-0.5 text-[10px] font-medium text-white hover:bg-black"
                                >
                                    <Eye className="h-3 w-3" />
                                    <span>Review</span>
                                </button>
                                {canUpload && (
                                    <button
                                        type="button"
                                        onClick={() => removeNewFile(fileField, idx)}
                                        title="Batal Upload"
                                        className="absolute top-1 right-1 rounded bg-red-600 p-1 text-white hover:bg-red-700"
                                    >
                                        <Trash2 className="h-3 w-3" />
                                    </button>
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </div>
        );
    };

    return (
        <>
            <form
                onSubmit={submit}
                className="space-y-6 rounded-xl border bg-white p-6 shadow-sm"
            >
                {/* Informasi Unit, Petugas & Tanggal */}
                <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
                    <div className="space-y-2">
                        <label className="text-sm font-medium">Lokasi / Nama Unit</label>
                        <Input
                            list="unit-options"
                            type="text"
                            value={data.lokasi_unit}
                            onChange={(e) => setData('lokasi_unit', e.target.value)}
                            placeholder="Pilih atau ketik lokasi unit..."
                            disabled={!isAdmin}
                            required
                        />
                        <datalist id="unit-options">
                            {units.map((u, idx) => (
                                <option key={idx} value={u} />
                            ))}
                        </datalist>
                        {errors.lokasi_unit && (
                            <p className="text-sm text-red-600">{errors.lokasi_unit}</p>
                        )}
                    </div>

                    <div className="space-y-2">
                        <label className="text-sm font-medium">Petugas</label>
                        <Input
                            type="text"
                            value={data.petugas}
                            onChange={(e) => setData('petugas', e.target.value)}
                            placeholder="Nama petugas / teknisi yang mengerjakan..."
                            disabled={!isAdmin}
                        />
                        {errors.petugas && (
                            <p className="text-sm text-red-600">{errors.petugas}</p>
                        )}
                    </div>

                    <div className="space-y-2">
                        <label className="text-sm font-medium">Tanggal Laporan</label>
                        <Input
                            type="date"
                            value={data.tanggal_laporan}
                            onChange={(e) => setData('tanggal_laporan', e.target.value)}
                            disabled={!isAdmin}
                            required
                        />
                        {errors.tanggal_laporan && (
                            <p className="text-sm text-red-600">{errors.tanggal_laporan}</p>
                        )}
                    </div>
                </div>

                {/* Kategori, Prioritas & Total Biaya Perbaikan (Admin: inputRepairCost) */}
                <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
                    <div className="space-y-2">
                        <label className="text-sm font-medium">Kategori Kerusakan</label>
                        <Input
                            type="text"
                            value={data.kategori_kerusakan}
                            onChange={(e) =>
                                setData('kategori_kerusakan', e.target.value)
                            }
                            placeholder="Contoh: Listrik, Atap Bocor, Pipa Air, AC..."
                            disabled={!isAdmin}
                            required
                        />
                        {errors.kategori_kerusakan && (
                            <p className="text-sm text-red-600">
                                {errors.kategori_kerusakan}
                            </p>
                        )}
                    </div>

                    <div className="space-y-2">
                        <label className="text-sm font-medium">Tingkat Prioritas</label>
                        <select
                            className="border-input bg-background flex h-9 w-full rounded-md border px-3 py-1 text-sm disabled:opacity-60"
                            value={data.prioritas}
                            onChange={(e) => setData('prioritas', e.target.value)}
                            disabled={!isAdmin}
                        >
                            {Object.entries(priorities).map(([key, label]) => (
                                <option key={key} value={key}>
                                    {label}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="space-y-2">
                        <label className="text-sm font-medium">
                            Total Biaya Perbaikan (Rp)
                        </label>
                        <div className="relative">
                            <span className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm font-medium">
                                Rp
                            </span>
                            <Input
                                type="text"
                                inputMode="numeric"
                                value={biayaDisplay}
                                onChange={(e) => handleBiayaChange(e.target.value)}
                                placeholder="0"
                                className="pl-9 font-medium"
                                disabled={!isAdmin}
                            />
                        </div>
                        <p className="text-muted-foreground text-xs">
                            Otomatis butuh approval jika biaya &gt; Rp 1.000.000
                        </p>
                        {errors.total_biaya && (
                            <p className="text-sm text-red-600">{errors.total_biaya}</p>
                        )}
                    </div>
                </div>

                <div className="space-y-2">
                    <label className="text-sm font-medium">Deskripsi Keluhan</label>
                    <textarea
                        rows={3}
                        className="border-input bg-background w-full rounded-md border px-3 py-2 text-sm disabled:opacity-60"
                        value={data.deskripsi_keluhan}
                        onChange={(e) =>
                            setData('deskripsi_keluhan', e.target.value)
                        }
                        disabled={!isAdmin}
                        required
                    />
                    {errors.deskripsi_keluhan && (
                        <p className="text-sm text-red-600">
                            {errors.deskripsi_keluhan}
                        </p>
                    )}
                </div>

                {/* Upload & Review Dokumentasi Foto tanpa batas jumlah file */}
                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                    {renderPhotoSection({
                        label: 'Foto Kerusakan',
                        canUpload: isAdmin,
                        fileField: 'foto_kerusakan',
                        existingField: 'existing_foto_kerusakan',
                        existingItems: maintenance?.foto_kerusakan,
                        newPreviews: newKerusakanPreviews,
                        errorMessage: errors.foto_kerusakan,
                    })}

                    {renderPhotoSection({
                        label: 'Foto Bukti Selesai',
                        canUpload: isAdmin,
                        fileField: 'foto_selesai',
                        existingField: 'existing_foto_selesai',
                        existingItems: maintenance?.foto_selesai,
                        newPreviews: newSelesaiPreviews,
                        errorMessage: errors.foto_selesai,
                    })}

                    {renderPhotoSection({
                        label: 'Foto Nota / Kwitansi',
                        canUpload: isAdmin,
                        fileField: 'foto_nota',
                        existingField: 'existing_foto_nota',
                        existingItems: maintenance?.foto_nota,
                        newPreviews: newNotaPreviews,
                        errorMessage: errors.foto_nota,
                    })}
                </div>

                {/* Status Pengerjaan (Admin & SPV) dan Status Approval (SPV & Owner) */}
                {isEdit && (
                    <div className="space-y-4 border-t pt-6">
                        <h2 className="text-base font-semibold text-[#22396F]">
                            Status Pengerjaan &amp; Validasi Tiket
                        </h2>

                        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                            <div className="space-y-2">
                                <label className="text-sm font-medium">
                                    Status Pengerjaan (Admin / SPV)
                                </label>
                                <select
                                    className="border-input bg-background flex h-9 w-full rounded-md border px-3 py-1 text-sm disabled:opacity-60"
                                    value={data.status}
                                    onChange={(e) => setData('status', e.target.value)}
                                    disabled={!isAdmin && !isSpv}
                                >
                                    {Object.entries(statuses).map(([key, label]) => (
                                        <option key={key} value={key}>
                                            {label}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="space-y-2">
                                <label className="text-sm font-medium">
                                    Status Approval / Validasi (SPV / Owner)
                                </label>
                                <select
                                    className="border-input bg-background flex h-9 w-full rounded-md border px-3 py-1 text-sm disabled:opacity-60"
                                    value={data.status_approval}
                                    onChange={(e) =>
                                        setData('status_approval', e.target.value)
                                    }
                                    disabled={!isSpv && !isOwner}
                                >
                                    {Object.entries(approvalStatuses).map(
                                        ([key, label]) => (
                                            <option key={key} value={key}>
                                                {label}
                                            </option>
                                        )
                                    )}
                                </select>
                            </div>
                        </div>
                    </div>
                )}

                <div className="space-y-2">
                    <label className="text-sm font-medium">Catatan Tambahan</label>
                    <textarea
                        rows={2}
                        className="border-input bg-background w-full rounded-md border px-3 py-2 text-sm"
                        value={data.catatan}
                        onChange={(e) => setData('catatan', e.target.value)}
                        placeholder="Catatan perbaikan, keterangan nota, atau hasil validasi..."
                    />
                </div>

                <div className="flex justify-end gap-2 border-t pt-4">
                    <Button type="button" variant="outline" asChild>
                        <Link href="/maintenances">Batal</Link>
                    </Button>
                    <Button type="submit" disabled={processing}>
                        {processing
                            ? 'Menyimpan...'
                            : isEdit
                              ? 'Simpan Perubahan'
                              : 'Buat Tiket Maintenance'}
                    </Button>
                </div>
            </form>

            {/* Modal Lightbox Review Gambar Ukuran Besar */}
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