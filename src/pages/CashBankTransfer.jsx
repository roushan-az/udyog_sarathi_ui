import React, { useEffect, useState } from 'react'
import {
  FileSpreadsheet, Printer, Plus, Paperclip, CalendarDays, Landmark, Wallet,
  ChevronDown, Check, FileText, ArrowLeftRight, Lightbulb, Headset, Phone,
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
  greenBorder: '#2f8f4e',
  label: '#1e3a8a',
  text: '#1f2937',
  muted: '#6b7280',
  border: '#e9ecf0',
  required: '#dc2626',
  field: '#d9dde3',
}
const cl = (min, vw, max) => `clamp(${min}px, ${vw}vw, ${max}px)`
const PAD = 'clamp(12px, 4vw, 28px)'

const TRANSFER_TYPES = [
  'Cash Deposit (नकद जमा)',
  'Cash Withdrawal (नकद निकासी)',
  'Bank Transfer (बैंक ट्रांसफर)',
  'Cheque Deposit (चेक जमा)',
  'Cheque Withdrawal (चेक निकासी)',
]

const todayISO = () => new Date().toISOString().slice(0, 10)
const showDate = (iso) => (iso ? iso.split('-').reverse().join('/') : '')

function useTransferForm() {
  const { pushToast } = useApp()
  const [accounts, setAccounts] = useState([])
  const [mode, setMode] = useState(TRANSFER_TYPES[0])
  const [date, setDate] = useState(todayISO)
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [amount, setAmount] = useState('')
  const [editingAmount, setEditingAmount] = useState(false)
  const [refNo, setRefNo] = useState('')
  const [remarks, setRemarks] = useState('')
  const [file, setFile] = useState(null)
  const [saving, setSaving] = useState(false)
  const [serverError, setServerError] = useState('')

  useEffect(() => {
    let active = true
    udyogApi.listAccounts()
      .then((res) => {
        if (!active) return
        const list = Array.isArray(res) ? res : (res?.items || res?.accounts || [])
        setAccounts(list)
        if (list.length >= 2) {
          setFrom(list[0].name)
          setTo(list[1].name)
        } else if (list.length === 1) {
          setFrom(list[0].name)
          setTo(list[0].name)
        }
      })
      .catch(() => {})
    return () => { active = false }
  }, [])

  const accountNames = accounts.length > 0 ? accounts.map((a) => a.name) : ['नकद (Cash)', 'बैंक खाता (Bank)']
  const effectiveFrom = from || accountNames[0]
  const effectiveTo = to || accountNames[1] || accountNames[0]
  const same = effectiveFrom === effectiveTo
  const amountNum = Number(amount) || 0
  const amountDisplay = editingAmount
    ? String(amount)
    : amountNum > 0
      ? amountNum.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
      : ''
  const words = numberToWordsINR(amountNum)
  const isValid = Boolean(!same && amountNum > 0 && date)

  const onFile = (e) => {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    if (f.size > 10 * 1024 * 1024) return pushToast('10 MB से बड़ी फ़ाइल जोड़ी नहीं गई', 'warn')
    setFile(f)
  }

  const cancel = () => {
    setMode(TRANSFER_TYPES[0]); setDate(todayISO())
    if (accountNames.length >= 2) { setFrom(accountNames[0]); setTo(accountNames[1]) }
    setAmount(''); setRefNo(''); setRemarks(''); setFile(null); setServerError('')
  }

  const save = async (isDraft = false) => {
    if (same || amountNum <= 0 || saving) return
    setSaving(true)
    setServerError('')
    try {
      const fromAcc = accounts.find((a) => a.name === effectiveFrom)
      const toAcc = accounts.find((a) => a.name === effectiveTo)
      await udyogApi.createTransfer({
        transfer_date: date,
        from_account_id: fromAcc?.id || null,
        to_account_id: toAcc?.id || null,
        from_account_name: effectiveFrom,
        to_account_name: effectiveTo,
        amount: amountNum,
        transfer_type: mode,
        reference_no: refNo.trim() || null,
        remarks: remarks.trim() || null,
        is_draft: Boolean(isDraft),
      })
      pushToast(isDraft ? 'ड्राफ्ट सेव हो गया' : 'स्थानांतरण सफलतापूर्वक सहेजा गया', 'success')
      if (!isDraft) cancel()
    } catch (err) {
      setServerError(err.message || 'स्थानांतरण सेव करने में त्रुटि हुई।')
    } finally {
      setSaving(false)
    }
  }

  return {
    accountNames, mode, setMode, date, setDate,
    from: effectiveFrom, setFrom, to: effectiveTo, setTo,
    amount, setAmount, setEditingAmount, amountDisplay, words,
    refNo, setRefNo, remarks, setRemarks, file, onFile, same,
    saving, isValid, serverError,
    save: () => save(false), draft: () => save(true), cancel,
    today: () => setDate(todayISO()),
  }
}

