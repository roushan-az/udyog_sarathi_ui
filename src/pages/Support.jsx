import React, { useEffect, useState } from 'react'
import {
  ClipboardEdit, Lightbulb, HelpCircle, MonitorPlay, MessageCircle, Phone, ArrowRight, Info, X, Send,
} from 'lucide-react'
import Layout from '../components/layout/Layout'
import MobileHeader from '../components/layout/MobileHeader'
import { useApp } from '../context/AppContext'
import { udyogApi } from '../api/udyogApi'

const C = {
  green: '#14612e',
  greenInk: '#15803d',
  label: '#1e3a8a',
  blue: '#2563eb',
  blueBtn: '#1d4ed8',
  text: '#1f2937',
  muted: '#6b7280',
  border: '#e5e8ed',
}
const PAD = 'clamp(12px, 4vw, 28px)'

const OPTIONS = [
  { icon: HelpCircle, title: 'सहायता लेख', desc: 'उपयोग गाइड और FAQ' },
  { icon: MonitorPlay, title: 'वीडियो ट्यूटोरियल', desc: 'वीडियो देखकर सीखें' },
  { icon: MessageCircle, title: 'लाइव चैट', desc: 'हमसे बात करें' },
  { icon: Phone, title: 'कॉल करें', desc: '1800-123-4567' },
]

const CARDS = [
  {
    key: 'COMPLAINT',
    bg: '#f3f6ff', border: '#dfe6f7',
    icon: ClipboardEdit, iconColor: C.blue, titleColor: C.label,
    title: 'A) शिकायत दर्ज करें', sub: '(Shikayat Darj Kare)',
    desc: 'ऐप या किसी समस्या के बारे में अपनी शिकायत हमें भेजें।',
    btn: 'शिकायत दर्ज करें', btnBg: C.blueBtn,
  },
  {
    key: 'SUGGESTION',
    bg: '#f2faf4', border: '#d9ecde',
    icon: Lightbulb, iconColor: C.greenInk, titleColor: C.greenInk,
    title: 'B) गुणवत्ता सुधार का सुझाव दें', sub: '(Gunwatta Sudhar Ka Sujhao De)',
    desc: 'ऐप को और बेहतर बनाने के लिए अपना सुझाव हमें भेजें।',
    btn: 'सुझाव भेजें', btnBg: C.green,
  },
]

