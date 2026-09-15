<?php

namespace App\Http\Controllers;

use App\Models\Setting;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;

class SettingsController extends Controller
{
    public function index()
    {
        $receiptName    = Setting::get('receipt_name', 'أبو الدهب');
        $receiptLogoVal = Setting::get('receipt_logo');
        $receiptLogoUrl = $receiptLogoVal ? route('settings.logo') . '?v=' . md5($receiptLogoVal) : null;
        $receiptSize    = Setting::get('receipt_size', 'A4');
        $phone1         = Setting::get('phone1', '');
        $phone2         = Setting::get('phone2', '');

        return Inertia::render('settings/Index', [
            'settings' => [
                'receipt_name'     => $receiptName,
                'receipt_logo_url' => $receiptLogoUrl,
                'receipt_size'     => $receiptSize,
                'phone1'           => $phone1,
                'phone2'           => $phone2,
            ],
        ]);
    }

    public function update(Request $request)
    {
        $request->validate([
            'receipt_name' => 'required|string|max:255',
            'receipt_logo' => 'nullable|image|mimes:png,jpg,jpeg,gif,svg|max:2048',
            'receipt_size' => 'required|in:A4,A5',
            'phone1'       => 'nullable|string|max:30',
            'phone2'       => 'nullable|string|max:30',
        ]);

        Setting::set('receipt_name', $request->receipt_name);
        Setting::set('receipt_size', $request->receipt_size);
        Setting::set('phone1', $request->phone1 ?? '');
        Setting::set('phone2', $request->phone2 ?? '');

        if ($request->hasFile('receipt_logo')) {
            // Delete old logo
            $oldLogo = Setting::get('receipt_logo');
            if ($oldLogo && Storage::disk('public')->exists($oldLogo)) {
                Storage::disk('public')->delete($oldLogo);
            }
            $path = $request->file('receipt_logo')->store('settings', 'public');
            Setting::set('receipt_logo', $path);
        } elseif ($request->input('remove_logo') == '1') {
            // Explicitly remove logo
            $oldLogo = Setting::get('receipt_logo');
            if ($oldLogo && Storage::disk('public')->exists($oldLogo)) {
                Storage::disk('public')->delete($oldLogo);
            }
            Setting::set('receipt_logo', '');
        }

        return redirect()->back()->with('success', 'تم حفظ الإعدادات بنجاح');
    }

    public function resetProductsQuantities()
    {
        try {
            \App\Models\Product::query()->update(['stock' => 0]);
            return redirect()->back()->with('success', 'تم تصفير كميات جميع المنتجات بنجاح');
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::error("Failed to reset products quantities: " . $e->getMessage());
            return redirect()->back()->with('error', 'حدث خطأ أثناء تصفير الكميات');
        }
    }
}
