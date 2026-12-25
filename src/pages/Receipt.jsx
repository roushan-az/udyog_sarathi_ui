import React, { useEffect, useState } from 'react'
import {
  FileSpreadsheet, Printer, Plus, Paperclip, Wallet, CalendarDays,
  UserPlus, Banknote, Landmark, Info, ChevronDown, Check, FileText,
  ArrowRight, Lightbulb, Save, Building2, CreditCard,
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
  border: '#e5e7eb',
  required: '#dc2626',
}

const THEMES = {
  blue: { bg: '#f2f7ff', border: '#c7dbf7', num: '#2563eb', title: '#1d4ed8', arrow: '#2563eb' },
  purple: { bg: '#f7f3ff', border: '#d9cdf5', num: '#7c3aed', title: '#6d28d9', arrow: '#7c3aed' },
  orange: { bg: '#fff6f0', border: '#f8d5c2', num: '#f97316', title: '#c2410c', arrow: '#ea580c' },
  green: { bg: '#f0faf3', border: '#bfe0c8', num: '#16a34a', title: '#15803d', arrow: '#16a34a' },
}

const RULES = [
  { n: 1, title: 'Customer Receipt (ग्राहक से प्राप्ति)', color: 'blue', desc: 'ग्राहक से माल/सेवा की बिक्री पर प्राप्त राशि।', examples: ['प्रोडक्ट बिक्री का भुगतान', 'सर्विस का भुगतान', 'एडवांस प्राप्ति'], effects: ['यह राशि आपके व्यवसाय में आएगी', 'बैंक/नकद बुक अपडेट होगी।'] },
  { n: 2, title: 'Other Income (अन्य आय)', color: 'purple', desc: 'व्यवसाय से संबंधित अन्य आय जैसे:', examples: ['ब्याज प्राप्ति', 'किराया प्राप्ति', 'कमीशन प्राप्ति'], effects: ['यह राशि व्यवसाय में आएगी', 'P&L (Other Income) में शामिल होगी।'] },
  { n: 3, title: 'Loan Received (ऋण प्राप्ति)', color: 'orange', desc: 'जब आपने किसी व्यक्ति, संस्था या बैंक से ऋण प्राप्त किया हो।', examples: ['मित्र/रिश्तेदार से ऋण', 'बैंक लोन'], effects: ['यह राशि Liability (Loan Account) में दर्ज होगी।'] },
  { n: 4, title: 'Owner Fund Addition (मालिक द्वारा पैसा लगाना)', color: 'green', desc: 'जब मालिक अपने व्यक्तिगत धन को व्यवसाय में लगाता है।', examples: ['कैश डालना', 'बैंक ट्रांसफर करना'], effects: ['यह राशि Capital Account में जाएगी।'] },
]

const TYPE_HELP = {
  'Customer Receipt (ग्राहक से प्राप्ति)': 'यह प्राप्ति आपके व्यवसाय में ग्राहक से मिली राशि को दर्शाती है।',
  'Other Income (अन्य आय)': 'यह प्राप्ति व्यवसाय से संबंधित अन्य आय को दर्शाती है।',
  'Loan Received (ऋण प्राप्ति)': 'यह प्राप्ति किसी व्यक्ति, संस्था या बैंक से मिले ऋण को दर्शाती है।',
  'Owner Fund Addition (मालिक द्वारा पैसा लगाना)': 'यह प्राप्ति मालिक द्वारा व्यवसाय में लगाए गए पैसे को दर्शाती है।',
}

const MODES = ['NEFT', 'RTGS', 'UPI', 'चेक']
const todayIso = () => new Date().toISOString().slice(0, 10)
const cl = (min, vw, max) => `clamp(${min}px, ${vw}vw, ${max}px)`
const PAD = 'clamp(12px, 4vw, 28px)'

