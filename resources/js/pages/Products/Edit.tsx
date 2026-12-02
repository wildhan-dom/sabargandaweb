import { Head, Link, useForm } from '@inertiajs/react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { FormEvent } from 'react';

export default function Create() {
    const { data, setData, put, processing } = useForm({
        name: '', type: 'Kost', price: '', status: 'Tersedia', description: ''
    });

    const submit = (e: FormEvent) => {
        e.preventDefault();
        put('/products');
    };

    return (
        <div className="p-8 max-w-3xl mx-auto">
            <Head title="Tambah Produk" />
            <div className="bg-white p-6 rounded-lg shadow border">
                <h1 className="text-xl font-bold mb-6">Tambah Unit Properti Baru</h1>
                <form onSubmit={submit} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium mb-1">Nama Ruangan/Properti</label>
                        <Input value={data.name} onChange={e => setData('name', e.target.value)} required />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium mb-1">Tipe</label>
                            <select className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm" value={data.type} onChange={e => setData('type', e.target.value)}>
                                <option value="Kost">Kost</option>
                                <option value="Ruko">Ruko</option>
                                <option value="Kantor">Kantor</option>
                            </select>
                        </div>
                        <div>
                            <label className="block text-sm font-medium mb-1">Status</label>
                            <select className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm" value={data.status} onChange={e => setData('status', e.target.value)}>
                                <option value="Tersedia">Tersedia</option>
                                <option value="Disewa">Disewa</option>
                            </select>
                        </div>
                    </div>
                    <div>
                        <label className="block text-sm font-medium mb-1">Harga Sewa (Rp)</label>
                        <Input type="number" value={data.price} onChange={e => setData('price', e.target.value)} required />
                    </div>
                    <div className="flex gap-3 pt-4">
                        <Button type="submit" disabled={processing}>Simpan</Button>
                        <Link href="/products"><Button type="button" variant="outline">Batal</Button></Link>
                    </div>
                </form>
            </div>
        </div>
    );
}