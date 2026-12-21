import { Head, Link, useForm } from '@inertiajs/react';
import { FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export default function Create() {
    const { data, setData, post, processing, errors } = useForm({
        name: '',
        email: '',
        password: '',
        role: 'user',
    });

    const submit = (e: FormEvent) => {
        e.preventDefault();
        post('/users');
    };

    return (
        <div className="p-8 max-w-5xl mx-auto mt-6">
            <Head title="Tambah User" />

            <div className="bg-white p-8 md:p-10 rounded-xl border shadow-sm">
                <div className="mb-8 border-b pb-6">
                    <h1 className="text-3xl font-bold tracking-tight text-gray-900">
                        Tambah User Baru
                    </h1>
                    <p className="text-base text-muted-foreground mt-2">
                        Isi data pengguna baru untuk ditambahkan ke tabel User Management.
                    </p>
                </div>

                <form onSubmit={submit} className="space-y-8">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        {/* Input Nama */}
                        <div className="space-y-3">
                            <label className="text-base font-semibold text-gray-700">Nama Lengkap</label>
                            <Input
                                type="text"
                                value={data.name}
                                onChange={(e) => setData('name', e.target.value)}
                                placeholder="Masukkan nama lengkap..."
                                className="h-12 text-base"
                                required
                            />
                            {errors.name && <div className="text-red-500 text-sm">{errors.name}</div>}
                        </div>

                        {/* Input Email */}
                        <div className="space-y-3">
                            <label className="text-base font-semibold text-gray-700">Email</label>
                            <Input
                                type="email"
                                value={data.email}
                                onChange={(e) => setData('email', e.target.value)}
                                placeholder="nama@email.com"
                                className="h-12 text-base"
                                required
                            />
                            {errors.email && <div className="text-red-500 text-sm">{errors.email}</div>}
                        </div>

                        {/* Input Password */}
                        <div className="space-y-3">
                            <label className="text-base font-semibold text-gray-700">Password</label>
                            <Input
                                type="password"
                                value={data.password}
                                onChange={(e) => setData('password', e.target.value)}
                                placeholder="Minimal 8 karakter..."
                                className="h-12 text-base"
                                required
                            />
                            {errors.password && <div className="text-red-500 text-sm">{errors.password}</div>}
                        </div>

                        {/* Dropdown Role */}
                        <div className="space-y-3">
                            <label className="text-base font-semibold text-gray-700">Hak Akses (Role)</label>
                            <select
                                className="flex h-12 w-full rounded-md border border-input bg-background px-4 py-2 text-base focus:outline-none focus:ring-2 focus:ring-ring"
                                value={data.role}
                                onChange={(e) => setData('role', e.target.value)}
                            >
                                <option value="admin">Admin</option>
                                <option value="supervisor">Supervisor</option>
                                <option value="owner">Owner</option>
                                <option value="customer">Customer</option>
                                <option value="user">User</option>
                            </select>
                            {errors.role && <div className="text-red-500 text-sm">{errors.role}</div>}
                        </div>
                    </div>

                    {/* Tombol Aksi */}
                    <div className="flex justify-end gap-4 pt-6 mt-6 border-t">
                        <Link href="/users">
                            <Button type="button" variant="outline" className="w-32 h-12 text-base">
                                Batal
                            </Button>
                        </Link>
                        <Button type="submit" className="w-48 h-12 text-base" disabled={processing}>
                            {processing ? 'Menyimpan...' : 'Simpan User'}
                        </Button>
                    </div>
                </form>
            </div>
        </div>
    );
}