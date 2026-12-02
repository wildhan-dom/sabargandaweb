@extends('layouts.app')

@section('title', 'Tambah Unit')

@section('content')
    <h1 class="h4 fw-bold mb-3">Tambah Unit</h1>

    <div class="card shadow-sm">
        <div class="card-body">
            <form action="{{ route('units.store') }}" method="POST" enctype="multipart/form-data">
                @include('units._form')
            </form>
        </div>
    </div>
@endsection