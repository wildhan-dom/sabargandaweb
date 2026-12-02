<?php

namespace App\Http\Controllers;

use App\Models\Product;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Illuminate\Support\Facades\Storage;

class ProductController extends Controller
{
    public function index()
    {
        $products = Product::latest()->get();
        return Inertia::render('Products/Index', ['products' => $products]);
    }

    public function create()
    {
        return Inertia::render('Products/Create');
    }

    public function store(Request $request)
    {
        // 1. Validasi sedikit dilonggarkan agar data tidak gagal simpan
        $request->validate([
            'nama_unit' => 'required|string|max:255',
            'harga' => 'required|numeric',
            'jenis_unit' => 'required|string',
            'tipe_unit' => 'nullable|string',
            'ukuran' => 'required|string',
            'alamat' => 'required|string',
            'kelebihan' => 'required|string',
            'status_tersedia' => 'required',
            'thumbnail' => 'nullable|image|max:2048', // Diubah jadi nullable
            'gambar.*' => 'nullable|image|max:2048',
        ]);

        $data = $request->except(['thumbnail', 'gambar']);
        
        // Memastikan status bernilai boolean yang benar untuk database
        $data['status_tersedia'] = $request->status_tersedia == '1' ? true : false;

        // 2. Upload Thumbnail
        if ($request->hasFile('thumbnail')) {
            $data['thumbnail'] = $request->file('thumbnail')->store('products', 'public');
        }

        // 3. Upload Galeri (Banyak gambar)
        if ($request->hasFile('gambar')) {
            $gambarPaths = [];
            foreach ($request->file('gambar') as $file) {
                $gambarPaths[] = $file->store('products', 'public');
            }
            $data['gambar'] = $gambarPaths;
        }

        Product::create($data);
        return redirect()->route('products.index');
    }

    public function destroy(Product $product)
    {
        // Hapus file fisik gambar jika datanya dihapus
        if ($product->thumbnail) {
            Storage::disk('public')->delete($product->thumbnail);
        }
        if ($product->gambar) {
            foreach ($product->gambar as $path) {
                Storage::disk('public')->delete($path);
            }
        }
        $product->delete();
        return redirect()->route('products.index');
    }
}
