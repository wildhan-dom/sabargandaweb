import { Head } from '@inertiajs/react';
import InventarisForm, { type UnitOption } from '@/components/inventaris-form';
import AppLayout from '@/layouts/app-layout';
import type { BreadcrumbItem } from '@/types';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Inventaris', href: '/inventaris' },
    { title: 'Tambah Inventaris', href: '/inventaris/create' },
];

export default function Create({
    units,
    kondisiList,
    suggestedKode,
    role,
}: {
    units: UnitOption[];
    kondisiList: Record<string, string>;
    suggestedKode: string;
    role: string;
}) {
    return (
        <>
            <Head title="Tambah Inventaris" />
            <div className="flex flex-1 flex-col gap-4 p-4">
                <h1 className="text-xl font-bold">Tambah Data Inventaris</h1>
                <InventarisForm
                    units={units}
                    kondisiList={kondisiList}
                    suggestedKode={suggestedKode}
                    role={role}
                />
            </div>
        </>
    );
}

Create.layout = (page: React.ReactNode) => (
    <AppLayout breadcrumbs={breadcrumbs}>{page}</AppLayout>
);