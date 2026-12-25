import React, { useMemo, useRef, useState } from 'react'
import {
  Send, Printer, FileText, Save, Paperclip, Settings, Calendar, User, Search,
  ChevronDown, Trash2, Plus, ArrowLeft, MoreVertical,
} from 'lucide-react'
import Layout from '../components/layout/Layout'
import MobileHeader from '../components/layout/MobileHeader'
import PageHeader from '../components/common/PageHeader'
import Button from '../components/common/Button'
import { useApp } from '../context/AppContext'
import { udyogApi } from '../api/udyogApi'

const SCREEN_CODE = 'SCR-005A'
const STEPS = [
  { label: 'रिटर्न जानकारी', target: 'sec-return' },
  { label: 'आइटम विवरण', target: 'sec-items' },
  { label: 'सारांश & सेव', target: 'sec-summary' },
]
const UNITS = ['BAG', 'KG', 'PCS', 'LTR', 'MTR', 'TON', 'BOX', 'NOS']
const HOME_STATE = 'Bihar (10)'
const M_STEPS = [
  { label: 'रिटर्न जानकारी', id: 'm-sec-return' },
  { label: 'आइटम विवरण', id: 'm-sec-items' },
  { label: 'सारांश & सेव', id: 'm-sec-gst' },
]
const M_REASONS = ['सामान दोषपूर्ण / Defective', 'गलत सामान', 'अधिक मात्रा में आया', 'अन्य']

