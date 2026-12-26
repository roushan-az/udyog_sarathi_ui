import React, { useEffect, useState } from 'react'
import {
  Printer, Plus, CalendarDays, UserPlus, Banknote, Landmark, Info,
  ChevronDown, Check, FileText, ArrowRight, Lightbulb, HandCoins, CreditCard, Save,
} from 'lucide-react'
import Layout from '../components/layout/Layout'
import MobileHeader from '../components/layout/MobileHeader'
import PageHeader from '../components/common/PageHeader'
import Button from '../components/common/Button'
import { useApp } from '../context/AppContext'
import { numberToWordsINR } from '../utils/format'
import { udyogApi } from '../api/udyogApi'

const C = {
  green: '#14612e',
  greenSoft: '#eef7f0',
  greenBorder: '#2f8f4e',
  label: '#1e3a8a',
  text: '#1f2937',
  muted: '#6b7280',
  border: '#e9ecf0',
  required: '#dc2626',
  field: '#d9dde3',
  red: '#dc2626',
}
const cl = (min, vw, max) => `clamp(${min}px, ${vw}vw, ${max}px)`
const PAD = 'clamp(12px, 4vw, 28px)'
const TINT = { background: '#f7faff', borderColor: '#c9d8f2' }

const THEMES = {
  blue: { bg: '#f2f7ff', border: '#c7dbf7', num: '#3b6ef5', title: '#1d4ed8' },
  purple: { bg: '#f7f3ff', border: '#d9cdf5', num: '#7c3aed', title: '#6d28d9' },
  orange: { bg: '#fff6f0', border: '#f8d5c2', num: '#f97316', title: '#c2410c' },
  green: { bg: '#f0faf3', border: '#bfe0c8', num: '#15803d', title: '#15803d' },
}

