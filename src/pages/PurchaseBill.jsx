import React, { useEffect, useMemo, useRef, useState } from 'react'
import {
  Send, Printer, FileText, Save, Paperclip, Settings, Calendar, User, Phone,
  ChevronDown, Trash2, Plus, Info, X, CheckCircle2,
} from 'lucide-react'
import Layout from '../components/layout/Layout'
import MobileHeader from '../components/layout/MobileHeader'
import PageHeader from '../components/common/PageHeader'
import Button from '../components/common/Button'
import { useApp } from '../context/AppContext'
import { udyogApi } from '../api/udyogApi'

const STEPS = [
  { label: 'बिल जानकारी', target: 'sec-bill' },
  { label: 'सप्लायर जानकारी', target: 'sec-supplier' },
  { label: 'आइटम विवरण', target: 'sec-items' },
  { label: 'GST जानकारी', target: 'sec-gst' },
  { label: 'अन्य जानकारी', target: 'sec-other' },
  { label: 'सारांश & सेव', target: 'sec-summary' },
]

const UNITS = ['BAG', 'KG', 'PCS', 'LTR', 'MTR', 'TON', 'BOX', 'NOS']
const STATES = ['Bihar (10)', 'Uttar Pradesh (09)', 'Jharkhand (20)', 'West Bengal (19)', 'Delhi (07)', 'Maharashtra (27)']

