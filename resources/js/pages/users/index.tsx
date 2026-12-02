import { Head, Link } from '@inertiajs/react';
import { Button } from '@/components/ui/button';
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

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'User Management', href: '/users' },
];

export default function Index({ users }: { users: Paginated<User> }) {
    const rows = users?.data ?? [];

    return (
        <>
            <Head title="User Management" />

            <div className="flex flex-1 flex-col gap-4 p-4">
                <h1 className="text-xl font-bold">User Management</h1>

                <div className="overflow-x-auto rounded-xl border">
                    <table className="w-full text-left text-sm">
                        <thead className="bg-muted/50 text-muted-foreground">
                            <tr>
                                <th className="w-16 px-4 py-3 font-medium">No</th>
                                <th className="px-4 py-3 font-medium">Nama</th>
                                <th className="px-4 py-3 font-medium">Email</th>
                                <th className="px-4 py-3 font-medium">Role</th>
                                <th className="px-4 py-3 font-medium">Verifikasi Email</th>
                                <th className="px-4 py-3 font-medium">Terdaftar</th>
                            </tr>
                        </thead>
                        <tbody>
                            {rows.length === 0 && (
                                <tr>
                                    <td
                                        colSpan={6}
                                        className="text-muted-foreground px-4 py-8 text-center"
                                    >
                                        Belum ada data user.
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
                                        <span
                                            className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                                                user.email_verified_at
                                                    ? 'bg-green-100 text-green-800'
                                                    : 'bg-yellow-100 text-yellow-800'
                                            }`}
                                        >
                                            {user.email_verified_at
                                                ? 'Terverifikasi'
                                                : 'Belum'}
                                        </span>
                                    </td>
                                    <td className="px-4 py-3">
                                        {new Date(user.created_at).toLocaleDateString('id-ID', {
                                            day: 'numeric',
                                            month: 'short',
                                            year: 'numeric',
                                        })}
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
                                <Button  size="sm" variant="outline">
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
                                <Button  size="sm" variant="outline">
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

Index.layout = { breadcrumbs };