const RULES = [
  { n: 1, key: 'supplier', color: 'blue', title: 'Supplier Payment (आपूर्तिकर्ता को भुगतान)', typeLabel: 'Payment to Supplier (आपूर्तिकर्ता को भुगतान)', desc: 'व्यवसाय द्वारा सामान/सेवा के बदले में सप्लायर को भुगतान।', effects: ['संबंधित party का बकाया कम होगा।', 'Bank/Cash Ledger कम होगा।'] },
  { n: 2, key: 'refund', color: 'purple', title: 'Customer Refund (ग्राहक को वापसी)', typeLabel: 'Customer Refund (ग्राहक को वापसी)', desc: 'ग्राहक को अधिक भुगतान या रिफंड देने पर।', effects: ['संबंधित customer का बकाया कम होगा।', 'Bank/Cash Ledger कम होगा।'] },
  { n: 3, key: 'salary', color: 'orange', title: 'Salary Payment (वेतन भुगतान)', typeLabel: 'Salary Payment (वेतन भुगतान)', desc: 'कर्मचारियों के वेतन के भुगतान के लिए।', effects: ['P&L में Salary Expense दर्ज होगा।', 'Bank/Cash Ledger कम होगा।'] },
  { n: 4, key: 'other', color: 'green', title: 'Other Payment (अन्य भुगतान)', typeLabel: 'Other Payment (अन्य भुगतान)', desc: 'किराया, विद्युत बिल, लोन EMI, टैक्स आदि के लिए।', effects: ['संबंधित Expense खाता अपडेट होगा।', 'Bank/Cash Ledger कम होगा।'] },
]
const TYPE_LABELS = RULES.map((r) => r.typeLabel)
const MODES = ['NEFT', 'RTGS', 'UPI', 'चेक', 'IMPS']
const todayIso = () => new Date().toISOString().slice(0, 10)
const money = (v) => Number(v || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

export default function Payment() {
  const { pushToast } = useApp()
  const [accounts, setAccounts] = useState([])
  const [parties, setParties] = useState([])

  const [typeLabel, setTypeLabel] = useState(TYPE_LABELS[0])
  const [date, setDate] = useState(todayIso)
  const [partyName, setPartyName] = useState('')
  const [source, setSource] = useState('bank')
  const [bankName, setBankName] = useState('')
  const [mode, setMode] = useState(MODES[0])
  const [amount, setAmount] = useState('')
  const [editingAmount, setEditingAmount] = useState(false)
  const [reference, setReference] = useState('')
  const [remarks, setRemarks] = useState('')
  const [saving, setSaving] = useState(false)
  const [serverError, setServerError] = useState('')

  useEffect(() => {
    let active = true
    Promise.all([
      udyogApi.listAccounts().catch(() => []),
      udyogApi.listParties().catch(() => []),
    ]).then(([accRes, pRes]) => {
      if (!active) return
      const accList = Array.isArray(accRes) ? accRes : (accRes?.items || accRes?.accounts || [])
      const pList = Array.isArray(pRes) ? pRes : (pRes?.items || pRes?.parties || [])
      setAccounts(accList)
      setParties(pList)
      const bank = accList.find((a) => (a.account_type || '').toUpperCase() === 'BANK')
      if (bank) setBankName(bank.name)
    })
    return () => { active = false }
  }, [])

  const bankOptions = accounts.filter((a) => (a.account_type || '').toUpperCase() === 'BANK').map((a) => a.name)
  const effectiveBanks = bankOptions.length > 0 ? bankOptions : ['बैंक खाता (Default)']
  const amountNum = parseFloat(amount) || 0
  const amountDisplay = editingAmount ? amount : amountNum > 0 ? money(amountNum) : ''
  const isValid = Boolean(date && partyName.trim() && amountNum > 0)

  const resetForm = () => {
    setTypeLabel(TYPE_LABELS[0]); setDate(todayIso()); setPartyName('')
    setAmount(''); setReference(''); setRemarks(''); setServerError('')
  }

  const handleSave = async (isDraft = false) => {
    if (!isValid || saving) return
    setSaving(true)
    setServerError('')
    try {
      const matchedParty = parties.find((p) => (p.name || '').toLowerCase() === partyName.trim().toLowerCase())
      const selectedAcc = accounts.find((a) =>
        source === 'cash'
          ? (a.account_type || '').toUpperCase() === 'CASH'
          : a.name === (bankName || effectiveBanks[0])
      )
      await udyogApi.createPayment({
        payment_type: typeLabel,
        payment_date: date,
        party_id: matchedParty?.id || null,
        party_name: partyName.trim(),
        payment_mode: source === 'cash' ? 'CASH' : mode,
        account_id: selectedAcc?.id || null,
        amount: amountNum,
        reference_no: reference.trim() || null,
        remarks: remarks.trim() || null,
        is_draft: Boolean(isDraft),
      })
      pushToast(isDraft ? 'ड्राफ्ट सेव हो गया' : 'भुगतान सफलतापूर्वक सेव हो गया', 'success')
      if (!isDraft) resetForm()
    } catch (err) {
      setServerError(err.message || 'भुगतान सेव करने में त्रुटि हुई।')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Layout title="Payment" subtitle="भुगतान दर्ज करें">
      <datalist id="payment-parties-list">
        {parties.map((p) => <option key={p.id} value={p.name} />)}
      </datalist>

      {/* ===================== DESKTOP ===================== */}
      <div className="hidden lg:block">
        <PageHeader
          code="SCR-010"
          title="भुगतान दर्ज करें (Payment Entry)"
          subtitle="व्यवसाय द्वारा किसी को किए गए भुगतान की जानकारी भरें"
          actions={
            <>
              <Button variant="outline" icon={Printer} size="sm" onClick={() => window.print()}>PDF प्रिंट करें</Button>
              <Button variant="primary" icon={Plus} size="sm" onClick={resetForm}>नया भुगतान दर्ज करें</Button>
            </>
          }
        />

        {serverError && (
          <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-medium text-red-700">{serverError}</div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] gap-5 items-start">
          <div className="rounded-2xl bg-white p-4 space-y-3" style={{ border: `1px solid ${C.border}` }}>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <DLabel n="1" text="भुगतान का प्रकार" required />
                <DSelect icon={HandCoins} value={typeLabel} onChange={setTypeLabel} options={TYPE_LABELS} />
              </div>
              <div>
                <DLabel n="2" text="भुगतान दिनांक" required />
                <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-full h-11 rounded-lg border px-3 text-[13px] font-semibold" style={{ borderColor: C.field, color: C.label }} />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <DLabel n="3" text="किसको भुगतान किया" required />
                <div className="relative">
                  <input list="payment-parties-list" value={partyName} placeholder="सप्लायर / पार्टी का नाम" onChange={(e) => setPartyName(e.target.value)} className="w-full h-11 rounded-lg border px-3 pr-10 text-[13px] font-semibold" style={{ borderColor: C.field, color: C.label }} />
                  <UserPlus size={18} className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: C.label }} />
                </div>
              </div>
              <div>
                <DLabel n="4" text="भुगतान राशि (₹)" required />
                <div className="flex items-center h-11 rounded-lg px-3" style={{ background: '#eef6f0', border: '1px solid #dcebe0' }}>
                  <span className="text-[18px] font-semibold mr-3">₹</span>
                  <input inputMode="decimal" value={amountDisplay} placeholder="0.00" onFocus={() => setEditingAmount(true)} onBlur={() => setEditingAmount(false)} onChange={(e) => setAmount(e.target.value.replace(/[^0-9.]/g, ''))} className="w-full bg-transparent outline-none text-[14px] font-semibold" />
                </div>
                <p className="text-[11px] mt-1" style={{ color: C.muted }}>{numberToWordsINR(amountNum)}</p>
              </div>
            </div>

            <div>
              <DLabel n="5" text="भुगतान का माध्यम (Source of Fund)" required />
              <div className="grid grid-cols-2 gap-3">
                <DSource icon={Banknote} label="नकद (Cash)" active={source === 'cash'} onClick={() => setSource('cash')} />
                <DSource icon={Landmark} label="बैंक (Bank)" active={source === 'bank'} onClick={() => setSource('bank')} />
              </div>
            </div>

            {source === 'bank' && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <DLabel n="6" text="बैंक खाता" required />
                  <DSelect icon={Landmark} value={bankName || effectiveBanks[0]} onChange={setBankName} options={effectiveBanks} />
                </div>
                <div>
                  <DLabel n="7" text="भुगतान का तरीका" required />
                  <DSelect icon={CreditCard} value={mode} onChange={setMode} options={MODES} />
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <DLabel n="8" text="संदर्भ संख्या (Reference No.)" />
                <input value={reference} placeholder="UTR / चेक नंबर" onChange={(e) => setReference(e.target.value)} className="w-full h-11 rounded-lg border px-3 text-[13px] font-semibold" style={{ borderColor: C.field, color: C.label }} />
              </div>
              <div>
                <DLabel n="9" text="विवरण (Remarks)" />
                <input value={remarks} placeholder="टिप्पणी लिखें" onChange={(e) => setRemarks(e.target.value)} className="w-full h-11 rounded-lg border px-3 text-[13px]" style={{ borderColor: C.field, color: C.text }} />
              </div>
            </div>

            <div className="grid grid-cols-[1fr_1.4fr_1.4fr] gap-3 pt-2">
              <button type="button" onClick={resetForm} className="h-11 rounded-lg border bg-white text-[13px] font-semibold" style={{ borderColor: C.field, color: C.label }}>रीसेट करें</button>
              <button type="button" disabled={saving || !isValid} onClick={() => handleSave(true)} className="h-11 rounded-lg border bg-white text-[13px] font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-50" style={{ borderColor: C.field, color: C.label }}>
                <FileText size={17} /> Draft सेव करें
              </button>
              <button type="button" disabled={saving || !isValid} onClick={() => handleSave(false)} className="h-11 rounded-lg text-[13px] font-semibold text-white inline-flex items-center justify-center gap-2 disabled:opacity-50" style={{ background: C.green }}>
                <Save size={17} /> {saving ? 'सेव हो रहा है...' : 'भुगतान सेव करें'}
              </button>
            </div>
          </div>

          <aside className="space-y-2.5">
            <h3 className="text-[17px] font-bold mb-2" style={{ color: C.green }}>भुगतान के प्रकार और नियम</h3>
            {RULES.map((r) => <RuleCard key={r.key} {...r} active={r.typeLabel === typeLabel} />)}
          </aside>
        </div>
      </div>

      {/* ===================== MOBILE ===================== */}
      <div className="lg:hidden fixed inset-x-0 top-0 bottom-[56px] z-30 mx-auto w-full max-w-[900px] bg-white flex flex-col overflow-hidden">
        <MobileHeader />
        <main className="flex-1 overflow-y-auto overscroll-contain pt-1 pb-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" style={{ paddingInline: PAD }}>
          <div className="flex flex-col items-center text-center mb-3">
            <span className="inline-flex items-center rounded-md px-3 py-1 font-bold text-white leading-none" style={{ background: C.green, fontSize: cl(11, 3.4, 15) }}>SCR-010</span>
            <h1 className="font-bold leading-tight mt-2" style={{ color: C.label, fontSize: cl(20, 6.2, 30) }}>भुगतान दर्ज करें (Payment)</h1>
          </div>
          {serverError && <p className="mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">{serverError}</p>}
          <div className="space-y-3">
            <div><DLabel n="1" text="भुगतान का प्रकार" required /><DSelect icon={HandCoins} value={typeLabel} onChange={setTypeLabel} options={TYPE_LABELS} /></div>
            <div className="grid grid-cols-2 gap-2.5">
              <div><DLabel n="2" text="दिनांक" required /><input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-full h-11 rounded-lg border px-2.5 text-sm" /></div>
              <div><DLabel n="3" text="राशि (₹)" required /><input inputMode="decimal" value={amountDisplay} placeholder="₹ 0.00" onFocus={() => setEditingAmount(true)} onBlur={() => setEditingAmount(false)} onChange={(e) => setAmount(e.target.value.replace(/[^0-9.]/g, ''))} className="w-full h-11 rounded-lg border px-2.5 text-sm font-semibold" /></div>
            </div>
            <div><DLabel n="4" text="किसको भुगतान किया" required /><input list="payment-parties-list" value={partyName} placeholder="सप्लायर / पार्टी का नाम" onChange={(e) => setPartyName(e.target.value)} className="w-full h-11 rounded-lg border px-3 text-sm font-semibold" /></div>
            <div className="grid grid-cols-2 gap-2.5">
              <DSource icon={Banknote} label="नकद (Cash)" active={source === 'cash'} onClick={() => setSource('cash')} />
              <DSource icon={Landmark} label="बैंक (Bank)" active={source === 'bank'} onClick={() => setSource('bank')} />
            </div>
            {source === 'bank' && (
              <div className="space-y-2.5">
                <DSelect icon={Landmark} value={bankName || effectiveBanks[0]} onChange={setBankName} options={effectiveBanks} />
                <DSelect icon={CreditCard} value={mode} onChange={setMode} options={MODES} />
              </div>
            )}
            <div><DLabel n="5" text="संदर्भ संख्या" /><input value={reference} placeholder="UTR / चेक नंबर" onChange={(e) => setReference(e.target.value)} className="w-full h-11 rounded-lg border px-3 text-sm" /></div>
            <div><DLabel n="6" text="विवरण" /><textarea rows={2} value={remarks} onChange={(e) => setRemarks(e.target.value)} placeholder="टिप्पणी लिखें" className="w-full rounded-lg border px-3 py-2 text-sm" /></div>
          </div>
        </main>
        <div className="shrink-0 grid grid-cols-2 border-t bg-white py-2.5 gap-3" style={{ borderColor: C.border, paddingInline: PAD }}>
          <button type="button" onClick={resetForm} className="h-11 rounded-lg border bg-white font-semibold" style={{ borderColor: C.field, color: C.label }}>रीसेट करें</button>
          <button type="button" disabled={saving || !isValid} onClick={() => handleSave(false)} className="h-11 rounded-lg font-semibold text-white disabled:opacity-50" style={{ background: C.green }}>
            {saving ? 'सेव...' : 'भुगतान सेव करें'}
          </button>
        </div>
      </div>
    </Layout>
  )
}

function DLabel({ n, text, required }) {
  return <h2 className="text-[13px] font-bold mb-1.5" style={{ color: C.label }}>{n}. {text}{required && <span style={{ color: C.required }}> *</span>}</h2>
}
function DSelect({ icon: Icon, value, onChange, options }) {
  return (
    <div className="relative">
      <Icon size={18} className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: C.green }} />
      <select value={value} onChange={(e) => onChange(e.target.value)} className="w-full h-11 appearance-none rounded-lg border pl-10 pr-9 text-[13px] font-semibold outline-none focus:border-green-600" style={{ ...TINT, color: C.label }}>
        {options.map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
      <ChevronDown size={16} className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: C.text }} />
    </div>
  )
}
function DSource({ icon: Icon, label, active, onClick }) {
  return (
    <button type="button" onClick={onClick} className="flex items-center gap-3 rounded-lg px-3.5 h-[48px] text-[13px] font-semibold text-left"
      style={{ border: `1px solid ${active ? C.greenBorder : C.field}`, background: active ? C.greenSoft : '#fff', color: active ? C.green : C.label }}>
      <Icon size={20} /><span className="flex-1">{label}</span>
      {active && <span className="w-5 h-5 rounded-full flex items-center justify-center text-white" style={{ background: C.green }}><Check size={13} strokeWidth={3} /></span>}
    </button>
  )
}
function RuleCard({ n, title, color, desc, effects, active }) {
  const t = THEMES[color]
  return (
    <div className="rounded-xl p-3.5" style={{ background: t.bg, border: `1px solid ${active ? t.num : t.border}` }}>
      <div className="flex items-center gap-2 mb-1">
        <span className="w-6 h-6 rounded-full flex items-center justify-center text-[12px] font-bold text-white shrink-0" style={{ background: t.num }}>{n}</span>
        <p className="text-[13.5px] font-semibold" style={{ color: t.title }}>{title}</p>
      </div>
      <p className="text-[12px] mb-1.5" style={{ color: C.text }}>{desc}</p>
      <ul className="space-y-0.5">{effects.map((e) => <li key={e} className="flex items-start gap-1.5 text-[12px]" style={{ color: C.text }}><ArrowRight size={13} className="mt-0.5 shrink-0" style={{ color: t.num }} /><span>{e}</span></li>)}</ul>
    </div>
  )
}