const todayISO = () => new Date().toISOString().slice(0, 10)
const genPurchaseNo = () => `PB-${new Date().getFullYear()}-${String(Math.floor(1000 + Math.random() * 9000))}`
const fmt = (n) => (Number.isFinite(n) ? n : 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100
const num = (v) => {
  const n = parseFloat(String(v).replace(/,/g, ''))
  return Number.isFinite(n) && n > 0 ? n : 0
}
const displayDate = (iso) => {
  if (!iso) return '—'
  const [y, m, d] = iso.split('-')
  return `${d}/${m}/${y}`
}

const HI = [
  'शून्य', 'एक', 'दो', 'तीन', 'चार', 'पाँच', 'छह', 'सात', 'आठ', 'नौ', 'दस', 'ग्यारह', 'बारह', 'तेरह', 'चौदह',
  'पंद्रह', 'सोलह', 'सत्रह', 'अठारह', 'उन्नीस', 'बीस', 'इक्कीस', 'बाईस', 'तेईस', 'चौबीस', 'पच्चीस', 'छब्बीस',
  'सत्ताईस', 'अट्ठाईस', 'उनतीस', 'तीस', 'इकतीस', 'बत्तीस', 'तैंतीस', 'चौंतीस', 'पैंतीस', 'छत्तीस', 'सैंतीस',
  'अड़तीस', 'उनतालीस', 'चालीस', 'इकतालीस', 'बयालीस', 'तैंतीस', 'चौवालीस', 'पैंतालीस', 'छियालीस', 'सैंतालीस',
  'अड़तालीस', 'उनचास', 'पचास', 'इक्यावन', 'बावन', 'तिरपन', 'चौवन', 'पचपन', 'छप्पन', 'सत्तावन', 'अट्ठावन',
  'उनसठ', 'साठ', 'इकसठ', 'बासठ', 'तिरसठ', 'चौंसठ', 'पैंसठ', 'छियासठ', 'सड़सठ', 'अड़सठ', 'उनहत्तर', 'सत्तर',
  'इकहत्तर', 'बहत्तर', 'तिहत्तर', 'चौहत्तर', 'पचहत्तर', 'छिहत्तर', 'सतहत्तर', 'अठहत्तर', 'उन्यासी', 'अस्सी',
  'इक्यासी', 'बयासी', 'तिरासी', 'चौरासी', 'पचासी', 'छियासी', 'सत्तासी', 'अट्ठासी', 'नवासी', 'नब्बे', 'इक्यानवे',
  'बानवे', 'तिरानवे', 'चौरानवे', 'पचानवे', 'छियानवे', 'सत्तानवे', 'अट्ठानवे', 'निन्यानवे',
]

function rupeesInHindi(total) {
  let rupees = Math.floor(total + 1e-9)
  const paise = Math.round((total - rupees) * 100)
  if (rupees === 0 && paise === 0) return 'रुपये शून्य मात्र'
  const parts = []
  const crore = Math.floor(rupees / 1e7); rupees %= 1e7
  const lakh = Math.floor(rupees / 1e5); rupees %= 1e5
  const thousand = Math.floor(rupees / 1e3); rupees %= 1e3
  const hundred = Math.floor(rupees / 100); rupees %= 100
  if (crore) parts.push(`${HI[crore] || crore} करोड़`)
  if (lakh) parts.push(`${HI[lakh] || lakh} लाख`)
  if (thousand) parts.push(`${HI[thousand] || thousand} हजार`)
  if (hundred) parts.push(`${HI[hundred] || hundred} सौ`)
  if (rupees) parts.push(HI[rupees] || String(rupees))
  let text = `रुपये ${parts.join(' ') || 'शून्य'}`
  if (paise) text += ` और ${HI[paise] || paise} पैसे`
  return `${text} मात्र`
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

const TaxRow = ({ label, value }) => (
  <div className="grid grid-cols-[4.5rem_1fr_auto] items-baseline text-[11px]">
    <span className="font-medium text-navy-800">{label}</span>
    <span className="text-navy-800">:</span>
    <span className="font-medium text-slate-900">{value}</span>
  </div>
)

const cellInput = 'w-full bg-transparent text-center text-[11px] text-slate-700 outline-none rounded focus:bg-slate-50 py-1.5'

export default function PurchaseBill() {
  const { pushToast } = useApp()
  const nextId = useRef(2)
  const [step, setStep] = useState(1)

  const [suppliers, setSuppliers] = useState([])
  const [products, setProducts] = useState([])

  // 1. bill info
  const [billNo, setBillNo] = useState(genPurchaseNo)
  const [billDate, setBillDate] = useState(todayISO)
  const [billType, setBillType] = useState('Tax Invoice')
  const [purchaseType, setPurchaseType] = useState('Taxable Purchase')
  const [retail, setRetail] = useState(false)

  // 2. supplier
  const [supplier, setSupplier] = useState('')
  const [mobile, setMobile] = useState('')
  const [gstin, setGstin] = useState('')
  const [state, setState] = useState('Bihar (10)')

  // 3. items
  const [items, setItems] = useState([
    { id: 1, name: '', hsn: '', qty: '1', unit: 'PCS', rate: '' },
  ])

  // 4. GST
  const [gstRate, setGstRate] = useState('18')

  // 5. other
  const [transport, setTransport] = useState('')
  const [eway, setEway] = useState('')
  const [vehicle, setVehicle] = useState('')
  const [payMethod, setPayMethod] = useState('Bank Transfer')
  const [payTerm, setPayTerm] = useState('7 दिन के भीतर')
  const [remark, setRemark] = useState('')

  // 6. attachment
  const [fileName, setFileName] = useState('')
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')

  useEffect(() => {
    let active = true
    Promise.all([
      udyogApi.listParties().catch(() => []),
      udyogApi.listProducts().catch(() => []),
    ]).then(([pRes, prodRes]) => {
      if (!active) return
      const pList = Array.isArray(pRes) ? pRes : (pRes?.items || pRes?.parties || [])
      const prList = Array.isArray(prodRes) ? prodRes : (prodRes?.items || prodRes?.products || [])
      setSuppliers(pList.filter((p) => (p.party_type || p.type || '').toUpperCase() === 'SUPPLIER' || p.type === 'सप्लायर'))
      setProducts(prList)
    })
    return () => { active = false }
  }, [])

  const onSupplierChange = (val) => {
    setSupplier(val)
    const match = suppliers.find((s) => (s.name || '').toLowerCase() === val.trim().toLowerCase())
    if (match) {
      setMobile(match.mobile || '')
      setGstin(match.gst_number || match.gstin || '')
    }
  }

  const calc = useMemo(() => {
    const rows = items.map((it) => ({ ...it, taxable: round2(num(it.qty) * num(it.rate)) }))
    const taxable = round2(rows.reduce((s, r) => s + r.taxable, 0))
    const rate = num(gstRate)
    const intraState = state === 'Bihar (10)'
    const cgst = intraState ? round2((taxable * rate) / 200) : 0
    const sgst = intraState ? round2((taxable * rate) / 200) : 0
    const igst = intraState ? 0 : round2((taxable * rate) / 100)
    const cess = 0
    const totalTax = round2(cgst + sgst + igst + cess)
    const total = round2(taxable + totalTax)
    return { rows, taxable, cgst, sgst, igst, cess, totalTax, total }
  }, [items, gstRate, state])

  const updateItem = (id, key, value) => {
    setItems((list) => list.map((it) => {
      if (it.id !== id) return it
      const next = { ...it, [key]: value }
      if (key === 'name') {
        const match = products.find((p) => (p.name || '').toLowerCase() === value.trim().toLowerCase())
        if (match) {
          next.hsn = match.hsn_code || match.hsn || next.hsn || ''
          next.unit = match.unit || next.unit
          next.rate = String(match.purchase_rate ?? match.purchaseRate ?? next.rate ?? '')
        }
      }
      return next
    }))
  }
  const addItem = () =>
    setItems((list) => [...list, { id: nextId.current++, name: '', hsn: '', qty: '1', unit: 'PCS', rate: '' }])
  const removeItem = (id) => setItems((list) => list.filter((it) => it.id !== id))

  const goToStep = (i) => {
    setStep(i + 1)
    document.getElementById(STEPS[i].target)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }

  const isValid = Boolean(billNo.trim() && billDate && supplier.trim() && calc.total > 0)

  const resetForm = () => {
    setBillNo(genPurchaseNo())
    setBillDate(todayISO())
    setSupplier('')
    setMobile('')
    setGstin('')
    setItems([{ id: nextId.current++, name: '', hsn: '', qty: '1', unit: 'PCS', rate: '' }])
    setTransport('')
    setEway('')
    setVehicle('')
    setRemark('')
    setFileName('')
    setFormError('')
  }

  const saveBill = async (isDraft = false) => {
    if (!billNo.trim() || !supplier.trim()) {
      setFormError('कृपया खरीद बिल नंबर और सप्लायर का नाम दर्ज करें।')
      return
    }
    const validItems = items.filter((it) => it.name.trim() && num(it.qty) > 0 && num(it.rate) > 0)
    if (validItems.length === 0) {
      setFormError('कृपया कम से कम एक वैध आइटम जोड़ें।')
      return
    }

    setSaving(true)
    setFormError('')
    try {
      const matchedSupplier = suppliers.find((s) => (s.name || '').toLowerCase() === supplier.trim().toLowerCase())
      await udyogApi.createPurchaseBill({
        bill_no: billNo.trim(),
        bill_date: billDate,
        bill_type: billType,
        purchase_type: purchaseType,
        is_b2c: retail,
        party_id: matchedSupplier?.id || null,
        supplier_name: supplier.trim(),
        supplier_mobile: mobile.trim() || null,
        supplier_gstin: gstin.trim().toUpperCase() || null,
        state,
        gst_rate: num(gstRate),
        transport_name: transport.trim() || null,
        eway_bill_no: eway.trim() || null,
        vehicle_no: vehicle.trim().toUpperCase() || null,
        payment_method: payMethod,
        payment_term: payTerm,
        remarks: remark.trim() || null,
        is_draft: Boolean(isDraft),
        items: validItems.map((it) => {
          const matchedProd = products.find((p) => (p.name || '').toLowerCase() === it.name.trim().toLowerCase())
          return {
            product_id: matchedProd?.id || null,
            product_name: it.name.trim(),
            hsn_code: it.hsn.trim() || null,
            qty: num(it.qty),
            unit: it.unit,
            rate: num(it.rate),
            gst_rate: num(gstRate),
          }
        }),
      })
      pushToast(isDraft ? 'ड्राफ्ट सफलतापूर्वक सेव हो गया' : 'खरीद बिल सफलतापूर्वक सेव हो गया', 'success')
      if (!isDraft) resetForm()
    } catch (err) {
      setFormError(err.message || 'खरीद बिल सेव करने में त्रुटि हुई।')
    } finally {
      setSaving(false)
    }
  }

  /* ---------- mobile (< lg): sticky stepper <-> scroll sync ---------- */
  const mainRef = useRef(null)
  const secRefs = useRef([])
  const chipRefs = useRef([])
  const [mActive, setMActive] = useState(0)
  const mGoTo = (i) => {
    setMActive(i)
    secRefs.current[i]?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
  const mOnScroll = () => {
    const main = mainRef.current
    if (!main) return
    const line = main.getBoundingClientRect().top + 96
    let idx = 0
    secRefs.current.forEach((el, i) => { if (el && el.getBoundingClientRect().top <= line) idx = i })
    setMActive((prev) => (prev === idx ? prev : idx))
  }
  useEffect(() => {
    chipRefs.current[mActive]?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' })
  }, [mActive])
  const decimal = (v) => v.replace(/[^0-9.]/g, '')
  const onPickFile = (e) => {
    const f = e.target.files?.[0]
    if (!f) return
    if (f.size > 10 * 1024 * 1024) {
      e.target.value = ''
      return pushToast('फ़ाइल का साइज़ 10 MB से ज़्यादा नहीं होना चाहिए', 'warn')
    }
    setFileName(f.name)
  }

  return (
    <Layout title="Purchase Bill" subtitle="नया खरीद बिल">
      <datalist id="purchase-suppliers-list">
        {suppliers.map((s) => <option key={s.id} value={s.name} />)}
      </datalist>
      <datalist id="purchase-products-list">
        {products.map((p) => <option key={p.id} value={p.name} />)}
      </datalist>

      {/* ===================== DESKTOP (lg and up) ===================== */}
      <div className="hidden lg:block">
        <PageHeader
          code="SCR-005"
          title="नया खरीद बिल (Purchase Bill)"
          subtitle="New Purchase Bill + GST (HSN & Rate) + Other Information"
          actions={
            <>
              <Button variant="outline" icon={Send} size="md" onClick={() => window.print()}>PDF / शेयर करें</Button>
              <Button variant="outline" icon={Printer} size="md" onClick={() => window.print()}>प्रिंट करें</Button>
              <Button variant="outline" icon={FileText} size="md" disabled={saving || !isValid} onClick={() => saveBill(true)}>ड्राफ्ट सेव करें</Button>
              <Button variant="primary" icon={Save} size="md" disabled={saving || !isValid} onClick={() => saveBill(false)}>
                {saving ? 'सेव हो रहा है...' : 'बिल सेव करें'}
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

        <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_clamp(17.5rem,20%,21rem)] gap-4 items-start">
          <div className="space-y-4 min-w-0">
            <div className="grid grid-cols-1 md:grid-cols-2 2xl:grid-cols-[minmax(21rem,1.9fr)_minmax(14.5rem,1fr)_minmax(0,2.45fr)] gap-4 items-stretch">
              <Panel id="sec-bill" className="h-full">
                <CardTitle>1. बिल जानकारी</CardTitle>
                <div className="grid grid-cols-2 gap-x-3 gap-y-3">
                  <Field label="खरीद बिल नंबर" required>
                    <TextBox icon={Settings} value={billNo} onChange={(e) => setBillNo(e.target.value)} />
                  </Field>
                  <Field label="बिल दिनांक" required>
                    <DateBox value={billDate} onChange={(e) => setBillDate(e.target.value)} />
                  </Field>
                  <Field label="बिल प्रकार" required>
                    <SelectBox value={billType} onChange={(e) => setBillType(e.target.value)}>
                      <option>Tax Invoice</option>
                      <option>Retail</option>
                    </SelectBox>
                  </Field>
                  <Field label="खरीद का प्रकार">
                    <SelectBox value={purchaseType} onChange={(e) => setPurchaseType(e.target.value)}>
                      <option>Taxable Purchase</option>
                      <option>Exempt Purchase</option>
                    </SelectBox>
                  </Field>
                </div>
                <label className="mt-3 inline-flex items-center gap-2 text-[11px] font-medium text-navy-800 cursor-pointer">
                  <input type="checkbox" checked={retail} onChange={(e) => setRetail(e.target.checked)} className="w-3.5 h-3.5 rounded border-slate-300 accent-[#15803d]" />
                  रिटेल पर्चेज़ (B2C)
                </label>
              </Panel>

              <Panel id="sec-supplier" className="h-full">
                <CardTitle className="whitespace-nowrap">2. सप्लायर जानकारी</CardTitle>
                <div className="space-y-3">
                  <Field label="सप्लायर का नाम" required>
                    <TextBox list="purchase-suppliers-list" icon={User} placeholder="सप्लायर का नाम" value={supplier} onChange={(e) => onSupplierChange(e.target.value)} />
                  </Field>
                  <Field label="मोबाइल नंबर">
                    <TextBox icon={Phone} maxLength={10} placeholder="10 अंकों का मोबाइल नंबर" value={mobile} onChange={(e) => setMobile(e.target.value.replace(/\D/g, ''))} inputMode="tel" />
                  </Field>
                  <Field label="GSTIN (यदि हो)">
                    <TextBox placeholder="GSTIN दर्ज करें" value={gstin} onChange={(e) => setGstin(e.target.value.toUpperCase())} maxLength={15} />
                  </Field>
                  <Field label="राज्य" required>
                    <SelectBox value={state} onChange={(e) => setState(e.target.value)}>
                      {STATES.map((s) => <option key={s}>{s}</option>)}
                    </SelectBox>
                  </Field>
                </div>
              </Panel>

              <Panel id="sec-items" className="h-full min-w-0 md:col-span-2 2xl:col-span-1">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-[13px] font-bold text-navy-800">3. आइटम विवरण</h3>
                  <button type="button" onClick={addItem} className="inline-flex items-center gap-1.5 h-7 px-3 rounded-md border border-brandGreen-600 text-brandGreen-700 text-[11px] font-semibold hover:bg-brandGreen-50 focus-ring">
                    <Plus size={13} /> आइटम जोड़ें
                  </button>
                </div>

                <div className="rounded-lg border border-slate-200 overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[28rem] border-collapse text-[11px]">
                      <thead>
                        <tr className="bg-slate-50 text-slate-600 font-medium text-center leading-tight h-16">
                          <th className="border border-slate-200 w-8">#</th>
                          <th className="border border-slate-200 px-2">प्रोडक्ट नाम</th>
                          <th className="border border-slate-200 w-[3.25rem]">HSN<br /><span className="font-normal text-[10px] text-slate-500">कोड</span></th>
                          <th className="border border-slate-200 w-14">Qty<br /><span className="font-normal text-[10px] text-slate-500">(मात्रा)</span></th>
                          <th className="border border-slate-200 w-[4.5rem]">Unit<br /><span className="font-normal text-[10px] text-slate-500">(इकाई)</span></th>
                          <th className="border border-slate-200 w-14">Rate (₹)</th>
                          <th className="border border-slate-200 w-[4.5rem]">Taxable<br />Value (₹)</th>
                          <th className="border border-slate-200 w-12">Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {calc.rows.map((r, i) => (
                          <tr key={r.id} className="text-center text-slate-700 h-12">
                            <td className="border border-slate-200">{i + 1}</td>
                            <td className="border border-slate-200 px-1">
                              <input list="purchase-products-list" className={`${cellInput} text-left px-1`} value={r.name} placeholder="प्रोडक्ट नाम" onChange={(e) => updateItem(r.id, 'name', e.target.value)} />
                            </td>
                            <td className="border border-slate-200 px-1">
                              <input className={cellInput} value={r.hsn} onChange={(e) => updateItem(r.id, 'hsn', e.target.value)} />
                            </td>
                            <td className="border border-slate-200 px-1">
                              <input className={cellInput} value={r.qty} inputMode="decimal" onChange={(e) => updateItem(r.id, 'qty', e.target.value)} />
                            </td>
                            <td className="border border-slate-200 px-1.5">
                              <div className="relative">
                                <select value={r.unit} onChange={(e) => updateItem(r.id, 'unit', e.target.value)} className="w-full appearance-none h-6 rounded border border-slate-200 bg-white pl-2 pr-5 text-[10px] font-semibold text-slate-700 outline-none">
                                  {UNITS.map((u) => <option key={u}>{u}</option>)}
                                </select>
                                <ChevronDown size={11} className="absolute right-1.5 top-1/2 -translate-y-1/2 text-slate-600 pointer-events-none" />
                              </div>
                            </td>
                            <td className="border border-slate-200 px-1">
                              <input className={cellInput} value={r.rate} inputMode="decimal" onChange={(e) => updateItem(r.id, 'rate', e.target.value)} />
                            </td>
                            <td className="border border-slate-200">{fmt(r.taxable)}</td>
                            <td className="border border-slate-200">
                              <button type="button" onClick={() => removeItem(r.id)} aria-label="आइटम हटाएँ" className="text-red-500 hover:text-red-600 p-1 focus-ring rounded">
                                <Trash2 size={14} />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div className="flex items-center justify-between gap-3 bg-slate-50 border-t border-slate-200 px-3 py-2.5 text-[11px] font-semibold text-navy-800">
                    <span>कुल आइटम: {items.length}</span>
                    <span>कुल टैक्सेबल वैल्यू (₹) : {fmt(calc.taxable)}</span>
                  </div>
                </div>
              </Panel>
            </div>

            <Panel id="sec-gst">
              <CardTitle>4. GST जानकारी</CardTitle>
              <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-[minmax(0,1.75fr)_minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,.9fr)_minmax(0,.9fr)_minmax(0,.85fr)] gap-x-8 gap-y-4">
                <Field label="GST दर (%)" required>
                  <SelectBox value={gstRate} onChange={(e) => setGstRate(e.target.value)}>
                    {['0', '5', '12', '18', '28'].map((r) => <option key={r} value={r}>{r}%</option>)}
                  </SelectBox>
                </Field>
                <Field label="टैक्सेबल वैल्यू (₹)"><input readOnly value={fmt(calc.taxable)} className={`${CONTROL} !bg-slate-100 text-slate-700`} /></Field>
                <Field label="CGST (₹)"><input readOnly value={fmt(calc.cgst)} className={CONTROL} /></Field>
                <Field label="SGST (₹)"><input readOnly value={fmt(calc.sgst)} className={CONTROL} /></Field>
                <Field label="IGST (₹)"><input readOnly value={fmt(calc.igst)} className={CONTROL} /></Field>
                <Field label="Cess (₹)"><input readOnly value={fmt(calc.cess)} className={CONTROL} /></Field>
              </div>

              <div className="mt-5 rounded-lg border border-[#cfe6d4] bg-[#eef6ef] pl-8 pr-8 xl:pr-24 py-4 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold text-navy-800">कुल टैक्स (₹)</p>
                  <p className="text-2xl font-bold text-brandGreen-700 mt-1 leading-tight">{fmt(calc.totalTax)}</p>
                </div>
                <div className="text-center">
                  <p className="text-xs font-semibold text-navy-800">कुल बिल राशि (₹)</p>
                  <p className="text-2xl font-bold text-brandGreen-700 mt-1 leading-tight">{fmt(calc.total)}</p>
                  <p className="text-[10px] font-semibold text-navy-800 mt-0.5">({rupeesInHindi(calc.total)})</p>
                </div>
              </div>
            </Panel>

            <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)] gap-4">
              <Panel id="sec-other">
                <CardTitle>5. अन्य जानकारी</CardTitle>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-x-4 gap-y-3">
                  <Field label="ट्रांसपोर्ट नाम (यदि हो)"><TextBox placeholder="ट्रांसपोर्ट नाम" value={transport} onChange={(e) => setTransport(e.target.value)} /></Field>
                  <Field label="ई-वे बिल नंबर (यदि हो)"><TextBox placeholder="ई-वे बिल नंबर" value={eway} onChange={(e) => setEway(e.target.value)} /></Field>
                  <Field label="वाहन नंबर (यदि हो)"><TextBox placeholder="वाहन नंबर" value={vehicle} onChange={(e) => setVehicle(e.target.value.toUpperCase())} /></Field>
                  <Field label="भुगतान विधि" required>
                    <SelectBox value={payMethod} onChange={(e) => setPayMethod(e.target.value)}>
                      <option>Bank Transfer</option><option>Cash</option><option>Cheque</option>
                    </SelectBox>
                  </Field>
                  <Field label="भुगतान शर्त (यदि हो)">
                    <SelectBox value={payTerm} onChange={(e) => setPayTerm(e.target.value)}>
                      <option>7 दिन के भीतर</option><option>तुरंत</option><option>30 दिन के भीतर</option>
                    </SelectBox>
                  </Field>
                  <Field label="टिप्पणी (यदि हो)">
                    <div className="relative">
                      <textarea value={remark} maxLength={250} placeholder="टिप्पणी लिखें" onChange={(e) => setRemark(e.target.value)} className={`${CONTROL} h-[4.5rem] py-2 resize-none`} />
                      <span className="absolute right-2.5 bottom-1.5 text-[10px] text-slate-500">{remark.length}/250</span>
                    </div>
                  </Field>
                </div>
              </Panel>

              <Panel>
                <CardTitle>6. अटैचमेंट (कोई दस्तावेज़, फोटो)</CardTitle>
                <label className="flex flex-col items-center justify-center gap-1.5 rounded-lg border border-dashed border-brandGreen-600 min-h-[10.5rem] px-3 py-6 text-center cursor-pointer hover:bg-brandGreen-50/40 transition-colors">
                  <Paperclip size={20} className="text-navy-700" />
                  <span className="text-xs font-bold text-navy-800">{fileName || 'दस्तावेज़ जोड़ें'}</span>
                  <span className="text-[11px] font-semibold text-navy-800">(फोटो / PDF / Document)</span>
                  <span className="text-[11px] text-navy-800">अधिकतम साइज़: 10 MB</span>
                  <input type="file" className="hidden" onChange={onPickFile} />
                </label>
              </Panel>
            </div>

            <div id="sec-summary" className="flex flex-col sm:flex-row gap-2.5">
              <button type="button" disabled={saving || !isValid} onClick={() => saveBill(true)} className="sm:flex-[1.2] h-10 inline-flex items-center justify-center gap-2 rounded-md border border-slate-200 bg-white text-xs font-semibold text-navy-800 hover:bg-slate-50 disabled:opacity-50 focus-ring">
                <FileText size={15} /> ड्राफ्ट के रुप में सेव करें
              </button>
              <button type="button" onClick={resetForm} className="sm:flex-1 h-10 inline-flex items-center justify-center rounded-md border border-slate-200 bg-white text-xs font-semibold text-navy-800 hover:bg-slate-50 focus-ring">
                रीसेट करें
              </button>
              <button type="button" disabled={saving || !isValid} onClick={() => saveBill(false)} className="sm:flex-[1.2] h-10 inline-flex items-center justify-center gap-2 rounded-md bg-brandGreen-700 text-white text-xs font-semibold hover:bg-brandGreen-600 disabled:opacity-50 focus-ring">
                <Save size={15} /> {saving ? 'सेव हो रहा है...' : 'बिल सेव करें'}
              </button>
            </div>
          </div>

          <aside className="space-y-4">
            <Panel>
              <CardTitle className="!text-sm">बिल सारांश</CardTitle>
              <div className="space-y-2.5">
                <SummaryRow label="बिल नंबर" value={billNo || '—'} />
                <SummaryRow label="बिल दिनांक" value={displayDate(billDate)} />
                <SummaryRow label="सप्लायर का नाम" value={supplier || '—'} />
                <SummaryRow label="कुल आइटम" value={items.length} />
                <SummaryRow label="कुल टैक्सेबल वैल्यू" value={`₹ ${fmt(calc.taxable)}`} />
                <SummaryRow label="कुल टैक्स" value={`₹ ${fmt(calc.totalTax)}`} />
                <SummaryRow label="कुल बिल राशि" value={`₹ ${fmt(calc.total)}`} />
              </div>
            </Panel>

            <Panel>
              <CardTitle className="!text-sm">टैक्स ब्रेकअप</CardTitle>
              <div className="space-y-2.5">
                <TaxRow label="CGST (₹)" value={fmt(calc.cgst)} />
                <TaxRow label="SGST (₹)" value={fmt(calc.sgst)} />
                <TaxRow label="IGST (₹)" value={fmt(calc.igst)} />
                <TaxRow label="Cess (₹)" value={fmt(calc.cess)} />
              </div>
              <div className="mt-3 rounded-lg border border-[#cfe6d4] bg-[#eef6ef] px-3 py-3 flex items-center justify-between">
                <span className="text-[11px] font-bold text-navy-800">कुल टैक्स (₹) :</span>
                <span className="text-xl font-bold text-brandGreen-700">{fmt(calc.totalTax)}</span>
              </div>
            </Panel>

            <Panel className="!bg-slate-50/60">
              <h3 className="flex items-center gap-1.5 text-[11px] font-bold text-navy-800 mb-2">
                <Info size={14} className="text-navy-700" /> नोट:
              </h3>
              <ul className="text-[11px] text-slate-700 space-y-2 leading-relaxed list-disc pl-4">
                <li>यह बिल GSTR-3B (ITC) और GSTR-2B / GSTR-1 (HSN Summary) के लिए उपयोग होगा।</li>
                <li>सभी जानकारी सही भरें।</li>
                <li>बिल सेव करने के बाद स्टॉक अपने-आप अपडेट हो जाएगा।</li>
              </ul>
            </Panel>
          </aside>
        </div>
      </div>

      {/* ===================== MOBILE (phone / small tablet, < lg) ===================== */}
      <div className="lg:hidden fixed inset-x-0 top-0 bottom-[56px] z-30 mx-auto w-full max-w-[900px] bg-white flex flex-col overflow-hidden">
        <MobileHeader />

        <main ref={mainRef} onScroll={mOnScroll} className="flex-1 overflow-y-auto overscroll-contain pt-1 pb-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" style={{ paddingInline: M_PAD }}>
          <div className="flex flex-col items-center text-center">
            <span className="inline-flex items-center rounded-md px-3 py-1 font-bold text-white leading-none" style={{ background: C.green, fontSize: cl(11, 3.4, 15) }}>SCR-005</span>
            <h1 className="font-bold leading-tight mt-2" style={{ color: C.label, fontSize: cl(20, 6.2, 30) }}>नया खरीद बिल (Purchase Bill)</h1>
            <p className="font-medium mt-1 px-2" style={{ color: C.text, fontSize: cl(11, 3.2, 15) }}>GST (HSN & Rate) और अन्य जानकारी के साथ खरीद बिल बनाएं</p>
          </div>

          {formError && (
            <p className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">{formError}</p>
          )}

          <nav aria-label="बिल के चरण" className="sticky top-0 z-10 bg-white mt-3 border-b" style={{ borderColor: C.border, marginInline: `calc(-1 * ${M_PAD})`, paddingInline: M_PAD }}>
            <ol className="flex items-center overflow-x-auto py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {STEPS.map((st, i) => (
                <li key={st.label} className="flex items-center shrink-0">
                  <button type="button" ref={(el) => { chipRefs.current[i] = el }} onClick={() => mGoTo(i)} className="flex items-center gap-1.5 rounded-full focus-ring">
                    <span className="rounded-full flex items-center justify-center font-semibold border shrink-0" style={{
                      width: cl(24, 7, 30), height: cl(24, 7, 30), fontSize: cl(11, 3.3, 14),
                      background: mActive === i ? C.green : '#fff', color: mActive === i ? '#fff' : C.text, borderColor: mActive === i ? C.green : '#94a3b8',
                    }}>{i + 1}</span>
                    <span className="font-semibold whitespace-nowrap" style={{ color: mActive === i ? C.green : C.text, fontSize: cl(11, 3.3, 14) }}>{st.label}</span>
                  </button>
                  {i < STEPS.length - 1 && <span className="h-px w-4 bg-slate-300 mx-2 shrink-0" />}
                </li>
              ))}
            </ol>
          </nav>

          <MCard title="1. बिल जानकारी" innerRef={(el) => { secRefs.current[0] = el }}>
            <div className="grid grid-cols-2" style={{ gap: M_GAP }}>
              <MField label="खरीद बिल नंबर" required><MText icon={Settings} value={billNo} onChange={(e) => setBillNo(e.target.value)} /></MField>
              <MField label="बिल दिनांक" required><MDate value={billDate} onChange={setBillDate} label="बिल दिनांक" /></MField>
              <MField label="बिल प्रकार" required><MSelect value={billType} onChange={setBillType} options={['Tax Invoice', 'Retail']} label="बिल प्रकार" /></MField>
              <MField label="खरीद का प्रकार"><MSelect value={purchaseType} onChange={setPurchaseType} options={['Taxable Purchase', 'Exempt Purchase']} label="खरीद का प्रकार" /></MField>
            </div>
            <label className="mt-3 inline-flex items-center gap-2 font-medium cursor-pointer" style={{ color: C.label, fontSize: cl(11.5, 3.5, 14) }}>
              <input type="checkbox" checked={retail} onChange={(e) => setRetail(e.target.checked)} className="w-4 h-4 rounded border-slate-300 accent-[#15803d]" />
              रिटेल पर्चेज़ (B2C)
            </label>
          </MCard>

          <MCard title="2. सप्लायर जानकारी" innerRef={(el) => { secRefs.current[1] = el }}>
            <MField label="सप्लायर का नाम" required>
              <MText list="purchase-suppliers-list" icon={User} placeholder="सप्लायर का नाम" value={supplier} onChange={(e) => onSupplierChange(e.target.value)} />
            </MField>
            <div className="grid grid-cols-2 mt-3" style={{ gap: M_GAP }}>
              <MField label="मोबाइल नंबर"><MText icon={Phone} inputMode="numeric" maxLength={10} value={mobile} onChange={(e) => setMobile(e.target.value.replace(/\D/g, ''))} /></MField>
              <MField label="राज्य" required><MSelect value={state} onChange={setState} options={STATES} label="राज्य" /></MField>
            </div>
            <div className="mt-3">
              <MField label="GSTIN (यदि हो)"><MText value={gstin} maxLength={15} onChange={(e) => setGstin(e.target.value.toUpperCase())} /></MField>
            </div>
          </MCard>

          <MCard title="3. आइटम विवरण" innerRef={(el) => { secRefs.current[2] = el }}>
            <div className="space-y-2.5">
              {calc.rows.map((r, i) => (
                <div key={r.id} className="rounded-lg border bg-slate-50 p-2.5" style={{ borderColor: C.field }}>
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-bold truncate" style={{ color: C.text, fontSize: cl(12, 3.6, 15) }}>{i + 1}. {r.name || 'नया आइटम'}</span>
                    <button type="button" aria-label="आइटम हटाएँ" onClick={() => removeItem(r.id)} className="p-1.5 -mr-1 text-red-500">
                      <Trash2 size={16} />
                    </button>
                  </div>
                  <div className="grid grid-cols-6" style={{ gap: cl(6, 2.4, 12) }}>
                    <div className="col-span-6">
                      <MField label="प्रोडक्ट नाम"><MText list="purchase-products-list" value={r.name} placeholder="प्रोडक्ट का नाम" onChange={(e) => updateItem(r.id, 'name', e.target.value)} /></MField>
                    </div>
                    <div className="col-span-3"><MField label="HSN कोड"><MText value={r.hsn} inputMode="numeric" onChange={(e) => updateItem(r.id, 'hsn', e.target.value.replace(/\D/g, ''))} /></MField></div>
                    <div className="col-span-3"><MField label="Unit"><MSelect value={r.unit} onChange={(v) => updateItem(r.id, 'unit', v)} options={UNITS} label="इकाई" /></MField></div>
                    <div className="col-span-3"><MField label="Qty"><MText center value={r.qty} inputMode="decimal" onChange={(e) => updateItem(r.id, 'qty', decimal(e.target.value))} /></MField></div>
                    <div className="col-span-3"><MField label="Rate (₹)"><MText center value={r.rate} inputMode="decimal" onChange={(e) => updateItem(r.id, 'rate', decimal(e.target.value))} /></MField></div>
                  </div>
                  <p className="mt-2 flex justify-between font-semibold" style={{ color: C.text, fontSize: cl(11.5, 3.5, 14) }}>
                    <span>Taxable Value (₹)</span><span>{fmt(r.taxable)}</span>
                  </p>
                </div>
              ))}
            </div>
            <button type="button" onClick={addItem} className="mt-3 mx-auto flex items-center justify-center gap-1.5 rounded-lg border bg-white font-semibold" style={{ borderColor: C.field, color: C.green, height: cl(36, 10.5, 46), width: cl(130, 38, 200), fontSize: cl(12, 3.6, 15) }}>
              <Plus size={16} /> आइटम जोड़ें
            </button>
          </MCard>

          <MCard title="4. GST जानकारी" innerRef={(el) => { secRefs.current[3] = el }}>
            <MField label="GST दर (%)" required><MSelect value={gstRate} onChange={setGstRate} options={['0', '5', '12', '18', '28']} label="GST दर" suffix="%" /></MField>
            <div className="mt-3 rounded-lg border px-3 py-3" style={{ background: '#eef6ef', borderColor: '#cfe6d4' }}>
              <div className="flex items-center justify-between">
                <span className="font-semibold" style={{ color: C.label, fontSize: cl(12, 3.6, 15) }}>कुल टैक्स (₹)</span>
                <span className="font-bold" style={{ color: C.green, fontSize: cl(17, 5.2, 24) }}>{fmt(calc.totalTax)}</span>
              </div>
              <div className="mt-2 pt-2 border-t flex items-center justify-between" style={{ borderColor: '#cfe6d4' }}>
                <span className="font-semibold" style={{ color: C.label, fontSize: cl(12, 3.6, 15) }}>कुल बिल राशि (₹)</span>
                <span className="font-bold" style={{ color: C.green, fontSize: cl(17, 5.2, 24) }}>{fmt(calc.total)}</span>
              </div>
            </div>
          </MCard>

          <MCard title="5. अन्य जानकारी" innerRef={(el) => { secRefs.current[4] = el }}>
            <div className="space-y-3">
              <MField label="ट्रांसपोर्ट नाम"><MText value={transport} onChange={(e) => setTransport(e.target.value)} /></MField>
              <div className="grid grid-cols-2" style={{ gap: M_GAP }}>
                <MField label="ई-वे बिल नंबर"><MText icon={Info} value={eway} onChange={(e) => setEway(e.target.value)} /></MField>
                <MField label="वाहन नंबर"><MText value={vehicle} onChange={(e) => setVehicle(e.target.value.toUpperCase())} /></MField>
                <MField label="भुगतान विधि" required><MSelect value={payMethod} onChange={setPayMethod} options={['Bank Transfer', 'Cash', 'Cheque']} label="भुगतान विधि" /></MField>
                <MField label="भुगतान शर्त"><MSelect value={payTerm} onChange={setPayTerm} options={['7 दिन के भीतर', 'तुरंत', '30 दिन के भीतर']} label="भुगतान शर्त" /></MField>
              </div>
              <MField label="टिप्पणी"><MArea rows={2} value={remark} onChange={setRemark} label="टिप्पणी" /></MField>
            </div>
          </MCard>
        </main>

        <div className="shrink-0 grid border-t bg-white py-2.5" style={{ borderColor: C.border, gap: cl(6, 2.4, 14), paddingInline: M_PAD, gridTemplateColumns: '1.15fr 1fr 1.15fr' }}>
          <button type="button" disabled={saving || !isValid} onClick={() => saveBill(true)} className="rounded-lg border bg-white font-semibold disabled:opacity-50" style={{ borderColor: C.green, color: C.green, height: M_BOX_H, fontSize: cl(11.5, 3.5, 15) }}>ड्राफ्ट सेव करें</button>
          <button type="button" onClick={resetForm} className="rounded-lg border bg-white font-semibold" style={{ borderColor: C.field, color: C.text, height: M_BOX_H, fontSize: cl(11.5, 3.5, 15) }}>रीसेट करें</button>
          <button type="button" disabled={saving || !isValid} onClick={() => saveBill(false)} className="rounded-lg font-semibold text-white disabled:opacity-50" style={{ background: C.green, height: M_BOX_H, fontSize: cl(11.5, 3.5, 15) }}>
            {saving ? 'सेव...' : 'बिल सेव करें'}
          </button>
        </div>
      </div>
    </Layout>
  )
}

