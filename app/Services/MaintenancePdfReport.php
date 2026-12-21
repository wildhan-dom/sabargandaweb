<?php

namespace App\Services;

use App\Models\Maintenance;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Http\Response;

class MaintenancePdfReport
{
    private string $paperSize = 'A4';
    private string $orientation = 'portrait';

    public function generate(Maintenance $m, bool $download = false): Response
    {
        $m->loadMissing('user');

        $pdf = Pdf::loadView('pdf.maintenance-report', [
            'maintenance' => $m,
        ])->setPaper($this->paperSize, $this->orientation);

        $filename = sprintf(
            'Laporan-Maintenance-%04d-%s.pdf',
            $m->id,
            str($m->lokasi_unit)->slug()
        );

        return $download ? $pdf->download($filename) : $pdf->stream($filename);
    }
}