import React, { useEffect, useMemo, useRef, useState } from 'react'
import {
  Share2, Printer, FileText, Save, Paperclip, Plus, Search, Settings, Phone, Info, Calendar,
  Trash2, FilePlus, FileDown, CheckCircle2, ChevronDown, X,
} from 'lucide-react'
import Layout from '../components/layout/Layout'
import MobileHeader from '../components/layout/MobileHeader'
import PageHeader from '../components/common/PageHeader'
import { Field, Input, Select, Textarea } from '../components/common/Form'
import Button from '../components/common/Button'
import LineItemsTable, { newLineItem } from '../components/common/LineItemsTable'
import { useApp } from '../context/AppContext'
import { udyogApi } from '../api/udyogApi'

const TABS = ['बिल जानकारी', 'ग्राहक जानकारी', 'उत्पाद विवरण', 'GST जानकारी', 'अन्य जानकारी', 'संलग्नक', 'रिटर्न / क्रेडिट नोट']
const SELLER_STATE = 'Bihar (10)'
const STATES = ['Bihar (10)', 'Uttar Pradesh (09)', 'Jharkhand (20)', 'West Bengal (19)', 'Delhi (07)', 'Maharashtra (27)']
const BILL_TYPES = ['Tax Invoice (GST)', 'Retail', 'Exempt', 'SEZ', 'Export']
const GST_SLABS = ['0', '5', '12', '18', '28']
const RETURN_REASONS = ['खराब माल / Defective', 'गलत उत्पाद', 'अन्य']

const rules = [
  'सभी जानकारी सही और पूर्ण भरें।',
  'यह बिल GSTR-1 और GSTR-3B में उपयोग होगा।',
  'HSN, GST Rate, Taxable Value सही भरें।',
  'रिटर्न / क्रेडिट नोट का उपयोग केवल आवश्यक होने पर करें।',
  'संलग्नक अधिकतम साइज़ 10 MB तक अपलोड करें।',
]

const dataUsage = [
  'Sales Bill का डेटा GSTR-1, GSTR-3B, Sales Register, Day Book, Outstanding आदि रिपोर्ट में उपयोग होगा।',
  'Taxable Value, Tax Amount और HSN Summary रिपोर्ट में शामिल होगा।',
  'रिटर्न / क्रेडिट नोट का डेटा GSTR-1 और GSTR-3B में समायोजित होगा।',
]

const card = 'bg-white rounded-xl border border-slate-200 shadow-sm p-3'
const h3 = 'font-bold text-slate-800 text-sm mb-2'
const hint = 'text-[10px] text-slate-500 mt-1'

