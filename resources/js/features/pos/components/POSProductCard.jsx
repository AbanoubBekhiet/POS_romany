export default function POSProductCard({ product, onAdd }) {
    return (
        <button
            onClick={() => onAdd(product)}
            disabled={product.stock === 0}
            className={`
                w-full text-right bg-white rounded-lg border border-[#EAE8E2] px-2.5 py-1.5
                transition-all duration-150 flex flex-row items-center justify-between gap-2
                ${product.stock === 0
                    ? 'opacity-40 cursor-not-allowed'
                    : 'hover:border-[#ADCBBB] hover:shadow-sm active:scale-[0.97] cursor-pointer hover:bg-[#F7FAF8]'
                }
            `}
            dir="rtl"
        >
            {/* Product info */}
            <div className="flex flex-col gap-0.5 flex-1 min-w-0">
                <p className="text-sm font-bold text-[#1A2D23] leading-snug truncate text-right">{product.name}</p>
                
                <div className="flex items-center gap-1.5 flex-wrap">
                    {product.unit && (
                        <span className="text-[10px] font-bold bg-[#D5E6DC] text-[#2E5A44] px-1.5 py-0.5 rounded-full leading-tight whitespace-nowrap">
                            {product.unit}
                        </span>
                    )}
                    {product.stock === 0 ? (
                        <span className="text-[10px] font-bold bg-[#FDEEEC] text-[#C0392B] px-1.5 py-0.5 rounded-full leading-tight whitespace-nowrap">نفذ</span>
                    ) : product.stock <= 5 ? (
                        <span className="text-[10px] font-bold bg-[#FEF3CD] text-[#B7860B] px-1.5 py-0.5 rounded-full leading-tight whitespace-nowrap">بقي {product.stock}</span>
                    ) : (
                        <span className="text-[10px] text-[#9A978F] bg-[#F4F3EF] px-1.5 py-0.5 rounded-full leading-tight whitespace-nowrap">{product.stock}</span>
                    )}
                </div>
            </div>

            {/* Price */}
            <div className="flex-shrink-0 mr-2">
                <span className="text-sm font-bold text-[#2E5A44] leading-tight">{product.price.toFixed(2)} ج</span>
            </div>
        </button>
    )
}