export default function Receipt() {
  const { pushToast } = useApp()
  const [accounts, setAccounts] = useState([])
  const [parties, setParties] = useState([])

  const [type, setType] = useState(Object.keys(TYPE_HELP)[0])
  const [date, setDate] = useState(todayIso)
  const [amount, setAmount] = useState('')
  const [editingAmount, setEditingAmount] = useState(false)
  const [partyName, setPartyName] = useState('')
  const [source, setSource] = useState('bank')
  const [bankAcc, setBankAcc] = useState('')
  const [mode, setMode] = useState(MODES[0])
  const [remarks, setRemarks] = useState('')
  const [note, setNote] = useState('')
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
      if (bank) setBankAcc(bank.name)
    })
    return () => { active = false }
  }, [])

  const bankOptions = accounts.filter((a) => (a.account_type || '').toUpperCase() === 'BANK').map((a) => a.name)
  const effectiveBanks = bankOptions.length > 0 ? bankOptions : ['बैंक खाता (Default)']
  const amountNum = parseFloat(amount) || 0
  const amountDisplay = editingAmount
    ? String(amount)
    : amountNum > 0
      ? amountNum.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
      : ''

  const isValid = Boolean(date && partyName.trim() && amountNum > 0)

  const resetForm = () => {
    setType(Object.keys(TYPE_HELP)[0])
    setDate(todayIso())
    setAmount('')
    setPartyName('')
    setRemarks('')
    setNote('')
    setServerError('')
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
          : a.name === (bankAcc || effectiveBanks[0])
      )
      await udyogApi.createReceipt({
        receipt_type: type,
        receipt_date: date,
        amount: amountNum,
        party_id: matchedParty?.id || null,
        party_name: partyName.trim(),
        payment_mode: source === 'cash' ? 'CASH' : mode,
        account_id: selectedAcc?.id || null,
        remarks: remarks.trim() || null,
        notes: note.trim() || null,
        is_draft: Boolean(isDraft),
      })
      pushToast(isDraft ? 'ड्राफ्ट सेव हो गया' : 'प्राप्ति सफलतापूर्वक सेव हो गई', 'success')
      if (!isDraft) resetForm()
    } catch (err) {
      setServerError(err.message || 'प्राप्ति सेव करने में त्रुटि हुई।')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Layout title="Receipt" subtitle="प्राप्ति दर्ज करें">
      <datalist id="receipt-parties-list">
        {parties.map((p) => <option key={p.id} value={p.name} />)}
      </datalist>

      {/* ===================== DESKTOP ===================== */}
      <div className="hidden lg:block">
        <PageHeader
          code="SCR-009"
          title="प्राप्ति दर्ज करें (Receipt Entry)"
          subtitle="व्यवसाय में प्राप्त होने वाली राशि की जानकारी भरें"
          actions={
            <>
              <Button variant="outline" icon={Printer} size="sm" onClick={() => window.print()}>PDF प्रिंट करें</Button>
              <Button variant="primary" icon={Plus} size="sm" onClick={resetForm}>नई प्राप्ति दर्ज करें</Button>
            </>
          }
        />

        {serverError && (
          <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-medium text-red-700">{serverError}</div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] gap-6">
          <div className="space-y-3">
            <Section>
              <SectionLabel n="1." text="प्राप्ति का प्रकार चुनें" required info />
              <SelectBox icon={Wallet} value={type} onChange={setType} tinted options={Object.keys(TYPE_HELP)} />
              <Hint>{TYPE_HELP[type]}</Hint>
            </Section>

            <div className="grid grid-cols-2 gap-3">
              <Section>
                <SectionLabel n="2." text="प्राप्ति दिनांक" required />
                <div className="relative">
                  <CalendarDays size={18} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: C.label }} />
                  <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-full h-11 rounded-lg border bg-white pl-10 pr-3 text-[13px] font-medium outline-none focus:border-green-600" style={{ borderColor: '#d1d5db', color: C.text }} />
                </div>
              </Section>
              <Section>
                <SectionLabel n="3." text="प्राप्त राशि (₹)" required />
                <div className="flex items-center h-11 rounded-lg px-3" style={{ background: '#e9f5ec', border: '1px solid #e1efe5' }}>
                  <span className="text-[18px] font-semibold mr-3" style={{ color: C.green }}>₹</span>
                  <input type="text" inputMode="decimal" value={amountDisplay} placeholder="0.00" onFocus={() => setEditingAmount(true)} onBlur={() => setEditingAmount(false)} onChange={(e) => setAmount(e.target.value.replace(/[^0-9.]/g, ''))} className="w-full min-w-0 bg-transparent outline-none text-[14px] font-semibold" style={{ color: C.text }} />
                </div>
                <Hint>{numberToWordsINR(amountNum)}</Hint>
              </Section>
            </div>

            <Section>
              <SectionLabel n="4." text="किससे प्राप्त हुआ" required />
              <div className="relative">
                <input list="receipt-parties-list" value={partyName} placeholder="ग्राहक / पार्टी का नाम दर्ज करें" onChange={(e) => setPartyName(e.target.value)} className="w-full h-11 rounded-lg border bg-white pl-3 pr-10 text-[13px] font-semibold outline-none focus:border-green-600" style={{ borderColor: '#d1d5db', color: C.text }} />
                <UserPlus size={18} className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: C.green }} />
              </div>
            </Section>

            <Section>
              <SectionLabel n="5." text="भुगतान का माध्यम (Source of Fund)" required info />
              <div className="grid grid-cols-2 md:grid-cols-[1fr_1fr_1.15fr] gap-3 items-stretch">
                <SourceOption icon={Banknote} label="नकद (Cash)" active={source === 'cash'} onClick={() => setSource('cash')} />
                <SourceOption icon={Landmark} label="बैंक (Bank)" active={source === 'bank'} onClick={() => setSource('bank')} />
                <div className="col-span-2 md:col-span-1 rounded-lg border px-3 py-2.5" style={{ background: '#eef7f0', borderColor: '#bfe0c8' }}>
                  <p className="text-[12px] font-bold mb-1" style={{ color: C.green }}>यह चयन क्यों महत्वपूर्ण है?</p>
                  <ul className="text-[11.5px] list-disc pl-4 space-y-0.5" style={{ color: C.text }}>
                    <li>नकद प्राप्त होने पर Cash Book अपडेट होगी।</li>
                    <li>बैंक से राशि प्राप्त होने पर Bank Book अपडेट होगी।</li>
                  </ul>
                </div>
              </div>
            </Section>

            {source === 'bank' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Section>
                  <SectionLabel n="6." text="बैंक खाता" required />
                  <SelectBox icon={Building2} value={bankAcc || effectiveBanks[0]} onChange={setBankAcc} options={effectiveBanks} />
                </Section>
                <Section>
                  <SectionLabel n="7." text="प्राप्ति का तरीका (Mode of Receipt)" required />
                  <SelectBox icon={CreditCard} value={mode} onChange={setMode} options={MODES} />
                </Section>
              </div>
            )}

            <Section>
              <SectionLabel n="8." text="विवरण (Remarks)" />
              <textarea rows={3} maxLength={150} value={remarks} onChange={(e) => setRemarks(e.target.value)} placeholder="उदाहरण: बिल भुगतान के रूप में प्राप्ति" className="w-full h-[88px] resize-none rounded-lg border bg-white px-3 py-2.5 text-[13px] outline-none focus:border-green-600" style={{ borderColor: '#d1d5db', color: C.text }} />
            </Section>

            <div className="grid grid-cols-[1fr_1.35fr_1.7fr] gap-3 pt-1">
              <button type="button" onClick={resetForm} className="h-11 rounded-lg border bg-white text-[13px] font-semibold" style={{ borderColor: '#d1d5db', color: C.label }}>रीसेट करें</button>
              <button type="button" disabled={saving || !isValid} onClick={() => handleSave(true)} className="h-11 rounded-lg border bg-white text-[13px] font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-50" style={{ borderColor: '#d1d5db', color: C.label }}>
                <FileText size={17} /> Draft के रूप में सुरक्षित करें
              </button>
              <button type="button" disabled={saving || !isValid} onClick={() => handleSave(false)} className="h-11 rounded-lg text-[13px] font-semibold text-white inline-flex items-center justify-center gap-2 disabled:opacity-50" style={{ background: C.green }}>
                <Save size={17} /> {saving ? 'सेव हो रहा है...' : 'प्राप्ति सेव करें'}
              </button>
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="text-[16px] font-bold mb-3 mt-1" style={{ color: C.green }}>प्राप्ति के प्रकार और उनके नियम</h3>
            {RULES.map((r) => <RuleCard key={r.n} {...r} theme={THEMES[r.color]} />)}
          </div>
        </div>
      </div>

      {/* ===================== MOBILE ===================== */}
      <div className="lg:hidden fixed inset-x-0 top-0 bottom-[56px] z-30 mx-auto w-full max-w-[900px] bg-white flex flex-col overflow-hidden">
        <MobileHeader />
        <main className="flex-1 overflow-y-auto overscroll-contain pt-1 pb-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" style={{ paddingInline: PAD }}>
          <div className="flex flex-col items-center text-center mb-3">
            <span className="inline-flex items-center rounded-md px-3 py-1 font-bold text-white leading-none" style={{ background: C.green, fontSize: cl(11, 3.4, 15) }}>SCR-009</span>
            <h1 className="font-bold leading-tight mt-2" style={{ color: C.label, fontSize: cl(20, 6.2, 30) }}>प्राप्ति दर्ज करें (Receipt)</h1>
          </div>
          {serverError && <p className="mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">{serverError}</p>}
          <div className="space-y-3">
            <Section>
              <SectionLabel n="1." text="प्राप्ति का प्रकार" required />
              <SelectBox icon={Wallet} value={type} onChange={setType} tinted options={Object.keys(TYPE_HELP)} />
            </Section>
            <Section>
              <SectionLabel n="2." text="दिनांक व राशि" required />
              <div className="grid grid-cols-2 gap-2.5">
                <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="h-11 rounded-lg border px-2.5 text-sm" />
                <input type="text" inputMode="decimal" value={amountDisplay} placeholder="₹ 0.00" onFocus={() => setEditingAmount(true)} onBlur={() => setEditingAmount(false)} onChange={(e) => setAmount(e.target.value.replace(/[^0-9.]/g, ''))} className="h-11 rounded-lg border px-2.5 text-sm font-semibold" />
              </div>
            </Section>
            <Section>
              <SectionLabel n="3." text="किससे प्राप्त हुआ" required />
              <input list="receipt-parties-list" value={partyName} placeholder="पार्टी / ग्राहक का नाम" onChange={(e) => setPartyName(e.target.value)} className="w-full h-11 rounded-lg border px-3 text-sm font-semibold" />
            </Section>
            <Section>
              <SectionLabel n="4." text="भुगतान माध्यम" required />
              <div className="grid grid-cols-2 gap-2.5">
                <SourceOption icon={Banknote} label="नकद (Cash)" active={source === 'cash'} onClick={() => setSource('cash')} />
                <SourceOption icon={Landmark} label="बैंक (Bank)" active={source === 'bank'} onClick={() => setSource('bank')} />
              </div>
              {source === 'bank' && (
                <div className="grid grid-cols-1 gap-2.5 mt-3">
                  <SelectBox icon={Building2} value={bankAcc || effectiveBanks[0]} onChange={setBankAcc} options={effectiveBanks} />
                  <SelectBox icon={CreditCard} value={mode} onChange={setMode} options={MODES} />
                </div>
              )}
            </Section>
            <Section>
              <SectionLabel n="5." text="विवरण" />
              <textarea rows={2} value={remarks} onChange={(e) => setRemarks(e.target.value)} placeholder="टिप्पणी लिखें" className="w-full rounded-lg border px-3 py-2 text-sm" />
            </Section>
          </div>
        </main>
        <div className="shrink-0 grid grid-cols-2 border-t bg-white py-2.5 gap-3" style={{ borderColor: '#e9ecf0', paddingInline: PAD }}>
          <button type="button" onClick={resetForm} className="h-11 rounded-lg border bg-white font-semibold" style={{ borderColor: C.green, color: C.green }}>रीसेट करें</button>
          <button type="button" disabled={saving || !isValid} onClick={() => handleSave(false)} className="h-11 rounded-lg font-semibold text-white disabled:opacity-50" style={{ background: C.green }}>
            {saving ? 'सेव...' : 'प्राप्ति सेव करें'}
          </button>
        </div>
      </div>
    </Layout>
  )
}

