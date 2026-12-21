import { Head, Link, router, usePage } from '@inertiajs/react';
import { AlertCircle, CheckCircle2, Search, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import AppLayout from '@/layouts/app-layout';
import type { BreadcrumbItem } from '@/types';

type User = {
    id: number;
    name: string;
    email: string;
    role: string;
    email_verified_at: string | null;
    created_at: string;
};

type Paginated<T> = {
    data: T[];
    from: number | null;
    total: number;
    current_page: number;
    last_page: number;
    prev_page_url: string | null;
    next_page_url: string | null;
};

interface IndexProps {
    users: Paginated<User>;
    authUserRole: string;
    filters?: {
        search?: string;
    };
    flash?: {
        success?: string | null;
        error?: string | null;
    };
}

type ToastState = {
    id: number;
    type: 'success' | 'error';
    title: string;
    message: string;
} | null;

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'User Management', href: '/users' },
];

export default function Index({ users, authUserRole, filters, flash }: IndexProps) {
    const rows = users?.data ?? [];
    const isAdmin = authUserRole === 'admin';
    const { props } = usePage();

    const [search, setSearch] = useState(filters?.search ?? '');
    const [toast, setToast] = useState<ToastState>(null);
    const isFirstRender = useRef(true);

    // Tangkap flash message (sukses/error) dan hilangkan otomatis setelah 3 detik
    useEffect(() => {
        const successMsg = flash?.success;
        const errorMsg = flash?.error || (props.errors as Record<string, string> | undefined)?.error;

        if (successMsg) {
            setToast({
                id: Date.now(),
                type: 'success',
                title: 'Berhasil',
                message: successMsg,
            });
        } else if (errorMsg) {
            setToast({
                id: Date.now(),
                type: 'error',
                title: 'Gagal',
                message: errorMsg,
            });
        }
    }, [flash?.success, flash?.error, props.errors]);

    useEffect(() => {
        if (!toast) return;

        const timer = setTimeout(() => {
            setToast(null);
        }, 3000);

        return () => clearTimeout(timer);
    }, [toast]);

    // Pencarian real-time dengan debounce 300ms
    useEffect(() => {
        if (isFirstRender.current) {
            isFirstRender.current = false;
            return;
        }

        const timer = setTimeout(() => {
            router.get(
                '/users',
                search.trim() ? { search: search.trim() } : {},
                {
                    preserveState: true,
                    preserveScroll: true,
                    replace: true,
                },
            );
        }, 300);

        return () => clearTimeout(timer);
    }, [search]);

    const handleDelete = (user: User) => {
        if (confirm(`Apakah Anda yakin ingin menghapus user "${user.name}"?`)) {
            router.delete(`/users/${user.id}`, {
                preserveScroll: true,
            });
        }
    };

    return (
        <>
            <Head title="User Management" />

            {/* Floating Toast Notification (Auto-dismiss 3 detik) */}
            {toast && (
                <div
                    key={toast.id}
                    role="alert"
                    className={`fixed top-5 right-5 z-50 w-full max-w-sm overflow-hidden rounded-xl border bg-white shadow-lg transition-all duration-300 dark:bg-zinc-900 ${
                        toast.type === 'success'
                            ? 'border-emerald-200 dark:border-emerald-800'
                            : 'border-red-200 dark:border-red-800'
                    }`}
                >
                    <style>{`
                        @keyframes toastShrink {
                            from { width: 100%; }
                            to { width: 0%; }
                        }
                    `}</style>

                    <div className="flex items-start gap-3 p-4">
                        <div
                            className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                                toast.type === 'success'
                                    ? 'bg-emerald-100 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400'
                                    : 'bg-red-100 text-red-600 dark:bg-red-950 dark:text-red-400'
                            }`}
                        >
                            {toast.type === 'success' ? (
                                <CheckCircle2 className="h-5 w-5" />
                            ) : (
                                <AlertCircle className="h-5 w-5" />
                            )}
                        </div>

                        <div className="flex-1">
                            <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                                {toast.title}
                            </p>
                            <p className="mt-0.5 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                                {toast.message}
                            </p>
                        </div>

                        <button
                            type="button"
                            onClick={() => setToast(null)}
                            aria-label="Tutup notifikasi"
                            className="rounded-md p-1 text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-600 dark:hover:bg-zinc-800 dark:hover:text-zinc-300"
                        >
                            <X className="h-4 w-4" />
                        </button>
                    </div>

                    {/* Progress bar 3 detik */}
                    <div className="h-1 w-full bg-zinc-100 dark:bg-zinc-800">
                        <div
                            className={`h-full ${
                                toast.type === 'success' ? 'bg-emerald-500' : 'bg-red-500'
                            }`}
                            style={{ animation: 'toastShrink 3s linear forwards' }}
                        />
                    </div>
                </div>
            )}

            <div className="flex flex-1 flex-col gap-4 p-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <h1 className="text-xl font-bold">User Management</h1>

                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                        {/* Input Pencarian Nama atau Email */}
                        <div className="relative w-full sm:w-64">
                            <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2" />
                            <Input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Cari nama atau email..."
                                className="pr-8 pl-9"
                            />
                            {search && (
                                <button
                                    type="button"
                                    onClick={() => setSearch('')}
                                    aria-label="Hapus pencarian"
                                    className="text-muted-foreground hover:text-foreground absolute top-1/2 right-2.5 -translate-y-1/2"
                                >
                                    <X className="h-4 w-4" />
                                </button>
                            )}
                        </div>

                        {/* Tombol Tambah User hanya muncul jika yang login adalah Admin */}
                        {isAdmin && (
                            <Button size="sm">
                                <Link href="/users/create">+ Tambah User</Link>
                            </Button>
                        )}
                    </div>
                </div>

                <div className="overflow-x-auto rounded-xl border">
                    <table className="w-full text-left text-sm">
                        <thead className="bg-muted/50 text-muted-foreground">
                            <tr>
                                <th className="w-16 px-4 py-3 font-medium">No</th>
                                <th className="px-4 py-3 font-medium">Nama</th>
                                <th className="px-4 py-3 font-medium">Email</th>
                                <th className="px-4 py-3 font-medium">Role</th>
                                <th className="px-4 py-3 font-medium">Terdaftar</th>
                                <th className="px-4 py-3 text-center font-medium">Aksi</th>
                            </tr>
                        </thead>
                        <tbody>
                            {rows.length === 0 && (
                                <tr>
                                    <td
                                        colSpan={6}
                                        className="text-muted-foreground px-4 py-8 text-center"
                                    >
                                        {search.trim()
                                            ? `Data user dengan kata kunci "${search}" tidak ditemukan.`
                                            : 'Belum ada data user.'}
                                    </td>
                                </tr>
                            )}

                            {rows.map((user, index) => (
                                <tr key={user.id} className="border-t">
                                    <td className="px-4 py-3">
                                        {(users.from ?? 1) + index}
                                    </td>
                                    <td className="px-4 py-3 font-medium">{user.name}</td>
                                    <td className="px-4 py-3">{user.email}</td>
                                    <td className="px-4 py-3">
                                        <span className="bg-muted rounded-full px-2.5 py-0.5 text-xs font-medium capitalize">
                                            {user.role}
                                        </span>
                                    </td>
                                    <td className="px-4 py-3">
                                        {new Date(user.created_at).toLocaleDateString('id-ID', {
                                            day: 'numeric',
                                            month: 'short',
                                            year: 'numeric',
                                        })}
                                    </td>
                                    <td className="px-4 py-3">
                                        <div className="flex items-center justify-center gap-2">
                                            <Button
                                                size="sm"
                                                className="bg-yellow-500 text-white hover:bg-yellow-600"
                                            >
                                                <Link href={`/users/${user.id}/edit`}>
                                                    Edit
                                                </Link>
                                            </Button>

                                            <Button
                                                type="button"
                                                size="sm"
                                                onClick={() => handleDelete(user)}
                                                className="bg-red-600 text-white hover:bg-red-700"
                                            >
                                                Hapus
                                            </Button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                {users && users.last_page > 1 && (
                    <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">
                            Halaman {users.current_page} dari {users.last_page} ({users.total} user)
                        </span>
                        <div className="flex gap-2">
                            {users.prev_page_url ? (
                                <Button size="sm" variant="outline">
                                    <Link href={users.prev_page_url} preserveScroll>
                                        Sebelumnya
                                    </Link>
                                </Button>
                            ) : (
                                <Button size="sm" variant="outline" disabled>
                                    Sebelumnya
                                </Button>
                            )}
                            {users.next_page_url ? (
                                <Button size="sm" variant="outline">
                                    <Link href={users.next_page_url} preserveScroll>
                                        Berikutnya
                                    </Link>
                                </Button>
                            ) : (
                                <Button size="sm" variant="outline" disabled>
                                    Berikutnya
                                </Button>
                            )}
                        </div>
                    </div>
                )}
            </div>
        </>
    );
}

Index.layout = (page: React.ReactNode) => (
    <AppLayout breadcrumbs={breadcrumbs}>{page}</AppLayout>
);