const acctIcon = (v) => (String(v).toLowerCase().includes('cash') || String(v).includes('नकद') ? Wallet : Landmark)

export default function CashBankTransfer() {
  const f = useTransferForm()
  return (
    <Layout title="Cash & Bank Transfer" subtitle="नकद / बैंक स्थानांतरण">
      <div className="hidden lg:block">
        <PageHeader
          code="SCR-011"
          title="नकद / बैंक स्थानांतरण (Cash & Bank Transfer)"
          subtitle="कैश और बैंक खातों के बीच पैसे को स्थानांतरित करें"
          actions={
            <>
              <Button variant="outline" icon={Printer} size="sm" onClick={() => window.print()}>PDF प्रिंट करें</Button>
              <Button variant="primary" icon={Plus} size="sm" onClick={f.cancel}>नया स्थानांतरण करें</Button>
            </>
          }
        />
        {f.serverError && (
          <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-medium text-red-700">{f.serverError}</div>
        )}
        <DesktopBody f={f} />
      </div>
      <CashBankTransferMobile f={f} />
    </Layout>
  )
}

function DesktopBody({ f }) {
  const { same } = f
  return (
    <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,2.2fr)_minmax(0,1fr)] gap-5">
      <div className="rounded-2xl bg-white p-5 space-y-5 self-start" style={{ border: `1px solid ${C.border}` }}>
        <div className="grid grid-cols-1 sm:grid-cols-[1.15fr_1fr] gap-x-9 gap-y-5">
          <div>
            <Label n="1." text="दिनांक" required />
            <div className="flex items-center gap-3">
              <div className="relative flex-1 min-w-0">
                <CalendarDays size={18} className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: C.label }} />
                <input type="date" value={f.date} onChange={(e) => f.setDate(e.target.value)} className="w-full h-11 rounded-lg border bg-white pl-10 pr-3 text-[13px] font-semibold outline-none focus:border-green-600" style={{ borderColor: C.field, color: C.label }} />
              </div>
              <button type="button" onClick={f.today} className="h-11 rounded-lg border bg-white px-4 text-[12.5px] font-semibold whitespace-nowrap" style={{ borderColor: C.field, color: C.label }}>आज की तारीख</button>
            </div>
          </div>
          <div>
            <Label n="2." text="From (कहाँ से)" required />
            <SelectBox icon={acctIcon(f.from)} value={f.from} onChange={f.setFrom} options={f.accountNames} />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-[1.15fr_1fr] gap-x-9 gap-y-5 items-end">
          <div>
            <Label n="3." text="To (कहाँ तक)" required />
            <SelectBox icon={acctIcon(f.to)} value={f.to} onChange={f.setTo} options={f.accountNames} />
          </div>
          <Notice same={same} className="h-11 text-[12px]" />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-9 gap-y-5">
          <div>
            <Label n="4." text="राशि (₹)" required />
            <div className="flex items-center h-11 rounded-lg px-3 bg-white focus-within:border-green-600" style={{ border: `1px solid ${C.field}` }}>
              <span className="text-[16px] font-semibold mr-3" style={{ color: C.text }}>₹</span>
              <input type="text" inputMode="decimal" value={f.amountDisplay} placeholder="0.00" onFocus={() => f.setEditingAmount(true)} onBlur={() => f.setEditingAmount(false)} onChange={(e) => f.setAmount(e.target.value.replace(/[^0-9.]/g, ''))} className="w-full min-w-0 bg-transparent outline-none text-[13px] font-semibold" style={{ color: C.label }} />
            </div>
            <Hint>अंकों में: {f.words}</Hint>
          </div>
          <div>
            <Label n="5." text="स्थानांतरण का प्रकार" required />
            <SelectBox icon={ArrowLeftRight} value={f.mode} onChange={f.setMode} options={TRANSFER_TYPES} />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-9 gap-y-5">
          <div>
            <Label n="6." text="माध्यम" />
            <ModeList name="mode-d" value={f.mode} onChange={f.setMode} rowClass="h-[42px] px-3.5 gap-3 text-[13px]" />
          </div>
          <div className="space-y-5">
            <div>
              <Label n="7." text="संदर्भ संख्या (Reference No.)" />
              <input value={f.refNo} placeholder="उदा. TRF123456" onChange={(e) => f.setRefNo(e.target.value)} className="w-full h-11 rounded-lg border bg-white px-3 text-[13px] font-semibold outline-none focus:border-green-600" style={{ borderColor: C.field, color: C.label }} />
            </div>
            <div>
              <Label n="8." text="विवरण (Remarks)" />
              <div className="relative">
                <textarea rows={4} maxLength={150} value={f.remarks} placeholder="विवरण लिखें" onChange={(e) => f.setRemarks(e.target.value)} className="w-full h-[136px] resize-none rounded-lg border bg-white px-3 py-2.5 pb-7 text-[13px] outline-none focus:border-green-600" style={{ borderColor: C.field, color: C.muted }} />
                <span className="absolute right-3 bottom-2 text-[12px]" style={{ color: C.muted }}>{f.remarks.length}/150</span>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-[1fr_1.6fr] sm:grid-cols-[1fr_1.5fr_1.4fr] gap-4 pt-1">
          <button type="button" onClick={f.cancel} className="h-[52px] rounded-lg border bg-white text-[13px] font-semibold" style={{ borderColor: C.field, color: C.label }}>रीसेट करें</button>
          <button type="button" disabled={f.saving || !f.isValid} onClick={f.draft} className="hidden sm:inline-flex h-[52px] rounded-lg border bg-white text-[13px] font-semibold items-center justify-center gap-2 disabled:opacity-50" style={{ borderColor: C.field, color: C.label }}>
            <FileText size={18} /> Draft के रूप में सुरक्षित करें
          </button>
          <button type="button" disabled={f.saving || !f.isValid} onClick={f.save} className="h-[52px] rounded-lg text-[13px] font-semibold text-white inline-flex items-center justify-center gap-2 disabled:opacity-50" style={{ background: C.green }}>
            <FileText size={18} /> {f.saving ? 'सेव हो रहा है...' : 'स्थानांतरण सहेजें'}
          </button>
        </div>
      </div>

      <div className="space-y-3.5"><InfoCards /></div>
    </div>
  )
}

