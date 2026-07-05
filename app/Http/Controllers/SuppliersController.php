<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\Supplier;
use App\Models\ReceivedOrder;
use App\Models\ReceivedOrderItem;
use App\Models\Product;
use Inertia\Inertia;
use Illuminate\Support\Facades\DB;

class SuppliersController extends Controller
{
    public function index(Request $request)
    {
        $search = $request->input('search');

        $query = Supplier::withCount('receivedOrders')
            ->withSum('receivedOrders', 'total_price');

        if ($search) {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', '%' . $search . '%')
                  ->orWhere('contact_name', 'like', '%' . $search . '%')
                  ->orWhere('phone', 'like', '%' . $search . '%');
            });
        }

        $paginator = $query->latest()->simplePaginate(15);

        $suppliers = collect($paginator->items())->map(fn($s) => [
            'id'                    => $s->id,
            'name'                  => $s->name,
            'contact_name'          => $s->contact_name ?? '—',
            'phone'                 => $s->phone ?? '—',
            'address'               => $s->address ?? '—',
            'received_orders_count' => $s->received_orders_count,
            'total_purchased'       => number_format($s->received_orders_sum_total_price ?? 0, 2),
        ]);

        $products = Product::select('id', 'name', 'stock', 'price', 'cost_price')
            ->orderBy('name')
            ->get()
            ->map(fn($p) => [
                'id'         => $p->id,
                'name'       => $p->name,
                'stock'      => $p->stock,
                'price'      => floatval($p->price),
                'cost_price' => floatval($p->cost_price ?? 0),
            ]);

        return Inertia::render('suppliers/Index', [
            'suppliers' => [
                'data'         => $suppliers,
                'next_page'    => $paginator->hasMorePages() ? $paginator->currentPage() + 1 : null,
                'current_page' => $paginator->currentPage(),
            ],
            'products'  => $products,
            'filters'   => ['search' => $search],
        ]);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'name'         => 'required|string|max:255',
            'contact_name' => 'nullable|string|max:255',
            'phone'        => 'nullable|string|max:50',
            'address'      => 'nullable|string|max:500',
        ]);

        Supplier::create($data);

        return back()->with('success', 'تم إضافة المورد بنجاح.');
    }

    public function update(Request $request, Supplier $supplier)
    {
        $data = $request->validate([
            'name'         => 'required|string|max:255',
            'contact_name' => 'nullable|string|max:255',
            'phone'        => 'nullable|string|max:50',
            'address'      => 'nullable|string|max:500',
        ]);

        $supplier->update($data);

        return back()->with('success', 'تم تحديث بيانات المورد.');
    }

    public function destroy(Supplier $supplier)
    {
        if ($supplier->receivedOrders()->exists()) {
            return back()->with('error', 'لا يمكن حذف هذا المورد لأنه يملك طلبات استلام مسجلة!');
        }

        $supplier->delete();
        return back()->with('success', 'تم حذف المورد.');
    }

    // ── Received Orders ──────────────────────────────────────────────────────

    public function supplierOrdersPage(Request $request, Supplier $supplier)
    {
        $paginator = $supplier->receivedOrders()
            ->with('items.product')
            ->latest()
            ->simplePaginate(15);

        $orders = collect($paginator->items())->map(fn($o) => [
            'id'          => $o->id,
            'total_price' => floatval($o->total_price),
            'notes'       => $o->notes,
            'created_at'  => $o->created_at->translatedFormat('d M Y'),
            'items'       => $o->items->map(fn($item) => [
                'id'           => $item->id,
                'product_id'   => $item->product_id,
                'product_name' => $item->product->name ?? '—',
                'quantity'     => $item->quantity,
                'price'        => floatval($item->price),
                'total_price'  => floatval($item->total_price),
            ]),
        ]);

        $stats = $this->buildSupplierStats($supplier->id);

        return \Inertia\Inertia::render('suppliers/SupplierOrders', [
            'supplier' => [
                'id'           => $supplier->id,
                'name'         => $supplier->name,
                'contact_name' => $supplier->contact_name ?? '—',
                'phone'        => $supplier->phone ?? '—',
                'address'      => $supplier->address ?? '—',
            ],
            'orders' => [
                'data'         => $orders,
                'next_page'    => $paginator->hasMorePages() ? $paginator->currentPage() + 1 : null,
                'current_page' => $paginator->currentPage(),
            ],
            'stats' => $stats,
        ]);
    }

    /** AJAX: Return stats for a custom date range for a specific supplier. */
    public function supplierStatsRange(Request $request, Supplier $supplier)
    {
        $request->validate([
            'from' => 'required|date',
            'to'   => 'required|date|after_or_equal:from',
        ]);
        return response()->json($this->buildSupplierStats($supplier->id, $request->from, $request->to));
    }

    /** Build today / month / total / (optional) range stats for one supplier. */
    private function buildSupplierStats(int $id, $from = null, $to = null): array
    {
        $fmt = fn($v) => number_format((float)$v, 2) . ' ج.م';

        $spentQ = fn($s, $e) => (float) \App\Models\ReceivedOrder::where('supplier_id', $id)
            ->whereBetween('created_at', [\Carbon\Carbon::parse($s)->startOfDay(), \Carbon\Carbon::parse($e)->endOfDay()])
            ->sum('total_price');

        $ordersQ = fn($s, $e) => \App\Models\ReceivedOrder::where('supplier_id', $id)
            ->whereBetween('created_at', [\Carbon\Carbon::parse($s)->startOfDay(), \Carbon\Carbon::parse($e)->endOfDay()])
            ->count();

        $itemsQ = fn($s, $e) => (int) DB::table('received_order_items')
            ->join('received_orders', 'received_orders.id', '=', 'received_order_items.received_order_id')
            ->where('received_orders.supplier_id', $id)
            ->whereBetween('received_orders.created_at', [\Carbon\Carbon::parse($s)->startOfDay(), \Carbon\Carbon::parse($e)->endOfDay()])
            ->sum('received_order_items.quantity');

        $totalOrders   = \App\Models\ReceivedOrder::where('supplier_id', $id)->count();
        $totalSpent    = \App\Models\ReceivedOrder::where('supplier_id', $id)->sum('total_price');
        $totalItems    = (int) DB::table('received_order_items')
            ->join('received_orders', 'received_orders.id', '=', 'received_order_items.received_order_id')
            ->where('received_orders.supplier_id', $id)
            ->sum('received_order_items.quantity');
        $avgOrderValue = $totalOrders > 0 ? $totalSpent / $totalOrders : 0;

        $result = [
            'total' => [
                'orders_count'    => $totalOrders,
                'total_spent'     => $fmt($totalSpent),
                'total_items'     => $totalItems,
                'avg_order_value' => $fmt($avgOrderValue),
            ],
            'today' => [
                'spent'  => $fmt($spentQ(today(), today())),
                'orders' => $ordersQ(today(), today()),
                'items'  => $itemsQ(today(), today()),
            ],
            'month' => [
                'spent'  => $fmt($spentQ(now()->startOfMonth(), now()->endOfMonth())),
                'orders' => $ordersQ(now()->startOfMonth(), now()->endOfMonth()),
                'items'  => $itemsQ(now()->startOfMonth(), now()->endOfMonth()),
            ],
        ];

        if ($from && $to) {
            $result['range'] = [
                'spent'  => $fmt($spentQ($from, $to)),
                'orders' => $ordersQ($from, $to),
                'items'  => $itemsQ($from, $to),
                'from'   => $from,
                'to'     => $to,
            ];
        }

        return $result;
    }

    public function receivedOrders(Supplier $supplier)
    {
        $orders = $supplier->receivedOrders()
            ->with('items.product')
            ->latest()
            ->get()
            ->map(fn($o) => [
                'id'          => $o->id,
                'total_price' => floatval($o->total_price),
                'notes'       => $o->notes,
                'created_at'  => $o->created_at->translatedFormat('d M Y'),
                'items'       => $o->items->map(fn($item) => [
                    'id'           => $item->id,
                    'product_id'   => $item->product_id,
                    'product_name' => $item->product->name ?? '—',
                    'quantity'     => $item->quantity,
                    'price'        => floatval($item->price),
                    'total_price'  => floatval($item->total_price),
                ]),
            ]);

        return response()->json(['orders' => $orders]);
    }

    public function storeReceivedOrder(Request $request, Supplier $supplier)
    {
        $data = $request->validate([
            'notes'              => 'nullable|string',
            'items'              => 'required|array|min:1',
            'items.*.product_id' => 'required|exists:products,id',
            'items.*.quantity'   => 'required|integer|min:1',
            'items.*.price'      => 'required|numeric|min:0',
        ]);

        DB::beginTransaction();
        try {
            $totalPrice = 0;
            foreach ($data['items'] as $item) {
                $totalPrice += $item['quantity'] * $item['price'];
            }

            $order = ReceivedOrder::create([
                'supplier_id' => $supplier->id,
                'total_price' => $totalPrice,
                'notes'       => $data['notes'] ?? null,
            ]);

            foreach ($data['items'] as $item) {
                ReceivedOrderItem::create([
                    'received_order_id' => $order->id,
                    'product_id'        => $item['product_id'],
                    'quantity'          => $item['quantity'],
                    'price'             => $item['price'],
                    'total_price'       => $item['quantity'] * $item['price'],
                ]);

                $product = Product::find($item['product_id']);
                $product->increment('stock', $item['quantity']);
                $product->update(['cost_price' => $item['price']]);
                if ($product->price < $item['price']) {
                    $product->update(['price' => $item['price']]);
                }
            }

            DB::commit();
            return back()->with('success', 'تم تسجيل الطلب الوارد وتحديث المخزون بنجاح.');
        } catch (\Exception $e) {
            DB::rollBack();
            return back()->withErrors(['error' => 'حدث خطأ أثناء تسجيل الطلب: ' . $e->getMessage()]);
        }
    }
}
