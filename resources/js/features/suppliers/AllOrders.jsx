import { useState, useEffect, useRef } from 'react'
import { router, usePage } from '@inertiajs/react'
import AppLayout from '../../shared/layouts/AppLayout'
import { SearchInput } from '../../shared/components'
import ConfirmDialog from '../../shared/components/ConfirmDialog'
import SupplierOrderDetailsModal, { buildSupplierOrderPrintHTML } from './components/SupplierOrderDetailsModal'
import { printA5 } from '../../shared/utils/printA5'
import { X, Trash2, Eye, Printer, Edit, Plus, FileText } from 'lucide-react'

function SupplierOrderRow({ order, onDetails, onEdit, onPrint, onDelete }) {
    const isCredit = order.payment_type === 'credit' || order.payment_label === 'آجل'
    const paymentBadge = isCredit
        ? { label: 'آجل', bg: '#FDEEEC', color: '#C0392B', border: '#F5C2C0' }
        : { label: 'كاش', bg: '#EAF6EE', color: '#2E5A44', border: '#B7E1C5' }

    const productsPreview = (order.products || [])
        .slice(0, 2)
        .map(p => p.name)
        .join('، ')
    const extraProductsCount = Math.max(0, (order.products?.length || 0) - 2)

    return (
        <>
            {/* Desktop Row */}
            <tr
                onClick={onDetails}
                className="hidden sm:table-row transition-colors group text-right cursor-pointer"
                style={{ borderBottom: '1px solid #F2F0EB' }}
                onMouseEnter={e => { e.currentTarget.style.backgroundColor = '#FAF9F6' }}
                onMouseLeave={e => { e.currentTarget.style.backgroundColor = 'transparent' }}
                dir="rtl"
            >
                <td className="px-5 py-3.5 text-right whitespace-nowrap">
                    <span className="text-sm font-bold" style={{ color: '#2E5A44' }}>{order.id}</span>
                </td>

                <td className="px-5 py-3.5 text-right">
                    <div className="flex items-center gap-3 justify-start">
                        <div
                            className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0"
                            style={{ background: 'linear-gradient(135deg, #DBEAFE, #BFDBFE)', color: '#1E3A8A' }}
                        >
                            {(order.supplier || 'م').charAt(0)}
                        </div>
                        <div className="min-w-0">
                            <p className="text-sm font-semibold truncate" style={{ color: '#1A2D23' }}>
                                {order.supplier}
                            </p>
                            {order.notes ? (
                                <p className="text-[11px] text-[#9A978F] truncate max-w-[200px] flex items-center gap-1" title={order.notes}>
                                    <FileText className="w-3 h-3 flex-shrink-0" />
                                    {order.notes}
                                </p>
                            ) : order.supplier_phone && order.supplier_phone !== '—' ? (
                                <p className="text-[11px] text-[#9A978F]">{order.supplier_phone}</p>
                            ) : null}
                        </div>
                    </div>
                </td>

                <td className="px-5 py-3.5 text-right">
                    <div className="text-sm font-semibold text-[#3C3A33]">
                        {order.items_count} {order.items_count === 1 ? 'صنف' : 'أصناف'}
                        <span className="text-xs font-normal text-[#7C7870] mr-1.5">
                            ({Number(order.total_quantity || 0).toLocaleString('en-US')} وحدة)
                        </span>
                    </div>
                    {productsPreview && (
                        <p className="text-[11px] text-[#9A978F] truncate max-w-[240px] mt-0.5">
                            {productsPreview}{extraProductsCount > 0 ? ` +${extraProductsCount}` : ''}
                        </p>
                    )}
                </td>

                <td className="px-5 py-3.5 text-right whitespace-nowrap">
                    <span className="text-sm font-bold" style={{ color: '#1A2D23' }}>
                        {order.total_formatted}
                    </span>
                </td>

                <td className="px-5 py-3.5 text-xs font-medium text-right whitespace-nowrap" style={{ color: '#7C7870' }}>
                    {order.date}
                </td>

                <td className="px-5 py-3.5 text-right whitespace-nowrap">
                    <span
                        className="text-[10px] font-bold px-2.5 py-1 rounded-lg border"
                        style={{
                            backgroundColor: paymentBadge.bg,
                            color: paymentBadge.color,
                            borderColor: paymentBadge.border,
                        }}
                    >
                        {paymentBadge.label}
                    </span>
                </td>

                <td className="px-5 py-3.5 text-left whitespace-nowrap" onClick={e => e.stopPropagation()}>
                    <div className="flex items-center gap-1 justify-end opacity-75 group-hover:opacity-100 transition-opacity">
                        <button
                            type="button"
                            onClick={onDetails}
                            title="تفاصيل التوريدة"
                            className="p-1.5 rounded-lg transition-colors hover:bg-[#EEF4F1]"
                        >
                            <Eye className="w-4 h-4" style={{ color: '#2E5A44' }} />
                        </button>
                        <button
                            type="button"
                            onClick={onEdit}
                            title="تعديل التوريدة"
                            className="p-1.5 rounded-lg transition-colors hover:bg-[#EAF6EE]"
                        >
                            <Edit className="w-4 h-4 text-[#2E5A44]" />
                        </button>
                        <button
                            type="button"
                            onClick={onPrint}
                            title="طباعة فاتورة التوريدة"
                            className="p-1.5 rounded-lg transition-colors hover:bg-[#EEF4F1]"
                        >
                            <Printer className="w-4 h-4" style={{ color: '#7C7870' }} />
                        </button>
                        {onDelete && (
                            <button
                                type="button"
                                onClick={onDelete}
                                title="حذف التوريدة"
                                className="p-1.5 rounded-lg transition-colors hover:bg-[#FDEEEC] text-[#B8B5AE] hover:text-[#C0392B]"
                            >
                                <Trash2 className="w-4 h-4" />
                            </button>
                        )}
                    </div>
                </td>
            </tr>

            {/* Mobile Card */}
            <div
                onClick={onDetails}
                className="sm:hidden p-4 text-right cursor-pointer hover:bg-[#FAF9F6]/60 transition-colors"
                style={{ borderBottom: '1px solid #EAE8E2' }}
                dir="rtl"
            >
                <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                        <div
                            className="w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0"
                            style={{ background: 'linear-gradient(135deg, #DBEAFE, #BFDBFE)', color: '#1E3A8A' }}
                        >
                            {(order.supplier || 'م').charAt(0)}
                        </div>
                        <div className="text-right">
                            <p className="text-sm font-semibold" style={{ color: '#1A2D23' }}>{order.supplier}</p>
                            <p className="text-xs" style={{ color: '#9A978F' }}>{order.id} · {order.date}</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-1" onClick={e => e.stopPropagation()}>
                        <button type="button" onClick={onDetails} className="p-1.5 rounded-lg hover:bg-[#EEF4F1] transition-colors">
                            <Eye className="w-4 h-4" style={{ color: '#2E5A44' }} />
                        </button>
                        <button type="button" onClick={onEdit} className="p-1.5 rounded-lg hover:bg-[#EAF6EE] transition-colors">
                            <Edit className="w-4 h-4 text-[#2E5A44]" />
                        </button>
                        <button type="button" onClick={onPrint} className="p-1.5 rounded-lg hover:bg-[#EEF4F1] transition-colors">
                            <Printer className="w-4 h-4 text-[#7C7870]" />
                        </button>
                        {onDelete && (
                            <button type="button" onClick={onDelete} className="p-1.5 rounded-lg hover:bg-[#FDEEEC] transition-colors">
                                <Trash2 className="w-4 h-4 text-[#B8B5AE]" />
                            </button>
                        )}
                    </div>
                </div>

                {productsPreview && (
                    <p className="text-xs text-[#7C7870] mt-2 truncate">
                        {productsPreview}{extraProductsCount > 0 ? ` +${extraProductsCount}` : ''}
                    </p>
                )}

                <div className="flex items-center justify-between mt-3">
                    <span className="text-sm font-bold" style={{ color: '#1A2D23' }}>{order.total_formatted}</span>
                    <div className="flex items-center gap-2">
                        <span
                            className="text-[10px] font-bold px-2 py-0.5 rounded-lg border"
                            style={{
                                backgroundColor: paymentBadge.bg,
                                color: paymentBadge.color,
                                borderColor: paymentBadge.border,
                            }}
                        >
                            {paymentBadge.label}
                        </span>
                        <span className="text-xs" style={{ color: '#9A978F' }}>
                            {order.items_count} أصناف
                        </span>
                    </div>
                </div>
            </div>
        </>
    )
}

