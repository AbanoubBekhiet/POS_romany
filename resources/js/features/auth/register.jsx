import { useForm, usePage } from '@inertiajs/react'
import { Leaf, User, Store, Mail, Lock, CheckCircle2, Phone } from 'lucide-react'

export default function Register() {
    const { errors, flash } = usePage().props
    const { data, setData, post, processing } = useForm({
        store_name: '',
        phone: '',
        name: '',
        email: '',
        password: '',
        password_confirmation: '',
    })

    const handleSubmit = (e) => {
        e.preventDefault()
        post('/auth/register')
    }

    return (
        <div
            className="min-h-screen flex flex-col items-center justify-center p-4 sm:p-6"
            dir="rtl"
            style={{ backgroundColor: '#FAF9F6' }}
        >
            <div
                className="w-full max-w-lg rounded-3xl p-6 sm:p-8 transition-all duration-300 shadow-xl"
                style={{
                    backgroundColor: '#FFFFFF',
                    border: '1px solid #EAE8E2',
                    boxShadow: '0 4px 20px rgba(46, 50, 48, 0.05)',
                }}
            >
                {/* Brand / Logo */}
                <div className="flex flex-col items-center text-center mb-6">
                    <div
                        className="w-14 h-14 rounded-2xl flex items-center justify-center mb-4 shadow-md"
                        style={{ backgroundColor: '#2E5A44' }}
                    >
                        <Leaf className="w-7 h-7 text-white animate-pulse" />
                    </div>
                    <h1
                        className="text-2xl font-bold tracking-tight"
                        style={{ color: '#2E5A44', fontFamily: 'Literata, serif' }}
                    >
                        تهيئة النظام لأول مرة
                    </h1>
                    <p className="text-sm mt-1 font-medium" style={{ color: '#5C5950' }}>
                        يرجى إدخال اسم المتجر وإنشاء حساب المسؤول الرئيسي للبدء
                    </p>
                </div>

                {/* Validation / Errors */}
                {Object.keys(errors).length > 0 && (
                    <div
                        className="p-4 mb-5 rounded-xl text-sm font-semibold text-right space-y-1 animate-fade-in"
                        style={{ backgroundColor: '#FDEEEC', color: '#922B21', border: '1px solid #E8A09A' }}
                    >
                        {Object.values(errors).map((err, index) => (
                            <div key={index} className="flex items-center gap-2">
                                <span className="inline-block w-1.5 h-1.5 rounded-full bg-red-600"></span>
                                {err}
                            </div>
                        ))}
                    </div>
                )}

                {/* Form */}
                <form onSubmit={handleSubmit} className="space-y-5">
                    {/* Store Details Grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {/* Store Name */}
                        <div>
                            <label className="block text-xs font-bold mb-1.5" style={{ color: '#5C5950' }}>
                                اسم المتجر / النشاط التجاري
                            </label>
                            <div className="relative">
                                <input
                                    type="text"
                                    value={data.store_name}
                                    onChange={(e) => setData('store_name', e.target.value)}
                                    placeholder="مثال: متجر أبو الدهب للمستلزمات"
                                    className="w-full pl-4 pr-11 py-2.5 rounded-xl transition-all duration-200 focus:outline-none text-sm font-semibold"
                                    style={{
                                        backgroundColor: '#F4F3EF',
                                        border: '1px solid #E2E0DA',
                                        color: '#1A2D23',
                                    }}
                                    onFocus={(e) => {
                                        e.target.style.borderColor = '#2E5A44'
                                        e.target.style.boxShadow = '0 0 0 3px rgba(46,90,68,0.1)'
                                    }}
                                    onBlur={(e) => {
                                        e.target.style.borderColor = '#E2E0DA'
                                        e.target.style.boxShadow = 'none'
                                    }}
                                    required
                                />
                                <Store
                                    className="absolute right-4 top-1/2 -translate-y-1/2 w-4.5 h-4.5"
                                    style={{ color: '#B8B5AE' }}
                                />
                            </div>
                        </div>

                        {/* Phone Number */}
                        <div>
                            <label className="block text-xs font-bold mb-1.5" style={{ color: '#5C5950' }}>
                                رقم الهاتف
                            </label>
                            <div className="relative">
                                <input
                                    type="text"
                                    value={data.phone}
                                    onChange={(e) => setData('phone', e.target.value)}
                                    placeholder="مثال: 0100XXXXXXX"
                                    className="w-full pl-4 pr-11 py-2.5 rounded-xl transition-all duration-200 focus:outline-none text-sm font-semibold text-left"
                                    style={{
                                        backgroundColor: '#F4F3EF',
                                        border: '1px solid #E2E0DA',
                                        color: '#1A2D23',
                                    }}
                                    onFocus={(e) => {
                                        e.target.style.borderColor = '#2E5A44'
                                        e.target.style.boxShadow = '0 0 0 3px rgba(46,90,68,0.1)'
                                    }}
                                    onBlur={(e) => {
                                        e.target.style.borderColor = '#E2E0DA'
                                        e.target.style.boxShadow = 'none'
                                    }}
                                    required
                                />
                                <Phone
                                    className="absolute right-4 top-1/2 -translate-y-1/2 w-4.5 h-4.5"
                                    style={{ color: '#B8B5AE' }}
                                />
                            </div>
                        </div>
                    </div>

                    {/* Admin Name */}
                    <div>
                        <label className="block text-xs font-bold mb-1.5" style={{ color: '#5C5950' }}>
                            اسم المسؤول (المدير)
                        </label>
                        <div className="relative">
                            <input
                                type="text"
                                value={data.name}
                                onChange={(e) => setData('name', e.target.value)}
                                placeholder="مثال: أحمد أبو الدهب"
                                className="w-full pl-4 pr-11 py-2.5 rounded-xl transition-all duration-200 focus:outline-none text-sm font-semibold"
                                style={{
                                    backgroundColor: '#F4F3EF',
                                    border: '1px solid #E2E0DA',
                                    color: '#1A2D23',
                                }}
                                onFocus={(e) => {
                                    e.target.style.borderColor = '#2E5A44'
                                    e.target.style.boxShadow = '0 0 0 3px rgba(46,90,68,0.1)'
                                }}
                                onBlur={(e) => {
                                    e.target.style.borderColor = '#E2E0DA'
                                    e.target.style.boxShadow = 'none'
                                }}
                                required
                            />
                            <User
                                className="absolute right-4 top-1/2 -translate-y-1/2 w-4.5 h-4.5"
                                style={{ color: '#B8B5AE' }}
                            />
                        </div>
                    </div>

                    {/* Email */}
                    <div>
                        <label className="block text-xs font-bold mb-1.5" style={{ color: '#5C5950' }}>
                            البريد الإلكتروني
                        </label>
                        <div className="relative">
                            <input
                                type="email"
                                value={data.email}
                                onChange={(e) => setData('email', e.target.value)}
                                placeholder="admin@example.com"
                                className="w-full pl-4 pr-11 py-2.5 rounded-xl transition-all duration-200 focus:outline-none text-sm font-semibold text-left"
                                style={{
                                    backgroundColor: '#F4F3EF',
                                    border: '1px solid #E2E0DA',
                                    color: '#1A2D23',
                                }}
                                onFocus={(e) => {
                                    e.target.style.borderColor = '#2E5A44'
                                    e.target.style.boxShadow = '0 0 0 3px rgba(46,90,68,0.1)'
                                }}
                                onBlur={(e) => {
                                    e.target.style.borderColor = '#E2E0DA'
                                    e.target.style.boxShadow = 'none'
                                }}
                                required
                            />
                            <Mail
                                className="absolute right-4 top-1/2 -translate-y-1/2 w-4.5 h-4.5"
                                style={{ color: '#B8B5AE' }}
                            />
                        </div>
                    </div>

                    {/* Grid of Passwords */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {/* Password */}
                        <div>
                            <label className="block text-xs font-bold mb-1.5" style={{ color: '#5C5950' }}>
                                كلمة المرور
                            </label>
                            <div className="relative">
                                <input
                                    type="password"
                                    value={data.password}
                                    onChange={(e) => setData('password', e.target.value)}
                                    placeholder="••••••••"
                                    className="w-full pl-4 pr-11 py-2.5 rounded-xl transition-all duration-200 focus:outline-none text-sm font-semibold"
                                    style={{
                                        backgroundColor: '#F4F3EF',
                                        border: '1px solid #E2E0DA',
                                        color: '#1A2D23',
                                    }}
                                    onFocus={(e) => {
                                        e.target.style.borderColor = '#2E5A44'
                                        e.target.style.boxShadow = '0 0 0 3px rgba(46,90,68,0.1)'
                                    }}
                                    onBlur={(e) => {
                                        e.target.style.borderColor = '#E2E0DA'
                                        e.target.style.boxShadow = 'none'
                                    }}
                                    required
                                />
                                <Lock
                                    className="absolute right-4 top-1/2 -translate-y-1/2 w-4.5 h-4.5"
                                    style={{ color: '#B8B5AE' }}
                                />
                            </div>
                        </div>

                        {/* Confirm Password */}
                        <div>
                            <label className="block text-xs font-bold mb-1.5" style={{ color: '#5C5950' }}>
                                تأكيد كلمة المرور
                            </label>
                            <div className="relative">
                                <input
                                    type="password"
                                    value={data.password_confirmation}
                                    onChange={(e) => setData('password_confirmation', e.target.value)}
                                    placeholder="••••••••"
                                    className="w-full pl-4 pr-11 py-2.5 rounded-xl transition-all duration-200 focus:outline-none text-sm font-semibold"
                                    style={{
                                        backgroundColor: '#F4F3EF',
                                        border: '1px solid #E2E0DA',
                                        color: '#1A2D23',
                                    }}
                                    onFocus={(e) => {
                                        e.target.style.borderColor = '#2E5A44'
                                        e.target.style.boxShadow = '0 0 0 3px rgba(46,90,68,0.1)'
                                    }}
                                    onBlur={(e) => {
                                        e.target.style.borderColor = '#E2E0DA'
                                        e.target.style.boxShadow = 'none'
                                    }}
                                    required
                                />
                                <Lock
                                    className="absolute right-4 top-1/2 -translate-y-1/2 w-4.5 h-4.5"
                                    style={{ color: '#B8B5AE' }}
                                />
                            </div>
                        </div>
                    </div>

                    {/* Submit Button */}
                    <button
                        type="submit"
                        disabled={processing}
                        className="w-full py-3 rounded-xl font-bold text-white transition-all duration-200 hover:opacity-95 active:scale-[0.98] shadow-md disabled:opacity-50 flex items-center justify-center gap-2 mt-2"
                        style={{
                            backgroundColor: '#2E5A44',
                            boxShadow: '0 4px 12px rgba(46,90,68,0.25)',
                        }}
                    >
                        <CheckCircle2 className="w-5 h-5" />
                        {processing ? 'جاري إعداد النظام...' : 'حفظ وإعداد النظام للعمل'}
                    </button>
                </form>
            </div>

            {/* Footer */}
            <p className="text-[11px] mt-6 font-medium text-center" style={{ color: '#B8B5AE' }}>
                نظام إدارة نقاط البيع والمخازن الذكي © {new Date().getFullYear()}
            </p>
        </div>
    )
}
