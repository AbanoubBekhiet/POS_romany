import { useState, useEffect, useRef } from 'react'
import { router, usePage } from '@inertiajs/react'
import { SearchInput } from '../../shared/components'
import Cart from './components/Cart'
import POSProductCard from './components/POSProductCard'
import PendingCartsPanel from './components/PendingCartsPanel'
import CategoryFilter from '../products/components/CategoryFilter'
import { Minimize2, ArrowLeft, RefreshCw, ShoppingBag, Printer, X, Check, AlertCircle } from 'lucide-react'
import { buildPrintHTML } from '../orders/components/OrderDetailsModal'
import { printA5 } from '../../shared/utils/printA5'

export default function POSIndex({ products: paginationData, categories, customers, pendingCarts }) {
    const { flash, appSettings } = usePage().props

    // ── Active cart state (starts empty) ──────────────────────────────
    const [cart, setCart]                         = useState([])
    const [selectedCustomer, setSelectedCustomer] = useState(null)
    const [showCart, setShowCart]                 = useState(false)
    const [isSaving, setIsSaving]                 = useState(false)

    // Receipt print preview state
    const [receipt, setReceipt]                   = useState(null)

    // Notification states
    const [notice, setNotice]                     = useState(null)

    // ── Products infinite-scroll ───────────────────────────────────────
    const [isSearching, setIsSearching]           = useState(false)
    const [displayedProducts, setDisplayedProducts] = useState([])
    const [productSearch, setProductSearch]        = useState({ query: '', category_id: '' })
    const loadMoreRef = useRef(null)

    useEffect(() => {
        if (!paginationData) return
        if (!paginationData.prev_page_url) {
            setDisplayedProducts(paginationData.data || [])
        } else {
            setDisplayedProducts(prev => {
                const existingIds = new Set(prev.map(p => p.id))
                const uniqueNew = (paginationData.data || []).filter(p => !existingIds.has(p.id))
                return [...prev, ...uniqueNew]
            })
        }
    }, [paginationData])

    useEffect(() => {
        setIsSearching(true)
        const timer = setTimeout(() => {
            router.get(window.location.pathname, {
                query: productSearch.query || undefined,
                category_id: productSearch.category_id || undefined,
            }, {
                preserveState: true,
                preserveScroll: true,
                only: ['products'],
                onFinish: () => setIsSearching(false),
            })
        }, 300)
        return () => clearTimeout(timer)
    }, [productSearch.query, productSearch.category_id])

    useEffect(() => {
        if (!paginationData?.next_page_url || isSearching) return
        const observer = new IntersectionObserver(
            (entries) => {
                if (entries[0].isIntersecting) {
                    router.get(paginationData.next_page_url, {
                        query: productSearch.query || undefined,
                        category_id: productSearch.category_id || undefined,
                    }, {
                        preserveState: true,
                        preserveScroll: true,
                        only: ['products'],
                    })
                }
            },
            { threshold: 0.1 }
        )
        const el = loadMoreRef.current
        if (el) observer.observe(el)
        return () => { if (el) observer.unobserve(el) }
    }, [paginationData?.next_page_url, isSearching, productSearch])

    // ── Flash notifications handler ────────────────────────────────────
    useEffect(() => {
        if (flash?.success) {
            setNotice({ type: 'success', text: flash.success })
            const t = setTimeout(() => setNotice(null), 4000)
            return () => clearTimeout(t)
        }
        if (flash?.error) {
            setNotice({ type: 'error', text: flash.error })
            const t = setTimeout(() => setNotice(null), 5000)
            return () => clearTimeout(t)
        }
    }, [flash?.success, flash?.error])

    // Handle resumed cart flash
    useEffect(() => {
        if (flash?.resumed_cart) {
            setCart(flash.resumed_cart.items || [])
            setSelectedCustomer(flash.resumed_cart.customer || null)
        }
    }, [flash?.resumed_cart])

    // Handle completed order flash (receipt)
    useEffect(() => {
        if (flash?.completed_order) {
            setReceipt(flash.completed_order)
            setCart([])
            setSelectedCustomer(null)
        }
    }, [flash?.completed_order])

    // ── Cart manipulation ──────────────────────────────────────────────
    const addToCart = (product) => {
        // Find product stock in database
        if (product.stock <= 0) {
            setNotice({ type: 'error', text: 'المنتج نفذ من المخزون!' })
            return
        }

        setCart(prev => {
            const existing = prev.find(i => i.id === product.id)
            if (existing) {
                if (existing.quantity >= product.stock) {
                    setNotice({ type: 'error', text: 'لا يمكن إضافة كمية أكبر من المخزون المتوفر!' })
                    return prev
                }
                return prev.map(i => i.id === product.id ? { ...i, quantity: i.quantity + 1 } : i)
            }
            return [...prev, { ...product, quantity: 1 }]
        })
    }

    const increment = (id) => {
        setCart(prev => prev.map(i => {
            if (i.id === id) {
                if (i.quantity >= i.stock) {
                    setNotice({ type: 'error', text: 'الكمية المطلوبة تتجاوز المخزون المتوفر!' })
                    return i
                }
                return { ...i, quantity: i.quantity + 1 }
            }
            return i
        }))
    }

    const decrement = (id) => setCart(prev => {
        const item = prev.find(i => i.id === id)
        if (item && item.quantity <= 1) {
            return prev.filter(i => i.id !== id)
        }
        return prev.map(i => i.id === id ? { ...i, quantity: i.quantity - 1 } : i)
    })
    const changeQuantity = (id, newQty) => {
        if (newQty <= 0) {
            setCart(prev => prev.filter(i => i.id !== id))
            return
        }
        setCart(prev => prev.map(i => {
            if (i.id === id) {
                if (newQty > i.stock) {
                    setNotice({ type: 'error', text: `الكمية المطلوبة تتجاوز المخزون المتوفر (${i.stock})!` })
                    return { ...i, quantity: i.stock }
                }
                return { ...i, quantity: newQty }
            }
            return i
        }))
    }
    const remove    = (id) => setCart(prev => prev.filter(i => i.id !== id))
    const changePrice = (id, newPrice) => setCart(prev => prev.map(i => i.id === id ? { ...i, price: newPrice } : i))
    const clearCart = ()   => {
        setCart([])
        setSelectedCustomer(null)
    }

    // ── Save current cart as pending (Inertia POST) ────────────────────
    const handleSaveCart = (customer) => {
        if (cart.length === 0 || isSaving) return

        const total      = cart.reduce((s, i) => s + i.price * i.quantity, 0)
        const items_count = cart.reduce((s, i) => s + i.quantity, 0)

        setIsSaving(true)
        router.post('/pos/pending-carts', {
            customer_id: customer.id,
            items: cart.map(item => ({
                id: item.id,
                quantity: item.quantity,
                price: item.price
            })),
            total: parseFloat(total.toFixed(2)),
            items_count,
        }, {
            preserveState: true,
            preserveScroll: true,
            only: ['pendingCarts', 'flash'],
            onFinish: () => {
                setIsSaving(false)
                clearCart()
            },
        })
    }

    // ── Swap/Resume a pending cart ─────────────────────────────────────
    const handleResume = (pendingCart) => {
        const total = cart.reduce((s, i) => s + i.price * i.quantity, 0)
        const items_count = cart.reduce((s, i) => s + i.quantity, 0)

        if (cart.length > 0) {
            if (!selectedCustomer) {
                setNotice({ type: 'error', text: 'يرجى اختيار عميل أولاً لحفظ السلة الحالية كسلة معلقة قبل الاستبدال' })
                return
            }

            // Sync swap: save current active cart to DB and resume the target pending cart
            setIsSaving(true)
            router.post('/pos/pending-carts/swap', {
                resume_pending_cart_id: pendingCart.id,
                customer_id: selectedCustomer.id,
                items: cart.map(item => ({
                    id: item.id,
                    quantity: item.quantity,
                    price: item.price
                })),
                total: parseFloat(total.toFixed(2)),
                items_count,
            }, {
                preserveState: true,
                preserveScroll: true,
                only: ['pendingCarts', 'flash'],
                onFinish: () => setIsSaving(false),
            })
        } else {
            // Direct resume (active cart is empty): loads target and deletes from DB
            setIsSaving(true)
            router.post('/pos/pending-carts/swap', {
                resume_pending_cart_id: pendingCart.id,
            }, {
                preserveState: true,
                preserveScroll: true,
                only: ['pendingCarts', 'flash'],
                onFinish: () => setIsSaving(false),
            })
        }
    }

    // ── Complete order (creates order, reduces stock) ─────────────────
    const handleCompleteOrder = (customer, paymentType = 'كاش', paidAmount = 0, orderDate = null) => {
        if (cart.length === 0 || isSaving) return

        const total = cart.reduce((s, i) => s + i.price * i.quantity, 0)

        setIsSaving(true)
        router.post('/pos/complete-order', {
            customer_id: customer.id,
            items: cart.map(item => ({
                id: item.id,
                quantity: item.quantity,
                price: item.price
            })),
            total_price: parseFloat(total.toFixed(2)),
            payment_type: paymentType,
            paid_amount: paymentType === 'آجل' ? paidAmount : 0,
            created_at: orderDate,
        }, {
            preserveState: true,
            preserveScroll: true,
            onFinish: () => setIsSaving(false),
        })
    }

    const cartItemCount = cart.reduce((s, i) => s + i.quantity, 0)

    // ── Direct print: uses NativePHP System::print for A5 page size ──
    const handleDirectPrint = () => {
        if (!receipt) return;
        // Build order-like object from receipt for buildPrintHTML
        const orderLike = {
            id: receipt.order_number,
            order_number: receipt.order_number,
            date: receipt.date,
            customer: receipt.customer_name,
            customer_name: receipt.customer_name,
            customer_address: receipt.customer_address,
            customer_phone: receipt.customer_phone,
            products: receipt.items,
            items: receipt.items,
            total: receipt.total_price,
            total_price: receipt.total_price,
            discount: receipt.discount,
            net_total: receipt.net_total,
            payment_type: receipt.payment_type,
            paid_amount: receipt.paid_amount,
            previous_balance: receipt.previous_balance,
            credit_used: receipt.credit_used,
        };
        const html = buildPrintHTML(orderLike, appSettings || {});
        printA5(html);
    }

    return (
        <div className="h-screen flex flex-col overflow-hidden text-right" style={{ backgroundColor: '#FAF9F6' }} dir="rtl">
            <style dangerouslySetInnerHTML={{__html: `
                @page { size: 148mm 210mm; margin: 12mm; }
                @media print {
                    body * {
                        visibility: hidden;
                    }
                    #print-receipt-area, #print-receipt-area * {
                        visibility: visible;
                    }
                    #print-receipt-area {
                        position: absolute;
                        left: 0;
                        top: 0;
                        width: 100%;
                        background: white !important;
                        box-shadow: none !important;
                        border: none !important;
                        padding: 0 !important;
                    }
                    .no-print {
                        display: none !important;
                    }
                }
            `}} />

            {/* ── Header ── */}
            <header className="flex items-center gap-3 px-4 sm:px-5 py-2.5 bg-white border-b border-[#EAE8E2] flex-shrink-0">
                {/* Back button + title */}
                <div className="flex items-center gap-2 flex-shrink-0">
                    <button
                        onClick={() => router.visit('/')}
                        className="p-1.5 rounded-lg hover:bg-[#FAF9F6] transition-colors border border-[#EAE8E2]"
                    >
                        <ArrowLeft className="w-4 h-4 text-[#5C5950]" />
                    </button>
                    <h1 className="text-sm font-bold text-[#1A2D23] font-serif whitespace-nowrap">شاشة المبيعات</h1>
                </div>

                {/* Pending carts horizontal strip */}
                <div className="flex-1 min-w-0 flex items-center gap-2 overflow-hidden">
                    <span className="text-[10px] font-semibold text-[#9A978F] whitespace-nowrap flex-shrink-0">معلقة:</span>
                    <PendingCartsPanel onResume={handleResume} />
                </div>

                {/* Toast Notification */}
                {notice && (
                    <div className={`hidden md:flex flex-shrink-0 items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-semibold shadow-sm ${
                        notice.type === 'success'
                            ? 'bg-[#EAF6EE] border-[#B7E1C5] text-[#2E5A44]'
                            : 'bg-[#FDEEEC] border-[#F5C2C0] text-[#C0392B]'
                    }`}>
                        {notice.type === 'success' ? <Check className="w-3.5 h-3.5" /> : <AlertCircle className="w-3.5 h-3.5" />}
                        {notice.text}
                    </div>
                )}

                {/* Mobile cart toggle */}
                <button
                    onClick={() => setShowCart(!showCart)}
                    className="lg:hidden flex-shrink-0 relative p-2 rounded-lg bg-[#D5E6DC] text-[#2E5A44] border border-[#ADCBBB]"
                >
                    <ShoppingBag className="w-4 h-4" />
                    {cartItemCount > 0 && (
                        <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#2E5A44] text-white text-[9px] font-bold flex items-center justify-center">
                            {cartItemCount}
                        </span>
                    )}
                </button>
            </header>

            {/* Mobile notification fallback */}
            {notice && (
                <div className={`md:hidden flex items-center gap-2 p-3 border-b text-xs font-bold ${
                    notice.type === 'success'
                        ? 'bg-[#EAF6EE] border-[#B7E1C5] text-[#2E5A44]'
                        : 'bg-[#FDEEEC] border-[#F5C2C0] text-[#C0392B]'
                }`}>
                    {notice.text}
                </div>
            )}

            {/* ── Main Workspace ── */}
            <div className="flex-1 flex overflow-hidden">

                {/* COLUMN 1: Products Catalogue — 1/3 width */}
                <div className={`flex flex-col overflow-hidden border-l border-[#EAE8E2] bg-[#FAF9F6] ${showCart ? 'hidden lg:flex' : 'flex'}`}
                    style={{ width: '33%', minWidth: '240px', flexShrink: 0 }}>

                    {/* Search + Category Filter */}
                    <div className="px-3 py-2.5 space-y-2 bg-white border-b border-[#EAE8E2] flex-shrink-0">
                        <SearchInput
                            placeholder="ابحث..."
                            value={productSearch.query}
                            onChange={(e) => setProductSearch({ ...productSearch, query: e.target.value })}
                        />
                        <CategoryFilter
                            categories={categories}
                            selected={productSearch.category_id}
                            onChange={(categoryId) => setProductSearch({
                                ...productSearch,
                                category_id: categoryId === 'all' ? '' : categoryId,
                            })}
                        />
                    </div>

                    {/* Products Grid — 3 columns compact */}
                    <div className="flex-1 overflow-y-auto p-2">
                        {displayedProducts.length === 0 ? (
                            <div className="h-full flex items-center justify-center">
                                <p className="text-xs text-[#9A978F] font-semibold text-center">لا توجد منتجات</p>
                            </div>
                        ) : (
                            <>
                                <div className="flex flex-col gap-1.5">
                                    {displayedProducts.map((product) => (
                                        <POSProductCard
                                            key={product.id}
                                            product={product}
                                            onAdd={addToCart}
                                        />
                                    ))}
                                </div>
                                <div ref={loadMoreRef} className="py-4 flex justify-center">
                                    {isSearching && (
                                        <span className="flex items-center gap-1.5 text-[10px] text-[#9A978F] animate-pulse">
                                            <RefreshCw className="w-3 h-3 animate-spin" />
                                            تحميل...
                                        </span>
                                    )}
                                </div>
                            </>
                        )}
                    </div>
                </div>

                {/* COLUMN 2: Active Cart — 2/3 width */}
                <div className={`flex-1 flex-col border-r border-[#EAE8E2] bg-white ${showCart ? 'flex' : 'hidden lg:flex'} overflow-hidden`}>
                    <div className="lg:hidden p-2 border-b border-[#EAE8E2] bg-[#FAF9F6]">
                        <button
                            onClick={() => setShowCart(false)}
                            className="flex items-center gap-1.5 text-xs font-bold text-[#5C5950] hover:text-[#1A2D23]"
                        >
                            <Minimize2 className="w-3.5 h-3.5" />
                            العودة للمنتجات
                        </button>
                    </div>
                    <div className="flex-1 overflow-hidden">
                        <Cart
                            items={cart}
                            onIncrement={increment}
                            onDecrement={decrement}
                            onQuantityChange={changeQuantity}
                            onRemove={remove}
                            onPriceChange={changePrice}
                            onClear={clearCart}
                            onSaveCart={handleSaveCart}
                            onCompleteOrder={handleCompleteOrder}
                            customers={customers}
                            selectedCustomer={selectedCustomer}
                            setSelectedCustomer={setSelectedCustomer}
                            isSaving={isSaving}
                        />
                    </div>
                </div>
            </div>

            {/* ── Receipt Print Modal with Blurred Background ── */}
            {receipt && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1A2D23]/40 backdrop-blur-md p-4 overflow-y-auto">
                    <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full overflow-hidden flex flex-col animate-[zoomIn_0.2s_ease-out]">

                        {/* Header controls (No print) */}
                        <div className="no-print flex items-center justify-between px-6 py-4 bg-[#FAF9F6] border-b border-[#EAE8E2]">
                            <h3 className="text-base font-bold text-[#1A2D23]">معاينة وتفاصيل الفاتورة</h3>
                            <button
                                onClick={() => setReceipt(null)}
                                className="p-1.5 rounded-lg hover:bg-[#EAE8E2] text-[#9A978F] transition-colors"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        {/* Printable Area */}
                        <div className="p-8 overflow-y-auto max-h-[70vh] flex-1 text-[#111]" id="print-receipt-area" style={{ fontFamily: "Arial, sans-serif" }}>

                            {/* Header Section */}
                            <div className="flex justify-between items-start pb-4 mb-4 border-b-2 border-[#1A2D23] text-right">
                                <div className="space-y-1">
                                    <h2 className="text-xl font-bold text-[#1A2D23]">
                                        {appSettings?.receipt_name || 'فاتورة طلب'}
                                    </h2>
                                    <p className="text-xs text-[#555]">فاتورة بيع</p>
                                    <div className="text-xs space-y-1 mt-2 text-[#333]">
                                        <div><strong>رقم الطلب:</strong> {receipt.order_number || receipt.id}</div>
                                        <div><strong>التاريخ:</strong> {receipt.date}</div>
                                        <div className="flex items-center gap-1 flex-wrap text-sm sm:text-base font-bold text-[#111]">
                                            <strong>العميل:</strong>
                                            <span className="text-base sm:text-lg font-extrabold">{receipt.customer_name}</span>
                                            {parseFloat(receipt.previous_balance || 0) !== 0 && (
                                                <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                                                    parseFloat(receipt.previous_balance || 0) > 0 ? 'bg-[#FDEEEC] text-[#C0392B]' : 'bg-[#EAF6EE] text-[#2E5A44]'
                                                }`}>
                                                    (رصيد سابق: {parseFloat(receipt.previous_balance || 0) > 0 ? `${parseFloat(receipt.previous_balance).toFixed(2)} ج.م` : `${Math.abs(parseFloat(receipt.previous_balance)).toFixed(2)} - ج.م`})
                                                </span>
                                            )}
                                        </div>
                                        {receipt.customer_address && receipt.customer_address !== '—' && (
                                            <div><strong>العنوان:</strong> {receipt.customer_address}</div>
                                        )}
                                        {(receipt.customer_phone || receipt.customer_phone_number || receipt.phone) && (
                                            <div><strong>هاتف العميل:</strong> {receipt.customer_phone || receipt.customer_phone_number || receipt.phone}</div>
                                        )}
                                    </div>
                                </div>
                                <div className="flex flex-col items-end text-right">
                                    {appSettings?.receipt_logo_url ? (
                                        <img
                                            src={appSettings.receipt_logo_url}
                                            alt="logo"
                                            className="max-h-16 max-w-[120px] object-contain mb-2"
                                        />
                                    ) : (
                                        <div className="w-14 h-14 rounded-full flex items-center justify-center text-white font-black text-xl mb-2 shadow"
                                            style={{ background: 'linear-gradient(135deg, #559476, #2E5A44)' }}>
                                            {(appSettings?.receipt_name || 'م').charAt(0).toUpperCase()}
                                        </div>
                                    )}
                                    {(appSettings?.phone1 || appSettings?.phone2) && (
                                        <div className="text-xs text-[#333] font-bold text-right leading-relaxed">
                                            📞 {[appSettings.phone1, appSettings.phone2].filter(Boolean).join('\n📞 ')}
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Items Table */}
                            <table className="w-full text-sm border-collapse mb-4">
                                <thead>
                                    <tr className="bg-[#f5f5f5] border-b-2 border-[#ccc]">
                                        <th className="py-2 px-1 text-center font-bold text-[#333]">رقم المنتج</th>
                                        <th className="py-2 px-1 text-right font-bold text-[#333]">المنتج</th>
                                        <th className="py-2 px-1 text-center font-bold text-[#333]">الكمية</th>
                                        <th className="py-2 px-1 text-center font-bold text-[#333]">السعر</th>
                                        <th className="py-2 px-1 text-center font-bold text-[#333]">الإجمالي</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {receipt.items.map((item, idx) => (
                                        <tr key={idx} className="border-b border-[#eee]">
                                            <td className="py-2 px-1 text-center font-bold text-[15px] text-[#111]">{idx + 1}</td>
                                            <td className="py-2 px-1 text-right font-bold text-[15px] text-[#111]">{item.name}</td>
                                            <td className="py-2 px-1 text-center font-bold text-[15px] text-[#111]">
                                                {item.quantity}{item.unit ? ' ' + item.unit : ''}
                                                {parseInt(item.number_of_items_in_unit || 0) > 1 && (
                                                    <div className="text-[10px] text-[#777]">
                                                        ({parseInt(item.number_of_items_in_unit) * item.quantity} قطعة)
                                                    </div>
                                                )}
                                            </td>
                                            <td className="py-2 px-2 text-center font-bold text-[15px] text-[#111] border border-[#111]">
                                                {parseFloat(item.price).toFixed(2)}
                                            </td>
                                            <td className="py-2 px-2 text-center font-bold text-[15px] text-[#111] border border-[#111]">
                                                {parseFloat(item.total_price).toFixed(2)}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>

                            {/* Total Units Count */}
                            <div className="py-2 border-t border-dashed border-[#ccc] text-xs text-[#333] text-right mb-2">
                                إجمالي الوحدات: <strong>{receipt.items.reduce((sum, item) => sum + parseFloat(item.quantity || 0), 0)}</strong>
                            </div>

                            {/* Payment Type */}
                            {receipt.payment_type && (
                                <div className="py-2 border-t border-dashed border-[#ccc] text-sm text-right mb-2 flex justify-between items-center">
                                    <span className="text-[#555]">نوع الدفع</span>
                                    <span className={`font-bold text-sm px-3 py-1 rounded-lg ${
                                        receipt.payment_type === 'آجل'
                                            ? 'bg-[#FDEEEC] text-[#C0392B] border border-[#F5C2C0]'
                                            : 'bg-[#EAF6EE] text-[#2E5A44] border border-[#B7E1C5]'
                                    }`}>{receipt.payment_type}</span>
                                </div>
                            )}

                            {/* Summary / Totals */}
                            <div className="border-t-2 border-[#111] pt-3 text-sm space-y-2">
                                <div className="flex justify-between font-bold text-base sm:text-lg">
                                    <span className="text-[#333] font-bold">الإجمالي</span>
                                    <span className="font-extrabold text-[#111] text-lg sm:text-xl">{parseFloat(receipt.total_price || 0).toFixed(2)} ج.م</span>
                                </div>
                                {receipt.discount > 0 && (
                                    <div className="flex justify-between text-orange-600 font-semibold">
                                        <span>الخصم</span>
                                        <span>- {parseFloat(receipt.discount).toFixed(2)} ج.م</span>
                                    </div>
                                )}
                                <div className="flex justify-between border-t border-[#ccc] pt-2 font-black text-xl sm:text-2xl">
                                    <span className="text-[#1A2D23] font-black">صافي الطلب</span>
                                    <span className="text-[#2E5A44] font-black text-xl sm:text-2xl">{parseFloat(receipt.net_total || receipt.total_price || 0).toFixed(2)} ج.م</span>
                                </div>

                                {/* Customer balance details */}
                                {(parseFloat(receipt.previous_balance || 0) !== 0 || parseFloat(receipt.credit_used || 0) > 0) && (
                                    <>
                                        <div className="flex justify-between text-sm pt-1 border-t border-dashed border-[#ccc]">
                                            <span className="text-[#555]">رصيد الحساب السابق</span>
                                            {parseFloat(receipt.previous_balance || 0) > 0 ? (
                                                <span className="font-semibold text-[#C0392B]">
                                                    {parseFloat(receipt.previous_balance).toFixed(2)} ج.م (دين)
                                                </span>
                                            ) : parseFloat(receipt.previous_balance || 0) < 0 ? (
                                                <span className="font-semibold text-[#2E5A44]">
                                                    {Math.abs(parseFloat(receipt.previous_balance)).toFixed(2)} - ج.م (دائن)
                                                </span>
                                            ) : (
                                                <span className="font-semibold text-[#555]">0.00 ج.م</span>
                                            )}
                                        </div>
                                        {parseFloat(receipt.credit_used || 0) > 0 && (
                                            <div className="flex justify-between text-sm">
                                                <span className="text-[#555]">رصيد دائن مستخدم للخصم</span>
                                                <span className="font-bold text-[#2E5A44]">
                                                    {parseFloat(receipt.credit_used).toFixed(2)} - ج.م
                                                </span>
                                            </div>
                                        )}
                                    </>
                                )}

                                <div className="flex justify-between text-sm pt-1 border-t border-[#eee]">
                                    <span className="text-[#555]">المبلغ المدفوع</span>
                                    <span className="font-bold text-[#2E5A44]">{parseFloat(receipt.paid_amount || 0).toFixed(2)} ج.م</span>
                                </div>

                                {/* Final balance after this order */}
                                <div className="flex justify-between text-sm border-t border-dashed border-[#ccc] pt-2 mt-1">
                                    <span className="text-[#1A2D23] font-bold">رصيد الحساب بعد الطلب</span>
                                    {(() => {
                                        const prevBal = parseFloat(receipt.previous_balance || 0);
                                        const netTotal = parseFloat(receipt.net_total || receipt.total_price || 0);
                                        const paidAmt = parseFloat(receipt.paid_amount || 0);
                                        const finalBal = prevBal + netTotal - paidAmt;

                                        if (finalBal > 0) {
                                            return (
                                                <span className="font-bold text-[#C0392B] text-base">
                                                    {finalBal.toFixed(2)} ج.م (دين متبقي)
                                                </span>
                                            );
                                        } else if (finalBal < 0) {
                                            return (
                                                <span className="font-bold text-[#2E5A44] text-base">
                                                    {Math.abs(finalBal).toFixed(2)} - ج.م (رصيد دائن)
                                                </span>
                                            );
                                        } else {
                                            return <span className="font-bold text-[#555]">0.00 ج.م</span>;
                                        }
                                    })()}
                                </div>
                            </div>

                            {/* Footer Note */}
                            <div className="mt-8 text-center text-xs text-[#777] border-t border-dashed border-[#ccc] pt-4">
                                شكراً لتعاملكم معنا
                            </div>
                        </div>

                        {/* Actions (No print) */}
                        <div className="no-print px-6 py-4 bg-[#FAF9F6] border-t border-[#EAE8E2] flex gap-3">
                            <button
                                onClick={() => handleDirectPrint()}
                                className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl font-bold text-sm bg-[#2E5A44] hover:bg-[#234533] text-white transition-all shadow-md active:scale-95"
                            >
                                <Printer className="w-4 h-4" />
                                طباعة الفاتورة
                            </button>
                            <button
                                onClick={() => setReceipt(null)}
                                className="flex-1 py-3 rounded-xl font-bold text-sm bg-white border border-[#D6D4CE] text-[#5C5950] hover:bg-[#EAE8E2] transition-all active:scale-95"
                            >
                                إغلاق
                            </button>
                        </div>

                    </div>
                </div>
            )}
        </div>
    )
}