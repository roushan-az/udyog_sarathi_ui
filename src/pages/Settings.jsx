import React, { useEffect, useState } from 'react'
import { ChevronRight, Store, FileText, Landmark, User, Lock, CloudUpload, Headset, Info, X, Save, Plus } from 'lucide-react'
import Layout from '../components/layout/Layout'
import MobileHeader from '../components/layout/MobileHeader'
import { useApp } from '../context/AppContext'
import { udyogApi } from '../api/udyogApi'

const C = {
  green: '#14612e',
  label: '#1e3a8a',
  text: '#1f2937',
  muted: '#6b7280',
  border: '#e5e8ed',
}
const cl = (min, vw, max) => `clamp(${min}px, ${vw}vw, ${max}px)`
const PAD = 'clamp(12px, 4vw, 28px)'

const TONES = {
  blue: { tile: '#eaf1ff', ink: '#2563eb' },
  green: { tile: '#e6f4ea', ink: '#15803d' },
  orange: { tile: '#fff3dc', ink: '#f59e0b' },
  purple: { tile: '#f0e9fd', ink: '#7c3aed' },
  teal: { tile: '#e3f4f2', ink: '#0d9488' },
  red: { tile: '#fff0e8', ink: '#f97316' },
}

const SETTINGS = [
  { n: 1, kind: 'store', title: 'व्यवसाय की जानकारी', desc: 'नाम, पता, GST नंबर और अन्य जानकारी', descM: 'नाम, पता, GST नंबर, संपर्क जानकारी', tone: 'blue' },
  { n: 2, kind: 'bill', title: 'बिल सेटिंग', desc: 'बिल लेआउट, लोगो, बिल प्रीफ़िक्स, प्रिंट सेटिंग', descM: 'बिल लेआउट, लोगो, बिल प्रीफिक्स', tone: 'green' },
  { n: 3, kind: 'bank', title: 'बैंक खाते', desc: 'बैंक खाता जोड़ें, डिफॉल्ट बैंक, UPI QR कोड', descM: 'बैंक खाता जोड़ें, डिफॉल्ट बैंक', tone: 'orange' },
  { n: 4, kind: 'user', title: 'उपयोगकर्ता एवं सुरक्षा', desc: 'पासवर्ड बदलें, PIN सेट करें', descM: 'पासवर्ड, PIN, सुरक्षा', tone: 'purple' },
  { n: 5, kind: 'backup', title: 'Backup & Restore', desc: 'डेटा बैकअप लें, रिस्टोर करें, डेटा एक्सपोर्ट करें', descM: 'डेटा बैकअप लें, एक्सपोर्ट करें', tone: 'teal' },
  { n: 6, kind: 'help', title: 'सहायता एवं जानकारी', desc: 'संपर्क करें, ऐप संस्करण, गोपनीयता नीति', descM: 'संपर्क करें, ऐप संस्करण', tone: 'red' },
]

function TileIcon({ kind, ink, size = 40 }) {
  const p = { strokeWidth: 1.6, style: { color: ink, width: size, height: size } }
  switch (kind) {
    case 'store': return <Store {...p} />
    case 'bill': return <FileText {...p} />
    case 'bank': return <Landmark {...p} />
    case 'user': return <User {...p} />
    case 'backup': return <CloudUpload {...p} />
    default: return <Headset {...p} />
  }
}