const boxH = cl(40, 11.5, 50)
const inputStyle = { color: C.label, fontSize: cl(12, 3.6, 15), fontWeight: 600 }
const iconBox = { width: cl(18, 5.2, 24), height: cl(18, 5.2, 24) }

function MLabel({ n, text, required, children, hint }) {
  return (
    <div className="min-w-0">
      <span className="block font-bold mb-1.5" style={{ color: C.label, fontSize: cl(12, 3.6, 15) }}>{n} {text}{required && <span style={{ color: C.required }}> *</span>}</span>
      {children}
      {hint}
    </div>
  )
}
function MBox({ children }) {
  return <div className="relative flex items-center w-full rounded-lg border bg-white focus-within:border-green-600" style={{ borderColor: C.field, height: boxH }}>{children}</div>
}
function MSelect({ icon: Icon, value, onChange, options, label }) {
  return (
    <MBox>
      <Icon className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ ...iconBox, color: C.green }} />
      <span className="truncate font-semibold pointer-events-none" style={{ ...inputStyle, paddingLeft: cl(40, 12, 52), paddingRight: 36 }}>{value}</span>
      <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ width: cl(16, 4.6, 20), height: cl(16, 4.6, 20), color: C.text }} />
      <select value={value} onChange={(e) => onChange(e.target.value)} aria-label={label} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer">
        {options.map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
    </MBox>
  )
}

