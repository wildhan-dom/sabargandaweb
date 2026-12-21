import { Head } from '@inertiajs/react';
import UnitForm, { type UnitData } from '@/components/unit-form';
import AppLayout from '@/layouts/app-layout';
import type { BreadcrumbItem } from '@/types';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Manajemen Unit', href: '/units' },
    { title: 'Edit Unit', href: '#' },
];

export default function Edit({
    unit,
    statuses,
    jenisUnits,
}: {
    unit: UnitData;
    statuses: Record<string, string>;
    jenisUnits?: Record<string, string>;
}) {
    return (
        <>
            <Head title="Edit Unit" />

            <div className="flex flex-1 flex-col gap-4 p-4">
                <h1 className="text-xl font-bold">Edit Unit</h1>
                <UnitForm unit={unit} statuses={statuses} jenisUnits={jenisUnits} />
            </div>
        </>
    );
}

Edit.layout = (page: React.ReactNode) => (
    <AppLayout breadcrumbs={breadcrumbs}>{page}</AppLayout>
);