const todayISO = () => new Date().toISOString().slice(0, 10)
const genDebitNo = () => `PRN-${new Date().getFullYear()}-${String(Math.floor(1000 + Math.random() * 9000))}`
const fmt = (n) => (Number.isFinite(n) ? n : 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100
const num = (v) => {
  const n = parseFloat(String(v).replace(/,/g, ''))
  return Number.isFinite(n) && n > 0 ? n : 0
}

const CONTROL =
  'w-full h-8 rounded-md border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-800 placeholder-slate-400 ' +
  'focus:outline-none focus:border-brandGreen-500 focus:ring-1 focus:ring-brandGreen-500'

const Panel = ({ id, className = '', children }) => (
  <section id={id} className={`bg-white rounded-xl border border-slate-200 shadow-[0_1px_2px_rgba(15,23,42,.04)] p-4 flex flex-col ${className}`}>
    {children}
  </section>
)
const CardTitle = ({ children, className = '' }) => (
  <h3 className={`text-[13px] font-bold text-navy-800 mb-3 ${className}`}>{children}</h3>
)
const Field = ({ label, required, className = '', children }) => (
  <label className={`block ${className}`}>
    <span className="block text-[11px] font-semibold text-navy-800 mb-1">
      {label}{required && <span className="text-red-500 ml-0.5">*</span>}
    </span>
    {children}
  </label>
)
const TextBox = ({ icon: Icon, className = '', ...props }) => (
  <div className="relative">
    <input {...props} className={`${CONTROL} ${Icon ? 'pr-8' : ''} ${className}`} />
    {Icon && <Icon size={14} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none" />}
  </div>
)
const DateBox = (props) => (
  <div className="relative">
    <input type="date" {...props} className={`${CONTROL} pr-8 [&::-webkit-calendar-picker-indicator]:opacity-0 [&::-webkit-calendar-picker-indicator]:absolute [&::-webkit-calendar-picker-indicator]:right-0 [&::-webkit-calendar-picker-indicator]:w-8 [&::-webkit-calendar-picker-indicator]:h-full [&::-webkit-calendar-picker-indicator]:cursor-pointer`} />
    <Calendar size={14} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none" />
  </div>
)
const SelectBox = ({ children, className = '', ...props }) => (
  <div className="relative">
    <select {...props} className={`${CONTROL} appearance-none pr-8 ${className}`}>{children}</select>
    <ChevronDown size={14} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-600 pointer-events-none" />
  </div>
)
const SummaryRow = ({ label, value }) => (
  <div className="flex items-baseline justify-between gap-3 text-[11px]">
    <span className="text-navy-800 font-normal">{label} :</span>
    <span className="text-slate-900 text-right font-medium">{value}</span>
  </div>
)

const cellInput = 'w-full bg-transparent text-center text-[11px] text-slate-700 outline-none rounded focus:bg-slate-50 py-1.5'
const th = 'border border-slate-200 font-medium text-slate-600 text-center leading-tight'
const sub = 'block font-normal text-[10px] text-slate-500'
const td = 'border border-slate-200'

const M_CONTROL =
  'w-full h-11 rounded-lg border border-slate-300 bg-white px-3 text-sm font-medium text-slate-800 ' +
  'focus:outline-none focus:border-brandGreen-500 focus:ring-1 focus:ring-brandGreen-500'
const M_LABEL = 'block text-xs text-slate-600 mb-1'
const MCard = ({ id, title, children }) => (
  <section id={id} className="scroll-mt-2 bg-white rounded-xl border border-slate-200 shadow-sm p-3.5">
    <h2 className="text-sm font-bold text-navy-800 mb-3">{title}</h2>
    {children}
  </section>
)
const MField = ({ label, required, children }) => (
  <label className="block">
    <span className={M_LABEL}>{label}{required && <span className="text-red-500"> *</span>}</span>
    {children}
  </label>
)
const MIcon = ({ icon: Icon }) => (
  <Icon size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-navy-800 pointer-events-none" />
)
const mCellInput = 'w-full bg-transparent text-center text-[11px] text-slate-800 outline-none py-1.5'
const mTh = 'border border-slate-200 font-semibold text-slate-700 text-center text-[10px] py-1.5 px-1 leading-tight'

export default function PurchaseBillReturn() {
  const { pushToast } = useApp()
  const nextId = useRef(2)
  const [step, setStep] = useState(1)

  // 1. original bill reference
  const [origNo, setOrigNo] = useState('')
  const [origDate, setOrigDate] = useState(todayISO)
  const [supplier, setSupplier] = useState('')
  const [origAmount, setOrigAmount] = useState(0)
  const [origState, setOrigState] = useState(HOME_STATE)
  const [origBillId, setOrigBillId] = useState(null)

  // 2. return info
  const [debitNo, setDebitNo] = useState(genDebitNo)
  const [returnDate, setReturnDate] = useState(todayISO)
  const [reason, setReason] = useState('')
  const [mReason, setMReason] = useState(M_REASONS[0])

  // 3. items
  const [items, setItems] = useState([
    { id: 1, name: '', hsn: '', qty: '1', unit: 'PCS', rate: '', disc: '0' },
  ])

  // 4. GST
  const [gstRate, setGstRate] = useState('18')

  // 5 & 6
  const [fileName, setFileName] = useState('')
  const [remarks, setRemarks] = useState('')
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')

  const calc = useMemo(() => {
    const rate = num(gstRate)
    const intra = origState === HOME_STATE
    const rows = items.map((it) => {
      const disc = Math.min(Math.max(num(it.disc), 0), 100)
      const taxable = round2(num(it.qty) * num(it.rate) * (1 - disc / 100))
      const cgst = intra ? round2((taxable * rate) / 200) : 0
      const sgst = intra ? round2((taxable * rate) / 200) : 0
      const igst = intra ? 0 : round2((taxable * rate) / 100)
      return { ...it, taxable, cgst, sgst, igst, cess: 0 }
    })
    const sum = (k) => round2(rows.reduce((s, r) => s + r[k], 0))
    const taxable = sum('taxable')
    const cgst = sum('cgst')
    const sgst = sum('sgst')
    const igst = sum('igst')
    const cess = sum('cess')
    const totalTax = round2(cgst + sgst + igst + cess)
    const total = round2(taxable + totalTax)
    return { rows, taxable, cgst, sgst, igst, cess, totalTax, total }
  }, [items, gstRate, origState])

  const updateItem = (id, key, value) =>
    setItems((list) => list.map((it) => (it.id === id ? { ...it, [key]: value } : it)))
  const addItem = () =>
    setItems((list) => [...list, { id: nextId.current++, name: '', hsn: '', qty: '1', unit: 'PCS', rate: '', disc: '0' }])
  const removeItem = (id) => setItems((list) => list.filter((it) => it.id !== id))

  const lookupBill = async () => {
    const q = origNo.trim()
    if (!q) {
      setFormError('कृपया मूल खरीद बिल नंबर दर्ज करें।')
      return
    }
    setFormError('')
    try {
      const bill = await udyogApi.lookupPurchaseBill(q)
      if (bill) {
        setOrigBillId(bill.id || null)
        if (bill.bill_date) setOrigDate(bill.bill_date)
        if (bill.supplier_name) setSupplier(bill.supplier_name)
        setOrigAmount(Number(bill.grand_total ?? bill.total_amount ?? 0))
        if (bill.state) setOrigState(bill.state)
        if (Array.isArray(bill.items) && bill.items.length > 0) {
          setItems(bill.items.map((it) => ({
            id: nextId.current++,
            name: it.product_name || it.name || '',
            hsn: it.hsn_code || it.hsn || '',
            qty: String(it.qty ?? 1),
            unit: it.unit || 'PCS',
            rate: String(it.rate ?? 0),
            disc: '0',
          })))
        }
        pushToast('मूल खरीद बिल लोड हो गया', 'success')
      }
    } catch (err) {
      setFormError(err.message || 'मूल खरीद बिल नहीं मिला।')
    }
  }

  const goToStep = (i) => {
    setStep(i + 1)
    document.getElementById(STEPS[i].target)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }
  const goToMStep = (i) => {
    setStep(i + 1)
    document.getElementById(M_STEPS[i].id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const isValid = Boolean(origNo.trim() && supplier.trim() && debitNo.trim() && calc.taxable > 0)

  const saveReturn = async (isDraft = false) => {
    if (!isValid || saving) return
    setSaving(true)
    setFormError('')
    try {
      await udyogApi.createPurchaseReturn({
        purchase_bill_id: origBillId,
        original_bill_no: origNo.trim(),
        debit_note_no: debitNo.trim(),
        return_date: returnDate,
        supplier_name: supplier.trim(),
        reason: reason.trim() || mReason,
        remarks: remarks.trim() || null,
        gst_rate: num(gstRate),
        is_draft: Boolean(isDraft),
        items: items
          .filter((it) => it.name.trim() && num(it.qty) > 0 && num(it.rate) > 0)
          .map((it) => ({
            product_name: it.name.trim(),
            hsn_code: it.hsn.trim() || null,
            qty: num(it.qty),
            unit: it.unit,
            rate: num(it.rate),
            discount_pct: num(it.disc),
            gst_rate: num(gstRate),
          })),
      })
      pushToast(isDraft ? 'ड्राफ्ट सेव हो गया' : 'खरीद रिटर्न सफलतापूर्वक सेव हो गया', 'success')
      if (!isDraft) {
        setOrigNo('')
        setSupplier('')
        setOrigAmount(0)
        setOrigBillId(null)
        setDebitNo(genDebitNo())
        setReason('')
        setRemarks('')
        setItems([{ id: nextId.current++, name: '', hsn: '', qty: '1', unit: 'PCS', rate: '', disc: '0' }])
      }
    } catch (err) {
      setFormError(err.message || 'खरीद रिटर्न सेव करने में त्रुटि हुई।')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Layout title="Purchase Return" subtitle="खरीद बिल रिटर्न">
      {/* ===================== DESKTOP ===================== */}
      <div className="hidden lg:block">
        <PageHeader
          code={SCREEN_CODE}
          title="खरीद बिल रिटर्न (Purchase Bill Return)"
          subtitle="Purchase Return + Debit Note + GST (HSN & Rate)"
          actions={
            <>
              <Button variant="outline" icon={Send} size="md" onClick={() => window.print()}>PDF / शेयर करें</Button>
              <Button variant="outline" icon={Printer} size="md" onClick={() => window.print()}>प्रिंट करें</Button>
              <Button variant="outline" icon={FileText} size="md" disabled={saving || !isValid} onClick={() => saveReturn(true)}>ड्राफ्ट सेव करें</Button>
              <Button variant="primary" icon={Save} size="md" disabled={saving || !isValid} onClick={() => saveReturn(false)}>
                {saving ? 'सेव हो रहा है...' : 'सेव करें'}
              </Button>
            </>
          }
        />

        {formError && (
          <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-medium text-red-700">
            {formError}
          </div>
        )}

        <div className="flex items-center gap-3 overflow-x-auto scroll-x mb-4 pb-1">
          {STEPS.map((s, i) => {
            const active = step === i + 1
            return (
              <React.Fragment key={s.label}>
                <button type="button" onClick={() => goToStep(i)} className="shrink-0 flex items-center gap-2 focus-ring rounded-full">
                  <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold border ${
                    active ? 'bg-brandGreen-700 border-brandGreen-700 text-white' : 'bg-white border-slate-300 text-navy-800'
                  }`}>{i + 1}</span>
                  <span className={`text-xs font-semibold whitespace-nowrap ${active ? 'text-brandGreen-700' : 'text-navy-800'}`}>{s.label}</span>
                </button>
                {i < STEPS.length - 1 && <span className="flex-1 min-w-[1.5rem] h-px bg-slate-300 mx-1" />}
              </React.Fragment>
            )
          })}
        </div>

        <div className="space-y-4 min-w-0">
          <div id="sec-return" className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-[minmax(0,1.55fr)_minmax(0,1.7fr)_minmax(15rem,1fr)] gap-4 items-stretch">
            <Panel className="h-full">
              <CardTitle>1. मूल बिल जानकारी (Original Bill Reference)</CardTitle>
              <div className="grid grid-cols-2 gap-x-3 gap-y-3">
                <Field label="बिल नंबर" required>
                  <div className="relative">
                    <input value={origNo} placeholder="PB-..." onChange={(e) => setOrigNo(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && lookupBill()} className={`${CONTROL} pr-8`} />
                    <button type="button" onClick={lookupBill} aria-label="मूल बिल खोजें" className="absolute right-1 top-1/2 -translate-y-1/2 p-1.5 text-slate-600 hover:text-brandGreen-700">
                      <Search size={14} />
                    </button>
                  </div>
                </Field>
                <Field label="बिल दिनांक"><DateBox value={origDate} onChange={(e) => setOrigDate(e.target.value)} /></Field>
                <Field label="सप्लायर का नाम" required><TextBox icon={User} placeholder="सप्लायर का नाम" value={supplier} onChange={(e) => setSupplier(e.target.value)} /></Field>
                <Field label="मूल बिल राशि (₹)"><input readOnly value={fmt(origAmount)} className={CONTROL} /></Field>
              </div>
            </Panel>

            <Panel className="h-full">
              <CardTitle>2. रिटर्न जानकारी</CardTitle>
              <div className="grid grid-cols-2 gap-x-3 gap-y-3 flex-1">
                <Field label="डेबिट नोट नंबर" required><TextBox icon={Settings} value={debitNo} onChange={(e) => setDebitNo(e.target.value)} /></Field>
                <Field label="रिटर्न दिनांक" required><DateBox value={returnDate} onChange={(e) => setReturnDate(e.target.value)} /></Field>
                <Field label="अन्य कारण" className="col-span-2">
                  <div className="relative">
                    <textarea value={reason} maxLength={250} placeholder="रिटर्न का कारण लिखें" onChange={(e) => setReason(e.target.value)} className={`${CONTROL} h-[5.25rem] py-2 resize-none`} />
                    <span className="absolute right-2.5 bottom-1.5 text-[10px] text-slate-500">{reason.length}/250</span>
                  </div>
                </Field>
              </div>
            </Panel>

            <Panel className="h-full md:col-span-2 xl:col-span-1">
              <CardTitle className="!text-sm">रिटर्न सारांश</CardTitle>
              <div className="space-y-2.5">
                <SummaryRow label="मूल बिल राशि (₹)" value={fmt(origAmount)} />
                <SummaryRow label="कुल रिटर्न टैक्सेबल (₹)" value={fmt(calc.taxable)} />
                <SummaryRow label="कुल टैक्स (₹)" value={fmt(calc.totalTax)} />
                <SummaryRow label="कुल रिटर्न राशि (₹)" value={fmt(calc.total)} />
              </div>
            </Panel>
          </div>

          <Panel id="sec-items">
            <CardTitle>3. आइटम विवरण (रिटर्न के लिए आइटम)</CardTitle>
            <div className="rounded-lg border border-slate-200 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[56rem] border-collapse text-[11px]">
                  <thead>
                    <tr className="bg-slate-50 h-8">
                      <th rowSpan={2} className={`${th} w-8`}>#</th>
                      <th rowSpan={2} className={`${th} px-2`}>प्रोडक्ट नाम</th>
                      <th rowSpan={2} className={`${th} w-20`}>HSN कोड</th>
                      <th rowSpan={2} className={`${th} w-20`}>Qty<span className={sub}>(रिटर्न)</span></th>
                      <th rowSpan={2} className={`${th} w-[4.5rem]`}>Unit</th>
                      <th rowSpan={2} className={`${th} w-20`}>Rate (₹)</th>
                      <th rowSpan={2} className={`${th} w-20`}>Discount (%)</th>
                      <th rowSpan={2} className={`${th} w-20`}>Taxable<br />Value (₹)</th>
                      <th colSpan={4} className={th}>टैक्स (₹)</th>
                      <th rowSpan={2} className={`${th} w-14`}>एक्शन</th>
                    </tr>
                    <tr className="bg-slate-50 h-9">
                      <th className={`${th} w-20`}>CGST (₹)</th>
                      <th className={`${th} w-20`}>SGST (₹)</th>
                      <th className={`${th} w-20`}>IGST (₹)</th>
                      <th className={`${th} w-24`}>Cess (₹)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {calc.rows.map((r, i) => (
                      <tr key={r.id} className="text-center text-slate-700 h-12">
                        <td className={td}>{i + 1}</td>
                        <td className={`${td} px-1`}><input className={`${cellInput} text-left px-1`} value={r.name} placeholder="प्रोडक्ट नाम" onChange={(e) => updateItem(r.id, 'name', e.target.value)} /></td>
                        <td className={`${td} px-1`}><input className={cellInput} value={r.hsn} onChange={(e) => updateItem(r.id, 'hsn', e.target.value)} /></td>
                        <td className={`${td} px-1`}><input className={cellInput} value={r.qty} inputMode="decimal" onChange={(e) => updateItem(r.id, 'qty', e.target.value)} /></td>
                        <td className={`${td} px-1.5`}><select value={r.unit} onChange={(e) => updateItem(r.id, 'unit', e.target.value)} className="w-full h-6 rounded border border-slate-200 bg-white text-[10px] font-semibold text-slate-700">{UNITS.map((u) => <option key={u}>{u}</option>)}</select></td>
                        <td className={`${td} px-1`}><input className={cellInput} value={r.rate} inputMode="decimal" onChange={(e) => updateItem(r.id, 'rate', e.target.value)} /></td>
                        <td className={`${td} px-1`}><input className={cellInput} value={r.disc} inputMode="decimal" onChange={(e) => updateItem(r.id, 'disc', e.target.value)} /></td>
                        <td className={td}>{fmt(r.taxable)}</td>
                        <td className={td}>{fmt(r.cgst)}</td>
                        <td className={td}>{fmt(r.sgst)}</td>
                        <td className={td}>{fmt(r.igst)}</td>
                        <td className={td}>{fmt(r.cess)}</td>
                        <td className={td}><button type="button" onClick={() => removeItem(r.id)} className="text-red-500 p-1"><Trash2 size={14} /></button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            <div className="mt-3 flex items-center justify-between gap-3">
              <button type="button" onClick={addItem} className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-md border border-slate-300 bg-white text-navy-800 text-[11px] font-semibold hover:bg-slate-50">
                <Plus size={13} /> आइटम जोड़ें
              </button>
              <div className="flex items-center gap-x-12 text-[11px] font-semibold text-navy-800">
                <span>कुल आइटम: {items.length}</span>
                <span>कुल रिटर्न टैक्सेबल (₹) : {fmt(calc.taxable)}</span>
              </div>
            </div>
          </Panel>

          <Panel id="sec-gst">
            <CardTitle>4. टैक्स विवरण (रिटर्न के लिए)</CardTitle>
            <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-7 gap-4 items-center">
              <Field label="GST दर (%)" required>
                <SelectBox value={gstRate} onChange={(e) => setGstRate(e.target.value)}>
                  {['0', '5', '12', '18', '28'].map((r) => <option key={r} value={r}>{r}%</option>)}
                </SelectBox>
              </Field>
              <Field label="रिटर्न टैक्सेबल (₹)"><input readOnly value={fmt(calc.taxable)} className={`${CONTROL} !bg-slate-100`} /></Field>
              <Field label="CGST (₹)"><input readOnly value={fmt(calc.cgst)} className={CONTROL} /></Field>
              <Field label="SGST (₹)"><input readOnly value={fmt(calc.sgst)} className={CONTROL} /></Field>
              <Field label="IGST (₹)"><input readOnly value={fmt(calc.igst)} className={CONTROL} /></Field>
              <Field label="Cess (₹)"><input readOnly value={fmt(calc.cess)} className={CONTROL} /></Field>
              <div className="rounded-lg border border-[#cfe6d4] bg-[#eef6ef] px-3 py-3 text-center">
                <p className="text-[11px] font-semibold text-navy-800">कुल रिटर्न राशि (₹)</p>
                <p className="text-xl font-bold text-brandGreen-700 mt-1">{fmt(calc.total)}</p>
              </div>
            </div>
          </Panel>

          <div id="sec-summary" className="flex flex-col sm:flex-row gap-2.5">
            <button type="button" onClick={() => window.history.back()} className="sm:flex-1 h-10 rounded-md border border-slate-200 bg-white text-xs font-semibold text-navy-800">रद्द करें</button>
            <button type="button" disabled={saving || !isValid} onClick={() => saveReturn(true)} className="sm:flex-[1.4] h-10 inline-flex items-center justify-center gap-2 rounded-md border border-slate-200 bg-white text-xs font-semibold text-navy-800 disabled:opacity-50">
              <FileText size={15} /> ड्राफ्ट के रूप में सेव करें
            </button>
            <button type="button" disabled={saving || !isValid} onClick={() => saveReturn(false)} className="sm:flex-[1.6] h-10 inline-flex items-center justify-center gap-2 rounded-md bg-brandGreen-700 text-white text-xs font-semibold disabled:opacity-50">
              <Save size={15} /> {saving ? 'सेव हो रहा है...' : 'सेव करें'}
            </button>
          </div>
        </div>
      </div>

      {/* ===================== MOBILE (SCR-005A) ===================== */}
      <div className="lg:hidden fixed inset-x-0 top-0 bottom-[56px] z-30 mx-auto w-full max-w-[900px] bg-white flex flex-col overflow-hidden">
        <MobileHeader />
        <main className="flex-1 overflow-y-auto px-[clamp(12px,4vw,28px)] pt-1 pb-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <div className="flex items-center gap-3 mb-3">
            <button type="button" onClick={() => window.history.back()} className="p-1 -ml-1 text-navy-800"><ArrowLeft size={22} /></button>
            <div className="flex-1 text-center">
              <h1 className="text-base font-bold text-navy-800 leading-tight">खरीद रिटर्न / डेबिट नोट</h1>
              <p className="text-xs font-semibold text-navy-800">(SCR-005A)</p>
            </div>
            <button type="button" className="p-1 -mr-1 text-navy-800"><MoreVertical size={20} /></button>
          </div>

          {formError && (
            <p className="mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">{formError}</p>
          )}

          <div className="flex items-start mb-4 px-1">
            {M_STEPS.map((s, i) => (
              <React.Fragment key={s.id}>
                <button type="button" onClick={() => goToMStep(i)} className="flex flex-col items-center gap-1 w-16 shrink-0">
                  <span className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold border ${
                    step === i + 1 ? 'bg-brandGreen-700 border-brandGreen-700 text-white' : 'bg-white border-slate-400 text-slate-700'
                  }`}>{i + 1}</span>
                  <span className={`text-[10px] font-semibold text-center leading-tight ${step === i + 1 ? 'text-brandGreen-700' : 'text-slate-700'}`}>{s.label}</span>
                </button>
                {i < M_STEPS.length - 1 && <span className="flex-1 h-px bg-slate-300 mt-4" />}
              </React.Fragment>
            ))}
          </div>

          <div className="space-y-3">
            <MCard id="m-sec-return" title="1. मूल बिल जानकारी">
              <div className="grid grid-cols-2 gap-3">
                <MField label="बिल नंबर" required>
                  <div className="relative">
                    <input value={origNo} placeholder="PB-..." onChange={(e) => setOrigNo(e.target.value)} className={`${M_CONTROL} pr-10`} />
                    <button type="button" onClick={lookupBill} className="absolute right-1 top-1/2 -translate-y-1/2 p-2 text-navy-800"><Search size={16} /></button>
                  </div>
                </MField>
                <MField label="बिल दिनांक"><input type="date" value={origDate} onChange={(e) => setOrigDate(e.target.value)} className={M_CONTROL} /></MField>
                <MField label="सप्लायर का नाम" required><input value={supplier} onChange={(e) => setSupplier(e.target.value)} className={M_CONTROL} /></MField>
                <MField label="मूल बिल राशि (₹)"><input readOnly value={fmt(origAmount)} className={`${M_CONTROL} !bg-slate-100 text-center`} /></MField>
              </div>
            </MCard>

            <MCard title="2. रिटर्न जानकारी">
              <div className="grid grid-cols-2 gap-3 mb-3">
                <MField label="डेबिट नोट नंबर" required><input value={debitNo} onChange={(e) => setDebitNo(e.target.value)} className={M_CONTROL} /></MField>
                <MField label="रिटर्न दिनांक" required><input type="date" value={returnDate} onChange={(e) => setReturnDate(e.target.value)} className={M_CONTROL} /></MField>
              </div>
              <MField label="रिटर्न का कारण" required>
                <select value={mReason} onChange={(e) => setMReason(e.target.value)} className={M_CONTROL}>
                  {M_REASONS.map((r) => <option key={r}>{r}</option>)}
                </select>
              </MField>
            </MCard>

            <MCard id="m-sec-items" title="3. आइटम विवरण">
              <div className="rounded-lg border border-slate-200 overflow-x-auto">
                <table className="w-full min-w-[400px] border-collapse text-[11px]">
                  <thead>
                    <tr className="bg-slate-50">
                      <th className={`${mTh} w-6`}>#</th>
                      <th className={mTh}>प्रोडक्ट नाम</th>
                      <th className={`${mTh} w-14`}>Qty</th>
                      <th className={`${mTh} w-16`}>Rate (₹)</th>
                      <th className={`${mTh} w-8`} />
                    </tr>
                  </thead>
                  <tbody>
                    {calc.rows.map((r, i) => (
                      <tr key={r.id} className="text-center">
                        <td className={td}>{i + 1}</td>
                        <td className={td}><input className={`${mCellInput} text-left px-1`} value={r.name} placeholder="प्रोडक्ट" onChange={(e) => updateItem(r.id, 'name', e.target.value)} /></td>
                        <td className={td}><input className={mCellInput} value={r.qty} inputMode="decimal" onChange={(e) => updateItem(r.id, 'qty', e.target.value)} /></td>
                        <td className={td}><input className={mCellInput} value={r.rate} inputMode="decimal" onChange={(e) => updateItem(r.id, 'rate', e.target.value)} /></td>
                        <td className={td}><button type="button" onClick={() => removeItem(r.id)} className="p-1 text-red-500"><Trash2 size={14} /></button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <button type="button" onClick={addItem} className="mt-3 mx-auto flex items-center gap-1.5 h-10 px-6 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-navy-800">
                <Plus size={14} /> आइटम जोड़ें
              </button>
            </MCard>

            <MCard id="m-sec-gst" title="4. टैक्स विवरण">
              <div className="rounded-lg border border-[#cfe6d4] bg-[#eef6ef] px-3 py-3 flex items-center justify-between">
                <span className="text-xs font-semibold text-brandGreen-700">कुल रिटर्न राशि (₹)</span>
                <span className="text-xl font-bold text-brandGreen-700">{fmt(calc.total)}</span>
              </div>
            </MCard>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <button type="button" onClick={() => window.history.back()} className="h-11 rounded-lg border border-slate-300 bg-white text-sm font-semibold text-navy-800">रद्द करें</button>
              <button type="button" disabled={saving || !isValid} onClick={() => saveReturn(false)} className="h-11 rounded-lg bg-brandGreen-700 text-sm font-semibold text-white disabled:opacity-50">
                {saving ? 'सेव...' : 'सेव करें'}
              </button>
            </div>
          </div>
        </main>
      </div>
    </Layout>
  )
}