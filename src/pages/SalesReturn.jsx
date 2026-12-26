import React, { useEffect, useRef, useState } from 'react'
import {
  Share2, Printer, Save, Paperclip, Plus, Search, Settings, Calendar, Trash2, CheckCircle2,
  ArrowLeft, MoreVertical, User, ChevronDown, FileText,
} from 'lucide-react'
import Layout from '../components/layout/Layout'
import MobileHeader from '../components/layout/MobileHeader'
import PageHeader from '../components/common/PageHeader'
import Button from '../components/common/Button'
import { useApp } from '../context/AppContext'
import { udyogApi } from '../api/udyogApi'

const C = { green: '#14612e', label: '#1e3a8a', text: '#1f2937', muted: '#6b7280', border: '#e9ecf0', field: '#d9dde3' }
const cl = (min, vw, max) => `clamp(${min}px, ${vw}vw, ${max}px)`
const UNITS = ['PCS', 'KG', 'GM', 'LTR', 'BOX', 'MTR']
const GST_SLABS = ['0', '5', '12', '18', '28']
const REASONS = ['माल वापस आया / Defective', 'गलत प्रोडक्ट / Wrong item', 'ज़्यादा मात्रा / Excess quantity', 'अन्य / Other']
const STEPS = [
  { label: 'रिटर्न जानकारी', target: 'info' },
  { label: 'आइटम विवरण', target: 'items' },
  { label: 'सम्मरी & सेव', target: 'summary' },
]
const RETURN_NOTES = [
  'केवल उसी इनवॉइस का रिटर्न करें जो पहले इस सिस्टम में बनाया गया हो।',
  'रिटर्न की गई मात्रा स्टॉक में वापस जुड़ जाएगी।',
  'क्रेडिट नोट ग्राहक को दिया जाएगा और यह GSTR-1 में रिपोर्ट होगा।',
]