export default function SupplierAllOrders({
    orders = { data: [], current_page: 1, next_page: null },
    total_count = 0,
    filters = {},
}) {
    const { flash, appSettings } = usePage().props
    const [alert, setAlert] = useState(null)
    const [detailsOrder, setDetailsOrder] = useState(null)
    const [deleteTarget, setDeleteTarget] = useState(null)
    const [loadingDetails, setLoadingDetails] = useState(false)
    const [search, setSearch] = useState(filters?.search || '')

    // Infinite Scroll state
    const [loadedOrders, setLoadedOrders] = useState(orders.data || [])
    const [nextPage, setNextPage] = useState(orders.next_page)
    const [isLoadingMore, setIsLoadingMore] = useState(false)
    const loadMoreRef = useRef(null)

    useEffect(() => {
        if (flash?.success) {
            setAlert({ type: 'success', message: flash.success })
            const t = setTimeout(() => setAlert(null), 4000)
            return () => clearTimeout(t)
        } else if (flash?.error) {
            setAlert({ type: 'error', message: flash.error })
            const t = setTimeout(() => setAlert(null), 8000)
            return () => clearTimeout(t)
        }
    }, [flash])

    useEffect(() => {
        if (orders.current_page === 1) {
            setLoadedOrders(orders.data || [])
        } else {
            setLoadedOrders(prev => {
                const existingIds = new Set(prev.map(o => o.raw_id))
                const newItems = (orders.data || []).filter(o => !existingIds.has(o.raw_id))
                return [...prev, ...newItems]
            })
        }
        setNextPage(orders.next_page)
        setIsLoadingMore(false)
    }, [orders])

    // Debounced search
    useEffect(() => {
        const timer = setTimeout(() => {
            if (search !== (filters?.search || '')) {
                router.get('/suppliers-orders', search ? { search } : {}, {
                    preserveState: true,
                    replace: true,
                })
            }
        }, 300)
        return () => clearTimeout(timer)
    }, [search])

    const loadMore = () => {
        if (!nextPage || isLoadingMore) return
        setIsLoadingMore(true)
        const queryParams = { page: nextPage }
        if (search) queryParams.search = search
        router.get('/suppliers-orders', queryParams, {
            preserveState: true,
            preserveScroll: true,
            only: ['orders'],
        })
    }

    useEffect(() => {
        if (!nextPage || isLoadingMore) return
        const observer = new IntersectionObserver((entries) => {
            if (entries[0]?.isIntersecting) loadMore()
        }, { threshold: 0.1 })
        const el = loadMoreRef.current
        if (el) observer.observe(el)
        return () => { if (el) observer.unobserve(el) }
    }, [nextPage, isLoadingMore, search])

    const openDetails = async (order) => {
        setLoadingDetails(true)
        try {
            const res = await fetch(`/suppliers-orders/${order.raw_id}`, {
                headers: { Accept: 'application/json' },
            })
            const json = await res.json()
            setDetailsOrder(json.order)
        } catch {
            setAlert({ type: 'error', message: 'تعذر تحميل تفاصيل طلب التوريد' })
        } finally {
            setLoadingDetails(false)
        }
    }

    const printOrder = async (order) => {
        setLoadingDetails(true)
        try {
            const res = await fetch(`/suppliers-orders/${order.raw_id}`, {
                headers: { Accept: 'application/json' },
            })
            const json = await res.json()
            const html = buildSupplierOrderPrintHTML(json.order, appSettings || {})
            await printA5(html)
        } catch {
            setAlert({ type: 'error', message: 'تعذر طباعة فاتورة التوريد' })
        } finally {
            setLoadingDetails(false)
        }
    }

    const confirmDelete = () => {
        if (!deleteTarget) return
        router.delete(`/suppliers-orders/${deleteTarget}`, {
            preserveScroll: true,
            onFinish: () => setDeleteTarget(null),
        })
    }

    const thStyle = { color: '#9A978F', borderBottom: '1px solid #EAE8E2', backgroundColor: '#FAF9F6' }

    return (
        <AppLayout
            title="طلبات الموردين"
            subtitle={`متابعة وإدارة جميع فواتير وتوريدات الموردين (${total_count || loadedOrders.length} توريدة)`}
        >
            {/* Details Modal */}
            {detailsOrder && (
                <SupplierOrderDetailsModal
                    order={detailsOrder}
                    onClose={() => setDetailsOrder(null)}
                />
            )}

            {/* Loading Overlay */}
            {loadingDetails && (
                <div className="fixed inset-0 z-40 flex items-center justify-center" style={{ backgroundColor: 'rgba(0,0,0,0.2)' }}>
                    <div className="w-8 h-8 border-2 border-[#2E5A44] border-t-transparent rounded-full animate-spin" />
                </div>
            )}

            {/* Flash Alert */}
            {alert && (
                <div
                    className="p-4 rounded-xl text-sm font-semibold border transition-all relative flex items-center justify-between gap-4 mb-6"
                    style={{
                        backgroundColor: alert.type === 'success' ? '#EBF5EF' : '#FDEEEC',
                        borderColor: alert.type === 'success' ? '#ADCBBB' : '#E8A09A',
                        color: alert.type === 'success' ? '#2E5A44' : '#922B21',
                    }}
                    dir="rtl"
                >
                    <span className="flex-1 text-right">{alert.message}</span>
                    <button onClick={() => setAlert(null)} className="opacity-70 hover:opacity-100 transition-opacity">
                        <X className="w-4 h-4" />
                    </button>
                </div>
            )}

            {/* Toolbar */}
            <div className="flex justify-between items-center mb-6 gap-3 flex-wrap" dir="rtl">
                <SearchInput
                    placeholder="البحث برقم التوريدة أو المورد أو الصنف..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="sm:w-80"
                />
                <button
                    type="button"
                    onClick={() => router.visit('/suppliers/receive')}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#2E5A44] hover:bg-[#244735] text-white text-xs font-bold transition-all active:scale-95 shadow-sm"
                >
                    <Plus className="w-4 h-4" />
                    <span>تسجيل توريدة جديدة</span>
                </button>
            </div>

            {/* Orders Table */}
            <div
                className="rounded-2xl overflow-hidden text-right mb-6"
                style={{ backgroundColor: '#FFFFFF', border: '1px solid #EAE8E2' }}
                dir="rtl"
            >
                <div className="hidden sm:block overflow-x-auto">
                    <table className="w-full text-right">
                        <thead>
                            <tr style={thStyle}>
                                {['رقم التوريدة', 'المورد', 'الأصناف والكميات', 'الإجمالي', 'التاريخ', 'نوع الدفع', 'الخيارات'].map((h, i) => (
                                    <th
                                        key={h}
                                        className={`text-xs font-semibold uppercase tracking-wider px-5 py-3 ${i === 6 ? 'text-left' : 'text-right'}`}
                                        style={{ color: '#9A978F' }}
                                    >
                                        {h}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {loadedOrders.length === 0 ? (
                                <tr>
                                    <td colSpan="7" className="px-6 py-12 text-center text-sm font-semibold text-[#9A978F]">
                                        لا توجد طلبات توريد مطابقة للبحث
                                    </td>
                                </tr>
                            ) : (
                                loadedOrders.map(order => (
                                    <SupplierOrderRow
                                        key={order.raw_id}
                                        order={order}
                                        onDetails={() => openDetails(order)}
                                        onEdit={() => router.get(`/suppliers/received-orders/${order.raw_id}/edit`)}
                                        onPrint={() => printOrder(order)}
                                        onDelete={() => setDeleteTarget(order.raw_id)}
                                    />
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Mobile List */}
                <div className="sm:hidden">
                    {loadedOrders.map(order => (
                        <SupplierOrderRow
                            key={order.raw_id}
                            order={order}
                            onDetails={() => openDetails(order)}
                            onEdit={() => router.get(`/suppliers/received-orders/${order.raw_id}/edit`)}
                            onPrint={() => printOrder(order)}
                            onDelete={() => setDeleteTarget(order.raw_id)}
                        />
                    ))}
                    {loadedOrders.length === 0 && (
                        <div className="p-8 text-center text-sm font-semibold text-[#9A978F]">
                            لا توجد طلبات توريد
                        </div>
                    )}
                </div>

                {/* Table Footer */}
                <div className="flex items-center justify-between px-5 py-3.5" style={{ borderTop: '1px solid #EAE8E2' }}>
                    <p className="text-sm" style={{ color: '#9A978F' }}>
                        عرض <span className="font-semibold" style={{ color: '#1A2D23' }}>{loadedOrders.length}</span>
                        {total_count > 0 ? <> من أصل <span className="font-semibold" style={{ color: '#1A2D23' }}>{total_count}</span></> : null} طلب توريد
                    </p>
                </div>
            </div>

            {/* Infinite Scroll Spinner */}
            {nextPage && (
                <div ref={loadMoreRef} className="flex justify-center items-center py-8">
                    <div className="w-6 h-6 border-2 border-[#2E5A44] border-t-transparent rounded-full animate-spin" />
                </div>
            )}

            <ConfirmDialog
                open={deleteTarget !== null}
                title="حذف طلب التوريد"
                message="هل أنت متأكد من حذف طلب التوريد هذا؟ سيتم خصم الكميات المستلمة من المخزن وإلغاء مديونية الفاتورة إن وُجدت."
                confirmLabel="حذف"
                onConfirm={confirmDelete}
                onCancel={() => setDeleteTarget(null)}
            />
        </AppLayout>
    )
}