export default function Settings() {
  const { company, setCompany, pushToast } = useApp()
  const [activeModal, setActiveModal] = useState(null) // 'store' | 'bank' | null
  const [accounts, setAccounts] = useState([])
  const [saving, setSaving] = useState(false)
  const [modalError, setModalError] = useState('')

  // Company edit form
  const [form, setForm] = useState({
    name: '', owner_name: '', mobile: '', address: '', city: '', state: '', pincode: '', gst_number: '', pan_number: '',
  })
  // New bank account form
  const [bankName, setBankName] = useState('')
  const [openingBal, setOpeningBal] = useState('0')

  const openSetting = (s) => {
    setModalError('')
    if (s.kind === 'store') {
      setForm({
        name: company?.name || '',
        owner_name: company?.owner_name || '',
        mobile: company?.owner_mobile || company?.mobile || '',
        address: company?.address || '',
        city: company?.city || '',
        state: company?.state || '',
        pincode: company?.pincode || '',
        gst_number: company?.gst_number || '',
        pan_number: company?.pan_number || '',
      })
      setActiveModal('store')
    } else if (s.kind === 'bank') {
      udyogApi.listAccounts()
        .then((res) => setAccounts(Array.isArray(res) ? res : (res?.items || res?.accounts || [])))
        .catch(() => {})
      setActiveModal('bank')
    } else {
      pushToast(`${s.title} जल्द ही उपलब्ध होगी`, 'info')
    }
  }

  const saveCompany = async (e) => {
    e.preventDefault()
    if (!form.name.trim() || saving) return
    setSaving(true)
    setModalError('')
    try {
      const updated = await udyogApi.updateCompany({
        name: form.name.trim(),
        owner_name: form.owner_name.trim(),
        address: form.address.trim() || null,
        city: form.city.trim() || null,
        state: form.state.trim() || null,
        pincode: form.pincode.trim() || null,
        gst_number: form.gst_number.trim().toUpperCase() || null,
        pan_number: form.pan_number.trim().toUpperCase() || null,
      })
      if (setCompany) setCompany(updated)
      pushToast('व्यवसाय की जानकारी अपडेट हो गई', 'success')
      setActiveModal(null)
    } catch (err) {
      setModalError(err.message || 'अपडेट करने में त्रुटि हुई।')
    } finally {
      setSaving(false)
    }
  }

  const addBankAccount = async (e) => {
    e.preventDefault()
    if (!bankName.trim() || saving) return
    setSaving(true)
    setModalError('')
    try {
      await udyogApi.createAccount({
        name: bankName.trim(),
        account_type: 'BANK',
        balance: Number(openingBal || 0),
      })
      setBankName('')
      setOpeningBal('0')
      const res = await udyogApi.listAccounts()
      setAccounts(Array.isArray(res) ? res : (res?.items || res?.accounts || []))
      pushToast('बैंक खाता जोड़ा गया', 'success')
    } catch (err) {
      setModalError(err.message || 'बैंक खाता जोड़ने में त्रुटि हुई।')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Layout title="सेटिंग्स" subtitle="अपने व्यवसाय और ऐप की सेटिंग्स प्रबंधित करें">
      <div className="hidden lg:block">
        <div className="pb-5 mb-5" style={{ borderBottom: `1px solid ${C.border}` }}>
          <h1 className="text-[28px] font-bold leading-tight" style={{ color: C.label }}>सेटिंग्स (Settings)</h1>
          <p className="text-[14.5px] mt-2" style={{ color: C.muted }}>अपने व्यवसाय और ऐप की सेटिंग्स प्रबंधित करें</p>
        </div>

        <div className="space-y-4">
          {SETTINGS.map((s) => {
            const t = TONES[s.tone]
            return (
              <button key={s.n} type="button" onClick={() => openSetting(s)} className="w-full flex items-center gap-8 rounded-xl bg-white p-3 pr-7 text-left hover:shadow-md" style={{ border: `1px solid ${C.border}`, minHeight: 96 }}>
                <span className="w-16 h-16 rounded-xl flex items-center justify-center shrink-0" style={{ background: t.tile }}>
                  <TileIcon kind={s.kind} ink={t.ink} size={34} />
                </span>
                <div className="flex-1 min-w-0">
                  <p className="text-[17px] font-semibold" style={{ color: C.label }}><span className="mr-2">{s.n}.</span>{s.title}</p>
                  <p className="text-[13.5px] mt-1" style={{ color: C.muted }}>{s.desc}</p>
                </div>
                <ChevronRight size={22} />
              </button>
            )
          })}
        </div>
      </div>

      {/* MOBILE */}
      <div className="lg:hidden fixed inset-x-0 top-0 bottom-[56px] z-30 mx-auto w-full max-w-[900px] bg-white flex flex-col overflow-hidden">
        <MobileHeader />
        <main className="flex-1 overflow-y-auto pt-1 pb-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" style={{ paddingInline: PAD }}>
          <div className="text-center mb-3">
            <span className="inline-flex items-center rounded-md px-3 py-1 text-xs font-bold text-white" style={{ background: C.green }}>SCR-014</span>
            <h1 className="font-bold text-lg mt-2" style={{ color: C.label }}>सेटिंग्स (Settings)</h1>
          </div>
          <ul className="space-y-2.5">
            {SETTINGS.map((s) => {
              const t = TONES[s.tone]
              return (
                <li key={s.n}>
                  <button type="button" onClick={() => openSetting(s)} className="w-full flex items-center gap-3 rounded-xl bg-white p-3 text-left border" style={{ borderColor: C.border }}>
                    <span className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0" style={{ background: t.tile }}>
                      <TileIcon kind={s.kind} ink={t.ink} size={24} />
                    </span>
                    <span className="flex-1 min-w-0">
                      <span className="block font-semibold text-sm" style={{ color: C.label }}>{s.n}. {s.title}</span>
                      <span className="block text-xs mt-0.5" style={{ color: C.muted }}>{s.descM}</span>
                    </span>
                    <ChevronRight size={18} />
                  </button>
                </li>
              )
            })}
          </ul>
        </main>
      </div>

      {/* MODAL: Company Info */}
      {activeModal === 'store' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white shadow-xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b">
              <h3 className="font-bold text-[#1e3a8a]">व्यवसाय की जानकारी अपडेट करें</h3>
              <button type="button" onClick={() => setActiveModal(null)}><X size={20} /></button>
            </div>
            <form onSubmit={saveCompany} className="p-5 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div><label className="text-xs font-bold block mb-1">कंपनी का नाम *</label><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full h-10 rounded-lg border px-3 text-sm" /></div>
                <div><label className="text-xs font-bold block mb-1">मालिक का नाम *</label><input value={form.owner_name} onChange={(e) => setForm({ ...form, owner_name: e.target.value })} className="w-full h-10 rounded-lg border px-3 text-sm" /></div>
                <div className="sm:col-span-2"><label className="text-xs font-bold block mb-1">पता</label><input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="w-full h-10 rounded-lg border px-3 text-sm" /></div>
                <div><label className="text-xs font-bold block mb-1">शहर</label><input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="w-full h-10 rounded-lg border px-3 text-sm" /></div>
                <div><label className="text-xs font-bold block mb-1">पिन कोड</label><input value={form.pincode} maxLength={6} onChange={(e) => setForm({ ...form, pincode: e.target.value })} className="w-full h-10 rounded-lg border px-3 text-sm" /></div>
                <div><label className="text-xs font-bold block mb-1">GST नंबर</label><input value={form.gst_number} maxLength={15} onChange={(e) => setForm({ ...form, gst_number: e.target.value.toUpperCase() })} className="w-full h-10 rounded-lg border px-3 text-sm" /></div>
                <div><label className="text-xs font-bold block mb-1">PAN नंबर</label><input value={form.pan_number} maxLength={10} onChange={(e) => setForm({ ...form, pan_number: e.target.value.toUpperCase() })} className="w-full h-10 rounded-lg border px-3 text-sm" /></div>
              </div>
              {modalError && <p className="text-xs text-red-600">{modalError}</p>}
              <div className="flex justify-end gap-2 pt-3 border-t">
                <button type="button" onClick={() => setActiveModal(null)} className="h-10 px-4 rounded-lg border text-sm font-semibold">रद्द करें</button>
                <button type="submit" disabled={saving || !form.name.trim()} className="h-10 px-5 rounded-lg text-white text-sm font-semibold inline-flex items-center gap-1.5 disabled:opacity-50" style={{ background: C.green }}>
                  <Save size={15} /> {saving ? 'सेव...' : 'सेव करें'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Bank Accounts */}
      {activeModal === 'bank' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white shadow-xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b">
              <h3 className="font-bold text-[#1e3a8a]">बैंक एवं नकद खाते</h3>
              <button type="button" onClick={() => setActiveModal(null)}><X size={20} /></button>
            </div>
            <div className="p-5 space-y-4">
              <ul className="space-y-2 max-h-48 overflow-y-auto">
                {accounts.map((a) => (
                  <li key={a.id} className="flex items-center justify-between rounded-lg border px-3 py-2 text-sm">
                    <span className="font-semibold">{a.name}</span>
                    <span className="text-xs font-bold text-emerald-700">₹ {Number(a.balance || 0).toLocaleString('en-IN')}</span>
                  </li>
                ))}
              </ul>
              <form onSubmit={addBankAccount} className="space-y-2.5 pt-3 border-t">
                <p className="text-xs font-bold text-[#1e3a8a]">नया बैंक खाता जोड़ें</p>
                <input value={bankName} onChange={(e) => setBankName(e.target.value)} placeholder="उदा. HDFC Current A/c" className="w-full h-10 rounded-lg border px-3 text-sm" />
                <input type="number" value={openingBal} onChange={(e) => setOpeningBal(e.target.value)} placeholder="प्रारंभिक शेष (₹)" className="w-full h-10 rounded-lg border px-3 text-sm" />
                {modalError && <p className="text-xs text-red-600">{modalError}</p>}
                <button type="submit" disabled={saving || !bankName.trim()} className="w-full h-10 rounded-lg text-white text-sm font-semibold inline-flex items-center justify-center gap-1.5 disabled:opacity-50" style={{ background: C.green }}>
                  <Plus size={16} /> {saving ? 'जोड़ रहे हैं...' : 'खाता जोड़ें'}
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </Layout>
  )
}