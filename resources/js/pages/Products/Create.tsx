import { Head, Link, useForm } from '@inertiajs/react';
import { FormEvent } from 'react';
import { Button } from '@/components/ui/button';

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

// Fungsi format ribuan (menggantikan script js native di blade)
const handleHargaChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let value = e.target.value.replace(/[^0-9]/g, ''); // Buang huruf
    if (value) {
        // Format jadi ribuan Indonesia
        value = parseInt(value, 10).toLocaleString('id-ID').replace(/,/g, '.');
    }
    setData('harga', value);
};

const submit = (e: FormEvent) => {
    e.preventDefault();
    // Inertia otomatis mendeteksi adanya File dan mengubah request menjadi FormData (multipart/form-data)
    post('/products');
};

return (
    <div className="p-8 max-w-4xl mx-auto mt-6">
        <Head title="Tambah Unit Baru" />

        <div className="mb-6">
            <Link href="/products" className="text-blue-600 hover:text-blue-800 font-medium transition">
                &larr; Kembali ke Data Ruangan
            </Link>
        </div>

        <div className="bg-white rounded-xl shadow-lg p-8 border-t-4 border-red-600">
            <h1 className="text-2xl font-bold mb-8">Tambah Unit Baru</h1>

            <form onSubmit={submit} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                        <label className="block font-bold text-gray-700 mb-2">Nama Unit / Ruko</label>
                        <input 
                            type="text" 
                            value={data.nama_unit}
                            onChange={e => setData('nama_unit', e.target.value)}
                            className="flex h-11 w-full rounded-md border border-gray-300 bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-red-500" 
                            required 
                        />
                        {errors.nama_unit && <p className="text-sm text-red-600 mt-1">{errors.nama_unit}</p>}
                    </div>
                    <div>
                        <label className="block font-bold text-gray-700 mb-2">Harga (Rp)</label>
                        <input 
                            type="text" 
                            value={data.harga}
                            onChange={handleHargaChange}
                            className="flex h-11 w-full rounded-md border border-gray-300 bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-red-500" 
                            required 
                        />
                        {errors.harga && <p className="text-sm text-red-600 mt-1">{errors.harga}</p>}
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div>
                        <label className="block font-bold text-gray-700 mb-2">Jenis Unit</label>
                        <select 
                            value={data.jenis_unit}
                            onChange={e => setData('jenis_unit', e.target.value)}
                            className="flex h-11 w-full rounded-md border border-gray-300 bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-red-500" 
                            required
                        >
                            <option value="Kost">Kost</option>
                            <option value="Ruko">Ruko</option>
                        </select>
                        {errors.jenis_unit && <p className="text-sm text-red-600 mt-1">{errors.jenis_unit}</p>}
                    </div>
                    <div>
                        <label className="block font-bold text-gray-700 mb-2">Tipe (Opsional)</label>
                        <input 
                            type="text" 
                            placeholder="Misal: Tipe 50" 
                            value={data.tipe_unit}
                            onChange={e => setData('tipe_unit', e.target.value)}
                            className="flex h-11 w-full rounded-md border border-gray-300 bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-red-500" 
                        />
                    </div>
                    <div>
                        <label className="block font-bold text-gray-700 mb-2">Ukuran (Misal: 6x12 m)</label>
                        <input 
                            type="text" 
                            value={data.ukuran}
                            onChange={e => setData('ukuran', e.target.value)}
                            className="flex h-11 w-full rounded-md border border-gray-300 bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-red-500" 
                            required 
                        />
                        {errors.ukuran && <p className="text-sm text-red-600 mt-1">{errors.ukuran}</p>}
                    </div>
                </div>

                <div>
                    <label className="block font-bold text-gray-700 mb-2">Alamat Lengkap</label>
                    <textarea 
                        rows={2} 
                        value={data.alamat}
                        onChange={e => setData('alamat', e.target.value)}
                        className="flex w-full rounded-md border border-gray-300 bg-transparent px-3 py-2 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-red-500" 
                        required
                    ></textarea>
                    {errors.alamat && <p className="text-sm text-red-600 mt-1">{errors.alamat}</p>}
                </div>

                <div>
                    <label className="block font-bold text-gray-700 mb-2">Kelebihan / Fasilitas</label>
                    <textarea 
                        rows={3} 
                        placeholder="Contoh: Dekat jalan raya, air bersih, bebas banjir"
                        value={data.kelebihan}
                        onChange={e => setData('kelebihan', e.target.value)}
                        className="flex w-full rounded-md border border-gray-300 bg-transparent px-3 py-2 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-red-500" 
                        required
                    ></textarea>
                    {errors.kelebihan && <p className="text-sm text-red-600 mt-1">{errors.kelebihan}</p>}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
                    <div className="space-y-6">
                        <div>
                            <label className="block font-bold text-gray-700 mb-2">Status Ketersediaan</label>
                            <select 
                                value={data.status_tersedia}
                                onChange={e => setData('status_tersedia', e.target.value)}
                                className="flex h-11 w-full rounded-md border border-gray-300 bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-red-500" 
                                required
                            >
                                <option value="1">Tersedia</option>
                                <option value="0">Penuh</option>
                            </select>
                        </div>
                        
                        {/* Upload Thumbnail Tersendiri */}
                        <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                            <label className="block font-bold text-blue-800 mb-2">1. Upload Foto Thumbnail Utama</label>
                            <input 
                                type="file" 
                                accept="image/*" 
                                onChange={e => setData('thumbnail', e.target.files ? e.target.files[0] : null)}
                                className="w-full text-sm text-gray-500 bg-white p-2 border rounded" 
                                required 
                            />
                            <p className="text-xs text-blue-600 mt-2">Foto ini akan tampil paling depan di halaman web.</p>
                            {errors.thumbnail && <p className="text-sm text-red-600 mt-1">{errors.thumbnail}</p>}
                        </div>
                    </div>
                    
                    {/* Upload Galeri (Multiple) */}
                    <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
                        <label className="block font-bold text-gray-700 mb-2">2. Upload Galeri Foto (Min 3, Max 5)</label>
                        <input 
                            type="file" 
                            multiple 
                            accept="image/*" 
                            onChange={e => setData('gambar', e.target.files ? Array.from(e.target.files) : [])}
                            className="w-full text-sm text-gray-500 bg-white p-2 border rounded" 
                            required 
                        />
                        <p className="text-xs text-gray-500 mt-2">Pilih 3-5 foto ruangan, fasilitas, dll. Tekan CTRL untuk memilih banyak file sekaligus.</p>
                        {errors.gambar && <p className="text-sm text-red-600 mt-1">{errors.gambar}</p>}
                        {/* Menampilkan error spesifik per file jika ada */}
                        {Object.keys(errors).filter(key => key.startsWith('gambar.')).map(key => (
                            <p key={key} className="text-sm text-red-600 mt-1">{errors[key as keyof typeof errors]}</p>
                        ))}
                    </div>
                </div>

                <div className="pt-6 text-right border-t">
                    <Button type="submit" disabled={processing} className="h-12 px-8 bg-gray-900 hover:bg-gray-800 text-white font-bold rounded-lg shadow-md transition transform hover:-translate-y-0.5">
                        {processing ? 'Menyimpan...' : 'Simpan Data Unit'}
                    </Button>
                </div>
            </form>
        </div>
    </div>
);


}