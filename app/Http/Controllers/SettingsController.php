<?php

namespace App\Http\Controllers;

use App\Models\Cart;
use App\Models\Setting;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Inertia\Inertia;

class SettingsController extends Controller
{
    public function index()
    {
        $receiptName    = Setting::get('receipt_name', 'أبو الدهب');
        $receiptLogoVal = Setting::get('receipt_logo');
        $disk           = \Illuminate\Support\Facades\Storage::disk('public');

        $receiptLogoUrl = null;
        $receiptLogoBase64 = null;
        $isStaticLogo = false;

        if ($receiptLogoVal === 'none') {
            // User explicitly removed the logo
            $receiptLogoUrl = null;
            $receiptLogoBase64 = null;
        } elseif ($receiptLogoVal && $disk->exists($receiptLogoVal)) {
            // User uploaded a custom logo
            $version = $disk->lastModified($receiptLogoVal);
            $receiptLogoUrl = route('settings.logo') . '?v=' . $version;
            $mime = $disk->mimeType($receiptLogoVal);
            $content = $disk->get($receiptLogoVal);
            $receiptLogoBase64 = 'data:' . $mime . ';base64,' . base64_encode($content);
        } elseif (file_exists(public_path('images/receipt-logo.png'))) {
            // Default permanent static logo
            $staticPath = public_path('images/receipt-logo.png');
            $version = filemtime($staticPath);
            $mime = mime_content_type($staticPath) ?: 'image/png';
            $content = file_get_contents($staticPath);
            $receiptLogoBase64 = 'data:' . $mime . ';base64,' . base64_encode($content);
            $receiptLogoUrl = '/images/receipt-logo.png?v=' . $version;
            $isStaticLogo = true;
        }

        $phone1            = Setting::get('phone1', '');
        $phone2            = Setting::get('phone2', '');
        $defaultCustomerId = Setting::getDefaultCustomerId();
        $customers         = User::where('role', 'customer')
            ->orderBy('name')
            ->get(['id', 'name'])
            ->map(fn($c) => [
                'id'   => $c->id,
                'name' => $c->name,
            ]);

        return Inertia::render('settings/Index', [
            'settings' => [
                'receipt_name'        => $receiptName,
                'receipt_logo_url'    => $receiptLogoUrl,
                'receipt_logo_base64' => $receiptLogoBase64,
                'is_static_logo'      => $isStaticLogo,

                'phone1'              => $phone1,
                'phone2'              => $phone2,
                'default_customer_id' => $defaultCustomerId,
            ],
            'customers' => $customers,
        ]);
    }

    public function update(Request $request)
    {
        $request->validate([
            'receipt_name'        => 'required|string|max:255',
            'receipt_logo'        => 'nullable|file|mimes:png,jpg,jpeg,gif,svg,webp|max:10240',

            'phone1'              => 'nullable|string|max:30',
            'phone2'              => 'nullable|string|max:30',
            'default_customer_id' => [
                'nullable',
                'integer',
                Rule::exists('users', 'id')->where(fn($q) => $q->where('role', 'customer')),
            ],
        ], [
            'receipt_logo.max'           => 'حجم الشعار يجب ألا يتجاوز 10 ميجابايت',
            'receipt_logo.mimes'         => 'صيغة الشعار يجب أن تكون صورة (PNG, JPG, JPEG, WEBP, GIF, SVG)',
            'default_customer_id.exists' => 'العميل الافتراضي المختار غير موجود',
        ]);

        Setting::set('receipt_name', $request->receipt_name);

        Setting::set('phone1', $request->phone1 ?? '');
        Setting::set('phone2', $request->phone2 ?? '');

        $oldDefaultCustomerId = (string) (Setting::getDefaultCustomerId() ?? '');
        $newDefaultCustomerId = $request->filled('default_customer_id')
            ? (string) $request->input('default_customer_id')
            : '';
        Setting::set('default_customer_id', $newDefaultCustomerId);

        // Clear cached active POS customer when cart is empty so the new default takes effect immediately
        if (
            $newDefaultCustomerId !== $oldDefaultCustomerId &&
            auth()->check() &&
            !session()->has('pos_edit_order_id') &&
            !Cart::where('user_id', auth()->id())->exists()
        ) {
            session()->forget('pos_active_customer_id');
        }

        if ($request->hasFile('receipt_logo')) {
            // Delete old logo file
            $oldLogo = Setting::get('receipt_logo');
            if ($oldLogo && $oldLogo !== 'none' && Storage::disk('public')->exists($oldLogo)) {
                Storage::disk('public')->delete($oldLogo);
            }
            $path = $request->file('receipt_logo')->store('settings', 'public');
            Setting::set('receipt_logo', $path);
        } elseif ($request->input('reset_default_logo') == '1') {
            // Reset to default static logo
            $oldLogo = Setting::get('receipt_logo');
            if ($oldLogo && $oldLogo !== 'none' && Storage::disk('public')->exists($oldLogo)) {
                Storage::disk('public')->delete($oldLogo);
            }
            Setting::set('receipt_logo', '');
        } elseif ($request->input('remove_logo') == '1') {
            // Explicitly remove logo
            $oldLogo = Setting::get('receipt_logo');
            if ($oldLogo && $oldLogo !== 'none' && Storage::disk('public')->exists($oldLogo)) {
                Storage::disk('public')->delete($oldLogo);
            }
            Setting::set('receipt_logo', 'none');
        }

        return redirect()->route('settings')->with('success', 'تم حفظ الإعدادات بنجاح');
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