const C = { green: '#14612e', label: '#1e3a8a', text: '#1f2937', muted: '#6b7280', border: '#e9ecf0', field: '#d9dde3' }
const cl = (min, vw, max) => `clamp(${min}px, ${vw}vw, ${max}px)`
const M_PAD = 'clamp(12px, 4vw, 28px)'
const M_GAP = cl(8, 3, 16)
const M_BOX_H = cl(40, 11.5, 50)
const mInputStyle = { color: C.text, fontSize: cl(12, 3.6, 15) }
const mIconStyle = { color: C.muted, width: cl(15, 4.4, 20), height: cl(15, 4.4, 20) }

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

function MBox({ children, readOnly }) {
  return (
    <div className={`relative flex items-center w-full rounded-lg border ${readOnly ? 'bg-slate-100' : 'bg-white focus-within:border-green-600'}`} style={{ borderColor: C.field, height: M_BOX_H }}>
      {children}
    </div>
  )
}

function MText({ icon: Icon, center, ...props }) {
  return (
    <MBox>
      <input {...props} className={`flex-1 min-w-0 h-full bg-transparent outline-none placeholder:text-slate-400 ${Icon ? 'pl-3 pr-9' : 'px-3'} ${center ? 'text-center' : ''}`} style={mInputStyle} />
      {Icon && <Icon className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" style={mIconStyle} />}
    </MBox>
  )
}

function MSelect({ value, onChange, options, label, suffix = '' }) {
  return (
    <MBox>
      <select value={value} onChange={(e) => onChange(e.target.value)} aria-label={label} className="appearance-none w-full h-full bg-transparent pl-3 pr-9 outline-none rounded-lg" style={mInputStyle}>
        {options.map((o) => <option key={o} value={o}>{o}{suffix}</option>)}
      </select>
      <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ ...mIconStyle, color: C.text }} />
    </MBox>
  )
}