function CashBankTransferMobile({ f }) {
  return (
    <div className="lg:hidden fixed inset-x-0 top-0 bottom-[56px] z-30 mx-auto w-full max-w-[900px] bg-white flex flex-col overflow-hidden">
      <MobileHeader />
      <main className="flex-1 overflow-y-auto overscroll-contain pt-1 pb-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" style={{ paddingInline: PAD }}>
        <div className="flex flex-col items-center text-center">
          <span className="inline-flex items-center rounded-md px-3 py-1 font-bold text-white leading-none" style={{ background: C.green, fontSize: cl(11, 3.4, 15) }}>SCR-011</span>
          <h1 className="font-bold leading-tight mt-2" style={{ color: C.label, fontSize: cl(20, 6.2, 30) }}>नकद / बैंक स्थानांतरण</h1>
        </div>
        {f.serverError && <p className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">{f.serverError}</p>}
        <div className="mt-4 flex flex-col" style={{ gap: cl(12, 3.8, 20) }}>
          <MLabel n="1." text="दिनांक" required>
            <MBox>
              <CalendarDays className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ ...iconBox, color: C.label }} />
              <span className="font-semibold pointer-events-none" style={{ ...inputStyle, paddingLeft: cl(40, 12, 52) }}>{showDate(f.date)}</span>
              <input type="date" value={f.date} onChange={(e) => f.setDate(e.target.value)} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" />
            </MBox>
          </MLabel>
          <MLabel n="2." text="From (कहाँ से)" required><MSelect icon={acctIcon(f.from)} value={f.from} onChange={f.setFrom} options={f.accountNames} label="From" /></MLabel>
          <MLabel n="3." text="To (कहाँ तक)" required><MSelect icon={acctIcon(f.to)} value={f.to} onChange={f.setTo} options={f.accountNames} label="To" /></MLabel>
          <Notice same={f.same} style={{ minHeight: cl(36, 10.5, 46), fontSize: cl(11, 3.3, 13.5) }} />
          <MLabel n="4." text="राशि (₹)" required hint={<p className="mt-1" style={{ color: C.muted, fontSize: cl(10, 3, 12.5) }}>{f.words}</p>}>
            <MBox>
              <span className="font-semibold pl-3 mr-3">₹</span>
              <input type="text" inputMode="decimal" value={f.amountDisplay} placeholder="0.00" onFocus={() => f.setEditingAmount(true)} onBlur={() => f.setEditingAmount(false)} onChange={(e) => f.setAmount(e.target.value.replace(/[^0-9.]/g, ''))} className="flex-1 min-w-0 h-full bg-transparent pr-3 outline-none" style={inputStyle} />
            </MBox>
          </MLabel>
          <MLabel n="5." text="स्थानांतरण का प्रकार" required><MSelect icon={ArrowLeftRight} value={f.mode} onChange={f.setMode} options={TRANSFER_TYPES} label="स्थानांतरण का प्रकार" /></MLabel>
          <MLabel n="6." text="संदर्भ संख्या"><MBox><input value={f.refNo} placeholder="TRF123456" onChange={(e) => f.setRefNo(e.target.value)} className="flex-1 min-w-0 h-full bg-transparent px-3 outline-none" style={inputStyle} /></MBox></MLabel>
          <MLabel n="7." text="विवरण"><textarea rows={2} maxLength={150} value={f.remarks} onChange={(e) => f.setRemarks(e.target.value)} className="w-full rounded-lg border bg-white px-3 py-2 text-sm outline-none" style={{ borderColor: C.field }} /></MLabel>
        </div>
      </main>
      <div className="shrink-0 grid grid-cols-[1fr_1.6fr] border-t bg-white py-2.5" style={{ borderColor: C.border, gap: cl(10, 3.5, 18), paddingInline: PAD }}>
        <button type="button" onClick={f.cancel} className="rounded-lg border bg-white font-semibold" style={{ borderColor: C.field, color: C.label, height: boxH, fontSize: cl(13, 3.9, 16) }}>रीसेट करें</button>
        <button type="button" disabled={f.saving || !f.isValid} onClick={f.save} className="rounded-lg font-semibold text-white disabled:opacity-50" style={{ background: C.green, height: boxH, fontSize: cl(13, 3.9, 16) }}>
          {f.saving ? 'सेव...' : 'स्थानांतरण सहेजें'}
        </button>
      </div>
    </div>
  )
}

