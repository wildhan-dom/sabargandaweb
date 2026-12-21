import { Link, router, useForm } from '@inertiajs/react';
import { Trash2 } from 'lucide-react';
import { FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export type PhotoItem = {
    path: string;
    url: string;
};

export type MaintenanceData = {
    id?: number;
    lokasi_unit: string;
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

    const { data, setData, processing, errors } = useForm({
        lokasi_unit: maintenance?.lokasi_unit ?? '',
        tanggal_laporan: maintenance?.tanggal_laporan ?? today,
        kategori_kerusakan: maintenance?.kategori_kerusakan ?? '',
        prioritas: maintenance?.prioritas ?? 'Sedang',
        deskripsi_keluhan: maintenance?.deskripsi_keluhan ?? '',
        total_biaya: maintenance?.total_biaya ?? 0,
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

    const removePhoto = (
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

    const submit = (e: FormEvent) => {
        e.preventDefault();

        if (isEdit && maintenance?.id) {
            router.post(
                `/maintenances/${maintenance.id}`,
                { _method: 'put', ...data },
                { forceFormData: true }
            );
        } else {
            router.post('/maintenances', data, { forceFormData: true });
        }
    };

    return (
        <form
            onSubmit={submit}
            className="space-y-6 rounded-xl border bg-white p-6 shadow-sm"
        >
            {/* Bagian Data Laporan (Admin Create / Admin Edit, Read-only untuk SPV/Owner) */}
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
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

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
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

            {/* Foto Kerusakan (Dikelola Admin) */}
            <div className="space-y-2">
                <label className="text-sm font-medium">
                    Foto Kerusakan (Maks. 5 foto)
                </label>
                {isAdmin && (
                    <Input
                        type="file"
                        multiple
                        accept="image/*"
                        onChange={(e) => {
                            if (e.target.files) {
                                setData(
                                    'foto_kerusakan',
                                    Array.from(e.target.files)
                                );
                            }
                        }}
                    />
                )}
                {isEdit && maintenance?.foto_kerusakan && (
                    <div className="mt-2 flex flex-wrap gap-2">
                        {maintenance.foto_kerusakan
                            .filter((item) =>
                                data.existing_foto_kerusakan.includes(item.path)
                            )
                            .map((item) => (
                                <div
                                    key={item.path}
                                    className="relative h-16 w-20 overflow-hidden rounded-md border"
                                >
                                    <img
                                        src={item.url}
                                        alt="Kerusakan"
                                        className="h-full w-full object-cover"
                                    />
                                    {isAdmin && (
                                        <button
                                            type="button"
                                            onClick={() =>
                                                removePhoto(
                                                    'existing_foto_kerusakan',
                                                    item.path
                                                )
                                            }
                                            className="absolute top-1 right-1 rounded bg-red-600 p-1 text-white"
                                        >
                                            <Trash2 className="h-3 w-3" />
                                        </button>
                                    )}
                                </div>
                            ))}
                    </div>
                )}
            </div>

            {/* Bagian Penanganan, Biaya, Bukti Selesai & Approval (Saat Edit) */}
            {isEdit && (
                <div className="space-y-6 border-t pt-6">
                    <h2 className="text-base font-semibold text-[#22396F]">
                        Tindak Lanjut, Biaya &amp; Validasi
                    </h2>

                    <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
                        <div className="space-y-2">
                            <label className="text-sm font-medium">
                                Status Pengerjaan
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
                                Total Biaya Perbaikan (Rp)
                            </label>
                            <Input
                                type="number"
                                value={data.total_biaya}
                                onChange={(e) =>
                                    setData('total_biaya', e.target.value)
                                }
                                disabled={!isSpv}
                            />
                            <p className="text-muted-foreground text-xs">
                                Otomatis butuh approval jika biaya &gt; Rp 1.000.000
                            </p>
                        </div>

                        <div className="space-y-2">
                            <label className="text-sm font-medium">
                                Status Approval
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

                    {/* Upload Bukti Selesai & Nota (SPV) */}
                    <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                        <div className="space-y-2">
                            <label className="text-sm font-medium">
                                Foto Bukti Selesai (SPV)
                            </label>
                            {isSpv && (
                                <Input
                                    type="file"
                                    multiple
                                    accept="image/*"
                                    onChange={(e) => {
                                        if (e.target.files) {
                                            setData(
                                                'foto_selesai',
                                                Array.from(e.target.files)
                                            );
                                        }
                                    }}
                                />
                            )}
                            {maintenance?.foto_selesai && (
                                <div className="mt-2 flex flex-wrap gap-2">
                                    {maintenance.foto_selesai
                                        .filter((item) =>
                                            data.existing_foto_selesai.includes(
                                                item.path
                                            )
                                        )
                                        .map((item) => (
                                            <div
                                                key={item.path}
                                                className="relative h-16 w-20 overflow-hidden rounded-md border"
                                            >
                                                <img
                                                    src={item.url}
                                                    alt="Selesai"
                                                    className="h-full w-full object-cover"
                                                />
                                                {isSpv && (
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            removePhoto(
                                                                'existing_foto_selesai',
                                                                item.path
                                                            )
                                                        }
                                                        className="absolute top-1 right-1 rounded bg-red-600 p-1 text-white"
                                                    >
                                                        <Trash2 className="h-3 w-3" />
                                                    </button>
                                                )}
                                            </div>
                                        ))}
                                </div>
                            )}
                        </div>

                        <div className="space-y-2">
                            <label className="text-sm font-medium">
                                Foto Nota / Kwitansi Biaya (SPV)
                            </label>
                            {isSpv && (
                                <Input
                                    type="file"
                                    multiple
                                    accept="image/*"
                                    onChange={(e) => {
                                        if (e.target.files) {
                                            setData(
                                                'foto_nota',
                                                Array.from(e.target.files)
                                            );
                                        }
                                    }}
                                />
                            )}
                            {maintenance?.foto_nota && (
                                <div className="mt-2 flex flex-wrap gap-2">
                                    {maintenance.foto_nota
                                        .filter((item) =>
                                            data.existing_foto_nota.includes(
                                                item.path
                                            )
                                        )
                                        .map((item) => (
                                            <div
                                                key={item.path}
                                                className="relative h-16 w-20 overflow-hidden rounded-md border"
                                            >
                                                <img
                                                    src={item.url}
                                                    alt="Nota"
                                                    className="h-full w-full object-cover"
                                                />
                                                {isSpv && (
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            removePhoto(
                                                                'existing_foto_nota',
                                                                item.path
                                                            )
                                                        }
                                                        className="absolute top-1 right-1 rounded bg-red-600 p-1 text-white"
                                                    >
                                                        <Trash2 className="h-3 w-3" />
                                                    </button>
                                                )}
                                            </div>
                                        ))}
                                </div>
                            )}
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
                    placeholder="Catatan teknisi, rincian perbaikan, atau catatan approval..."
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
    );
}