const todayISO = () => new Date().toISOString().slice(0, 10)
const genReturnNo = () => `SRN-${new Date().getFullYear()}-${String(Math.floor(1000 + Math.random() * 9000))}`
const money = (v) => Number(v || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const showDate = (iso) => (iso ? iso.split('-').reverse().join('/') : '')
const num = (v) => {
  const n = parseFloat(v)
  return Number.isFinite(n) && n > 0 ? n : 0
}
let rowId = 1
const newRow = (o = {}) => ({ id: rowId++, name: '', hsn: '', unit: 'PCS', qty: '1.00', rate: '', disc: '0', gst: '18', ...o })

function lineCalc(r) {
  const gross = num(r.qty) * num(r.rate)
  const net = gross - Math.min(num(r.disc), gross)
  const taxable = net / (1 + num(r.gst) / 100)
  const tax = net - taxable
  return { gross, net, taxable, cgst: tax / 2, sgst: tax / 2, igst: 0, cess: 0 }
}

function useReturnForm() {
  const { pushToast } = useApp()
  const [invoiceNo, setInvoiceNo] = useState('')
  const [invoiceDate, setInvoiceDate] = useState(todayISO)
  const [customer, setCustomer] = useState('')
  const [originalBillAmount, setOriginalBillAmount] = useState(0)
  const [originalBillId, setOriginalBillId] = useState(null)

  const [returnNo, setReturnNo] = useState(genReturnNo)
  const [returnDate, setReturnDate] = useState(todayISO)
  const [reason, setReason] = useState(REASONS[0])
  const [otherReason, setOtherReason] = useState('')
  const [items, setItems] = useState([newRow()])
  const [file, setFile] = useState(null)
  const [errors, setErrors] = useState({})
  const [lookingUp, setLookingUp] = useState(false)
  const [saving, setSaving] = useState(false)
  const [serverError, setServerError] = useState('')

  const clearErr = (k) => setErrors((e) => (e[k] ? { ...e, [k]: undefined } : e))
  const updateItem = (id, key, value) => setItems((arr) => arr.map((r) => (r.id === id ? { ...r, [key]: value } : r)))
  const removeItem = (id) => setItems((arr) => arr.filter((r) => r.id !== id))
  const addItem = () => setItems((arr) => [...arr, newRow()])
  const clearItems = () => setItems([])

  const lookupInvoice = async () => {
    const q = invoiceNo.trim()
    if (!q) {
      setErrors((e) => ({ ...e, invoiceNo: 'कृपया इनवॉइस नंबर दर्ज करें।' }))
      return
    }
    setLookingUp(true)
    setServerError('')
    try {
      const bill = await udyogApi.lookupSalesBill(q)
      if (bill) {
        setOriginalBillId(bill.id || null)
        if (bill.bill_date) setInvoiceDate(bill.bill_date)
        if (bill.customer_name) setCustomer(bill.customer_name)
        setOriginalBillAmount(Number(bill.grand_total ?? bill.total_amount ?? 0))
        if (Array.isArray(bill.items) && bill.items.length > 0) {
          setItems(bill.items.map((it) => newRow({
            name: it.product_name || it.name || '',
            hsn: it.hsn_code || it.hsn || '',
            unit: it.unit || 'PCS',
            qty: String(it.qty ?? 1),
            rate: String(it.rate ?? 0),
            gst: String(it.gst_rate ?? 18),
          })))
        }
        pushToast('मूल बिल विवरण लोड हो गया', 'success')
      }
    } catch (err) {
      setServerError(err.message || 'मूल इनवॉइस नहीं मिला।')
    } finally {
      setLookingUp(false)
    }
  }

  const rows = items.map((r) => ({ r, ...lineCalc(r) }))
  const totals = rows.reduce(
    (t, x) => ({
      taxable: t.taxable + x.taxable, cgst: t.cgst + x.cgst, sgst: t.sgst + x.sgst,
      igst: t.igst + x.igst, cess: t.cess + x.cess, total: t.total + x.net,
    }),
    { taxable: 0, cgst: 0, sgst: 0, igst: 0, cess: 0, total: 0 },
  )

  const isValid = Boolean(invoiceNo.trim() && returnNo.trim() && customer.trim() && totals.total > 0)

  const save = async () => {
    const errs = {}
    if (!invoiceNo.trim()) errs.invoiceNo = 'इनवॉइस नंबर दर्ज करें'
    if (!returnNo.trim()) errs.returnNo = 'रिटर्न / क्रेडिट नोट नंबर दर्ज करें'
    setErrors(errs)
    if (Object.keys(errs).length > 0) return
    if (totals.total <= 0) {
      setServerError('कम से कम एक वैध आइटम जोड़ें।')
      return
    }
    if (originalBillAmount > 0 && totals.total > originalBillAmount) {
      setServerError('रिटर्न राशि मूल बिल राशि से ज़्यादा नहीं हो सकती।')
      return
    }

    setSaving(true)
    setServerError('')
    try {
      await udyogApi.createSalesReturn({
        sales_bill_id: originalBillId,
        original_bill_no: invoiceNo.trim(),
        return_no: returnNo.trim(),
        return_date: returnDate,
        customer_name: customer.trim(),
        reason,
        remarks: otherReason.trim() || null,
        items: items
          .filter((r) => r.name.trim() && num(r.qty) > 0 && num(r.rate) > 0)
          .map((r) => ({
            product_name: r.name.trim(),
            hsn_code: r.hsn.trim() || null,
            qty: num(r.qty),
            unit: r.unit,
            rate: num(r.rate),
            discount: num(r.disc),
            gst_rate: num(r.gst),
          })),
      })
      pushToast('सेल्स रिटर्न / क्रेडिट नोट सफलतापूर्वक सेव हो गया', 'success')
      setInvoiceNo('')
      setCustomer('')
      setOriginalBillAmount(0)
      setOriginalBillId(null)
      setReturnNo(genReturnNo())
      setOtherReason('')
      setItems([newRow()])
      setFile(null)
    } catch (err) {
      setServerError(err.message || 'सेल्स रिटर्न सेव करने में त्रुटि हुई।')
    } finally {
      setSaving(false)
    }
  }

  return {
    pushToast, invoiceNo, setInvoiceNo, invoiceDate, setInvoiceDate, customer, setCustomer,
    originalBillAmount, lookupInvoice, lookingUp,
    returnNo, setReturnNo, returnDate, setReturnDate, reason, setReason, otherReason, setOtherReason,
    items, rows, updateItem, removeItem, addItem, clearItems, file, setFile, totals, errors, clearErr,
    saving, isValid, serverError, save,
  }
}

function useIsDesktop() {
  const query = '(min-width: 1024px)'
  const get = () => typeof window !== 'undefined' && window.matchMedia(query).matches
  const [match, setMatch] = useState(get)
  useEffect(() => {
    const mq = window.matchMedia(query)
    const onChange = (e) => setMatch(e.matches)
    setMatch(mq.matches)
    mq.addEventListener ? mq.addEventListener('change', onChange) : mq.addListener(onChange)
    return () => (mq.removeEventListener ? mq.removeEventListener('change', onChange) : mq.removeListener(onChange))
  }, [])
  return match
}

export default function SalesReturn() {
  const form = useReturnForm()
  const isDesktop = useIsDesktop()
  return (
    <Layout title="Sales Return" subtitle="सेल्स रिटर्न / क्रेडिट नोट">
      {isDesktop ? <SalesReturnDesktop f={form} /> : <SalesReturnMobile f={form} />}
    </Layout>
  )
}

const DINPUT = 'w-full h-11 rounded-lg border bg-white text-[13px] font-semibold outline-none focus:border-green-600 placeholder:text-slate-300'

function DField({ label, required, children, error }) {
  return (
    <div className="min-w-0">
      <span className="block text-[12px] font-semibold mb-1.5" style={{ color: C.label }}>
        {label}{required && <span className="text-red-500"> *</span>}
      </span>
      {children}
      {error && <p role="alert" className="mt-1 text-[11px] font-semibold text-red-600">{error}</p>}
    </div>
  )
}

function DInput({ icon: Icon, error, readOnly, center, onIconClick, iconLabel, ...props }) {
  return (
    <div className="relative">
      <input
        readOnly={readOnly}
        {...props}
        className={`${DINPUT} ${Icon ? 'pl-3 pr-10' : 'px-3'} ${center ? 'text-right' : ''} ${readOnly ? 'bg-slate-100' : ''}`}
        style={{ borderColor: error ? '#dc2626' : C.field, color: C.text }}
      />
      {Icon && (onIconClick
        ? <button type="button" aria-label={iconLabel} onClick={onIconClick} className="absolute right-0 top-0 h-11 px-3 flex items-center focus-ring rounded-r-lg"><Icon size={17} style={{ color: C.label }} /></button>
        : <Icon size={17} className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: C.muted }} />)}
    </div>
  )
}

