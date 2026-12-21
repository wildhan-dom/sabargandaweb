import { Head } from '@inertiajs/react';
import MaintenanceForm, {
    type MaintenanceData,
} from '@/components/maintenance-form';
import AppLayout from '@/layouts/app-layout';
import type { BreadcrumbItem } from '@/types';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Maintenance', href: '/maintenances' },
    { title: 'Proses / Update Maintenance', href: '#' },
];

export default function Edit({
    maintenance,
    units,
    priorities,
    statuses,
    approvalStatuses,
    role,
}: {
    maintenance: MaintenanceData;
    units: string[];
    priorities: Record<string, string>;
    statuses: Record<string, string>;
    approvalStatuses: Record<string, string>;
    role: string;
}) {
    return (
        <>
            <Head title="Update Maintenance" />
            <div className="flex flex-1 flex-col gap-4 p-4">
                <h1 className="text-xl font-bold">
                    Update &amp; Validasi Maintenance
                </h1>
                <MaintenanceForm
                    maintenance={maintenance}
                    units={units}
                    priorities={priorities}
                    statuses={statuses}
                    approvalStatuses={approvalStatuses}
                    role={role}
                />
            </div>
        </>
    );
}

Edit.layout = (page: React.ReactNode) => (
    <AppLayout breadcrumbs={breadcrumbs}>{page}</AppLayout>
);