function Label({ n, text, required }) {
  return <div className="mb-2"><span className="text-[14px] font-bold" style={{ color: C.label }}>{n} {text}{required && <span style={{ color: C.required }}> *</span>}</span></div>
}
function Hint({ children }) { return <p className="text-[12px] mt-2" style={{ color: C.muted }}>{children}</p> }
function Notice({ same, className = '', style }) {
  return (
    <div className={`flex items-center gap-2.5 rounded-md px-3.5 font-medium ${className}`}
      style={{ ...(same ? { background: '#fef2f2', border: '1px solid #fecaca', color: C.required } : { background: '#eef7f0', border: '1px solid #d7ebdc', color: C.green }), ...style }}>
      <span className="w-4 h-4 rounded-full flex items-center justify-center text-white text-[10px] font-bold shrink-0" style={{ background: same ? C.required : C.green }}>i</span>
      From और To एक जैसा नहीं हो सकता।
    </div>
  )
}
function SelectBox({ icon: Icon, options, value, onChange }) {
  return (
    <div className="relative">
      <div className="flex items-center h-11 rounded-lg border bg-white pl-12 pr-10" style={{ borderColor: C.field }}>
        <p className="text-[13px] font-semibold truncate" style={{ color: C.label }}>{value}</p>
      </div>
      <Icon size={20} className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: C.green }} />
      <ChevronDown size={17} className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: C.text }} />
      <select value={value} onChange={(e) => onChange(e.target.value)} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer">
        {options.map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
    </div>
  )
}
function ModeList({ name, value, onChange, rowClass, rowStyle }) {
  return (
    <div className="rounded-lg bg-white overflow-hidden" style={{ border: `1px solid ${C.field}` }}>
      {TRANSFER_TYPES.map((t, i) => (
        <label key={t} className={`flex items-center cursor-pointer font-semibold ${rowClass}`} style={{ color: C.text, borderTop: i ? `1px solid ${C.border}` : 'none', ...rowStyle }}>
          <input type="radio" name={name} className="sr-only" checked={value === t} onChange={() => onChange(t)} />
          {value === t
            ? <span className="w-5 h-5 rounded-full flex items-center justify-center text-white shrink-0" style={{ background: C.green }}><Check size={13} strokeWidth={3} /></span>
            : <span className="w-5 h-5 rounded-full border shrink-0" style={{ borderColor: C.label }} />}
          <span className="min-w-0">{t}</span>
        </label>
      ))}
    </div>
  )
}
function InfoCards() {
  return (
    <>
      <div className="rounded-xl p-4" style={{ background: '#f0faf3', border: '1px solid #cfe8d6' }}>
        <p className="text-[14px] font-semibold mb-1.5" style={{ color: '#15803d' }}>यह क्या है?</p>
        <p className="text-[12.5px] leading-relaxed" style={{ color: C.text }}>यह पैसा कहीं से कहीं भेजने का लेन-देन है। इसमें कोई लाभ या हानि नहीं होती।</p>
      </div>
      <div className="rounded-xl p-4" style={{ background: '#fffbeb', border: '1px solid #fde9b0' }}>
        <p className="text-[14px] font-semibold mb-1.5 flex items-center gap-2" style={{ color: '#c2410c' }}><Lightbulb size={18} /> कैसे काम करता है?</p>
        <p className="text-[12.5px]" style={{ color: C.text }}>Cash → Bank: Cash घटेगा (-), Bank बढ़ेगा (+)</p>
        <p className="text-[12.5px] mt-1" style={{ color: C.text }}>Bank → Cash: Bank घटेगा (-), Cash बढ़ेगा (+)</p>
      </div>
    </>
  )
}