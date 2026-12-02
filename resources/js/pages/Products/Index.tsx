import { Head, Link } from '@inertiajs/react';
import { Button } from '@/components/ui/button'; // Sesuaikan path komponen Shadcn Anda

export default function Index({ products }: any) {
    return (
        <div className="p-8 max-w-6xl mx-auto">
            <Head title="Data Produk (Ruangan)" />
            
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-2xl font-bold">Daftar Produk / Ruangan</h1>
                <Link href="/products/create">
                    <Button>Tambah Data</Button>
                </Link>
            </div>

            <div className="bg-white rounded-lg shadow border overflow-hidden">
                <table className="w-full text-left text-sm">
                    <thead className="bg-gray-50 border-b">
                        <tr>
                            <th className="p-4">Nama Ruangan</th>
                            <th className="p-4">Tipe</th>
                            <th className="p-4">Harga Sewa</th>
                            <th className="p-4">Status</th>
                            <th className="p-4 text-right">Aksi</th>
                        </tr>
                    </thead>
                    <tbody>
                        {products.map((item: any) => (
                            <tr key={item.id} className="border-b">
                                <td className="p-4 font-medium">{item.name}</td>
                                <td className="p-4">{item.type}</td>
                                <td className="p-4">Rp {item.price.toLocaleString('id-ID')}</td>
                                <td className="p-4">
                                    <span className={`px-2 py-1 rounded text-xs ${item.status === 'Tersedia' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                                        {item.status}
                                    </span>
                                </td>
                                <td className="p-4 text-right space-x-2">
                                    <Link href={`/products/${item.id}/edit`} className="text-blue-600 hover:underline">Edit</Link>
                                    <Link href={`/products/${item.id}`} method="delete" as="button" className="text-red-600 hover:underline">Hapus</Link>
                                </td>
                            </tr>
                        ))}
                        {products.length === 0 && (
                            <tr>
                                <td colSpan={5} className="p-4 text-center text-gray-500">Belum ada data produk.</td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}