import { Head, Link, useForm } from '@inertiajs/react';
import { FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export default function Create() {
    const { data, setData, post, processing, errors } = useForm({
        nama_unit: '',
        harga: '',
        jenis_unit: 'Kost',
        tipe_unit: '',
        ukuran: '',
        alamat: '',
        kelebihan: '',
        status_tersedia: '1',
        thumbnail: null as File | null,
        gambar: [] as File[],
    });

    // Inertia akan otomatis mengirim sebagai FormData (multipart) jika ada properti File
    const submit = (e: FormEvent) => {
        e.preventDefault();
        post('/products');
    };

    return (
        <div className="p-8 max-w-4xl mx-auto mt-6">
            <Head title="Tambah Unit Baru" />
            
            <div className="mb-6">
                <Link href="/products" className="text-blue-600 hover:text-blue-800 font-medium transition">
                    &larr; Kembali ke Dashboard
                </Link>
            </div>

            <div className="bg-white rounded-xl shadow-lg p-8 border-t-4 border-red-600">
                <form onSubmit={submit} className="space-y-6">
                    {/* Baris 1: Nama Unit & Harga */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-2">
                            <label className="block font-bold text-gray-700">Nama Unit / Ruko</label>
                            <Input 
                                type="text" 
                                value={data.nama_unit} 
                                onChange={e => setData('nama_unit', e.target.value)} 
                                required 
                            />
                            {errors.nama_unit && <p className="text-red-500 text-sm">{errors.nama_unit}</p>}
                        </div>
                        <div className="space-y-2">
                            <label className="block font-bold text-gray-700">Harga (Rp)</label>
                            <Input 
                                type="number" 
                                value={data.harga} 
                                onChange={e => setData('harga', e.target.value)} 
                                required 
                                placeholder="Misal: 1500000"
                            />
                            {errors.harga && <p className="text-red-500 text-sm">{errors.harga}</p>}
                        </div>
                    </div>

                    {/* Baris 2: Jenis, Tipe, Ukuran */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <div className="space-y-2">
                            <label className="block font-bold text-gray-700">Jenis Unit</label>
                            <select 
                                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                                value={data.jenis_unit}
                                onChange={e => setData('jenis_unit', e.target.value)}
                            >
                                <option value="Kost">Kost</option>
                                <option value="Ruko">Ruko</option>
                            </select>
                            {errors.jenis_unit && <p className="text-red-500 text-sm">{errors.jenis_unit}</p>}
                        </div>
                        <div className="space-y-2">
                            <label className="block font-bold text-gray-700">Tipe (Opsional)</label>
                            <Input 
                                type="text" 
                                value={data.tipe_unit} 
                                onChange={e => setData('tipe_unit', e.target.value)} 
                                placeholder="Misal: Tipe 50"
                            />
                        </div>
                        <div className="space-y-2">
                            <label className="block font-bold text-gray-700">Ukuran</label>
                            <Input 
                                type="text" 
                                value={data.ukuran} 
                                onChange={e => setData('ukuran', e.target.value)} 
                                placeholder="Misal: 6x12 m"
                                required 
                            />
                        </div>
                    </div>

                    {/* Baris 3: Alamat & Kelebihan */}
                    <div className="space-y-2">
                        <label className="block font-bold text-gray-700">Alamat Lengkap</label>
                        <textarea 
                            className="w-full border-gray-300 border p-3 rounded-lg focus:ring-2 focus:ring-red-200" 
                            rows={2}
                            value={data.alamat}
                            onChange={e => setData('alamat', e.target.value)}
                            required
                        />
                    </div>
                    <div className="space-y-2">
                        <label className="block font-bold text-gray-700">Kelebihan / Fasilitas</label>
                        <textarea 
                            className="w-full border-gray-300 border p-3 rounded-lg focus:ring-2 focus:ring-red-200" 
                            rows={3}
                            value={data.kelebihan}
                            onChange={e => setData('kelebihan', e.target.value)}
                            placeholder="Contoh: Dekat jalan raya, air bersih"
                            required
                        />
                    </div>

                    {/* Baris 4: Upload File & Status */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
                        <div className="space-y-6">
                            <div className="space-y-2">
                                <label className="block font-bold text-gray-700">Status Ketersediaan</label>
                                <select 
                                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                                    value={data.status_tersedia}
                                    onChange={e => setData('status_tersedia', e.target.value)}
                                >
                                    <option value="1">Tersedia</option>
                                    <option value="0">Penuh</option>
                                </select>
                            </div>
                            
                            <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                                <label className="block font-bold text-blue-800 mb-2">1. Upload Foto Thumbnail Utama (Wajib)</label>
                                <input 
                                    type="file" 
                                    accept="image/*"
                                    className="w-full text-sm text-gray-500 bg-white p-2 border rounded"
                                    onChange={e => setData('thumbnail', e.target.files ? e.target.files[0] : null)}
                                    required
                                />
                                {errors.thumbnail && <p className="text-red-500 text-sm mt-1">{errors.thumbnail}</p>}
                            </div>
                        </div>

                        <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
                            <label className="block font-bold text-gray-700 mb-2">2. Upload Galeri Foto</label>
                            <input 
                                type="file" 
                                multiple 
                                accept="image/*"
                                className="w-full text-sm text-gray-500 bg-white p-2 border rounded"
                                onChange={e => {
                                    if (e.target.files) setData('gambar', Array.from(e.target.files));
                                }}
                            />
                            <p className="text-xs text-gray-500 mt-2">Pilih 3-5 foto. Tekan CTRL (Windows) untuk memilih banyak file.</p>
                            {errors.gambar && <p className="text-red-500 text-sm mt-1">{errors.gambar}</p>}
                        </div>
                    </div>

                    <div className="pt-4 text-right">
                        <Button type="submit" disabled={processing} className="bg-black hover:bg-gray-900 text-white font-bold py-6 px-8 rounded-lg">
                            {processing ? 'Menyimpan...' : 'Simpan Data Unit'}
                        </Button>
                    </div>
                </form>
            </div>
        </div>
    );
}