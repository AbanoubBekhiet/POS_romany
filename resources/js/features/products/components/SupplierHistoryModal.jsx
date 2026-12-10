import { useEffect, useRef, useState, useCallback } from 'react'
import axios from 'axios'
import { X, Truck, Calendar, Package, Phone, FileText, RefreshCw, AlertCircle } from 'lucide-react'

const PER_PAGE = 15

export default function SupplierHistoryModal({ product, onClose }) {
    const [loading, setLoading] = useState(true)
    const [loadingMore, setLoadingMore] = useState(false)
    const [error, setError] = useState(null)
    const [records, setRecords] = useState([])
    const [summary, setSummary] = useState(null)
    const [nextPage, setNextPage] = useState(null)
    const [hasMore, setHasMore] = useState(false)
    const [productInfo, setProductInfo] = useState(product)

    const scrollContainerRef = useRef(null)
    const sentinelRef = useRef(null)
    const isFetchingRef = useRef(false)
    const mountedProductIdRef = useRef(product?.id)

    const fetchPage = useCallback(async (pageToLoad, isInitial = false) => {
        if (!product?.id || isFetchingRef.current) return
        isFetchingRef.current = true

        if (isInitial) {
            setLoading(true)
            setError(null)
        } else {
            setLoadingMore(true)
        }

        const targetProductId = product.id

        try {
            const res = await axios.get(`/products/${targetProductId}/suppliers-history`, {
                params: { page: pageToLoad },
            })

            if (mountedProductIdRef.current !== targetProductId) return

            const incoming = res.data?.records || []
            const pagination = res.data?.pagination || {}

            if (res.data?.product) {
                setProductInfo(prev => ({ ...prev, ...res.data.product }))
            }
            if (res.data?.summary) {
                setSummary(res.data.summary)
            }

            setRecords(prev => {
                if (isInitial || pageToLoad === 1) return incoming
                const existingIds = new Set(prev.map(r => r.id))
                const uniqueNew = incoming.filter(r => !existingIds.has(r.id))
                return [...prev, ...uniqueNew]
            })

            const more = Boolean(pagination.has_more)
            setHasMore(more)
            setNextPage(more ? (pagination.next_page || pageToLoad + 1) : null)
        } catch (err) {
            if (mountedProductIdRef.current !== targetProductId) return
            if (isInitial) {
                setError('تعذر تحميل سجل توريدات الموردين لهذا المنتج.')
            }
        } finally {
            if (mountedProductIdRef.current === targetProductId) {
                setLoading(false)
                setLoadingMore(false)
            }
            isFetchingRef.current = false
        }
    }, [product?.id])

    // Initial load when modal opens or product changes
    useEffect(() => {
        mountedProductIdRef.current = product?.id
        isFetchingRef.current = false
        setRecords([])
        setSummary(null)
        setNextPage(null)
        setHasMore(false)
        setProductInfo(product)

        if (product?.id) {
            fetchPage(1, true)
        }

        return () => {
            mountedProductIdRef.current = null
        }
    }, [product?.id, fetchPage])

    const loadMore = useCallback(() => {
        if (!hasMore || !nextPage || loading || loadingMore || isFetchingRef.current) return
        fetchPage(nextPage, false)
    }, [hasMore, nextPage, loading, loadingMore, fetchPage])

    // IntersectionObserver inside the modal's scrollable container
    useEffect(() => {
        if (loading || !hasMore || !nextPage) return
        const rootEl = scrollContainerRef.current
        const sentinelEl = sentinelRef.current
        if (!rootEl || !sentinelEl) return

        const observer = new IntersectionObserver(
            (entries) => {
                if (entries[0]?.isIntersecting) {
                    loadMore()
                }
            },
            {
                root: rootEl,
                rootMargin: '80px',
                threshold: 0.05,
            }
        )

        observer.observe(sentinelEl)
        return () => observer.disconnect()
    }, [loading, hasMore, nextPage, records.length, loadMore])

    // Direct scroll listener fallback for smooth infinite scroll inside modal
    const handleScroll = (e) => {
        if (!hasMore || loading || loadingMore || isFetchingRef.current) return
        const el = e.currentTarget
        if (el.scrollHeight - el.scrollTop - el.clientHeight <= 100) {
            loadMore()
        }
    }

    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.key === 'Escape') onClose?.()
        }
        window.addEventListener('keydown', handleKeyDown)
        return () => window.removeEventListener('keydown', handleKeyDown)
    }, [onClose])

    if (!product) return null

    const unitLabel = productInfo?.unit || ''
    const totalCount = summary?.total_count ?? records.length
    const uniqueSuppliersCount = summary?.unique_suppliers_count ?? new Set(records.map(r => r.supplier_id)).size
    const totalSuppliedQty = summary?.total_quantity ?? records.reduce((sum, r) => sum + (Number(r.quantity) || 0), 0)
    const latestPrice = summary?.latest_price !== undefined && summary?.latest_price !== null
        ? Number(summary.latest_price)
        : (records.length > 0 ? Number(records[0].price || 0) : null)

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-sm animate-fade-in"
            onClick={onClose}
            dir="rtl"
        >
            <div
                className="bg-white rounded-2xl border border-[#EAE8E2] w-full max-w-4xl max-h-[86vh] flex flex-col shadow-2xl overflow-hidden"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Header */}
                <div className="px-5 py-3 border-b border-[#EAE8E2] bg-[#FAF9F6] flex items-center justify-between gap-3 flex-shrink-0">
                    <div className="flex items-center gap-3 min-w-0">
                        <div
                            className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
                            style={{ backgroundColor: '#EFF6FF', color: '#1D4ED8' }}
                        >
                            <Truck className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                                <h3 className="text-base font-bold text-[#1A2D23] truncate">
                                    سجل توريدات المنتج: {productInfo?.name}
                                </h3>
                                {productInfo?.category_name && (
                                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#EEF4F1] text-[#2E5A44]">
                                        {productInfo.category_name}
                                    </span>
                                )}
                            </div>
                            <p className="text-xs text-[#7C7870] mt-0.5">
                                مرتب من الأحدث إلى الأقدم — يتم تحميل {PER_PAGE} توريدة في كل مرة مع التمرير لأسفل
                            </p>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        className="p-1.5 rounded-xl hover:bg-[#EAE8E2]/60 text-[#7C7870] hover:text-[#1A2D23] transition-colors flex-shrink-0"
                        title="إغلاق"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* Summary Strip */}
                {!loading && !error && totalCount > 0 && (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 px-5 py-2.5 bg-white border-b border-[#F0EEE8] flex-shrink-0">
                        <div className="rounded-xl px-3 py-1.5 bg-[#FAF9F6] border border-[#EAE8E2]">
                            <p className="text-[11px] text-[#9A978F] font-semibold">إجمالي التوريدات</p>
                            <p className="text-sm font-bold text-[#1A2D23] mt-0.5">{totalCount} توريدة</p>
                        </div>
                        <div className="rounded-xl px-3 py-1.5 bg-[#FAF9F6] border border-[#EAE8E2]">
                            <p className="text-[11px] text-[#9A978F] font-semibold">عدد الموردين</p>
                            <p className="text-sm font-bold text-[#1D4ED8] mt-0.5">{uniqueSuppliersCount} مورد</p>
                        </div>
                        <div className="rounded-xl px-3 py-1.5 bg-[#FAF9F6] border border-[#EAE8E2]">
                            <p className="text-[11px] text-[#9A978F] font-semibold">إجمالي الكمية المورّدة</p>
                            <p className="text-sm font-bold text-[#2E5A44] mt-0.5">
                                {Number(totalSuppliedQty).toLocaleString('en-US')} {unitLabel}
                            </p>
                        </div>
                        <div className="rounded-xl px-3 py-1.5 bg-[#FAF9F6] border border-[#EAE8E2]">
                            <p className="text-[11px] text-[#9A978F] font-semibold">آخر سعر توريد</p>
                            <p className="text-sm font-bold text-[#92400E] mt-0.5">
                                {latestPrice !== null ? `${latestPrice.toFixed(2)} ج.م` : '—'}
                            </p>
                        </div>
                    </div>
                )}

                {/* Scrollable Body (constrained height so 15 items always enable smooth vertical scrolling) */}
                <div
                    ref={scrollContainerRef}
                    onScroll={handleScroll}
                    className="flex-1 min-h-0 max-h-[52vh] overflow-y-auto normal-rtl-scroll p-4"
                >
                    {loading ? (
                        <div className="py-16 flex flex-col items-center justify-center gap-3 text-[#7C7870]">
                            <RefreshCw className="w-7 h-7 animate-spin text-[#2E5A44]" />
                            <p className="text-sm font-semibold">جاري تحميل أول {PER_PAGE} توريدة...</p>
                        </div>
                    ) : error ? (
                        <div className="py-12 flex flex-col items-center justify-center gap-2 text-[#C0392B]">
                            <AlertCircle className="w-8 h-8" />
                            <p className="text-sm font-bold">{error}</p>
                        </div>
                    ) : records.length === 0 ? (
                        <div className="py-14 flex flex-col items-center justify-center text-center">
                            <div className="w-12 h-12 rounded-2xl bg-[#FAF9F6] border border-[#EAE8E2] flex items-center justify-center mb-3">
                                <Package className="w-6 h-6 text-[#9A978F]" />
                            </div>
                            <p className="text-sm font-bold text-[#1A2D23]">لا يوجد سجل توريدات لهذا المنتج</p>
                            <p className="text-xs text-[#9A978F] mt-1">
                                لم يتم تسجيل أي فاتورة استلام من مورد تحتوي على هذا المنتج حتى الآن
                            </p>
                        </div>
                    ) : (
                        <>
                            <div className="rounded-xl border border-[#EAE8E2] overflow-x-auto">
                                <table className="w-full text-right text-sm">
                                    <thead className="sticky top-0 z-10">
                                        <tr className="bg-[#FAF9F6] border-b border-[#EAE8E2] text-xs font-semibold text-[#7C7870]">
                                            <th className="px-3 py-2 w-12">#</th>
                                            <th className="px-3 py-2">رقم الفاتورة</th>
                                            <th className="px-3 py-2">المورد</th>
                                            <th className="px-3 py-2">الكمية</th>
                                            <th className="px-3 py-2">سعر التوريد</th>
                                            <th className="px-3 py-2">الإجمالي</th>
                                            <th className="px-3 py-2">الدفع</th>
                                            <th className="px-3 py-2">تاريخ التوريدة</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-[#F2F0EB]">
                                        {records.map((rec, idx) => (
                                            <tr
                                                key={rec.id}
                                                className={`transition-colors hover:bg-[#FAF9F6]/80 ${idx === 0 ? 'bg-[#EFF6FF]/35' : ''}`}
                                            >
                                                <td className="px-3 py-2 text-xs font-semibold text-[#9A978F] whitespace-nowrap">
                                                    {idx + 1}
                                                </td>

                                                <td className="px-3 py-2 whitespace-nowrap">
                                                    <div className="flex items-center gap-1.5">
                                                        <span className="font-bold text-[#1A2D23]">#{rec.received_order_id}</span>
                                                        {idx === 0 && (
                                                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-[#DBEAFE] text-[#1D4ED8]">
                                                                الأحدث
                                                            </span>
                                                        )}
                                                    </div>
                                                </td>

                                                <td className="px-3 py-2">
                                                    <div className="flex flex-col">
                                                        <span className="font-bold text-[#1A2D23] flex items-center gap-1.5">
                                                            <Truck className="w-3.5 h-3.5 text-[#1D4ED8] flex-shrink-0" />
                                                            {rec.supplier_name}
                                                        </span>
                                                        {rec.supplier_phone && (
                                                            <span className="text-[11px] text-[#7C7870] flex items-center gap-1 mt-0.5">
                                                                <Phone className="w-3 h-3" />
                                                                {rec.supplier_phone}
                                                            </span>
                                                        )}
                                                        {rec.notes && (
                                                            <span className="text-[11px] text-[#9A978F] flex items-center gap-1 mt-0.5" title={rec.notes}>
                                                                <FileText className="w-3 h-3 flex-shrink-0" />
                                                                <span className="truncate max-w-[180px]">{rec.notes}</span>
                                                            </span>
                                                        )}
                                                    </div>
                                                </td>

                                                <td className="px-3 py-2 whitespace-nowrap font-bold text-[#2E5A44]">
                                                    {Number(rec.quantity).toLocaleString('en-US')} {unitLabel}
                                                </td>

                                                <td className="px-3 py-2 whitespace-nowrap">
                                                    <span
                                                        className="text-xs font-bold px-2 py-0.5 rounded-full"
                                                        style={{ backgroundColor: '#FEF3C7', color: '#92400E' }}
                                                    >
                                                        {Number(rec.price).toFixed(2)} ج.م
                                                    </span>
                                                </td>

                                                <td className="px-3 py-2 whitespace-nowrap font-bold text-[#1A2D23]">
                                                    {Number(rec.total_price).toFixed(2)} ج.م
                                                </td>

                                                <td className="px-3 py-2 whitespace-nowrap">
                                                    <span
                                                        className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                                                            rec.payment_type === 'cash'
                                                                ? 'bg-[#EBF5EF] text-[#2E5A44]'
                                                                : 'bg-[#FDEEEC] text-[#C0392B]'
                                                        }`}
                                                    >
                                                        {rec.payment_type === 'cash' ? 'كاش' : 'آجل'}
                                                    </span>
                                                </td>

                                                <td className="px-3 py-2 whitespace-nowrap text-xs font-semibold text-[#5C5950]">
                                                    <span className="inline-flex items-center gap-1">
                                                        <Calendar className="w-3.5 h-3.5 text-[#9A978F]" />
                                                        {rec.date}
                                                    </span>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>

                            {/* Infinite scroll sentinel & loader */}
                            {hasMore && (
                                <div ref={sentinelRef} className="py-4 flex items-center justify-center gap-2 text-xs font-semibold text-[#2E5A44]">
                                    <RefreshCw className={`w-4 h-4 ${loadingMore ? 'animate-spin' : ''}`} />
                                    <span>
                                        {loadingMore ? `جاري تحميل ${PER_PAGE} توريدة إضافية...` : 'مرر لأسفل لتحميل المزيد...'}
                                    </span>
                                </div>
                            )}

                            {!hasMore && records.length > PER_PAGE && (
                                <p className="py-3 text-center text-xs font-semibold text-[#9A978F]">
                                    تم عرض جميع التوريدات ({records.length})
                                </p>
                            )}
                        </>
                    )}
                </div>

                {/* Footer */}
                <div className="px-5 py-2.5 border-t border-[#EAE8E2] bg-[#FAF9F6] flex items-center justify-between gap-3 flex-shrink-0">
                    <span className="text-xs font-semibold text-[#7C7870]">
                        {!loading && totalCount > 0
                            ? `معروض حالياً: ${records.length} من أصل ${totalCount} توريدة`
                            : ''}
                    </span>
                    <button
                        type="button"
                        onClick={onClose}
                        className="px-5 py-1.5 rounded-xl text-xs font-bold border border-[#D6D4CE] bg-white text-[#5C5950] hover:bg-[#EAE8E2]/60 transition-colors"
                    >
                        إغلاق
                    </button>
                </div>
            </div>
        </div>
    )
}
