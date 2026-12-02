@extends('layouts.app')

@section('title', 'Edit Unit')

@section('content')
    <h1 class="h4 fw-bold mb-3">Edit Unit</h1>

    <div class="card shadow-sm">
        <div class="card-body">
            <form action="{{ route('units.update', $unit) }}" method="POST" enctype="multipart/form-data">
                @method('PUT')
                @include('units._form')
            </form>
        </div>
    </div>
@endsection