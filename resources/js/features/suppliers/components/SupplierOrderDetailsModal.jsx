import { useEffect } from 'react'
import { X, Printer, Edit, Truck, FileText } from 'lucide-react'
import { usePage, router } from '@inertiajs/react'
import { printA5 } from '../../../shared/utils/printA5'

export default function SupplierOrderDetailsModal({ order, onClose }) {
    const { appSettings } = usePage().props

    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.key === 'Escape') onClose?.()
        }
        window.addEventListener('keydown', handleKeyDown)
        return () => window.removeEventListener('keydown', handleKeyDown)
    }, [onClose])

    if (!order) return null

    const products = order.products || []
    const totalAmount = Number(order.total_price || 0)
    const totalUnits = products.reduce((sum, p) => sum + (Number(p.quantity) || 0), 0)
    const isCredit = order.payment_type === 'credit' || order.payment_label === 'آجل'
    const supplierBalance = Number(order.supplier_balance || 0)

    const handlePrint = () => {
        const html = buildSupplierOrderPrintHTML(order, appSettings || {})
        printA5(html)
    }

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-sm animate-fade-in"
            onClick={(e) => e.target === e.currentTarget && onClose()}
            dir="rtl"
        >
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-xl max-h-[90vh] flex flex-col border border-[#EAE8E2]">
                {/* Header */}
                <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#EAE8E2] bg-[#FAF9F6] rounded-t-2xl flex-shrink-0">
                    <div>
                        <h3 className="text-base font-bold text-[#1A2D23]">تفاصيل طلب التوريد</h3>
                        <p className="text-xs font-bold text-[#2E5A44]">{order.id}</p>
                    </div>
                    <div className="flex items-center gap-1.5">
                        <button
                            type="button"
                            onClick={handlePrint}
                            title="طباعة الفاتورة"
                            className="p-1.5 rounded-lg hover:bg-[#EEF4F1] transition-colors"
                        >
                            <Printer className="w-4 h-4 text-[#2E5A44]" />
                        </button>
                        <button
                            type="button"
                            onClick={onClose}
                            className="p-1.5 rounded-lg hover:bg-[#EAE8E2]/60 transition-colors"
                        >
                            <X className="w-4 h-4 text-[#7C7870]" />
                        </button>
                    </div>
                </div>

                {/* Printable-style Body */}
                <div className="flex-1 overflow-y-auto p-6 sm:p-7 text-[#111] space-y-4">
                    {/* Store & Supplier Info */}
                    <div className="flex justify-between items-start pb-4 border-b-2 border-[#1A2D23] text-right gap-4">
                        <div className="space-y-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                                <h2 className="text-base font-bold text-[#1A2D23]">
                                    {appSettings?.receipt_name || 'فاتورة توريد'}
                                </h2>
                                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-[#EFF6FF] text-[#1D4ED8]">
                                    فاتورة توريد مورد
                                </span>
                            </div>

                            <div className="text-xs space-y-1 mt-2 text-[#333]">
                                <div><strong>رقم التوريدة:</strong> {order.id}</div>
                                <div><strong>تاريخ التوريدة:</strong> {order.date}</div>
                                <div className="flex items-center gap-1.5 flex-wrap text-sm font-bold text-[#111] pt-0.5">
                                    <strong>المورد:</strong>
                                    <span className="text-base font-extrabold text-[#1A2D23]">{order.supplier}</span>
                                    {supplierBalance !== 0 && (
                                        <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                                            supplierBalance > 0
                                                ? 'bg-[#FDEEEC] text-[#C0392B]'
                                                : 'bg-[#EAF6EE] text-[#2E5A44]'
                                        }`}>
                                            (رصيد الحساب: {supplierBalance > 0
                                                ? `${supplierBalance.toFixed(2)} ج.م للمورد`
                                                : `${Math.abs(supplierBalance).toFixed(2)} ج.م لنا`})
                                        </span>
                                    )}
                                </div>
                                {order.contact_name && order.contact_name !== '—' && (
                                    <div><strong>المسؤول:</strong> {order.contact_name}</div>
                                )}
                                {order.supplier_phone && order.supplier_phone !== '—' && (
                                    <div><strong>هاتف المورد:</strong> {order.supplier_phone}</div>
                                )}
                                {order.supplier_address && order.supplier_address !== '—' && (
                                    <div><strong>العنوان:</strong> {order.supplier_address}</div>
                                )}
                            </div>
                        </div>

                        <div className="flex flex-col items-end text-right flex-shrink-0">
                            {appSettings?.receipt_logo_url ? (
                                <img
                                    src={appSettings.receipt_logo_url}
                                    alt="logo"
                                    className="max-h-14 max-w-[110px] object-contain mb-2"
                                />
                            ) : (
                                <div
                                    className="w-12 h-12 rounded-full flex items-center justify-center text-white font-black text-lg mb-2 shadow"
                                    style={{ background: 'linear-gradient(135deg, #559476, #2E5A44)' }}
                                >
                                    {(appSettings?.receipt_name || 'م').charAt(0).toUpperCase()}
                                </div>
                            )}
                            {(appSettings?.phone1 || appSettings?.phone2) && (
                                <div className="text-xs text-[#333] font-bold text-right leading-relaxed whitespace-pre-line">
                                    📞 {[appSettings.phone1, appSettings.phone2].filter(Boolean).join('\n📞 ')}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Notes box if present */}
                    {order.notes && (
                        <div className="rounded-xl px-3.5 py-2.5 bg-[#FAF9F6] border border-[#EAE8E2] text-xs flex items-start gap-2">
                            <FileText className="w-4 h-4 text-[#7C7870] flex-shrink-0 mt-0.5" />
                            <div>
                                <span className="font-bold text-[#1A2D23]">ملاحظات التوريدة: </span>
                                <span className="text-[#5C5950] font-medium">{order.notes}</span>
                            </div>
                        </div>
                    )}

                    {/* Products Table */}
                    <div className="rounded-xl border border-[#EAE8E2] overflow-hidden">
                        <table className="w-full text-sm border-collapse">
                            <thead>
                                <tr className="bg-[#FAF9F6] border-b border-[#EAE8E2] text-xs text-[#5C5950]">
                                    <th className="py-2.5 px-3 text-right font-bold">الصنف المورّد</th>
                                    <th className="py-2.5 px-2 text-center font-bold">الكمية</th>
                                    <th className="py-2.5 px-2 text-center font-bold">سعر الوحدة</th>
                                    <th className="py-2.5 px-3 text-left font-bold">الإجمالي</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[#F0EEE8]">
                                {products.map((p, idx) => {
                                    const qty = Number(p.quantity || 0)
                                    const price = Number(p.price || 0)
                                    const rowTotal = Number(p.total_price ?? qty * price)
                                    const piecesPerUnit = parseInt(p.number_of_items_in_unit || 1)
                                    return (
                                        <tr key={p.item_id || idx} className="hover:bg-[#FAF9F6]/60">
                                            <td className="py-2 px-3 text-right">
                                                <div className="font-semibold text-[#1A2D23]">
                                                    {idx + 1} - {p.name}
                                                </div>
                                                {p.category_name && (
                                                    <span className="text-[10px] text-[#9A978F]">{p.category_name}</span>
                                                )}
                                            </td>
                                            <td className="py-2 px-2 text-center font-semibold text-[#2E5A44] whitespace-nowrap">
                                                {Number(qty).toLocaleString('en-US')}{p.unit ? ` ${p.unit}` : ''}
                                                {piecesPerUnit > 1 && (
                                                    <div className="text-[10px] text-[#7C7870] font-normal">
                                                        ({piecesPerUnit * qty} قطعة)
                                                    </div>
                                                )}
                                            </td>
                                            <td className="py-2 px-2 text-center text-[#1A2D23] whitespace-nowrap">
                                                {price.toFixed(2)} ج.م
                                            </td>
                                            <td className="py-2 px-3 text-left font-bold text-[#1A2D23] whitespace-nowrap">
                                                {rowTotal.toFixed(2)} ج.م
                                            </td>
                                        </tr>
                                    )
                                })}
                            </tbody>
                        </table>
                    </div>

                    {/* Meta counts & Payment Type */}
                    <div className="space-y-2 pt-1">
                        <div className="flex justify-between items-center text-xs text-[#5C5950] px-1">
                            <span>عدد الأصناف: <strong className="text-[#1A2D23]">{products.length} صنف</strong></span>
                            <span>إجمالي الوحدات المستلمة: <strong className="text-[#1A2D23]">{Number(totalUnits).toLocaleString('en-US')}</strong></span>
                        </div>

                        <div className="py-2 border-t border-dashed border-[#D6D4CE] text-sm flex justify-between items-center">
                            <span className="text-[#5C5950] font-medium">طريقة الدفع</span>
                            <span className={`font-bold text-xs px-3 py-1 rounded-lg border ${
                                isCredit
                                    ? 'bg-[#FDEEEC] text-[#C0392B] border-[#F5C2C0]'
                                    : 'bg-[#EAF6EE] text-[#2E5A44] border-[#B7E1C5]'
                            }`}>
                                {isCredit ? 'آجل (مسجل على حساب المورد)' : 'كاش (مدفوع نقداً)'}
                            </span>
                        </div>

                        {/* Grand Total */}
                        <div className="border-t-2 border-[#1A2D23] pt-3 flex justify-between items-center">
                            <span className="text-lg font-black text-[#1A2D23]">إجمالي التوريدة</span>
                            <span className="text-xl font-black text-[#2E5A44]">
                                {totalAmount.toFixed(2)} ج.م
                            </span>
                        </div>
                    </div>
                </div>

                {/* Footer Actions */}
                <div className="flex gap-2 p-4 border-t border-[#EAE8E2] bg-[#FAF9F6] rounded-b-2xl flex-shrink-0">
                    <button
                        type="button"
                        onClick={() => router.get(`/suppliers/received-orders/${order.raw_id}/edit`)}
                        className="flex-1 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 border border-[#B7E1C5] bg-[#EAF6EE] text-[#2E5A44] hover:opacity-90 transition-opacity"
                    >
                        <Edit className="w-3.5 h-3.5" />
                        تعديل التوريدة
                    </button>
                    {order.supplier_id && (
                        <button
                            type="button"
                            onClick={() => router.visit(`/suppliers/${order.supplier_id}/orders`)}
                            className="flex-1 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 border border-[#BFDBFE] bg-[#EFF6FF] text-[#1D4ED8] hover:opacity-90 transition-opacity"
                        >
                            <Truck className="w-3.5 h-3.5" />
                            ملف المورد
                        </button>
                    )}
                    <button
                        type="button"
                        onClick={handlePrint}
                        className="flex-1 py-2 rounded-xl text-xs font-bold text-white bg-[#2E5A44] flex items-center justify-center gap-1.5 hover:opacity-90 transition-opacity"
                    >
                        <Printer className="w-3.5 h-3.5" />
                        طباعة
                    </button>
                </div>
            </div>
        </div>
    )
}

export function buildSupplierOrderPrintHTML(order, appSettings = {}) {
    const {
        receipt_name        = '',
        receipt_logo_url    = null,
        receipt_logo_base64 = null,
        phone1              = '',
        phone2              = '',
    } = appSettings || {}

    const id = order.id || `#${order.raw_id || ''}`
    const date = order.date || ''
    const supplier = order.supplier || 'مورد'
    const contactName = order.contact_name && order.contact_name !== '—' ? order.contact_name : ''
    const supplierPhone = order.supplier_phone && order.supplier_phone !== '—' ? order.supplier_phone : ''
    const supplierAddress = order.supplier_address && order.supplier_address !== '—' ? order.supplier_address : ''
    const notes = order.notes || ''
    const isCredit = order.payment_type === 'credit' || order.payment_label === 'آجل'
    const paymentLabel = isCredit ? 'آجل' : 'كاش'
    const products = order.products || []
    const totalAmount = Number(order.total_price || 0)

    const baseUrl = window.location.origin
    let printLogoUrl = receipt_logo_base64 || receipt_logo_url
    if (printLogoUrl && !printLogoUrl.startsWith('http') && !printLogoUrl.startsWith('data:')) {
        printLogoUrl = baseUrl + (printLogoUrl.startsWith('/') ? '' : '/') + printLogoUrl
    }
    const fallbackChar = (receipt_name || 'م').charAt(0).toUpperCase()
    const logoHtml = printLogoUrl
        ? `<img src="${printLogoUrl}" alt="logo" />`
        : `<div style="width:70px;height:70px;border-radius:50%;display:flex;align-items:center;justify-content:center;color:white;font-weight:900;font-size:28px;background-color:#2E5A44;margin-bottom:4px;border:1px solid #111;-webkit-print-color-adjust:exact;print-color-adjust:exact;">${fallbackChar}</div>`

    const rowsHtml = products.map((p, idx) => {
        const qty = Number(p.quantity || 0)
        const price = Number(p.price || 0)
        const rowTotal = Number(p.total_price ?? qty * price)
        const unitLabel = p.unit ? ` ${p.unit}` : ''
        const pieces = parseInt(p.number_of_items_in_unit || 1)
        const piecesHtml = pieces > 1
            ? `<br><small style="color:#666;font-size:10px">(${pieces * qty} قطعة)</small>`
            : ''
        return `
        <tr>
            <td>${idx + 1}</td>
            <td style="text-align:right">${p.name}</td>
            <td>${qty}${unitLabel}${piecesHtml}</td>
            <td>${price.toFixed(2)}</td>
            <td>${rowTotal.toFixed(2)}</td>
        </tr>`
    }).join('')

    return `<!DOCTYPE html><html dir="rtl"><head><meta charset="UTF-8"><title>فاتورة توريد ${id}</title>
    <style>
        @page { size: 148mm 210mm; margin: 12mm; }
        * { margin:0; padding:0; box-sizing:border-box }
        body { font-family: Arial, 'Noto Sans Arabic', sans-serif; font-size:13px; color:#111; padding:10px; }
        .print-header { display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:10px; padding-bottom:8px; border-bottom:2px solid #222; }
        .print-header img { max-height:75px; max-width:140px; object-fit:contain; margin-bottom:4px; }
        .header-right { text-align:right; }
        .header-right h1 { font-size:15px; font-weight:bold; color:#1A2D23; margin-bottom:4px; }
        .meta-info { font-size:11.5px; line-height:1.5; }
        .header-left { text-align:left; display:flex; flex-direction:column; align-items:flex-end; }
        .phones { font-size:11px; color:#333; font-weight:bold; line-height:1.4; text-align:left; }
        .notes-box { margin-bottom:8px; padding:6px 8px; border:1px dashed #666; border-radius:6px; font-size:11.5px; }
        table { width:100%; border-collapse:collapse; margin-top:6px; margin-bottom:10px; border:1px solid #111; }
        th { background:#f5f5f5; padding:5px 4px; text-align:center; font-size:11px; border:1px solid #111; font-weight:bold; }
        th:nth-child(2) { text-align:right; }
        td { padding:5px 4px; border:1px solid #111; text-align:center; font-size:12.5px; font-weight:bold; }
        td:nth-child(2) { text-align:right; font-size:13.5px; }
        .totals { border-top:1.5px solid #111; padding-top:6px; }
        .totals .net { font-weight:800; font-size:18px; display:flex; justify-content:space-between; margin-top:4px; }
    </style>
    </head><body>
    <div style="text-align:center;font-size:16px;font-weight:900;margin-bottom:4px;">فاتورة توريد مورد</div>
    <div class="print-header">
        <div class="header-right">
            <h1>${receipt_name || 'أبو الدهب'}</h1>
            <div class="meta-info">
                <div><strong>رقم التوريدة:</strong> ${id}</div>
                <div><strong>التاريخ:</strong> ${date}</div>
                <div style="font-size:14px;font-weight:bold;margin:2px 0;">
                    <strong>المورد:</strong> <span style="font-size:15px;">${supplier}</span>
                </div>
                ${contactName ? `<div><strong>المسؤول:</strong> ${contactName}</div>` : ''}
                ${supplierPhone ? `<div><strong>هاتف المورد:</strong> ${supplierPhone}</div>` : ''}
                ${supplierAddress ? `<div><strong>العنوان:</strong> ${supplierAddress}</div>` : ''}
                <div><strong>طريقة الدفع:</strong> <span style="font-weight:bold;color:${isCredit ? '#C0392B' : '#2E5A44'}">${paymentLabel}</span></div>
            </div>
        </div>
        <div class="header-left">
            ${logoHtml}
            ${phone1 || phone2 ? `<div class="phones">📞 ${[phone1, phone2].filter(Boolean).join('<br>')}</div>` : ''}
        </div>
    </div>
    ${notes ? `<div class="notes-box"><strong>ملاحظات:</strong> ${notes}</div>` : ''}
    <table>
        <thead>
            <tr>
                <th>#</th>
                <th style="text-align:right">الصنف</th>
                <th>الكمية</th>
                <th>سعر الوحدة</th>
                <th>الإجمالي</th>
            </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
    </table>
    <div class="totals">
        <div class="net"><span>إجمالي التوريدة</span><span>${totalAmount.toFixed(2)} ج.م</span></div>
    </div>
    </body></html>`
}