const todayISO = () => new Date().toISOString().slice(0, 10)
const genBillNo = () => `INV-${new Date().getFullYear()}-${String(Math.floor(1000 + Math.random() * 9000))}`
const money = (v) => Number(v || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const showDate = (iso) => (iso ? iso.split('-').reverse().join('/') : '')
const num = (v) => {
  const n = parseFloat(String(v ?? '').replace(/,/g, ''))
  return Number.isFinite(n) && n > 0 ? n : 0
}

function IconInput({ icon: Icon, ...props }) {
  return (
    <div className="relative">
      <Input {...props} />
      <Icon size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none" />
    </div>
  )
}

export default function SalesBill() {
  const { pushToast } = useApp()
  const [activeTab, setActiveTab] = useState(0)

  // Live master data
  const [customers, setCustomers] = useState([])
  const [products, setProducts] = useState([])

  // 1. Bill info
  const [billNo, setBillNo] = useState(genBillNo)
  const [billDate, setBillDate] = useState(todayISO)
  const [billType, setBillType] = useState(BILL_TYPES[0])

  // 2. Customer info
  const [customerName, setCustomerName] = useState('')
  const [customerMobile, setCustomerMobile] = useState('')
  const [customerGstin, setCustomerGstin] = useState('')
  const [placeOfSupply, setPlaceOfSupply] = useState(SELLER_STATE)

  // 3. Transport / Other
  const [transportDetails, setTransportDetails] = useState('')
  const [ewayBillNo, setEwayBillNo] = useState('')
  const [remarks, setRemarks] = useState('')

  // 6. Line items (shared structure)
  const [items, setItems] = useState([newLineItem()])
  const [files, setFiles] = useState([])

  // 7. Optional Return / Credit Note section
  const [returnMode, setReturnMode] = useState('Credit Note')
  const [origInvoice, setOrigInvoice] = useState('')
  const [creditNo, setCreditNo] = useState('')
  const [retReason, setRetReason] = useState(RETURN_REASONS[0])
  const [retRemarks, setRetRemarks] = useState('')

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
      setCustomers(pList.filter((p) => (p.party_type || p.type || 'CUSTOMER').toUpperCase() !== 'SUPPLIER'))
      setProducts(prList)
    })
    return () => { active = false }
  }, [])

  const onCustomerChange = (val) => {
    setCustomerName(val)
    const match = customers.find((c) => (c.name || '').toLowerCase() === val.trim().toLowerCase())
    if (match) {
      setCustomerMobile(match.mobile || '')
      setCustomerGstin(match.gst_number || match.gstin || '')
    }
  }

  const calc = useMemo(() => {
    const intra = placeOfSupply === SELLER_STATE
    let taxable = 0
    let tax = 0
    let totalQty = 0
    items.forEach((it) => {
      const q = num(it.qty)
      const r = num(it.rate)
      const g = num(it.gst ?? it.gstRate ?? 0)
      const lineTaxable = q * r
      taxable += lineTaxable
      tax += (lineTaxable * g) / 100
      totalQty += q
    })
    const cgst = intra ? tax / 2 : 0
    const sgst = intra ? tax / 2 : 0
    const igst = intra ? 0 : tax
    const grand = taxable + tax
    return { taxable, cgst, sgst, igst, cess: 0, grand, totalQty }
  }, [items, placeOfSupply])

  const isValid = Boolean(billNo.trim() && billDate && customerName.trim() && calc.grand > 0)

  const handleReset = () => {
    setBillNo(genBillNo())
    setBillDate(todayISO())
    setCustomerName('')
    setCustomerMobile('')
    setCustomerGstin('')
    setTransportDetails('')
    setEwayBillNo('')
    setRemarks('')
    setItems([newLineItem()])
    setFiles([])
    setFormError('')
  }

  const handleSave = async (isDraft = false) => {
    if (!billNo.trim() || !customerName.trim()) {
      setFormError('कृपया बिल नंबर और ग्राहक का नाम दर्ज करें।')
      return
    }
    const validItems = items.filter((it) => (it.name || it.product || '').trim() && num(it.qty) > 0 && num(it.rate) > 0)
    if (validItems.length === 0) {
      setFormError('कृपया कम से कम एक वैध आइटम (नाम, मात्रा और रेट) जोड़ें।')
      return
    }

    setSaving(true)
    setFormError('')
    try {
      const matchedCustomer = customers.find((c) => (c.name || '').toLowerCase() === customerName.trim().toLowerCase())
      await udyogApi.createSalesBill({
        bill_no: billNo.trim(),
        bill_date: billDate,
        bill_type: billType,
        party_id: matchedCustomer?.id || null,
        customer_name: customerName.trim(),
        customer_mobile: customerMobile.trim() || null,
        customer_gstin: customerGstin.trim().toUpperCase() || null,
        place_of_supply: placeOfSupply,
        transport_details: transportDetails.trim() || null,
        eway_bill_no: ewayBillNo.trim() || null,
        remarks: remarks.trim() || null,
        is_draft: Boolean(isDraft),
        items: validItems.map((it) => {
          const matchedProd = products.find((p) => (p.name || '').toLowerCase() === (it.name || it.product || '').trim().toLowerCase())
          return {
            product_id: matchedProd?.id || null,
            product_name: (it.name || it.product || '').trim(),
            hsn_code: (it.hsn || it.hsn_code || '').trim() || null,
            qty: num(it.qty),
            unit: it.unit || 'PCS',
            rate: num(it.rate),
            gst_rate: num(it.gst ?? it.gstRate ?? 0),
          }
        }),
      })
      pushToast(isDraft ? 'ड्राफ्ट सफलतापूर्वक सेव हो गया' : 'बिक्री बिल सफलतापूर्वक सेव हो गया', 'success')
      if (!isDraft) handleReset()
    } catch (err) {
      setFormError(err.message || 'बिल सेव करने में त्रुटि हुई।')
    } finally {
      setSaving(false)
    }
  }

  const gstSummary = [
    { label: 'Taxable Value (₹)', value: money(calc.taxable) },
    { label: 'Total CGST (₹)', value: money(calc.cgst) },
    { label: 'Total SGST (₹)', value: money(calc.sgst) },
    { label: 'Total IGST (₹)', value: money(calc.igst) },
    { label: 'Total Cess (₹)', value: money(calc.cess) },
  ]

  const summaryRows = [
    ['कुल आइटम :', String(items.length)],
    ['कुल मात्रा :', money(calc.totalQty)],
    ['कुल कर योग्य मूल्य :', `₹ ${money(calc.taxable)}`],
    ['कुल CGST :', `₹ ${money(calc.cgst)}`],
    ['कुल SGST :', `₹ ${money(calc.sgst)}`],
    ['कुल IGST :', `₹ ${money(calc.igst)}`],
    ['कुल Cess :', '₹ 0.00'],
    ['कुल देय राशि :', `₹ ${money(calc.grand)}`],
  ]

  return (
    <Layout title="Sales Bill" subtitle="नया बिक्री बिल">
      <datalist id="sales-customers-list">
        {customers.map((c) => <option key={c.id} value={c.name} />)}
      </datalist>
      <datalist id="sales-products-list">
        {products.map((p) => <option key={p.id} value={p.name} />)}
      </datalist>

      {/* ===================== DESKTOP (lg and up) ===================== */}
      <div className="hidden lg:block">
        <PageHeader
          code="SCR-004"
          title="Sales Bill (नया बिक्री बिल)"
          subtitle="New Sales Bill + GST (HSN & Rate) + Sales Return / Credit Note + Other Information"
          actions={
            <>
              <Button variant="outline" icon={Share2} size="sm" onClick={() => window.print()}>PDF / शेयर करें</Button>
              <Button variant="outline" icon={Printer} size="sm" onClick={() => window.print()}>प्रिंट करें</Button>
              <Button variant="outline" icon={FileText} size="sm" disabled={saving || !isValid} onClick={() => handleSave(true)}>ड्राफ्ट सेव करें</Button>
              <Button variant="primary" icon={Save} size="sm" disabled={saving || !isValid} onClick={() => handleSave(false)}>
                {saving ? 'सेव हो रहा है...' : 'बिल सेव करें'}
              </Button>
            </>
          }
        />

        {formError && (
          <div className="mb-3 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-medium text-red-700">
            {formError}
          </div>
        )}

        {/* Stepper */}
        <div className="flex items-center mb-3 overflow-x-auto scroll-x">
          {TABS.map((t, i) => (
            <React.Fragment key={t}>
              <button type="button" onClick={() => setActiveTab(i)} className="shrink-0 flex items-center gap-2 focus-ring rounded">
                <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-semibold border ${
                  activeTab === i ? 'bg-navy-600 text-white border-navy-600' : 'bg-white text-slate-700 border-slate-400'
                }`}>{i + 1}</span>
                <span className={`text-xs font-semibold ${activeTab === i ? 'text-navy-600' : 'text-slate-800'}`}>{t}</span>
              </button>
              {i < TABS.length - 1 && <span className="flex-1 min-w-[16px] h-px bg-slate-300 mx-3" />}
            </React.Fragment>
          ))}
        </div>

        {/* Main area */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-3 mb-3">
          <div className="lg:col-span-3 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
              {/* 1. Bill info */}
              <div className={card}>
                <h3 className={h3}>1. बिल जानकारी</h3>
                <div className="space-y-2.5">
                  <Field label="बिल नं." required>
                    <IconInput icon={Settings} value={billNo} onChange={(e) => setBillNo(e.target.value)} />
                  </Field>
                  <Field label="बिल दिनांक" required>
                    <Input type="date" value={billDate} onChange={(e) => setBillDate(e.target.value)} />
                  </Field>
                  <Field label="बिल प्रकार" required>
                    <Select value={billType} onChange={(e) => setBillType(e.target.value)}>
                      {BILL_TYPES.map((b) => <option key={b}>{b}</option>)}
                    </Select>
                  </Field>
                  <p className={hint}>(Tax Invoice / Retail / Exempt / SEZ / Export)</p>
                </div>
              </div>

              {/* 2. Customer info */}
              <div className={card}>
                <h3 className={h3}>2. ग्राहक जानकारी</h3>
                <div className="space-y-2.5">
                  <Field label="ग्राहक नाम" required>
                    <Input
                      list="sales-customers-list"
                      placeholder="ग्राहक का नाम दर्ज करें"
                      value={customerName}
                      onChange={(e) => onCustomerChange(e.target.value)}
                    />
                  </Field>
                  <Field label="मोबाइल नं.">
                    <IconInput
                      icon={Phone}
                      maxLength={10}
                      placeholder="10 अंकों का मोबाइल नंबर"
                      value={customerMobile}
                      onChange={(e) => setCustomerMobile(e.target.value.replace(/\D/g, ''))}
                    />
                  </Field>
                  <Field label="GSTIN (यदि हो)">
                    <Input
                      maxLength={15}
                      placeholder="GSTIN दर्ज करें"
                      value={customerGstin}
                      onChange={(e) => setCustomerGstin(e.target.value.toUpperCase())}
                    />
                  </Field>
                  <Field label="राज्य / आपूर्ति स्थान" required>
                    <Select value={placeOfSupply} onChange={(e) => setPlaceOfSupply(e.target.value)}>
                      {STATES.map((s) => <option key={s}>{s}</option>)}
                    </Select>
                  </Field>
                </div>
              </div>

              {/* 3. Transport */}
              <div className={card}>
                <h3 className={h3}>3. अन्य विवरण</h3>
                <div className="space-y-2.5">
                  <Field label="Transport / Delivery Details (यदि आवश्यक)">
                    <Textarea
                      rows={3}
                      placeholder="ट्रांसपोर्ट का नाम, वाहन संख्या आदि"
                      value={transportDetails}
                      onChange={(e) => setTransportDetails(e.target.value)}
                    />
                  </Field>
                  <Field label="E-way Bill No. (यदि आवश्यक)">
                    <IconInput
                      icon={Info}
                      placeholder="E-way Bill नंबर"
                      value={ewayBillNo}
                      onChange={(e) => setEwayBillNo(e.target.value)}
                    />
                  </Field>
                  <Field label="Remarks (टिप्पणी)">
                    <Textarea rows={2} maxLength={250} placeholder="टिप्पणी लिखें" value={remarks} onChange={(e) => setRemarks(e.target.value)} />
                    <p className="text-[10px] text-slate-500 text-right">{remarks.length}/250</p>
                  </Field>
                </div>
              </div>
            </div>

            {/* 6. Product details */}
            <div className={card}>
              <h3 className={h3}>6. उत्पाद विवरण</h3>
              <LineItemsTable items={items} onChange={setItems} />
            </div>
          </div>

          {/* Right column */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-1 gap-3 content-start">
            {/* 4. GST summary */}
            <div className={card}>
              <h3 className={h3}>4. GST जानकारी</h3>
              <div className="grid grid-cols-3 gap-2 text-center">
                {gstSummary.map((g) => (
                  <div key={g.label} className="py-1.5">
                    <p className="text-[10px] text-slate-600">{g.label}</p>
                    <p className="text-base font-bold text-slate-800">{g.value}</p>
                  </div>
                ))}
                <div className="rounded-lg bg-emerald-50 border border-emerald-200 py-1.5 px-1">
                  <p className="text-[10px] font-medium text-green-800">Grand Total (₹)<br />(कुल देय राशि)</p>
                  <p className="text-base font-bold text-slate-800">{money(calc.grand)}</p>
                </div>
              </div>
            </div>

            {/* 5. Attachments */}
            <div className={card}>
              <h3 className={h3}>5. संलग्नक (Attachments)</h3>
              <label className="flex flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed border-green-500 py-3 text-center cursor-pointer">
                <span className="flex items-center gap-1.5 text-xs font-semibold text-green-700"><Paperclip size={14} />+ Attachment जोड़ें</span>
                <span className="text-[10px] text-slate-600">(फोटो / PDF / Document)</span>
                <span className="text-[10px] text-slate-600">अधिकतम साइज़: 10 MB</span>
                <input
                  type="file"
                  multiple
                  className="hidden"
                  onChange={(e) => setFiles((prev) => [...prev, ...Array.from(e.target.files || [])])}
                />
              </label>
              {files.length > 0 && (
                <ul className="mt-2 space-y-1 text-xs text-slate-600">
                  {files.map((f, idx) => (
                    <li key={`${f.name}-${idx}`} className="flex items-center justify-between gap-2 truncate">
                      <span className="truncate">{f.name}</span>
                      <button type="button" onClick={() => setFiles((prev) => prev.filter((_, i) => i !== idx))} className="text-red-500">
                        <X size={13} />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* 7. Return / credit note */}
            <div className={`${card} md:col-span-2 lg:col-span-1`}>
              <h3 className={h3}>7. रिटर्न / क्रेडिट नोट</h3>
              <div className="inline-flex rounded overflow-hidden border border-slate-200 mb-2 text-[11px] font-semibold">
                {['Credit Note', 'Sales Return'].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setReturnMode(m)}
                    className={`px-3 py-1 focus-ring ${returnMode === m ? 'bg-navy-600 text-white' : 'bg-white text-slate-700'}`}
                  >
                    {m}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-5 gap-2 mb-2">
                <div className="sm:col-span-3">
                  <Field label="मूल बिल संदर्भ">
                    <IconInput icon={Search} placeholder="उदा. INV-2026-1001" value={origInvoice} onChange={(e) => setOrigInvoice(e.target.value)} />
                  </Field>
                </div>
                <div className="sm:col-span-2">
                  <Field label="क्रेडिट नोट क्र.">
                    <IconInput icon={Settings} placeholder="CN-0001" value={creditNo} onChange={(e) => setCreditNo(e.target.value)} />
                  </Field>
                </div>
              </div>
              <div className="grid grid-cols-1 gap-2 mt-2">
                <Field label="रिटर्न का कारण">
                  <Select value={retReason} onChange={(e) => setRetReason(e.target.value)}>
                    {RETURN_REASONS.map((r) => <option key={r}>{r}</option>)}
                  </Select>
                </Field>
                <Field label="टिप्पणी (Remarks)">
                  <Textarea rows={2} maxLength={250} placeholder="टिप्पणी लिखें" value={retRemarks} onChange={(e) => setRetRemarks(e.target.value)} />
                </Field>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-3">
          <div className={card}>
            <h3 className={h3}>महत्वपूर्ण नियम (Rules)</h3>
            <ul className="space-y-1.5 text-xs text-slate-700">
              {rules.map((r) => (
                <li key={r} className="flex items-start gap-1.5"><CheckCircle2 size={14} className="text-green-600 shrink-0 mt-0.5" />{r}</li>
              ))}
            </ul>
          </div>

          <div className={card}>
            <h3 className={h3}>डेटा का उपयोग (Data Usage)</h3>
            <ul className="list-disc pl-4 space-y-1.5 text-xs text-slate-700">
              {dataUsage.map((d) => <li key={d}>{d}</li>)}
            </ul>
          </div>

          <div className={card}>
            <h3 className={h3}>त्वरित कार्य (Quick Actions)</h3>
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5">
              {[
                { l: 'ड्राफ्ट सेव करें', i: FileText, fn: () => handleSave(true) },
                { l: 'PDF बनाएं', i: FileDown, fn: () => window.print() },
                { l: 'प्रिंट करें', i: Printer, fn: () => window.print() },
                { l: 'शेयर करें', i: Share2, fn: () => window.print() },
                { l: 'नया बिल बनाएं', i: FilePlus, fn: handleReset },
              ].map((a) => (
                <button key={a.l} type="button" onClick={a.fn} className="flex flex-col items-center gap-1.5 py-2 px-0.5 rounded-lg border border-slate-200 shadow-sm hover:bg-slate-50 focus-ring">
                  <a.i size={22} className="text-navy-600" />
                  <span className="text-[9px] text-slate-700 text-center leading-tight">{a.l}</span>
                </button>
              ))}
            </div>
          </div>

          <div className={card}>
            <h3 className={h3}>सारांश (Summary)</h3>
            <ul className="text-[11px] text-slate-700 space-y-0.5">
              {summaryRows.map(([k, v]) => (
                <li key={k} className="flex justify-between"><span>{k}</span><span>{v}</span></li>
              ))}
            </ul>
          </div>
        </div>

        <p className="text-center text-xs font-semibold text-green-800">Version 1.0 &nbsp;|&nbsp; © Udyog Sarthi</p>
      </div>

      {/* ===================== MOBILE (phone / small tablet, < lg) ===================== */}
      <SalesBillMobile
        billNo={billNo} setBillNo={setBillNo}
        billDate={billDate} setBillDate={setBillDate}
        billType={billType} setBillType={setBillType}
        customer={customerName} setCustomer={onCustomerChange}
        mobile={customerMobile} setMobile={setCustomerMobile}
        gstin={customerGstin} setGstin={setCustomerGstin}
        state={placeOfSupply} setState={setPlaceOfSupply}
        items={items} setItems={setItems}
        products={products}
        transport={transportDetails} setTransport={setTransportDetails}
        eway={ewayBillNo} setEway={setEwayBillNo}
        remarks={remarks} setRemarks={setRemarks}
        files={files} setFiles={setFiles}
        calc={calc}
        saving={saving}
        isValid={isValid}
        formError={formError}
        onSave={() => handleSave(false)}
        onDraft={() => handleSave(true)}
        onReset={handleReset}
      />
    </Layout>
  )
}

/* =====================================================================
   MOBILE VIEW (phone / small tablet, < lg)
   ===================================================================== */
const C = { green: '#14612e', label: '#1e3a8a', text: '#1f2937', muted: '#6b7280', border: '#e9ecf0', field: '#d9dde3' }
const cl = (min, vw, max) => `clamp(${min}px, ${vw}vw, ${max}px)`
const PAD = 'clamp(12px, 4vw, 28px)'
const boxH = cl(40, 11.5, 50)
const inputStyle = { color: C.text, fontSize: cl(12, 3.6, 15) }
const iconStyle = { color: C.muted, width: cl(15, 4.4, 20), height: cl(15, 4.4, 20) }
const inputCls = 'flex-1 min-w-0 h-full bg-transparent pl-3 pr-9 outline-none placeholder:text-slate-400'

function MField({ label, required, children, hintText }) {
  return (
    <div className="min-w-0">
      <span className="block font-semibold mb-1" style={{ color: C.label, fontSize: cl(11, 3.3, 14) }}>
        {label}{required && <span className="text-red-500"> *</span>}
      </span>
      {children}
      {hintText && <p className="mt-1" style={{ color: C.muted, fontSize: cl(9.5, 2.8, 12) }}>{hintText}</p>}
    </div>
  )
}

function Box({ children, readOnly }) {
  return (
    <div className={`relative flex items-center w-full rounded-lg border ${readOnly ? 'bg-slate-100' : 'bg-white focus-within:border-green-600'}`} style={{ borderColor: C.field, height: boxH }}>
      {children}
    </div>
  )
}

function TextBox({ icon: Icon, readOnly, center, ...props }) {
  return (
    <Box readOnly={readOnly}>
      <input readOnly={readOnly} {...props} className={Icon ? inputCls : `flex-1 min-w-0 h-full bg-transparent px-3 outline-none placeholder:text-slate-400 ${center ? 'text-center' : ''}`} style={inputStyle} />
      {Icon && <Icon className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" style={iconStyle} />}
    </Box>
  )
}

function SelectBox({ value, onChange, options, label }) {
  return (
    <Box>
      <select value={value} onChange={(e) => onChange(e.target.value)} aria-label={label} className="appearance-none w-full h-full bg-transparent pl-3 pr-9 outline-none rounded-lg" style={inputStyle}>
        {options.map((o) => <option key={o}>{o}</option>)}
      </select>
      <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ ...iconStyle, color: C.text }} />
    </Box>
  )
}

function DateBox({ value, onChange, label }) {
  return (
    <Box>
      <span className="pl-3 pr-9 font-medium" style={inputStyle}>{showDate(value)}</span>
      <Calendar className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" style={iconStyle} />
      <input type="date" aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} onClick={(e) => { try { e.currentTarget.showPicker?.() } catch {} }} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" />
    </Box>
  )
}

function AreaBox({ value, onChange, rows = 3, label, max = 250 }) {
  return (
    <div className="relative rounded-lg border bg-white focus-within:border-green-600" style={{ borderColor: C.field }}>
      <textarea rows={rows} maxLength={max} value={value} onChange={(e) => onChange(e.target.value)} aria-label={label} className="block w-full resize-none bg-transparent px-3 pt-2.5 pb-5 outline-none" style={inputStyle} />
      <span className="absolute right-2.5 bottom-1 text-[10px]" style={{ color: C.muted }}>{value.length}/{max}</span>
    </div>
  )
}

function SectionCard({ title, sub, innerRef, children }) {
  return (
    <section ref={innerRef} className="rounded-xl border bg-white mt-3" style={{ borderColor: C.border, padding: cl(12, 3.6, 18), scrollMarginTop: 72 }}>
      <h2 className="font-bold mb-3" style={{ color: C.label, fontSize: cl(14, 4.3, 19) }}>
        {title}{sub && <span className="font-semibold ml-1" style={{ fontSize: cl(11, 3.4, 14) }}>{sub}</span>}
      </h2>
      {children}
    </section>
  )
}

function SalesBillMobile({
  billNo, setBillNo, billDate, setBillDate, billType, setBillType,
  customer, setCustomer, mobile, setMobile, gstin, setGstin, state, setState,
  items, setItems, products, transport, setTransport, eway, setEway, remarks, setRemarks,
  files, setFiles, calc, saving, isValid, formError, onSave, onDraft,
}) {
  const mainRef = useRef(null)
  const secRefs = useRef([])
  const chipRefs = useRef([])
  const [active, setActive] = useState(0)

  const goTo = (i) => {
    setActive(i)
    secRefs.current[i]?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
  const onScroll = () => {
    const main = mainRef.current
    if (!main) return
    const line = main.getBoundingClientRect().top + 96
    let idx = 0
    secRefs.current.forEach((el, i) => { if (el && el.getBoundingClientRect().top <= line) idx = i })
    setActive((prev) => (prev === idx ? prev : idx))
  }
  useEffect(() => {
    chipRefs.current[active]?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' })
  }, [active])

  const updItem = (id, key, value) => {
    setItems((arr) => arr.map((r) => {
      if (r.id !== id) return r
      const next = { ...r, [key]: value }
      if (key === 'name') {
        const match = products.find((p) => (p.name || '').toLowerCase() === value.trim().toLowerCase())
        if (match) {
          next.hsn = match.hsn_code || match.hsn || next.hsn || ''
          next.rate = String(match.sale_rate ?? match.saleRate ?? next.rate ?? '')
          next.gst = String(match.gst_rate ?? match.gstRate ?? next.gst ?? '0')
        }
      }
      return next
    }))
  }
  const decimal = (v) => v.replace(/[^0-9.]/g, '')
  const gap = cl(8, 3, 16)
  const intra = state === SELLER_STATE

  return (
    <div className="lg:hidden fixed inset-x-0 top-0 bottom-[56px] z-30 mx-auto w-full max-w-[900px] bg-white flex flex-col overflow-hidden">
      <MobileHeader />

      <main ref={mainRef} onScroll={onScroll} className="flex-1 overflow-y-auto overscroll-contain pt-1 pb-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" style={{ paddingInline: PAD }}>
        <div className="flex flex-col items-center text-center">
          <span className="inline-flex items-center rounded-md px-3 py-1 font-bold text-white leading-none" style={{ background: C.green, fontSize: cl(11, 3.4, 15) }}>SCR-004</span>
          <h1 className="font-bold leading-tight mt-2" style={{ color: C.label, fontSize: cl(20, 6.2, 30) }}>नया बिक्री बिल (Sales Bill)</h1>
          <p className="font-medium mt-1 px-2" style={{ color: C.text, fontSize: cl(11, 3.2, 15) }}>GST और अन्य जानकारी के साथ बिल बनाएं</p>
        </div>

        {formError && (
          <p className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">{formError}</p>
        )}

        <nav aria-label="बिल के चरण" className="sticky top-0 z-10 bg-white mt-3 border-b" style={{ borderColor: C.border, marginInline: `calc(-1 * ${PAD})`, paddingInline: PAD }}>
          <ol className="flex items-center overflow-x-auto py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {TABS.slice(0, 6).map((t, i) => (
              <li key={t} className="flex items-center shrink-0">
                <button type="button" ref={(el) => { chipRefs.current[i] = el }} onClick={() => goTo(i)} className="flex items-center gap-1.5 rounded-full focus-ring">
                  <span className="rounded-full flex items-center justify-center font-semibold border shrink-0" style={{
                    width: cl(24, 7, 30), height: cl(24, 7, 30), fontSize: cl(11, 3.3, 14),
                    background: active === i ? C.green : '#fff', color: active === i ? '#fff' : C.text, borderColor: active === i ? C.green : '#94a3b8',
                  }}>{i + 1}</span>
                  <span className="font-semibold whitespace-nowrap" style={{ color: active === i ? C.green : C.text, fontSize: cl(11, 3.3, 14) }}>{t}</span>
                </button>
                {i < 5 && <span className="h-px w-4 bg-slate-300 mx-2 shrink-0" />}
              </li>
            ))}
          </ol>
        </nav>

        <SectionCard title="1. बिल जानकारी" innerRef={(el) => { secRefs.current[0] = el }}>
          <div className="grid grid-cols-2" style={{ gap }}>
            <MField label="बिल नं." required><TextBox icon={Settings} value={billNo} onChange={(e) => setBillNo(e.target.value)} /></MField>
            <MField label="बिल दिनांक" required><DateBox value={billDate} onChange={setBillDate} label="बिल दिनांक" /></MField>
          </div>
          <div className="mt-3">
            <MField label="बिल प्रकार" required><SelectBox value={billType} onChange={setBillType} options={BILL_TYPES} label="बिल प्रकार" /></MField>
          </div>
        </SectionCard>

        <SectionCard title="2. ग्राहक जानकारी" innerRef={(el) => { secRefs.current[1] = el }}>
          <MField label="ग्राहक नाम" required>
            <TextBox list="sales-customers-list" placeholder="ग्राहक का नाम" value={customer} onChange={(e) => setCustomer(e.target.value)} />
          </MField>
          <div className="grid grid-cols-2 mt-3" style={{ gap }}>
            <MField label="मोबाइल नं."><TextBox icon={Phone} inputMode="numeric" maxLength={10} value={mobile} onChange={(e) => setMobile(e.target.value.replace(/\D/g, ''))} /></MField>
            <MField label="राज्य / आपूर्ति स्थान" required><SelectBox value={state} onChange={setState} options={STATES} label="राज्य" /></MField>
          </div>
          <div className="mt-3">
            <MField label="GSTIN (यदि हो)"><TextBox value={gstin} maxLength={15} onChange={(e) => setGstin(e.target.value.toUpperCase())} /></MField>
          </div>
        </SectionCard>

        <SectionCard title="3. उत्पाद विवरण" innerRef={(el) => { secRefs.current[2] = el }}>
          <div className="space-y-2.5">
            {items.map((r, i) => {
              const amt = num(r.qty) * num(r.rate)
              return (
                <div key={r.id} className="rounded-lg border bg-slate-50 p-2.5" style={{ borderColor: C.field }}>
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-bold truncate" style={{ color: C.text, fontSize: cl(12, 3.6, 15) }}>{i + 1}. {r.name || 'नया आइटम'}</span>
                    <button type="button" aria-label="आइटम हटाएं" onClick={() => setItems((a) => a.filter((x) => x.id !== r.id))} className="p-1.5 -mr-1 text-red-500">
                      <Trash2 size={16} />
                    </button>
                  </div>
                  <div className="grid grid-cols-2" style={{ gap: cl(6, 2.4, 12) }}>
                    <div className="col-span-2">
                      <MField label="प्रोडक्ट नाम"><TextBox list="sales-products-list" value={r.name || ''} placeholder="प्रोडक्ट का नाम" onChange={(e) => updItem(r.id, 'name', e.target.value)} /></MField>
                    </div>
                    <MField label="HSN कोड"><TextBox value={r.hsn || ''} inputMode="numeric" onChange={(e) => updItem(r.id, 'hsn', e.target.value.replace(/\D/g, ''))} /></MField>
                    <MField label="GST दर (%)"><SelectBox value={String(r.gst ?? '0')} onChange={(v) => updItem(r.id, 'gst', v)} options={GST_SLABS} label="GST दर" /></MField>
                    <MField label="मात्रा (Qty)"><TextBox center value={r.qty || ''} inputMode="decimal" onChange={(e) => updItem(r.id, 'qty', decimal(e.target.value))} /></MField>
                    <MField label="रेट (₹)"><TextBox center value={r.rate || ''} inputMode="decimal" onChange={(e) => updItem(r.id, 'rate', decimal(e.target.value))} /></MField>
                  </div>
                  <p className="mt-2 flex justify-between font-semibold" style={{ color: C.text, fontSize: cl(11.5, 3.5, 14) }}>
                    <span>राशि (₹)</span><span>{money(amt)}</span>
                  </p>
                </div>
              )
            })}
          </div>
          <button type="button" onClick={() => setItems((a) => [...a, newLineItem()])} className="mt-3 mx-auto flex items-center justify-center gap-1.5 rounded-lg border bg-white font-semibold" style={{ borderColor: C.field, color: C.green, height: cl(36, 10.5, 46), width: cl(130, 38, 200), fontSize: cl(12, 3.6, 15) }}>
            <Plus size={16} /> आइटम जोड़ें
          </button>
        </SectionCard>

        <SectionCard title="4. GST जानकारी" innerRef={(el) => { secRefs.current[3] = el }}>
          <div className="grid grid-cols-2" style={{ gap: cl(8, 2.6, 12) }}>
            {[['Taxable Value (₹)', calc.taxable], ['Total CGST (₹)', calc.cgst], ['Total SGST (₹)', calc.sgst], ['Total IGST (₹)', calc.igst], ['Total Cess (₹)', 0]].map(([k, v]) => (
              <div key={k} className="rounded-lg border bg-slate-50 px-3 py-2 text-center" style={{ borderColor: C.border }}>
                <p style={{ color: C.muted, fontSize: cl(10, 3, 12.5) }}>{k}</p>
                <p className="font-bold" style={{ color: C.text, fontSize: cl(14, 4.3, 18) }}>{money(v)}</p>
              </div>
            ))}
            <div className="rounded-lg border px-3 py-2 text-center" style={{ background: '#ecf8f0', borderColor: '#bfe3cb' }}>
              <p className="font-medium leading-tight" style={{ color: C.green, fontSize: cl(10, 3, 12.5) }}>Grand Total (₹)</p>
              <p className="font-bold" style={{ color: C.text, fontSize: cl(14, 4.3, 18) }}>{money(calc.grand)}</p>
            </div>
          </div>
          <p className="mt-2" style={{ color: C.muted, fontSize: cl(9.5, 2.8, 12) }}>
            {intra ? 'राज्य के अंदर की बिक्री: CGST + SGST लागू' : 'राज्य के बाहर की बिक्री: IGST लागू'}
          </p>
        </SectionCard>

        <SectionCard title="5. अन्य जानकारी" innerRef={(el) => { secRefs.current[4] = el }}>
          <div className="space-y-3">
            <MField label="Transport / Delivery Details"><AreaBox rows={2} value={transport} onChange={setTransport} label="Transport" /></MField>
            <MField label="E-way Bill No."><TextBox icon={Info} value={eway} onChange={(e) => setEway(e.target.value)} /></MField>
            <MField label="Remarks"><AreaBox rows={2} value={remarks} onChange={setRemarks} label="Remarks" /></MField>
          </div>
        </SectionCard>

        <SectionCard title="6. संलग्नक" sub="(Attachments)" innerRef={(el) => { secRefs.current[5] = el }}>
          <label className="flex flex-col items-center justify-center gap-0.5 rounded-xl border-2 border-dashed text-center cursor-pointer py-4" style={{ borderColor: '#22a24a' }}>
            <span className="flex items-center gap-1.5 font-semibold" style={{ color: C.green, fontSize: cl(12, 3.8, 16) }}><Paperclip size={15} />+ Attachment जोड़ें</span>
            <input type="file" multiple className="sr-only" onChange={(e) => setFiles((prev) => [...prev, ...Array.from(e.target.files || [])])} />
          </label>
        </SectionCard>
      </main>

      <div className="shrink-0 grid grid-cols-2 border-t bg-white py-2.5" style={{ borderColor: C.border, gap: cl(10, 3.5, 18), paddingInline: PAD }}>
        <button type="button" disabled={saving || !isValid} onClick={onDraft} className="rounded-lg border bg-white font-semibold disabled:opacity-50" style={{ borderColor: C.green, color: C.green, height: boxH, fontSize: cl(13, 3.9, 16) }}>
          ड्राफ्ट सेव करें
        </button>
        <button type="button" disabled={saving || !isValid} onClick={onSave} className="rounded-lg font-semibold text-white disabled:opacity-50" style={{ background: C.green, height: boxH, fontSize: cl(13, 3.9, 16) }}>
          {saving ? 'सेव हो रहा है...' : 'बिल सेव करें'}
        </button>
      </div>
    </div>
  )
}