function Section({ children }) { return <div className="rounded-xl bg-white p-3.5" style={{ border: `1px solid ${C.border}` }}>{children}</div> }
function SectionLabel({ n, text, required, info }) {
  return (
    <div className="flex items-center gap-1.5 mb-2">
      <span className="text-[14px] font-bold" style={{ color: C.label }}>{n} {text}{required && <span style={{ color: C.required }}> *</span>}</span>
      {info && <Info size={14} style={{ color: C.muted }} />}
    </div>
  )
}
function Hint({ children }) { return <p className="text-[12px] mt-2" style={{ color: C.muted }}>{children}</p> }
function SelectBox({ icon: Icon, options, value, onChange, tinted }) {
  return (
    <div className="relative">
      <Icon size={19} className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: C.green }} />
      <select value={value} onChange={(e) => onChange(e.target.value)} className="w-full h-11 appearance-none rounded-lg border pl-11 pr-10 text-[13px] font-semibold outline-none focus:border-green-600" style={{ borderColor: tinted ? '#c9d8f2' : '#d1d5db', background: tinted ? '#f4f8ff' : '#fff', color: C.text }}>
        {options.map((o) => <option key={o}>{o}</option>)}
      </select>
      <ChevronDown size={17} className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: C.text }} />
    </div>
  )
}
function SourceOption({ icon: Icon, label, active, onClick }) {
  return (
    <button type="button" onClick={onClick} className="flex items-center gap-3 rounded-lg px-3.5 h-[52px] text-[13px] font-semibold text-left"
      style={{ border: `1px solid ${active ? C.greenBorder : '#d1d5db'}`, background: active ? C.greenSoft : '#fff', color: active ? C.green : C.text }}>
      <Icon size={22} />
      <span className="flex-1">{label}</span>
      {active && <span className="w-5 h-5 rounded-full flex items-center justify-center text-white" style={{ background: C.green }}><Check size={13} strokeWidth={3} /></span>}
    </button>
  )
}
function RuleCard({ n, title, theme, desc, examples, effects }) {
  return (
    <div className="rounded-xl p-4" style={{ background: theme.bg, border: `1px solid ${theme.border}` }}>
      <div className="flex items-center gap-2.5 mb-2">
        <span className="w-6 h-6 rounded-full flex items-center justify-center text-[12px] font-bold text-white shrink-0" style={{ background: theme.num }}>{n}</span>
        <p className="text-[13.5px] font-semibold" style={{ color: theme.title }}>{title}</p>
      </div>
      <p className="text-[12.5px] mb-2" style={{ color: C.text }}>{desc}</p>
      <ul className="text-[12px] list-disc pl-5 mb-2 space-y-0.5" style={{ color: C.text }}>{examples.map((e) => <li key={e}>{e}</li>)}</ul>
      <ul className="space-y-1">{effects.map((e) => <li key={e} className="flex items-start gap-1.5 text-[12px]" style={{ color: C.text }}><ArrowRight size={13} className="mt-1 shrink-0" style={{ color: theme.arrow }} /><span>{e}</span></li>)}</ul>
    </div>
  )
}