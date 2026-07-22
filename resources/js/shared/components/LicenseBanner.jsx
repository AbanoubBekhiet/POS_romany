import { usePage, router } from '@inertiajs/react'
import { useForm } from '@inertiajs/react'
import { Key, Clock, X, ShieldAlert, CheckCircle, AlertCircle } from 'lucide-react'
import { useState } from 'react'

/**
 * LicenseBanner — renders a thin trial countdown bar at the top of every page.
 * When the trial expires, it overlays the full screen with a blocking modal.
 */
export default function LicenseBanner() {
    const { license, flash } = usePage().props
    const [dismissed, setDismissed] = useState(false)
    const [modalOpen, setModalOpen] = useState(false)
    const { data, setData, post, processing, errors, reset } = useForm({ key: '' })

    if (!license) return null

    const { has_access, is_activated, is_trial, trial_days_remaining, trial_total_days } = license

    const formatKey = (val) => {
        const clean = val.replace(/[^A-Za-z0-9]/g, '').toUpperCase()
        const chunks = clean.match(/.{1,4}/g) || []
        return chunks.join('-').slice(0, 19)
    }

    const handleActivate = (e) => {
        e.preventDefault()
        post('/license/activate', {
            onSuccess: () => {
                setModalOpen(false)
                reset()
            },
        })
    }

    // ── Trial active → show dismissible banner ──────────────────────────────
    if (is_trial && !is_activated && !dismissed) {
        const urgentColor = trial_days_remaining <= 1
        return (
            <>
                <div
                    className="w-full px-4 py-2 flex items-center justify-between gap-3 text-xs font-bold"
                    style={{
                        backgroundColor: urgentColor ? '#FEF2F2' : '#FEF9EE',
                        borderBottom: `1.5px solid ${urgentColor ? '#FCA5A5' : '#F59E0B50'}`,
                        color: urgentColor ? '#991B1B' : '#92400E',
                    }}
                    dir="rtl"
                >
                    <div className="flex items-center gap-2 flex-1">
                        <Clock className="w-3.5 h-3.5 flex-shrink-0" style={{ color: urgentColor ? '#EF4444' : '#D97706' }} />
                        <span>
                            نسخة تجريبية مجانية — متبقي{' '}
                            <strong>{trial_days_remaining} {trial_days_remaining === 1 ? 'يوم' : 'أيام'}</strong>
                            {' '}من أصل {trial_total_days}
                        </span>
                    </div>
                    <div className="flex items-center gap-2">
                        <button
                            onClick={() => setModalOpen(true)}
                            className="px-3 py-1 rounded-lg text-white text-xs font-bold transition-all hover:opacity-90 flex items-center gap-1"
                            style={{ backgroundColor: urgentColor ? '#DC2626' : '#D97706' }}
                        >
                            <Key className="w-3 h-3" />
                            تفعيل الآن
                        </button>
                        <button
                            onClick={() => setDismissed(true)}
                            className="p-0.5 rounded opacity-60 hover:opacity-100 transition-opacity"
                        >
                            <X className="w-3.5 h-3.5" />
                        </button>
                    </div>
                </div>

                {modalOpen && <ActivationModal
                    data={data}
                    setData={setData}
                    errors={errors}
                    processing={processing}
                    flash={flash}
                    formatKey={formatKey}
                    handleActivate={handleActivate}
                    onClose={() => setModalOpen(false)}
                />}
            </>
        )
    }

    // ── Trial expired and not activated → full blocking overlay ────────────
    if (!has_access && !is_activated) {
        return (
            <div
                className="fixed inset-0 z-[9999] flex items-center justify-center p-4"
                style={{ background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(8px)' }}
                dir="rtl"
            >
                <div
                    className="w-full max-w-md rounded-3xl shadow-2xl overflow-hidden"
                    style={{ backgroundColor: '#fff' }}
                >
                    <div className="h-1.5" style={{ background: 'linear-gradient(90deg, #DC2626, #EF4444, #DC2626)' }} />
                    <div className="p-8 text-center">
                        <div
                            className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4"
                            style={{ background: 'linear-gradient(135deg, #DC2626, #EF4444)' }}
                        >
                            <ShieldAlert className="w-8 h-8 text-white" />
                        </div>
                        <h2 className="text-xl font-black mb-2" style={{ color: '#1A2D23' }}>
                            انتهت الفترة التجريبية
                        </h2>
                        <p className="text-sm mb-6" style={{ color: '#7C7870' }}>
                            أدخل كود التفعيل لمواصلة استخدام البرنامج بدون قيود
                        </p>
                        <ActivationForm
                            data={data}
                            setData={setData}
                            errors={errors}
                            processing={processing}
                            flash={flash}
                            formatKey={formatKey}
                            handleActivate={handleActivate}
                        />
                    </div>
                </div>
            </div>
        )
    }

    return null
}

function ActivationModal({ data, setData, errors, processing, flash, formatKey, handleActivate, onClose }) {
    return (
        <div
            className="fixed inset-0 z-[9999] flex items-center justify-center p-4"
            style={{ backgroundColor: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)' }}
            onClick={e => e.target === e.currentTarget && onClose()}
            dir="rtl"
        >
            <div className="w-full max-w-md rounded-3xl bg-white shadow-2xl overflow-hidden">
                <div className="h-1.5" style={{ background: 'linear-gradient(90deg, #2E5A44, #5A9E7B, #2E5A44)' }} />
                <div className="p-7">
                    <div className="flex items-start justify-between mb-5">
                        <div className="flex items-center gap-3">
                            <div
                                className="w-10 h-10 rounded-xl flex items-center justify-center"
                                style={{ background: 'linear-gradient(135deg, #2E5A44, #5A9E7B)' }}
                            >
                                <Key className="w-5 h-5 text-white" />
                            </div>
                            <div>
                                <h3 className="font-black text-base" style={{ color: '#1A2D23' }}>تفعيل البرنامج</h3>
                                <p className="text-xs" style={{ color: '#9A978F' }}>أدخل كود التفعيل من المطوّر</p>
                            </div>
                        </div>
                        <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-[#F4F3EF] transition-colors">
                            <X className="w-4 h-4 text-[#9A978F]" />
                        </button>
                    </div>
                    <ActivationForm
                        data={data}
                        setData={setData}
                        errors={errors}
                        processing={processing}
                        flash={flash}
                        formatKey={formatKey}
                        handleActivate={handleActivate}
                    />
                </div>
            </div>
        </div>
    )
}

function ActivationForm({ data, setData, errors, processing, flash, formatKey, handleActivate }) {
    const { license } = usePage().props
    const [copied, setCopied] = useState(false)

    const copyMachineId = () => {
        if (license?.machine_id) {
            navigator.clipboard.writeText(license.machine_id)
            setCopied(true)
            setTimeout(() => setCopied(false), 2000)
        }
    }

    return (
        <form onSubmit={handleActivate} className="space-y-4">
            {/* Device ID Display Box */}
            {license?.machine_id && (
                <div className="rounded-xl p-3 bg-[#FAF9F6] border border-[#EAE8E2] text-center space-y-1">
                    <span className="text-[11px] font-bold text-[#7C7870]">رمز جهازك (Machine ID):</span>
                    <div className="flex items-center justify-center gap-2">
                        <span className="font-mono font-bold text-sm text-[#1A2D23] bg-[#EEF4F1] px-2.5 py-0.5 rounded-lg border border-[#ADCBBB]">
                            {license.machine_id}
                        </span>
                        <button
                            type="button"
                            onClick={copyMachineId}
                            className="px-2 py-1 text-xs font-bold rounded-lg bg-[#2E5A44] text-white hover:opacity-90 transition-opacity"
                        >
                            {copied ? 'تم النسخ ✓' : 'نسخ الرمز'}
                        </button>
                    </div>
                    <p className="text-[10px] text-[#9A978F]">أرسل هذا الرمز للمطور للحصول على كود التفعيل المخصص لجهازك</p>
                </div>
            )}

            {flash?.success && (
                <div className="rounded-xl p-3 flex items-center gap-2" style={{ backgroundColor: '#EBF5EF' }}>
                    <CheckCircle className="w-4 h-4" style={{ color: '#2E5A44' }} />
                    <span className="text-sm font-bold" style={{ color: '#1A2D23' }}>{flash.success}</span>
                </div>
            )}

            <div>
                <input
                    type="text"
                    placeholder="XXXX-XXXX-XXXX-XXXX"
                    value={data.key}
                    onChange={e => setData('key', formatKey(e.target.value))}
                    className="w-full text-center px-4 py-3.5 rounded-xl font-mono font-black text-lg tracking-[0.2em] focus:outline-none"
                    style={{
                        backgroundColor: '#F4F3EF',
                        border: errors.key ? '2px solid #EF4444' : '2px solid #E2E0DA',
                        color: '#1A2D23',
                    }}
                    maxLength={19}
                    autoComplete="off"
                    spellCheck={false}
                    autoFocus
                />
                {errors.key && (
                    <p className="text-xs text-red-500 mt-1.5 flex items-center gap-1">
                        <AlertCircle className="w-3 h-3" />
                        {errors.key}
                    </p>
                )}
            </div>

            <button
                type="submit"
                disabled={processing || !data.key}
                className="w-full py-3.5 rounded-xl font-black text-sm text-white transition-all hover:opacity-90 disabled:opacity-50 flex items-center justify-center gap-2"
                style={{ background: 'linear-gradient(135deg, #2E5A44, #3D7A5E)' }}
            >
                <Key className="w-4 h-4" />
                {processing ? 'جارٍ التحقق...' : 'تفعيل البرنامج الآن'}
            </button>
        </form>
    )
}
