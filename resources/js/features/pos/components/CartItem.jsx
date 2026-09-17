import { useState, useEffect } from 'react'
import { ChevronDown, ChevronUp, Trash2 } from 'lucide-react'

export default function CartItem({ item, onIncrement, onDecrement, onQuantityChange, onRemove, onPriceChange }) {
    const [isEditing, setIsEditing] = useState(false)
    const [tempPrice, setTempPrice] = useState(item.price)
    const [tempQty, setTempQty] = useState(item.quantity)

    useEffect(() => {
        setTempQty(item.quantity)
    }, [item.quantity])

    useEffect(() => {
        setTempPrice(item.price)
    }, [item.price])

    const handlePriceBlur = () => {
        const val = parseFloat(tempPrice)
        if (!isNaN(val) && val >= 0) {
            onPriceChange(item.id, val)
        } else {
            setTempPrice(item.price)
        }
    }

    const handleQtyChange = (e) => {
        const valStr = e.target.value
        setTempQty(valStr)
        const val = parseInt(valStr, 10)
        if (!isNaN(val) && val > 0) onQuantityChange(item.id, val)
    }

    const handleQtyBlur = () => {
        const val = parseInt(tempQty, 10)
        if (isNaN(val) || val <= 0) onRemove(item.id)
        else onQuantityChange(item.id, val)
    }

    return (
        <tr className="hover:bg-[#FAF9F6] transition-colors group">
            {/* Name */}
            <td className="px-2 py-3 max-w-[140px]">
                <p className="text-sm font-bold text-[#1A2D23] truncate leading-tight" title={item.name}>{item.name}</p>
            </td>

            {/* Unit */}
            <td className="px-2 py-3 text-center">
                {item.unit ? (
                    <span className="text-[10px] font-bold bg-[#D5E6DC] text-[#2E5A44] px-1.5 py-0.5 rounded-full inline-block">
                        {item.unit}
                    </span>
                ) : <span className="text-[#9A978F] text-xs">-</span>}
            </td>

            {/* Price (editable) */}
            <td className="px-2 py-3">
                <div className="flex items-center justify-end gap-1">
                    <input
                        type="number"
                        value={tempPrice}
                        onChange={(e) => setTempPrice(e.target.value)}
                        onBlur={handlePriceBlur}
                        onKeyDown={(e) => e.key === 'Enter' && e.target.blur()}
                        className="w-16 text-right text-xs font-bold text-[#1A2D23] bg-transparent border-b border-transparent hover:border-[#E2E0DA] focus:border-[#2E5A44] focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                        min="0" step="0.01"
                    />
                    <span className="text-xs text-[#9A978F] whitespace-nowrap">ج</span>
                </div>
            </td>

            {/* Quantity */}
            <td className="px-2 py-3">
                <div className="flex items-center justify-center gap-1">
                    <button
                        onClick={() => onDecrement(item.id)}
                        className="w-6 h-6 rounded bg-[#EAE8E2] hover:bg-[#D6D4CE] flex items-center justify-center transition-colors"
                    >
                        <ChevronDown className="w-3 h-3 text-[#5C5950]" />
                    </button>
                    <input
                        type="number"
                        value={tempQty}
                        onChange={handleQtyChange}
                        onBlur={handleQtyBlur}
                        onKeyDown={(e) => e.key === 'Enter' && e.target.blur()}
                        className="w-8 text-center text-xs font-bold text-[#1A2D23] bg-transparent border-b border-transparent hover:border-[#E2E0DA] focus:border-[#2E5A44] focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                    />
                    <button
                        onClick={() => onIncrement(item.id)}
                        className="w-6 h-6 rounded bg-[#D5E6DC] hover:bg-[#B9D8C6] flex items-center justify-center transition-colors"
                    >
                        <ChevronUp className="w-3 h-3 text-[#2E5A44]" />
                    </button>
                </div>
            </td>

            {/* Total */}
            <td className="px-2 py-3 text-left">
                <span className="text-sm font-bold text-[#1A2D23] whitespace-nowrap tabular-nums block">
                    {(item.price * item.quantity).toFixed(2)} ج
                </span>
            </td>

            {/* Delete */}
            <td className="px-1 py-3 text-left">
                <button
                    onClick={() => onRemove(item.id)}
                    className="p-1 rounded opacity-0 group-hover:opacity-100 hover:bg-[#FDEEEC] transition-all"
                    title="حذف"
                >
                    <Trash2 className="w-3.5 h-3.5 text-[#C0392B]" />
                </button>
            </td>
        </tr>
    )
}
