import { Head } from '@inertiajs/react';
import UnitForm from '@/components/unit-form';
import AppLayout from '@/layouts/app-layout';
import type { BreadcrumbItem } from '@/types';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Manajemen Unit', href: '/units' },
    { title: 'Tambah Unit', href: '/units/create' },
];

export default function Create({
    statuses,
    jenisUnits,
}: {
    statuses: Record<string, string>;
    jenisUnits?: Record<string, string>;
}) {
    return (
        <>
            <Head title="Tambah Unit" />

            <div className="flex flex-1 flex-col gap-4 p-4">
                <h1 className="text-xl font-bold">Tambah Unit</h1>
                <UnitForm statuses={statuses} jenisUnits={jenisUnits} />
            </div>
        </>
    );
}

Create.layout = (page: React.ReactNode) => (
    <AppLayout breadcrumbs={breadcrumbs}>{page}</AppLayout>
);