export default function Support() {
  const { pushToast } = useApp()
  const [tickets, setTickets] = useState([])
  const [modalType, setModalType] = useState(null) // 'COMPLAINT' | 'SUGGESTION' | null
  const [subject, setSubject] = useState('')
  const [message, setMessage] = useState('')
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')

  const loadTickets = () => {
    udyogApi.listTickets()
      .then((res) => setTickets(Array.isArray(res) ? res : (res?.items || res?.tickets || [])))
      .catch(() => {})
  }

  useEffect(() => { loadTickets() }, [])

  const openModal = (type) => {
    setModalType(type)
    setSubject('')
    setMessage('')
    setFormError('')
  }

  const submitTicket = async (e) => {
    e.preventDefault()
    if (!subject.trim() || !message.trim() || saving) return
    setSaving(true)
    setFormError('')
    try {
      await udyogApi.createTicket({
        ticket_type: modalType,
        subject: subject.trim(),
        message: message.trim(),
      })
      pushToast(modalType === 'COMPLAINT' ? 'आपकी शिकायत दर्ज हो गई है' : 'आपका सुझाव भेज दिया गया है', 'success')
      setModalType(null)
      loadTickets()
    } catch (err) {
      setFormError(err.message || 'अनुरोध भेजने में त्रुटि हुई।')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Layout title="सपोर्ट / हेल्प" subtitle="हम आपकी सहायता के लिए हमेशा तैयार हैं">
      <div className="hidden lg:block">
        <div className="pb-5 mb-6" style={{ borderBottom: `1px solid ${C.border}` }}>
          <h1 className="text-[28px] font-bold leading-tight" style={{ color: C.label }}>सपोर्ट / हेल्प (Support &amp; Help)</h1>
          <p className="text-[14.5px] mt-2" style={{ color: C.muted }}>हम आपकी सहायता के लिए हमेशा तैयार हैं</p>
        </div>

        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-6">
            {CARDS.map((c) => (
              <div key={c.key} className="rounded-xl flex flex-col items-center text-center px-8 pt-6 pb-8" style={{ background: c.bg, border: `1px solid ${c.border}` }}>
                <span className="w-24 h-24 rounded-full bg-white flex items-center justify-center border">
                  <c.icon size={48} strokeWidth={1.4} style={{ color: c.iconColor }} />
                </span>
                <h3 className="text-[20px] font-bold mt-5" style={{ color: c.titleColor }}>{c.title}</h3>
                <p className="text-[15px] font-semibold mt-1" style={{ color: c.titleColor }}>{c.sub}</p>
                <p className="text-[14px] mt-4 mb-6" style={{ color: C.text }}>{c.desc}</p>
                <button type="button" onClick={() => openModal(c.key)} className="mt-auto inline-flex items-center justify-center gap-2 h-12 px-8 rounded-lg text-[16px] font-semibold text-white" style={{ background: c.btnBg }}>
                  {c.btn} <ArrowRight size={18} />
                </button>
              </div>
            ))}
          </div>

          {tickets.length > 0 && (
            <div className="rounded-xl bg-white p-5 border" style={{ borderColor: C.border }}>
              <h3 className="text-[15px] font-bold mb-3" style={{ color: C.label }}>आपके दर्ज अनुरोध ({tickets.length})</h3>
              <ul className="space-y-2 text-sm">
                {tickets.slice(0, 5).map((t) => (
                  <li key={t.id} className="flex items-center justify-between rounded-lg border px-3.5 py-2.5" style={{ borderColor: C.border }}>
                    <div>
                      <p className="font-semibold text-slate-800">{t.subject}</p>
                      <p className="text-xs text-slate-500">{t.message}</p>
                    </div>
                    <span className="text-xs font-bold px-2.5 py-1 rounded bg-emerald-50 text-emerald-700">{t.status || 'OPEN'}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="rounded-xl bg-white px-6 py-5 border" style={{ borderColor: C.border }}>
            <h3 className="text-[16px] font-bold mb-4" style={{ color: C.label }}>अन्य सहायता विकल्प</h3>
            <div className="grid grid-cols-4 gap-4">
              {OPTIONS.map((o) => (
                <div key={o.title} className="flex items-center gap-3">
                  <o.icon size={32} strokeWidth={1.5} style={{ color: C.blue }} />
                  <div>
                    <p className="text-sm font-semibold" style={{ color: C.label }}>{o.title}</p>
                    <p className="text-xs" style={{ color: C.muted }}>{o.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* MOBILE */}
      <div className="lg:hidden fixed inset-x-0 top-0 bottom-[56px] z-30 mx-auto w-full max-w-[900px] bg-white flex flex-col overflow-hidden">
        <MobileHeader />
        <main className="flex-1 overflow-y-auto pt-1 pb-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" style={{ paddingInline: PAD }}>
          <div className="text-center mb-4">
            <span className="inline-flex items-center rounded-md px-3 py-1 text-xs font-bold text-white" style={{ background: C.green }}>SCR-015</span>
            <h1 className="font-bold text-lg mt-2" style={{ color: C.label }}>सपोर्ट / हेल्प</h1>
          </div>
          <div className="space-y-3">
            {CARDS.map((c) => (
              <div key={c.key} className="rounded-xl p-4 text-center" style={{ background: c.bg, border: `1px solid ${c.border}` }}>
                <h2 className="font-bold text-base" style={{ color: c.titleColor }}>{c.title}</h2>
                <p className="text-xs mt-1 mb-3" style={{ color: C.text }}>{c.desc}</p>
                <button type="button" onClick={() => openModal(c.key)} className="w-full h-11 rounded-lg text-white text-sm font-semibold inline-flex items-center justify-center gap-2" style={{ background: c.btnBg }}>
                  {c.btn} <ArrowRight size={16} />
                </button>
              </div>
            ))}
          </div>
        </main>
      </div>

      {/* TICKET MODAL */}
      {modalType && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white shadow-xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b">
              <h3 className="font-bold text-[#1e3a8a]">
                {modalType === 'COMPLAINT' ? 'शिकायत दर्ज करें' : 'सुझाव भेजें'}
              </h3>
              <button type="button" onClick={() => setModalType(null)}><X size={20} /></button>
            </div>
            <form onSubmit={submitTicket} className="p-5 space-y-3">
              <div>
                <label className="text-xs font-bold block mb-1">विषय (Subject) *</label>
                <input value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="संक्षिप्त विषय लिखें" className="w-full h-10 rounded-lg border px-3 text-sm" />
              </div>
              <div>
                <label className="text-xs font-bold block mb-1">विवरण (Message) *</label>
                <textarea rows={4} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="अपना संदेश विस्तार से लिखें" className="w-full rounded-lg border px-3 py-2 text-sm resize-none" />
              </div>
              {formError && <p className="text-xs text-red-600">{formError}</p>}
              <div className="flex justify-end gap-2 pt-2 border-t">
                <button type="button" onClick={() => setModalType(null)} className="h-10 px-4 rounded-lg border text-sm font-semibold">रद्द करें</button>
                <button type="submit" disabled={saving || !subject.trim() || !message.trim()} className="h-10 px-5 rounded-lg text-white text-sm font-semibold inline-flex items-center gap-1.5 disabled:opacity-50" style={{ background: C.green }}>
                  <Send size={15} /> {saving ? 'भेज रहे हैं...' : 'भेजें'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </Layout>
  )
}