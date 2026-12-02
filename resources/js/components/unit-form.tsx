import { Link, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export type UnitData = {
    id: number;
    nama_unit: string;
    alamat: string;
    status: string;
    foto_url: string | null;
};

type Props = {
    unit?: UnitData;
    statuses: Record<string, string>;
};

const fieldClass =
    'border-input bg-background w-full rounded-md border px-3 py-2 text-sm shadow-xs outline-none focus-visible:ring-2 focus-visible:ring-ring';

function FieldError({ message }: { message?: string }) {
    return message ? <p className="text-sm text-red-600">{message}</p> : null;
}

export default function UnitForm({ unit, statuses }: Props) {
    const isEdit = Boolean(unit);

    const { data, setData, post, processing, errors } = useForm<{
        foto: File | null;
        nama_unit: string;
        alamat: string;
        status: string;
        _method: string;
    }>({
        foto: null,
        nama_unit: unit?.nama_unit ?? '',
        alamat: unit?.alamat ?? '',
        status: unit?.status ?? 'tersedia',
        _method: isEdit ? 'put' : 'post',
    });

    const submit = (e: FormEvent) => {
        e.preventDefault();
        // Upload file memakai POST + _method=put agar terbaca oleh Laravel saat edit
        post(isEdit ? `/units/${unit!.id}` : '/units', { forceFormData: true });
    };

    return (
        <form onSubmit={submit} className="max-w-xl space-y-5">
            <div className="grid gap-2">
                <Label htmlFor="foto">Foto</Label>
                <Input
                    id="foto"
                    type="file"
                    accept="image/*"
                    onChange={(e) => setData('foto', e.target.files?.[0] ?? null)}
                />
                <FieldError message={errors.foto} />
                {unit?.foto_url && (
                    <div className="space-y-1">
                        <img
                            src={unit.foto_url}
                            alt="Foto saat ini"
                            className="h-24 w-32 rounded-md object-cover"
                        />
                        <p className="text-muted-foreground text-xs">
                            Kosongkan jika tidak ingin mengganti foto.
                        </p>
                    </div>
                )}
            </div>

            <div className="grid gap-2">
                <Label htmlFor="nama_unit">Nama Unit</Label>
                <Input
                    id="nama_unit"
                    value={data.nama_unit}
                    onChange={(e) => setData('nama_unit', e.target.value)}
                />
                <FieldError message={errors.nama_unit} />
            </div>

            <div className="grid gap-2">
                <Label htmlFor="alamat">Alamat</Label>
                <textarea
                    id="alamat"
                    rows={3}
                    className={fieldClass}
                    value={data.alamat}
                    onChange={(e) => setData('alamat', e.target.value)}
                />
                <FieldError message={errors.alamat} />
            </div>

            <div className="grid gap-2">
                <Label htmlFor="status">Status</Label>
                <select
                    id="status"
                    className={fieldClass}
                    value={data.status}
                    onChange={(e) => setData('status', e.target.value)}
                >
                    {Object.entries(statuses).map(([value, label]) => (
                        <option key={value} value={value}>
                            {label}
                        </option>
                    ))}
                </select>
                <FieldError message={errors.status} />
            </div>

            <div className="flex gap-2">
                <Button type="submit" disabled={processing}>
                    {processing ? 'Menyimpan...' : 'Simpan'}
                </Button>
                <Button asChild variant="outline">
                    <Link href="/units">Batal</Link>
                </Button>
            </div>
        </form>
    );
}