import { Link, useForm } from '@inertiajs/react';
import { AlertCircle, Trash2 } from 'lucide-react';
import { FormEvent, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export type GalleryItem = {
    path: string;
    url: string;
};

export type UnitData = {
    id?: number;
    nama_unit: string;
    jenis_unit: string;
    tipe_unit: string | null;
    alamat: string;
    harga: number | string;
    ukuran: string;
    kelebihan: string;
    status: string;
    foto_url?: string | null;
    gambar_urls?: GalleryItem[];
};

interface UnitFormProps {
    unit?: UnitData;
    statuses: Record<string, string>;
    jenisUnits?: Record<string, string>;
}

export default function UnitForm({
    unit,
    statuses,
    jenisUnits = { Kost: 'Kost', Ruko: 'Ruko' },
}: UnitFormProps) {
    const isEdit = Boolean(unit?.id);
    const [hargaWarning, setHargaWarning] = useState<string | null>(null);

    const { data, setData, post, transform, processing, errors } = useForm({
        nama_unit: unit?.nama_unit ?? '',
        jenis_unit: unit?.jenis_unit ?? 'Kost',
        tipe_unit: unit?.tipe_unit ?? '',
        alamat: unit?.alamat ?? '',
        harga: unit?.harga ?? '',
        ukuran: unit?.ukuran ?? '',
        kelebihan: unit?.kelebihan ?? '',
        status: unit?.status ?? 'tersedia',
        thumbnail: null as File | null,
        gambar: [] as File[],
        existing_gambar: (unit?.gambar_urls ?? []).map((item) => item.path),
    });

    const removeExistingPhoto = (pathToRemove: string) => {
        setData(
            'existing_gambar',
            data.existing_gambar.filter((path) => path !== pathToRemove)
        );
    };

    const handleHargaChange = (value: string) => {
        setData('harga', value);

        if (value !== '' && Number(value) < 0) {
            setHargaWarning(
                'Peringatan: Harga sewa tidak boleh bernilai negatif (minimal Rp 0).'
            );
        } else {
            setHargaWarning(null);
        }
    };

    const submit = (e: FormEvent) => {
        e.preventDefault();

        if (data.harga !== '' && Number(data.harga) < 0) {
            setHargaWarning(
                'Peringatan: Harga sewa dilarang menggunakan angka negatif (minimal Rp 0).'
            );
            return;
        }

        if (isEdit && unit?.id) {
            transform((formData) => ({
                ...formData,
                _method: 'put',
            }));

            post(`/units/${unit.id}`, {
                forceFormData: true,
                preserveScroll: true,
            });
        } else {
            transform((formData) => formData);

            post('/units', {
                forceFormData: true,
                preserveScroll: true,
            });
        }
    };

    const activeHargaError = hargaWarning || errors.harga;

    return (
        <form
            onSubmit={submit}
            className="space-y-6 rounded-xl border bg-white p-6 shadow-sm"
        >
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                <div className="space-y-2">
                    <label className="text-sm font-medium">Nama Unit</label>
                    <Input
                        type="text"
                        value={data.nama_unit}
                        onChange={(e) => setData('nama_unit', e.target.value)}
                        placeholder="Contoh: Kost Melati Kamar A1"
                        required
                    />
                    {errors.nama_unit && (
                        <p className="text-sm text-red-600">{errors.nama_unit}</p>
                    )}
                </div>

                <div className="space-y-2">
                    <label className="text-sm font-medium">Harga Sewa (Rp)</label>
                    <Input
                        type="number"
                        value={data.harga}
                        onChange={(e) => handleHargaChange(e.target.value)}
                        placeholder="Contoh: 1500000"
                        className={
                            activeHargaError
                                ? 'border-red-500 focus-visible:ring-red-500'
                                : ''
                        }
                        required
                    />
                    {activeHargaError && (
                        <p className="flex items-center gap-1.5 text-sm font-medium text-red-600">
                            <AlertCircle className="h-4 w-4 shrink-0" />
                            <span>{activeHargaError}</span>
                        </p>
                    )}
                </div>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-4">
                <div className="space-y-2">
                    <label className="text-sm font-medium">Jenis Unit</label>
                    <select
                        className="border-input bg-background flex h-9 w-full rounded-md border px-3 py-1 text-sm"
                        value={data.jenis_unit}
                        onChange={(e) => setData('jenis_unit', e.target.value)}
                    >
                        {Object.entries(jenisUnits).map(([key, label]) => (
                            <option key={key} value={key}>
                                {label}
                            </option>
                        ))}
                    </select>
                    {errors.jenis_unit && (
                        <p className="text-sm text-red-600">{errors.jenis_unit}</p>
                    )}
                </div>

                <div className="space-y-2">
                    <label className="text-sm font-medium">Tipe Unit</label>
                    <Input
                        type="text"
                        value={data.tipe_unit}
                        onChange={(e) => setData('tipe_unit', e.target.value)}
                        placeholder="Contoh: Tipe 50 / VIP"
                    />
                    {errors.tipe_unit && (
                        <p className="text-sm text-red-600">{errors.tipe_unit}</p>
                    )}
                </div>

                <div className="space-y-2">
                    <label className="text-sm font-medium">Ukuran</label>
                    <Input
                        type="text"
                        value={data.ukuran}
                        onChange={(e) => setData('ukuran', e.target.value)}
                        placeholder="Contoh: 4x5 m"
                        required
                    />
                    {errors.ukuran && (
                        <p className="text-sm text-red-600">{errors.ukuran}</p>
                    )}
                </div>

                <div className="space-y-2">
                    <label className="text-sm font-medium">Status</label>
                    <select
                        className="border-input bg-background flex h-9 w-full rounded-md border px-3 py-1 text-sm"
                        value={data.status}
                        onChange={(e) => setData('status', e.target.value)}
                    >
                        {Object.entries(statuses).map(([key, label]) => (
                            <option key={key} value={key}>
                                {label}
                            </option>
                        ))}
                    </select>
                    {errors.status && (
                        <p className="text-sm text-red-600">{errors.status}</p>
                    )}
                </div>
            </div>

            <div className="space-y-2">
                <label className="text-sm font-medium">Alamat Lengkap</label>
                <textarea
                    rows={2}
                    className="border-input bg-background w-full rounded-md border px-3 py-2 text-sm"
                    value={data.alamat}
                    onChange={(e) => setData('alamat', e.target.value)}
                    required
                />
                {errors.alamat && (
                    <p className="text-sm text-red-600">{errors.alamat}</p>
                )}
            </div>

            <div className="space-y-2">
                <label className="text-sm font-medium">Kelebihan &amp; Fasilitas</label>
                <textarea
                    rows={3}
                    className="border-input bg-background w-full rounded-md border px-3 py-2 text-sm"
                    value={data.kelebihan}
                    onChange={(e) => setData('kelebihan', e.target.value)}
                    placeholder="Contoh: AC, WiFi, kamar mandi dalam, parkir luas..."
                    required
                />
                {errors.kelebihan && (
                    <p className="text-sm text-red-600">{errors.kelebihan}</p>
                )}
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                <div className="space-y-2">
                    <label className="text-sm font-medium">Foto Thumbnail Utama</label>
                    {unit?.foto_url && (
                        <img
                            src={unit.foto_url}
                            alt={unit.nama_unit}
                            className="h-24 w-36 rounded-md border object-cover"
                        />
                    )}
                    <Input
                        type="file"
                        accept="image/*"
                        onChange={(e) =>
                            setData('thumbnail', e.target.files?.[0] ?? null)
                        }
                    />
                    {errors.thumbnail && (
                        <p className="text-sm text-red-600">{errors.thumbnail}</p>
                    )}
                </div>

                <div className="space-y-2">
                    <label className="text-sm font-medium">
                        Galeri Foto Tambahan (Maks. 5 foto)
                    </label>
                    <Input
                        type="file"
                        multiple
                        accept="image/*"
                        onChange={(e) => {
                            if (e.target.files) {
                                setData('gambar', Array.from(e.target.files));
                            }
                        }}
                    />
                    {errors.gambar && (
                        <p className="text-sm text-red-600">{errors.gambar}</p>
                    )}

                    {/* Preview foto galeri lama saat Edit */}
                    {isEdit && unit?.gambar_urls && unit.gambar_urls.length > 0 && (
                        <div className="mt-3 flex flex-wrap gap-2">
                            {unit.gambar_urls
                                .filter((item) =>
                                    data.existing_gambar.includes(item.path)
                                )
                                .map((item) => (
                                    <div
                                        key={item.path}
                                        className="relative h-16 w-20 overflow-hidden rounded-md border"
                                    >
                                        <img
                                            src={item.url}
                                            alt="Galeri"
                                            className="h-full w-full object-cover"
                                        />
                                        <button
                                            type="button"
                                            onClick={() =>
                                                removeExistingPhoto(item.path)
                                            }
                                            className="absolute top-1 right-1 rounded bg-red-600 p-1 text-white hover:bg-red-700"
                                            title="Hapus foto"
                                        >
                                            <Trash2 className="h-3 w-3" />
                                        </button>
                                    </div>
                                ))}
                        </div>
                    )}
                </div>
            </div>

            <div className="flex justify-end gap-2 border-t pt-4">
                <Button type="button" variant="outline" asChild>
                    <Link href="/units">Batal</Link>
                </Button>
                <Button type="submit" disabled={processing}>
                    {processing
                        ? 'Menyimpan...'
                        : isEdit
                          ? 'Simpan Perubahan'
                          : 'Simpan Unit'}
                </Button>
            </div>
        </form>
    );
}