function MDate({ value, onChange, label }) {
  return (
    <MBox>
      <span className="pl-3 pr-9 font-medium" style={mInputStyle}>{displayDate(value)}</span>
      <Calendar className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" style={mIconStyle} />
      <input type="date" aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} onClick={(e) => { try { e.currentTarget.showPicker?.() } catch {} }} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" />
    </MBox>
  )
}

function MArea({ value, onChange, rows = 3, label, max = 250 }) {
  return (
    <div className="relative rounded-lg border bg-white focus-within:border-green-600" style={{ borderColor: C.field }}>
      <textarea rows={rows} maxLength={max} value={value} onChange={(e) => onChange(e.target.value)} aria-label={label} className="block w-full resize-none bg-transparent px-3 pt-2.5 pb-5 outline-none" style={mInputStyle} />
      <span className="absolute right-2.5 bottom-1 text-[10px]" style={{ color: C.muted }}>{value.length}/{max}</span>
    </div>
  )
}

function MCard({ title, sub, innerRef, children }) {
  return (
    <section ref={innerRef} className="rounded-xl border bg-white mt-3" style={{ borderColor: C.border, padding: cl(12, 3.6, 18), scrollMarginTop: 72 }}>
      <h2 className="font-bold mb-3" style={{ color: C.label, fontSize: cl(14, 4.3, 19) }}>
        {title}{sub && <span className="font-semibold ml-1" style={{ fontSize: cl(11, 3.4, 14) }}>{sub}</span>}
      </h2>
      {children}
    </section>
  )
}