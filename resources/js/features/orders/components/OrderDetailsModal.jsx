import { X, Printer, Package, RotateCcw, Tag } from 'lucide-react'
import { usePage } from '@inertiajs/react'

export default function OrderDetailsModal({ order, onClose, onDiscount, onReturn }) {
    const { appSettings } = usePage().props
    const handlePrint = () => {
        const printContent = buildPrintHTML(order, appSettings)
        const w = window.open('', '_blank', 'width=800,height=700')
        w.document.write(printContent)
        w.document.close()
        w.focus()
        setTimeout(() => { w.print(); w.close() }, 400)
    }

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ backgroundColor: 'rgba(0,0,0,0.45)' }} onClick={e => e.target === e.currentTarget && onClose()}>
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] flex flex-col" dir="rtl">
                {/* Header */}
                <div className="flex items-center justify-between p-5 border-b border-[#EAE8E2] flex-shrink-0">
                    <div>
                        <h3 className="text-base font-bold" style={{ color: '#1A2D23' }}>تفاصيل الطلب</h3>
                        <p className="text-xs font-semibold" style={{ color: '#2E5A44' }}>{order.id}</p>
                    </div>
                    <div className="flex items-center gap-2">
                        <button onClick={handlePrint} title="طباعة" className="p-1.5 rounded-lg hover:bg-[#EEF4F1] transition-colors">
                            <Printer className="w-4 h-4" style={{ color: '#2E5A44' }} />
                        </button>
                        <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-[#F4F3EF] transition-colors">
                            <X className="w-4 h-4 text-[#9A978F]" />
                        </button>
                    </div>
                </div>

                <div className="flex-1 overflow-y-auto p-5 space-y-5">
                    {/* Customer & Date */}
                    <div className="rounded-xl p-4 space-y-2" style={{ backgroundColor: '#FAF9F6' }}>
                        <div className="flex justify-between text-sm">
                            <span style={{ color: '#9A978F' }}>العميل</span>
                            <span className="font-bold" style={{ color: '#1A2D23' }}>{order.customer}</span>
                        </div>
                        <div className="flex justify-between text-sm">
                            <span style={{ color: '#9A978F' }}>التاريخ</span>
                            <span className="font-semibold" style={{ color: '#5C5950' }}>{order.date}</span>
                        </div>
                        {order.customer_phone && (
                            <div className="flex justify-between text-sm">
                                <span style={{ color: '#9A978F' }}>هاتف العميل</span>
                                <span className="font-semibold" style={{ color: '#5C5950' }}>{order.customer_phone}</span>
                            </div>
                        )}
                        {order.return_status && (
                            <div className="flex justify-between text-sm">
                                <span style={{ color: '#9A978F' }}>المرتجع</span>
                                <span className="font-bold text-amber-600">{order.return_status === 'full' ? 'إرجاع كامل' : 'إرجاع جزئي'}</span>
                            </div>
                        )}
                        {order.payment_type && (
                            <div className="flex justify-between text-sm">
                                <span style={{ color: '#9A978F' }}>نوع الدفع</span>
                                <span className={`font-bold px-2 py-0.5 rounded-lg text-xs ${
                                    order.payment_type === 'آجل'
                                        ? (order.paid_amount > 0 ? 'bg-[#FFF8E1] text-[#F39C12] border border-[#FCD34D]' : 'bg-[#FDEEEC] text-[#C0392B] border border-[#F5C2C0]')
                                        : 'bg-[#EAF6EE] text-[#2E5A44] border border-[#B7E1C5]'
                                }`}>
                                    {order.payment_type === 'آجل' && order.paid_amount > 0 ? `آجل (مدفوع جزئي: ${order.paid_amount} ج.م)` : order.payment_type}
                                </span>
                            </div>
                        )}
                    </div>

                    {/* Products */}
                    <div>
                        <p className="text-xs font-bold mb-2" style={{ color: '#5C5950' }}>المنتجات</p>
                        <div className="space-y-2">
                            {(order.products || []).map((p, i) => (
                                <div key={i} className="flex items-center justify-between p-3 rounded-xl border" style={{ borderColor: '#EAE8E2' }}>
                                    <div className="flex items-center gap-2">
                                        <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ backgroundColor: '#EEF4F1' }}>
                                            <Package className="w-3.5 h-3.5" style={{ color: '#2E5A44' }} />
                                        </div>
                                        <div>
                                            <p className="text-sm font-bold" style={{ color: '#1A2D23' }}>{i + 1} - {p.name}</p>
                                            <p className="text-xs" style={{ color: '#9A978F' }}>
                                                {p.quantity} {p.unit || ''} × {p.price.toFixed(2)} ج.م
                                                {p.returned_qty > 0 && <span className="text-amber-600 mr-1">· مُرجع: {p.returned_qty}</span>}
                                            </p>
                                        </div>
                                    </div>
                                    <span className="text-sm font-bold" style={{ color: '#1A2D23' }}>{p.total_price.toFixed(2)} ج.م</span>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Returns history */}
                    {(order.returns || []).length > 0 && (
                        <div>
                            <p className="text-xs font-bold mb-2 flex items-center gap-1" style={{ color: '#5C5950' }}>
                                <RotateCcw className="w-3 h-3" /> سجل المرتجعات
                            </p>
                            <div className="space-y-2">
                                {order.returns.map((r, i) => (
                                    <div key={i} className="p-3 rounded-xl text-xs space-y-1" style={{ backgroundColor: '#FEF3C7', border: '1px solid #FCD34D' }}>
                                        <div className="flex justify-between">
                                            <span className="font-bold text-amber-800">{r.product_name}</span>
                                            <span className="font-bold text-amber-800">{r.refund_amount.toFixed(2)} ج.م</span>
                                        </div>
                                        <p className="text-amber-700">الكمية: {r.quantity} · {r.date}</p>
                                        {r.reason && <p className="text-amber-700">السبب: {r.reason}</p>}
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Totals */}
                    <div className="rounded-xl p-4 space-y-2" style={{ backgroundColor: '#FAF9F6' }}>
                        <div className="flex justify-between text-sm">
                            <span style={{ color: '#7C7870' }}>إجمالي الطلب</span>
                            <span className="font-bold" style={{ color: '#1A2D23' }}>{order.total}</span>
                        </div>
                        {order.discount > 0 && (
                            <div className="flex justify-between text-sm">
                                <span style={{ color: '#7C7870' }}>الخصم</span>
                                <span className="font-bold text-orange-600">- {order.discount.toFixed(2)} ج.م</span>
                            </div>
                        )}
                        <div className="border-t border-[#EAE8E2] pt-2 flex justify-between">
                            <span className="text-sm font-bold" style={{ color: '#1A2D23' }}>الصافي</span>
                            <span className="text-base font-bold" style={{ color: '#2E5A44' }}>{order.net_total}</span>
                        </div>
                        {order.payment_type === 'آجل' && (
                            <>
                                <div className="border-t border-dashed border-[#EAE8E2] pt-2 flex justify-between text-sm">
                                    <span style={{ color: '#7C7870' }}>المدفوع مقدماً</span>
                                    <span className="font-bold text-[#2E5A44]">{parseFloat(order.paid_amount || 0).toFixed(2)} ج.م</span>
                                </div>
                                <div className="flex justify-between text-sm">
                                    <span style={{ color: '#7C7870' }}>المتبقي (دين على العميل)</span>
                                    <span className="font-bold text-[#C0392B]">{(safeParseNumber(order.net_total || order.total) - parseFloat(order.paid_amount || 0)).toFixed(2)} ج.م</span>
                                </div>
                            </>
                        )}
                        {order.profit !== undefined && (
                            <div className="border-t border-dashed border-[#EAE8E2] pt-2 mt-2 flex justify-between">
                                <span style={{ color: '#2E5A44', fontWeight: 'bold' }}>أرباح الطلب (الفوائد)</span>
                                <span className="font-bold font-serif" style={{ color: '#2E5A44' }}>{parseFloat(order.profit || 0).toFixed(2)} ج.م</span>
                            </div>
                        )}
                    </div>
                </div>

                {/* Footer actions */}
                <div className="flex gap-2 p-4 border-t border-[#EAE8E2] flex-shrink-0">
                    <button onClick={() => { onClose(); onDiscount(order) }}
                        className="flex-1 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 border border-[#EAE8E2] hover:bg-[#F4F3EF] transition-colors"
                        style={{ color: '#5C5950' }}>
                        <Tag className="w-3.5 h-3.5" /> خصم
                    </button>
                    <button onClick={() => { onClose(); onReturn(order) }}
                        className="flex-1 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 border hover:opacity-90 transition-colors"
                        style={{ backgroundColor: '#FEF3C7', borderColor: '#FCD34D', color: '#92400E' }}>
                        <RotateCcw className="w-3.5 h-3.5" /> مرتجع
                    </button>
                    <button onClick={handlePrint}
                        className="flex-1 py-2 rounded-xl text-xs font-bold text-white flex items-center justify-center gap-1.5 transition-all hover:opacity-90"
                        style={{ backgroundColor: '#2E5A44' }}>
                        <Printer className="w-3.5 h-3.5" /> طباعة
                    </button>
                </div>
            </div>
        </div>
    )
}

// Helper: safely parse a number from a possibly formatted string like "3,025.00 ج.م"
function safeParseNumber(val) {
    if (typeof val === 'number') return val;
    if (!val) return 0;
    // Remove any non-numeric chars except dot and minus
    const cleaned = String(val).replace(/[^0-9.\-]/g, '');
    return parseFloat(cleaned) || 0;
}

export function buildPrintHTML(order, appSettings = {}) {
    const {
        receipt_name     = '',
        receipt_logo_url = null,
        receipt_size     = 'A4',
        phone1           = '',
        phone2           = '',
    } = appSettings || {};

    const id = order.id || order.order_number || '';
    const date = order.date || '';
    const customer = order.customer || order.customer_name || 'عميل نقدي';
    const address = order.customer_address || '';
    const customerPhone = order.customer_phone || order.customer_phone_number || '';
    const products = order.products || order.items || [];
    const total = safeParseNumber(order.total || order.total_price || 0);
    const discount = safeParseNumber(order.discount || 0);
    const net_total = safeParseNumber(order.net_total || order.total_price || 0);
    const paymentType = order.payment_type || '';
    const paidAmount = safeParseNumber(order.paid_amount || 0);

    const logoHtml = receipt_logo_url
        ? `<img src="${receipt_logo_url}" alt="logo" />`
        : '';

    const rows = products.map((p, idx) => {
        const qty = parseFloat(p.quantity || 0);
        const price = parseFloat(p.price || 0);
        const totalPrice = parseFloat(p.total_price || (qty * price));
        const unitLabel = p.unit ? ` ${p.unit}` : '';
        const pieces = parseInt(p.number_of_items_in_unit || 0);
        const piecesLabel = pieces > 1 ? `<br><small style="color:#777;font-size:11px">(${pieces * qty} قطعة)</small>` : '';
        return `
        <tr>
            <td style="text-align:right">${idx + 1} - ${p.name}</td>
            <td>${qty}${unitLabel}${piecesLabel}</td>
            <td>${price.toFixed(2)}</td>
            <td>${totalPrice.toFixed(2)}</td>
        </tr>`;
    }).join('');

    const totalUnits = products.reduce((sum, p) => sum + parseFloat(p.quantity || 0), 0);
    const pageSize = receipt_size === 'A5' ? 'A5' : 'A4';

    return `<!DOCTYPE html><html dir="rtl"><head><meta charset="UTF-8"><title>فاتورة طباعة</title>
    <style>
        @page { size: ${pageSize}; margin: 12mm; }
        * { margin:0; padding:0; box-sizing:border-box }
        body { font-family: Arial, 'Noto Sans Arabic', sans-serif; font-size:13px; color:#111; padding: 10px; }
        .print-header {
            display: flex;
            justify-content: space-between;
            align-items: flex-start;
            margin-bottom: 20px;
            padding-bottom: 15px;
            border-bottom: 2px solid #222;
        }
        .header-right {
            text-align: right;
        }
        .header-right h1 {
            font-size: 20px;
            font-weight: bold;
            color: #1A2D23;
            margin-bottom: 6px;
        }
        .header-right .sub-type {
            font-size: 12px;
            color: #555;
            margin-bottom: 12px;
        }
        .meta-info {
            font-size: 13px;
            line-height: 1.6;
        }
        .header-left {
            text-align: left;
            display: flex;
            flex-direction: column;
            align-items: flex-end;
        }
        .header-left img {
            max-height: 75px;
            max-width: 150px;
            object-fit: contain;
            margin-bottom: 8px;
        }
        .header-left .phones {
            font-size: 12px;
            color: #333;
            font-weight: bold;
            line-height: 1.4;
            text-align: left;
        }
        table { width:100%; border-collapse:collapse; margin-top: 10px; margin-bottom:15px }
        th { background:#f5f5f5; padding:8px 5px; text-align:center; font-size:12px; border-bottom:2px solid #ccc; font-weight:bold; }
        th:first-child { text-align:right }
        td { padding:8px 5px; border-bottom:1px solid #eee; text-align:center; font-size:13px; }
        td:first-child { text-align:right }
        .unit-count { font-size:13px; color:#333; padding:8px 0; border-top:1px dashed #ccc; text-align:right; margin-bottom:8px; }
        .totals { border-top:1.5px solid #111; padding-top:8px }
        .totals div { display:flex; justify-content:space-between; margin-bottom:5px; font-size:13px }
        .totals .net { font-weight:bold; font-size:16px; margin-top:6px; border-top:1px solid #ccc; padding-top:6px }
        .footer { text-align:center; margin-top:30px; padding-top:10px; border-top:1px dashed #ccc; font-size:12px; color:#777 }
    </style>
    </head><body>
    <div class="print-header">
        <div class="header-right">
            <h1>${receipt_name || 'فاتورة طلب'}</h1>
            <p class="sub-type">فاتورة بيع</p>
            <div class="meta-info">
                <div><strong>التاريخ:</strong> ${date}</div>
                <div><strong>العميل:</strong> ${customer}</div>
                ${address && address !== '—' ? `<div><strong>العنوان:</strong> ${address}</div>` : ''}
                ${customerPhone ? `<div><strong>هاتف العميل:</strong> ${customerPhone}</div>` : ''}
                ${paymentType ? `<div><strong>نوع الدفع:</strong> <span style="font-weight:bold;color:${paymentType === 'آجل' ? '#C0392B' : '#2E5A44'}">${paymentType}</span></div>` : ''}
            </div>
        </div>
        <div class="header-left">
            ${logoHtml}
            ${phone1 || phone2 ? `<div class="phones">📞 ${[phone1, phone2].filter(Boolean).join('<br>')}</div>` : ''}
        </div>
    </div>
    <table>
        <thead>
            <tr>
                <th style="text-align:right">المنتج</th>
                <th>الكمية</th>
                <th>السعر</th>
                <th>الإجمالي</th>
            </tr>
        </thead>
        <tbody>${rows}</tbody>
    </table>
    <div class="unit-count">إجمالي الوحدات: <strong>${totalUnits}</strong></div>
    <div class="totals">
        <div><span>الإجمالي</span><span>${total.toFixed(2)} ج.م</span></div>
        ${discount > 0 ? `<div><span>الخصم</span><span>- ${discount.toFixed(2)} ج.م</span></div>` : ''}
        <div class="net"><span>الصافي</span><span>${net_total.toFixed(2)} ج.م</span></div>
        ${paymentType ? `<div style="margin-top:8px;padding-top:6px;border-top:1px dashed #ccc;font-size:13px"><span>نوع الدفع</span><span style="font-weight:bold;color:${paymentType === 'آجل' ? '#C0392B' : '#2E5A44'}">${paymentType}</span></div>` : ''}
        ${paymentType === 'آجل' ? `
            <div style="margin-top:4px;font-size:13px"><span>المدفوع</span><span style="font-weight:bold;color:#2E5A44">${paidAmount.toFixed(2)} ج.م</span></div>
            <div style="margin-top:6px;padding-top:6px;border-top:1px dashed #ccc;font-size:15px;font-weight:bold"><span style="color:#C0392B">المتبقي</span><span style="color:#C0392B">${(net_total - paidAmount).toFixed(2)} ج.م</span></div>
        ` : ''}
    </div>
    <div class="footer">شكراً لتعاملكم معنا</div>
    </body></html>`;
}