function DDate({ value, onChange, label }) {
  return (
    <div className="relative h-11 rounded-lg border bg-white flex items-center focus-within:border-green-600" style={{ borderColor: C.field }}>
      <span className="pl-3 pr-10 text-[13px] font-semibold" style={{ color: C.text }}>{showDate(value)}</span>
      <Calendar size={17} className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: C.muted }} />
      <input type="date" aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} onClick={(e) => { try { e.currentTarget.showPicker?.() } catch {} }} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" />
    </div>
  )
}

function DCard({ title, sub, innerRef, children }) {
  return (
    <section ref={innerRef} className="rounded-xl border bg-white p-4 xl:p-5" style={{ borderColor: C.border, scrollMarginTop: 90 }}>
      <h2 className="text-[16px] font-bold mb-4" style={{ color: C.label }}>
        {title}{sub && <span className="ml-1.5 text-[14px] font-semibold">{sub}</span>}
      </h2>
      {children}
    </section>
  )
}

const TH = 'px-2 py-2.5 text-[11px] font-bold border border-slate-200 text-center leading-tight whitespace-nowrap'
const TD = 'border border-slate-200 text-center text-[12px]'
const cellIn = 'w-full min-w-0 h-10 bg-transparent px-1.5 text-center outline-none focus:bg-green-50'

