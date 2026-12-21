import { Head } from '@inertiajs/react';
import MaintenanceForm from '@/components/maintenance-form';
import AppLayout from '@/layouts/app-layout';
import type { BreadcrumbItem } from '@/types';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Maintenance', href: '/maintenances' },
    { title: 'Buat Tiket', href: '/maintenances/create' },
];

export default function Create({
    units,
    priorities,
    statuses,
    role,
}: {
    units: string[];
    priorities: Record<string, string>;
    statuses: Record<string, string>;
    role: string;
}) {
    return (
        <>
            <Head title="Buat Tiket Maintenance" />
            <div className="flex flex-1 flex-col gap-4 p-4">
                <h1 className="text-xl font-bold">Buat Tiket Maintenance</h1>
                <MaintenanceForm
                    units={units}
                    priorities={priorities}
                    statuses={statuses}
                    role={role}
                />
            </div>
        </>
    );
}

Create.layout = (page: React.ReactNode) => (
    <AppLayout breadcrumbs={breadcrumbs}>{page}</AppLayout>
);