import { useState, useEffect, useRef } from 'react'
import { router } from '@inertiajs/react'
import AppLayout from '../../shared/layouts/AppLayout'
import {
    ArrowRight, Package, DollarSign, BarChart3,
    ShoppingCart, Phone, MapPin, User,
    ChevronDown, ChevronUp, Tag
} from 'lucide-react'

// ── Stat Card ─────────────────────────────────────────────────────────────
function StatCard({ title, value, icon: Icon, accent = '#2E5A44', bg = '#EEF4F1' }) {
    return (
        <div className="rounded-2xl p-5 flex items-center gap-4" style={{ backgroundColor: '#FFFFFF', border: '1px solid #EAE8E2' }}>
            <div className="w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0" style={{ backgroundColor: bg }}>
                <Icon className="w-5 h-5" style={{ color: accent }} />
            </div>
            <div className="text-right min-w-0">
                <p className="text-xs font-semibold mb-0.5" style={{ color: '#9A978F' }}>{title}</p>
                <p className="text-lg font-bold truncate" style={{ color: '#1A2D23' }}>{value}</p>
            </div>
        </div>
    )
}

// ── Order Card ─────────────────────────────────────────────────────────────
function ReceivedOrderCard({ order }) {
    const [expanded, setExpanded] = useState(false)

    return (
        <div className="bg-white rounded-2xl border border-[#EAE8E2] overflow-hidden hover:shadow-md hover:border-[#ADCBBB] transition-all" dir="rtl">
            <div className="p-4">
                <div className="flex items-center justify-between mb-3">
                    <span className="text-sm font-bold" style={{ color: '#2E5A44' }}>
                        طلب وارد #{order.id}
                    </span>
                    <span className="text-xs" style={{ color: '#9A978F' }}>{order.created_at}</span>
                </div>

                <div className="grid grid-cols-2 gap-3 mb-3">
                    <div className="text-center">
                        <p className="text-base font-bold" style={{ color: '#1A2D23' }}>{order.items?.length ?? 0}</p>
                        <p className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: '#B8B5AE' }}>صنف</p>
                    </div>
                    <div className="text-center">
                        <p className="text-base font-bold" style={{ color: '#2E5A44' }}>{parseFloat(order.total_price).toFixed(2)} ج.م</p>
                        <p className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: '#B8B5AE' }}>الإجمالي</p>
                    </div>
                </div>

                {order.notes && (
                    <p className="text-xs mb-2 text-center" style={{ color: '#9A978F' }}>ملاحظة: {order.notes}</p>
                )}

                <button
                    onClick={() => setExpanded(!expanded)}
                    className="w-full flex items-center justify-center gap-1 py-1.5 rounded-xl text-xs font-semibold transition-colors hover:bg-[#FAF9F6]"
                    style={{ color: '#5C5950' }}
                >
                    {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                    {expanded ? 'إخفاء التفاصيل' : 'عرض التفاصيل'}
                </button>
            </div>

            {expanded && (
                <div className="border-t border-[#EAE8E2] p-4 bg-[#FAF9F6]">
                    <p className="text-xs font-bold mb-2" style={{ color: '#5C5950' }}>المنتجات</p>
                    <div className="space-y-1.5">
                        {(order.items || []).map((item, i) => (
                            <div key={i} className="flex items-center justify-between bg-white p-2.5 rounded-xl border border-[#EAE8E2]">
                                <div className="flex items-center gap-2">
                                    <div className="w-6 h-6 rounded-lg flex items-center justify-center" style={{ backgroundColor: '#EEF4F1' }}>
                                        <Package className="w-3 h-3" style={{ color: '#2E5A44' }} />
                                    </div>
                                    <div>
                                        <p className="text-xs font-bold" style={{ color: '#1A2D23' }}>{item.product_name}</p>
                                        <p className="text-[10px]" style={{ color: '#9A978F' }}>
                                            {item.quantity} × {parseFloat(item.price).toFixed(2)} ج.م
                                        </p>
                                    </div>
                                </div>
                                <span className="text-xs font-bold" style={{ color: '#1A2D23' }}>{parseFloat(item.total_price).toFixed(2)} ج.م</span>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    )
}

// ── Main Page ─────────────────────────────────────────────────────────────
export default function SupplierOrders({
    supplier = {},
    orders = { data: [], current_page: 1, next_page: null },
    stats = {},
}) {
    const [loadedOrders, setLoadedOrders] = useState(orders.data || [])
    const [nextPage, setNextPage] = useState(orders.next_page)
    const [isLoadingMore, setIsLoadingMore] = useState(false)
    const loadMoreRef = useRef(null)

    useEffect(() => {
        if (orders.current_page === 1) {
            setLoadedOrders(orders.data || [])
        } else {
            setLoadedOrders(prev => {
                const existingIds = new Set(prev.map(o => o.id))
                const newItems = (orders.data || []).filter(o => !existingIds.has(o.id))
                return [...prev, ...newItems]
            })
        }
        setNextPage(orders.next_page)
        setIsLoadingMore(false)
    }, [orders])

    const loadMore = () => {
        if (!nextPage || isLoadingMore) return
        setIsLoadingMore(true)
        router.get(`/suppliers/${supplier.id}/orders`, { page: nextPage }, {
            preserveState: true,
            preserveScroll: true,
            only: ['orders'],
        })
    }

    useEffect(() => {
        if (!nextPage || isLoadingMore) return
        const observer = new IntersectionObserver(entries => {
            if (entries[0].isIntersecting) loadMore()
        }, { threshold: 0.1 })
        if (loadMoreRef.current) observer.observe(loadMoreRef.current)
        return () => { if (loadMoreRef.current) observer.unobserve(loadMoreRef.current) }
    }, [nextPage, isLoadingMore])

    return (
        <AppLayout
            title={`طلبات: ${supplier.name}`}
            subtitle={`سجل الطلبات الواردة من ${supplier.name}`}
        >
            <div className="space-y-6" dir="rtl">
                {/* Back button */}
                <button
                    onClick={() => router.visit('/suppliers')}
                    className="flex items-center gap-2 text-sm font-semibold hover:opacity-80 transition-opacity"
                    style={{ color: '#2E5A44' }}
                >
                    <ArrowRight className="w-4 h-4" />
                    العودة إلى الموردين
                </button>

                {/* Supplier Info */}
                <div className="rounded-2xl p-5" style={{ background: 'linear-gradient(135deg, #1A2D23, #2E5A44)', boxShadow: '0 8px 32px rgba(26,45,35,0.25)' }}>
                    <div className="flex items-center gap-4">
                        <div className="w-14 h-14 rounded-2xl flex items-center justify-center text-white text-2xl font-bold shadow-lg flex-shrink-0" style={{ backgroundColor: 'rgba(255,255,255,0.15)' }}>
                            {supplier.name?.charAt(0)}
                        </div>
                        <div>
                            <h2 className="text-xl font-black text-white">{supplier.name}</h2>
                            {supplier.contact_name && supplier.contact_name !== '—' && (
                                <div className="flex items-center gap-1.5 mt-1">
                                    <User className="w-3.5 h-3.5 text-white/70" />
                                    <span className="text-sm text-white/80 font-medium">{supplier.contact_name}</span>
                                </div>
                            )}
                            <div className="flex items-center gap-4 mt-1.5 flex-wrap">
                                {supplier.phone && supplier.phone !== '—' && (
                                    <div className="flex items-center gap-1">
                                        <Phone className="w-3 h-3 text-white/60" />
                                        <span className="text-xs text-white/70">{supplier.phone}</span>
                                    </div>
                                )}
                                {supplier.address && supplier.address !== '—' && (
                                    <div className="flex items-center gap-1">
                                        <MapPin className="w-3 h-3 text-white/60" />
                                        <span className="text-xs text-white/70">{supplier.address}</span>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Statistics */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                    <StatCard title="إجمالي الطلبات"       value={stats.orders_count ?? '—'}    icon={ShoppingCart} accent="#2E5A44" bg="#EEF4F1" />
                    <StatCard title="إجمالي المشتريات"      value={stats.total_spent ?? '—'}     icon={DollarSign}   accent="#7C3AED" bg="#EDE9FE" />
                    <StatCard title="إجمالي الوحدات"        value={stats.total_items ?? '—'}     icon={Package}      accent="#0D9488" bg="#CCFBF1" />
                    <StatCard title="متوسط قيمة الطلب"     value={stats.avg_order_value ?? '—'} icon={BarChart3}    accent="#D97706" bg="#FEF3C7" />
                </div>

                {/* Orders */}
                <div>
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="text-base font-bold" style={{ color: '#1A2D23' }}>الطلبات الواردة</h3>
                        <span className="text-xs font-semibold px-3 py-1 rounded-full" style={{ backgroundColor: '#EEF4F1', color: '#2E5A44' }}>
                            {loadedOrders.length} طلب محمّل
                        </span>
                    </div>

                    {loadedOrders.length === 0 ? (
                        <div className="bg-white rounded-2xl border border-[#EAE8E2] p-12 text-center">
                            <Package className="w-10 h-10 mx-auto mb-3" style={{ color: '#B8B5AE' }} />
                            <p className="font-bold text-sm" style={{ color: '#5C5950' }}>لا توجد طلبات واردة من هذا المورد بعد</p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                            {loadedOrders.map(order => (
                                <ReceivedOrderCard key={order.id} order={order} />
                            ))}
                        </div>
                    )}

                    {nextPage && (
                        <div ref={loadMoreRef} className="flex justify-center items-center py-8">
                            <div className="w-6 h-6 border-2 border-[#2E5A44] border-t-transparent rounded-full animate-spin" />
                        </div>
                    )}
                </div>
            </div>
        </AppLayout>
    )
}
