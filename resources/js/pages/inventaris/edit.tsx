import { Head } from '@inertiajs/react';
import InventarisForm, {
    type InventarisData,
    type UnitOption,
} from '@/components/inventaris-form';
import AppLayout from '@/layouts/app-layout';
import type { BreadcrumbItem } from '@/types';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Inventaris', href: '/inventaris' },
    { title: 'Edit / Audit Inventaris', href: '#' },
];

export default function Edit({
    inventaris,
    units,
    kondisiList,
    role,
}: {
    inventaris: InventarisData;
    units: UnitOption[];
    kondisiList: Record<string, string>;
    role: string;
}) {
    const isAdmin = role === 'admin';

    return (
        <>
            <Head title={isAdmin ? 'Edit Inventaris' : 'Audit Inventaris'} />
            <div className="flex flex-1 flex-col gap-4 p-4">
                <h1 className="text-xl font-bold">
                    {isAdmin
                        ? 'Edit Data Inventaris'
                        : 'Audit Kondisi Inventaris (Supervisor)'}
                </h1>
                <InventarisForm
                    inventaris={inventaris}
                    units={units}
                    kondisiList={kondisiList}
                    role={role}
                />
            </div>
        </>
    );
}

Edit.layout = (page: React.ReactNode) => (
    <AppLayout breadcrumbs={breadcrumbs}>{page}</AppLayout>
);