function SalesReturnDesktop({ f }) {
  const {
    pushToast, invoiceNo, setInvoiceNo, invoiceDate, setInvoiceDate, customer, setCustomer,
    originalBillAmount, lookupInvoice,
    returnNo, setReturnNo, returnDate, setReturnDate, reason, setReason, otherReason, setOtherReason,
    rows, updateItem, removeItem, addItem, clearItems, file, setFile, totals, errors, clearErr,
    saving, isValid, serverError, save,
  } = f
  const refs = { info: useRef(null), items: useRef(null), summary: useRef(null) }
  const [step, setStep] = useState(0)

  const goTo = (i) => {
    setStep(i)
    refs[STEPS[i].target].current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const tiles = [
    ['टैक्सेबल वैल्यू (₹)', totals.taxable],
    ['CGST (₹)', totals.cgst],
    ['SGST (₹)', totals.sgst],
    ['IGST (₹)', totals.igst],
    ['Cess (₹)', totals.cess],
  ]

  return (
    <div>
      <PageHeader
        code="SCR-004A"
        title="सेल्स रिटर्न / क्रेडिट नोट"
        subtitle="Sales Return / Credit Note"
        actions={
          <>
            <Button variant="outline" icon={Share2} size="sm" onClick={() => window.print()}>PDF / शेयर करें</Button>
            <Button variant="outline" icon={Printer} size="sm" onClick={() => window.print()}>प्रिंट करें</Button>
            <Button variant="primary" icon={Save} size="sm" disabled={saving || !isValid} onClick={save}>
              {saving ? 'सेव हो रहा है...' : 'सेव करें'}
            </Button>
          </>
        }
      />

      {serverError && (
        <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-medium text-red-700">
          {serverError}
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_280px] xl:grid-cols-[minmax(0,1fr)_320px] mb-3">
        <div className="min-w-0 space-y-4">
          <nav aria-label="चरण" className="flex items-center px-2 pt-1">
            {STEPS.map((s, i) => (
              <React.Fragment key={s.label}>
                <button type="button" onClick={() => goTo(i)} className="shrink-0 flex items-center gap-2 focus-ring rounded">
                  <span className="w-7 h-7 rounded-full flex items-center justify-center text-[13px] font-semibold border" style={{
                    background: step === i ? C.green : '#fff', color: step === i ? '#fff' : C.text, borderColor: step === i ? C.green : '#94a3b8',
                  }}>{i + 1}</span>
                  <span className="text-[12.5px] font-semibold" style={{ color: step === i ? C.green : C.text }}>{s.label}</span>
                </button>
                {i < STEPS.length - 1 && <span className="flex-1 h-px bg-slate-300 mx-4" />}
              </React.Fragment>
            ))}
          </nav>

          <DCard title="1. बिल संदर्भ" sub="(Original Invoice Reference)" innerRef={refs.info}>
            <div className="grid gap-4 grid-cols-2 xl:grid-cols-4">
              <DField label="इनवॉइस नंबर" required error={errors.invoiceNo}>
                <DInput
                  icon={Search}
                  iconLabel="इनवॉइस खोजें"
                  onIconClick={lookupInvoice}
                  onKeyDown={(e) => e.key === 'Enter' && lookupInvoice()}
                  placeholder="उदा. INV-2026-1001"
                  value={invoiceNo}
                  error={errors.invoiceNo}
                  onChange={(e) => { setInvoiceNo(e.target.value); clearErr('invoiceNo') }}
                />
              </DField>
              <DField label="इनवॉइस दिनांक"><DDate value={invoiceDate} onChange={setInvoiceDate} label="इनवॉइस दिनांक" /></DField>
              <DField label="ग्राहक का नाम" required>
                <DInput icon={User} placeholder="ग्राहक का नाम" value={customer} onChange={(e) => setCustomer(e.target.value)} />
              </DField>
              <DField label="मूल बिल राशि (₹)"><DInput readOnly center value={money(originalBillAmount)} /></DField>
            </div>
          </DCard>

          <DCard title="2. रिटर्न जानकारी">
            <div className="grid gap-4 grid-cols-2 xl:grid-cols-4">
              <DField label="रिटर्न / क्रेडिट नोट नंबर" required error={errors.returnNo}>
                <DInput icon={Settings} value={returnNo} error={errors.returnNo} onChange={(e) => { setReturnNo(e.target.value); clearErr('returnNo') }} />
              </DField>
              <DField label="रिटर्न दिनांक" required><DDate value={returnDate} onChange={setReturnDate} label="रिटर्न दिनांक" /></DField>
              <DField label="रिटर्न का कारण" required>
                <div className="relative">
                  <select value={reason} onChange={(e) => setReason(e.target.value)} className={`${DINPUT} appearance-none pl-3 pr-9`} style={{ borderColor: C.field, color: C.text }}>
                    {REASONS.map((r) => <option key={r}>{r}</option>)}
                  </select>
                  <ChevronDown size={17} className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: C.text }} />
                </div>
              </DField>
              <DField label="अन्य कारण (यदि हो)">
                <div className="relative rounded-lg border bg-white focus-within:border-green-600" style={{ borderColor: C.field }}>
                  <textarea rows={2} maxLength={250} placeholder="टिप्पणी लिखें" value={otherReason} onChange={(e) => setOtherReason(e.target.value)} className="block w-full resize-none bg-transparent px-3 pt-2 pb-4 text-[13px] outline-none" style={{ color: C.text }} />
                  <span className="absolute right-2.5 bottom-1 text-[10px]" style={{ color: C.muted }}>{otherReason.length}/250</span>
                </div>
              </DField>
            </div>
          </DCard>

          <DCard title="3. आइटम विवरण" sub="(रिटर्न के लिए आइटम)" innerRef={refs.items}>
            <div className="overflow-x-auto rounded-lg">
              <table className="w-full min-w-[980px] border-collapse" style={{ color: C.text }}>
                <thead>
                  <tr className="bg-slate-50" style={{ color: C.label }}>
                    <th rowSpan={2} className={TH}>#</th>
                    <th rowSpan={2} className={`${TH} min-w-[130px]`}>प्रोडक्ट नाम</th>
                    <th rowSpan={2} className={TH}>HSN<br />Code</th>
                    <th rowSpan={2} className={TH}>Qty<br /><span className="font-medium">(रिटर्न)</span></th>
                    <th rowSpan={2} className={TH}>Unit</th>
                    <th rowSpan={2} className={TH}>रेट (₹)</th>
                    <th rowSpan={2} className={TH}>डिस्काउंट (₹)</th>
                    <th rowSpan={2} className={TH}>टैक्सेबल<br />वैल्यू (₹)</th>
                    <th rowSpan={2} className={TH}>GST %</th>
                    <th colSpan={3} className={TH}>टैक्स (₹)</th>
                    <th rowSpan={2} className={TH}>Cess (₹)</th>
                    <th rowSpan={2} className={TH}>राशि (₹)</th>
                    <th rowSpan={2} className={TH}>एक्शन</th>
                  </tr>
                  <tr className="bg-slate-50" style={{ color: C.label }}>
                    <th className={TH}>CGST (₹)</th><th className={TH}>SGST (₹)</th><th className={TH}>IGST (₹)</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map(({ r, taxable, cgst, sgst, igst, cess, net }, i) => (
                    <tr key={r.id} className="hover:bg-slate-50/60">
                      <td className={`${TD} w-10`}>{i + 1}</td>
                      <td className={TD}><input value={r.name} onChange={(e) => updateItem(r.id, 'name', e.target.value)} placeholder="प्रोडक्ट" className={`${cellIn} text-left`} /></td>
                      <td className={`${TD} w-[76px]`}><input value={r.hsn} onChange={(e) => updateItem(r.id, 'hsn', e.target.value.replace(/\D/g, ''))} className={cellIn} /></td>
                      <td className={`${TD} w-[72px]`}><input value={r.qty} inputMode="decimal" onChange={(e) => updateItem(r.id, 'qty', e.target.value.replace(/[^0-9.]/g, ''))} className={cellIn} /></td>
                      <td className={`${TD} w-[70px]`}><select value={r.unit} onChange={(e) => updateItem(r.id, 'unit', e.target.value)} className="w-full h-10 bg-transparent text-center outline-none">{UNITS.map((u) => <option key={u}>{u}</option>)}</select></td>
                      <td className={`${TD} w-[90px]`}><input value={r.rate} inputMode="decimal" onChange={(e) => updateItem(r.id, 'rate', e.target.value.replace(/[^0-9.]/g, ''))} className={cellIn} /></td>
                      <td className={`${TD} w-[84px]`}><input value={r.disc} inputMode="decimal" onChange={(e) => updateItem(r.id, 'disc', e.target.value.replace(/[^0-9.]/g, ''))} className={cellIn} /></td>
                      <td className={`${TD} w-[84px]`}>{money(taxable)}</td>
                      <td className={`${TD} w-[70px]`}><select value={r.gst} onChange={(e) => updateItem(r.id, 'gst', e.target.value)} className="w-full h-10 bg-transparent text-center outline-none">{GST_SLABS.map((g) => <option key={g} value={g}>{g}%</option>)}</select></td>
                      <td className={`${TD} w-[70px]`}>{money(cgst)}</td>
                      <td className={`${TD} w-[70px]`}>{money(sgst)}</td>
                      <td className={`${TD} w-[70px]`}>{money(igst)}</td>
                      <td className={`${TD} w-[70px]`}>{money(cess)}</td>
                      <td className={`${TD} w-[84px] font-semibold`}>{money(net)}</td>
                      <td className={`${TD} w-[64px]`}>
                        <button type="button" onClick={() => removeItem(r.id)} className="p-2 text-red-500 hover:bg-red-50 rounded"><Trash2 size={16} /></button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-3 flex items-center justify-between gap-3">
              <button type="button" onClick={addItem} className="inline-flex items-center gap-1.5 h-10 px-4 rounded-lg border bg-white text-[13px] font-semibold hover:bg-green-50" style={{ borderColor: C.field, color: C.green }}>
                <Plus size={16} /> आइटम जोड़ें
              </button>
              <button type="button" onClick={clearItems} disabled={rows.length === 0} className="inline-flex items-center gap-1.5 h-10 px-4 rounded-lg border bg-white text-[13px] font-semibold text-red-600 disabled:opacity-40" style={{ borderColor: '#fca5a5' }}>
                <Trash2 size={15} /> सभी हटाएं
              </button>
            </div>

            <div ref={refs.summary} className="mt-5 rounded-xl border p-3 xl:p-4" style={{ borderColor: C.border }}>
              <h3 className="text-[14px] font-bold mb-3" style={{ color: C.text }}>रिटर्न समरी</h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3">
                {tiles.map(([k, v]) => (
                  <div key={k} className="rounded-lg border bg-white px-2 py-3 text-center" style={{ borderColor: C.border }}>
                    <p className="text-[11.5px] font-semibold mb-1.5" style={{ color: C.text }}>{k}</p>
                    <p className="text-[19px] font-bold leading-none" style={{ color: C.text }}>{money(v)}</p>
                  </div>
                ))}
                <div className="rounded-lg border px-2 py-3 text-center" style={{ background: '#eef7f0', borderColor: '#cfe8d6' }}>
                  <p className="text-[11.5px] font-semibold mb-1.5" style={{ color: C.green }}>कुल रिटर्न राशि (₹)</p>
                  <p className="text-[19px] font-bold leading-none" style={{ color: C.green }}>{money(totals.total)}</p>
                </div>
              </div>
            </div>
          </DCard>

          <div className="grid grid-cols-[1fr_1.4fr] gap-4">
            <button type="button" onClick={() => window.history.back()} className="h-12 rounded-lg border bg-white text-[14px] font-semibold hover:bg-slate-50" style={{ borderColor: C.field, color: C.label }}>रद्द करें</button>
            <button type="button" disabled={saving || !isValid} onClick={save} className="h-12 rounded-lg text-[14px] font-semibold text-white disabled:opacity-50" style={{ background: C.green }}>
              {saving ? 'सेव हो रहा है...' : 'सेव करें'}
            </button>
          </div>
        </div>

        <aside className="min-w-0 space-y-4 lg:sticky lg:top-4 self-start">
          <section className="rounded-xl border bg-white p-4" style={{ borderColor: C.border }}>
            <h3 className="text-[15px] font-bold mb-3" style={{ color: C.label }}>बिल संदर्भ सारांश</h3>
            <dl className="space-y-2.5 text-[12px]" style={{ color: C.text }}>
              {[
                ['इनवॉइस नंबर :', invoiceNo || '—'],
                ['इनवॉइस दिनांक :', showDate(invoiceDate) || '—'],
                ['ग्राहक का नाम :', customer || '—'],
                ['मूल बिल राशि (₹) :', money(originalBillAmount)],
              ].map(([k, v]) => (
                <div key={k} className="flex items-center justify-between gap-3"><dt>{k}</dt><dd className="font-semibold text-right truncate">{v}</dd></div>
              ))}
            </dl>
          </section>

          <section className="rounded-xl border bg-white p-4" style={{ borderColor: C.border }}>
            <h3 className="text-[15px] font-bold mb-3" style={{ color: C.label }}>रिटर्न नोट्स</h3>
            <ul className="space-y-3 text-[12px] leading-snug" style={{ color: C.text }}>
              {RETURN_NOTES.map((n) => (
                <li key={n} className="flex items-start gap-2"><CheckCircle2 size={15} className="text-green-600 shrink-0 mt-0.5" />{n}</li>
              ))}
            </ul>
          </section>
        </aside>
      </div>
    </div>
  )
}

function MField({ label, required, children }) {
  return (
    <div className="min-w-0">
      <span className="block font-semibold mb-1" style={{ color: C.label, fontSize: cl(11, 3.3, 14) }}>
        {label}{required && <span className="text-red-500"> *</span>}
      </span>
      {children}
    </div>
  )
}

function Box({ children, readOnly, error, className = '' }) {
  return (
    <div className={`relative flex items-center w-full rounded-lg border ${readOnly ? 'bg-slate-100' : 'bg-white focus-within:border-green-600'} ${className}`} style={{ borderColor: error ? '#dc2626' : C.field, height: cl(40, 11.5, 50) }}>
      {children}
    </div>
  )
}
const inputCls = 'flex-1 min-w-0 h-full bg-transparent pl-3 pr-9 outline-none placeholder:text-slate-400'
const inputStyle = { color: C.text, fontSize: cl(12, 3.6, 15) }
const iconStyle = { color: C.muted, width: cl(15, 4.4, 20), height: cl(15, 4.4, 20) }

function DateBox({ value, onChange, ariaLabel }) {
  return (
    <Box>
      <span className="pl-3 pr-9 font-medium" style={inputStyle}>{showDate(value)}</span>
      <Calendar className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" style={iconStyle} />
      <input type="date" aria-label={ariaLabel} value={value} onChange={(e) => onChange(e.target.value)} onClick={(e) => { try { e.currentTarget.showPicker?.() } catch {} }} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" />
    </Box>
  )
}

function SalesReturnMobile({ f }) {
  const {
    invoiceNo, setInvoiceNo, invoiceDate, setInvoiceDate, customer, setCustomer,
    originalBillAmount, lookupInvoice,
    returnNo, setReturnNo, returnDate, setReturnDate, reason, setReason, otherReason, setOtherReason,
    items, updateItem, removeItem, addItem, totals, errors, clearErr,
    saving, isValid, serverError, save,
  } = f

  return (
    <div className="lg:hidden fixed inset-x-0 top-0 bottom-[56px] z-30 mx-auto w-full max-w-[900px] bg-white flex flex-col overflow-hidden">
      <MobileHeader />
      <main className="flex-1 overflow-y-auto overscroll-contain px-[clamp(12px,4vw,28px)] pt-1 pb-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <div className="text-center mb-3">
          <h1 className="font-bold leading-tight" style={{ color: C.label, fontSize: cl(17, 5.4, 26) }}>सेल्स रिटर्न / क्रेडिट नोट</h1>
          <p className="font-semibold leading-tight mt-0.5" style={{ color: C.text, fontSize: cl(11, 3.4, 15) }}>(SCR-004A)</p>
        </div>

        {serverError && (
          <p className="mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">{serverError}</p>
        )}

        <section className="mb-5">
          <h2 className="font-bold mb-3" style={{ color: C.label, fontSize: cl(14, 4.3, 19) }}>1. बिल संदर्भ</h2>
          <div className="grid grid-cols-2" style={{ gap: cl(8, 3, 16) }}>
            <MField label="इनवॉइस नंबर" required>
              <Box error={errors.invoiceNo}>
                <input value={invoiceNo} placeholder="INV-..." onChange={(e) => { setInvoiceNo(e.target.value); clearErr('invoiceNo') }} className={inputCls} style={inputStyle} />
                <button type="button" onClick={lookupInvoice} className="absolute right-0 h-full px-3 flex items-center"><Search style={{ ...iconStyle, color: C.label }} /></button>
              </Box>
            </MField>
            <MField label="इनवॉइस दिनांक"><DateBox value={invoiceDate} onChange={setInvoiceDate} ariaLabel="इनवॉइस दिनांक" /></MField>
            <MField label="ग्राहक का नाम" required><Box><input value={customer} onChange={(e) => setCustomer(e.target.value)} className={inputCls} style={inputStyle} /><User className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" style={iconStyle} /></Box></MField>
            <MField label="मूल बिल राशि (₹)"><Box readOnly><input readOnly value={money(originalBillAmount)} className="flex-1 min-w-0 h-full bg-transparent px-3 text-center font-bold outline-none" style={inputStyle} /></Box></MField>
          </div>
        </section>

        <section className="mb-5">
          <h2 className="font-bold mb-3" style={{ color: C.label, fontSize: cl(14, 4.3, 19) }}>2. रिटर्न जानकारी</h2>
          <div className="grid grid-cols-2" style={{ gap: cl(8, 3, 16) }}>
            <MField label="रिटर्न नंबर" required><Box error={errors.returnNo}><input value={returnNo} onChange={(e) => { setReturnNo(e.target.value); clearErr('returnNo') }} className={inputCls} style={inputStyle} /></Box></MField>
            <MField label="रिटर्न दिनांक" required><DateBox value={returnDate} onChange={setReturnDate} ariaLabel="रिटर्न दिनांक" /></MField>
          </div>
          <div className="mt-3">
            <MField label="रिटर्न का कारण" required>
              <Box>
                <select value={reason} onChange={(e) => setReason(e.target.value)} className="appearance-none w-full h-full bg-transparent pl-3 pr-9 outline-none rounded-lg" style={inputStyle}>
                  {REASONS.map((r) => <option key={r}>{r}</option>)}
                </select>
                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ ...iconStyle, color: C.text }} />
              </Box>
            </MField>
          </div>
        </section>

        <section className="mb-5">
          <h2 className="font-bold mb-3" style={{ color: C.label, fontSize: cl(14, 4.3, 19) }}>3. आइटम विवरण</h2>
          <div className="rounded-lg border overflow-hidden" style={{ borderColor: C.field }}>
            <table className="w-full table-fixed border-collapse" style={{ fontSize: cl(10, 3, 13), color: C.text }}>
              <thead>
                <tr className="bg-slate-50 font-semibold" style={{ color: C.label }}>
                  <th className="py-1.5 border-b border-r w-7">#</th>
                  <th className="py-1.5 border-b border-r">प्रोडक्ट नाम</th>
                  <th className="py-1.5 border-b border-r w-14">Qty</th>
                  <th className="py-1.5 border-b border-r w-16">रेट (₹)</th>
                  <th className="py-1.5 border-b w-9"></th>
                </tr>
              </thead>
              <tbody>
                {items.map((r, i) => (
                  <tr key={r.id} className="text-center">
                    <td className="py-1.5 border-b border-r">{i + 1}</td>
                    <td className="border-b border-r"><input value={r.name} placeholder="प्रोडक्ट" onChange={(e) => updateItem(r.id, 'name', e.target.value)} className="w-full px-1.5 py-1.5 bg-transparent outline-none" /></td>
                    <td className="border-b border-r"><input value={r.qty} inputMode="decimal" onChange={(e) => updateItem(r.id, 'qty', e.target.value.replace(/[^0-9.]/g, ''))} className="w-full text-center py-1.5 bg-transparent outline-none" /></td>
                    <td className="border-b border-r"><input value={r.rate} inputMode="decimal" onChange={(e) => updateItem(r.id, 'rate', e.target.value.replace(/[^0-9.]/g, ''))} className="w-full text-center py-1.5 bg-transparent outline-none" /></td>
                    <td className="border-b"><button type="button" onClick={() => removeItem(r.id)} className="p-1 text-red-500"><Trash2 size={14} /></button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <button type="button" onClick={addItem} className="mt-3 mx-auto flex items-center justify-center gap-1.5 rounded-lg border bg-white font-semibold" style={{ borderColor: C.field, color: C.green, height: cl(36, 10.5, 46), width: cl(130, 38, 200), fontSize: cl(12, 3.6, 15) }}>
            <Plus size={16} /> आइटम जोड़ें
          </button>
          <div className="mt-4 rounded-xl border bg-slate-50 px-3.5 py-3 flex justify-between items-baseline font-bold" style={{ borderColor: C.field }}>
            <span style={{ color: C.text, fontSize: cl(13, 3.9, 17) }}>कुल रिटर्न राशि (₹)</span>
            <span style={{ color: C.green, fontSize: cl(16, 5, 22) }}>{money(totals.total)}</span>
          </div>
        </section>
      </main>

      <div className="shrink-0 grid grid-cols-2 border-t bg-white px-[clamp(12px,4vw,28px)] py-2.5" style={{ borderColor: C.border, gap: cl(10, 3.5, 18) }}>
        <button type="button" onClick={() => window.history.back()} className="rounded-lg border bg-white font-semibold" style={{ borderColor: C.green, color: C.green, height: cl(40, 11.5, 50), fontSize: cl(13, 3.9, 16) }}>रद्द करें</button>
        <button type="button" disabled={saving || !isValid} onClick={save} className="rounded-lg font-semibold text-white disabled:opacity-50" style={{ background: C.green, height: cl(40, 11.5, 50), fontSize: cl(13, 3.9, 16) }}>
          {saving ? 'सेव...' : 'सेव करें'}
        </button>
      </div>
    </div>
  )
}