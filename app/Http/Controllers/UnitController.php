<?php

namespace App\Http\Controllers;

use App\Models\Unit;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class UnitController extends Controller
{
    public function index(): Response
    {
        $units = Unit::latest()
            ->paginate(10)
            ->through(fn (Unit $unit) => $this->transform($unit));

        return Inertia::render('units/index', ['units' => $units]);
    }

    public function create(): Response
    {
        return Inertia::render('units/create', ['statuses' => Unit::STATUSES]);
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $request->validate($this->rules());

        if ($request->hasFile('foto')) {
            $data['foto'] = $request->file('foto')->store('units', 'public');
        }

        Unit::create($data);

        return redirect()
            ->route('units.index')
            ->with('success', 'Data unit berhasil ditambahkan.');
    }

    public function edit(Unit $unit): Response
    {
        return Inertia::render('units/edit', [
            'unit'     => $this->transform($unit),
            'statuses' => Unit::STATUSES,
        ]);
    }

    public function update(Request $request, Unit $unit): RedirectResponse
    {
        $data = $request->validate($this->rules());

        if ($request->hasFile('foto')) {
            if ($unit->foto) {
                Storage::disk('public')->delete($unit->foto);
            }
            $data['foto'] = $request->file('foto')->store('units', 'public');
        } else {
            unset($data['foto']); // jangan timpa foto lama dengan null
        }

        $unit->update($data);

        return redirect()
            ->route('units.index')
            ->with('success', 'Data unit berhasil diperbarui.');
    }

    public function destroy(Unit $unit): RedirectResponse
    {
        if ($unit->foto) {
            Storage::disk('public')->delete($unit->foto);
        }

        $unit->delete();

        return redirect()
            ->route('units.index')
            ->with('success', 'Data unit berhasil dihapus.');
    }

    private function rules(): array
    {
        return [
            'foto'      => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:2048'],
            'nama_unit' => ['required', 'string', 'max:255'],
            'alamat'    => ['required', 'string'],
            'status'    => ['required', Rule::in(array_keys(Unit::STATUSES))],
        ];
    }

    private function transform(Unit $unit): array
    {
        return [
            'id'           => $unit->id,
            'nama_unit'    => $unit->nama_unit,
            'alamat'       => $unit->alamat,
            'status'       => $unit->status,
            'status_label' => Unit::STATUSES[$unit->status] ?? $unit->status,
            'foto_url'     => $unit->foto ? asset('storage/' . $unit->foto) : null,
        ];
    }
}