import React, { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Search, RefreshCcw, SlidersHorizontal, FileSpreadsheet, Printer, Settings, Filter, Download, Clock,
  ChevronDown, ChevronRight, MoreHorizontal, Package, Boxes, IndianRupee, AlertTriangle,
  XCircle, BarChart3, Info, ChevronLeft, ChevronsLeft, ChevronsRight, ArrowUpDown,
} from 'lucide-react'
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts'
import Layout from '../components/layout/Layout'
import MobileHeader from '../components/layout/MobileHeader'
import PageHeader from '../components/common/PageHeader'
import Button from '../components/common/Button'
import { useApp } from '../context/AppContext'
import { udyogApi } from '../api/udyogApi'
import { formatINR, formatNumber } from '../utils/format'

const C = {
  green: '#14612e',
  greenSoft: '#eef7f0',
  label: '#1e3a8a',
  text: '#1f2937',
  muted: '#6b7280',
  border: '#e9ecf0',
  field: '#d9dde3',
}

const TABS = ['सभी उत्पाद', 'लो स्टॉक', 'आउट ऑफ स्टॉक', 'स्टॉक मूवमेंट']
const PALETTE = ['#16a34a', '#2563eb', '#f59e0b', '#7c3aed', '#06b6d4', '#ec4899']

const STAT_TONES = {
  blue: { bg: '#f3f7ff', border: '#d6e2fb', circle: '#3b82f6' },
  green: { bg: '#f1faf3', border: '#cfe8d6', circle: '#4caf50' },
  purple: { bg: '#f7f3ff', border: '#e0d5f7', circle: '#7c3aed', label: '#6d28d9' },
  orange: { bg: '#fffaf0', border: '#fde3bd', circle: '#f59e0b' },
  red: { bg: '#fff4f4', border: '#fbd0d0', circle: '#ef4444', label: '#dc2626' },
  sky: { bg: '#f1fbff', border: '#cdeefb', circle: '#06b6d4' },
}

const STATUS = {
  'लो स्टॉक': { strip: '#f59e0b', qty: '#f59e0b', bg: '#fff7ed', border: '#fcd9a6', text: '#ea580c' },
  'आउट ऑफ स्टॉक': { strip: '#ef4444', qty: '#dc2626', bg: '#fef2f2', border: '#fbc4c4', text: '#dc2626' },
}
const OK = { strip: '#15803d', qty: '#16a34a', bg: '#f0fdf4', border: '#bbe3c6', text: '#15803d' }
const st = (s) => STATUS[s] || OK
const statusLabel = (s) => (STATUS[s] ? s : 'उपलब्ध')

const COLUMNS = [
  { key: 'name', label: 'उत्पाद का नाम\n(कोड / श्रेणी)', align: 'left' },
  { key: 'opening', label: 'ओपनिंग स्टॉक\n(Qty)' },
  { key: 'purchase', label: 'खरीद (Qty)\n(इस माह)' },
  { key: 'sale', label: 'बिक्री (Qty)\n(इस माह)' },
  { key: 'returns', label: 'रिटर्न (Qty)\n(इस माह)', optional: true, title: 'रिटर्न' },
  { key: 'transfer', label: 'ट्रांसफर (Qty)\n(±)', optional: true, title: 'ट्रांसफर' },
  { key: 'available', label: 'उपलब्ध स्टॉक\n(Qty)' },
  { key: 'value', label: 'स्टॉक मूल्य\n(₹)', optional: true, title: 'स्टॉक मूल्य' },
  { key: 'status', label: 'स्थिति', optional: true, title: 'स्थिति' },
]

const M_COLS = 'minmax(0,1.9fr) repeat(3,minmax(0,1fr)) minmax(0,1.3fr) 16px'
const noScrollbar = '[scrollbar-width:none] [&::-webkit-scrollbar]:hidden'

function normalizeRow(r, idx) {
  const available = Number(r.available ?? r.stock_qty ?? r.closing_stock ?? 0)
  const minStock = Number(r.min_stock ?? 5)
  const rate = Number(r.purchase_rate ?? r.sale_rate ?? 0)
  const value = Number(r.value ?? r.stock_value ?? available * rate)
  let status = r.status
  if (!status) {
    if (available <= 0) status = 'आउट ऑफ स्टॉक'
    else if (available <= minStock) status = 'लो स्टॉक'
    else status = 'उपलब्ध'
  }
  return {
    code: r.code || r.hsn_code || `PRD-${idx + 1}`,
    name: r.name || r.product_name || 'उत्पाद',
    category: r.category || 'सामान्य',
    opening: Number(r.opening ?? r.opening_stock ?? available),
    purchase: Number(r.purchase ?? r.purchase_qty ?? 0),
    sale: Number(r.sale ?? r.sale_qty ?? 0),
    returns: Number(r.returns ?? r.return_qty ?? 0),
    transfer: Number(r.transfer ?? 0),
    available,
    value,
    status,
  }
}

export default function StockSummary() {
  const { pushToast } = useApp()
  const [items, setItems] = useState([])
  const [quickStats, setQuickStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [tab, setTab] = useState('सभी उत्पाद')
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('सभी')
  const [pageSize, setPageSize] = useState(20)
  const [page, setPage] = useState(1)
  const [showFilters, setShowFilters] = useState(false)
  const [showCols, setShowCols] = useState(false)
  const [hiddenCols, setHiddenCols] = useState({})
  const [openRow, setOpenRow] = useState(null)
  const [sortBy, setSortBy] = useState('default')

  const fetchStock = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const res = await udyogApi.getStockSummary()
      const raw = Array.isArray(res) ? res : (res?.items || res?.products || [])
      setItems(raw.map(normalizeRow))
      if (res && !Array.isArray(res) && res.stats) {
        setQuickStats(res.stats)
      } else {
        setQuickStats(null)
      }
    } catch (err) {
      setError(err.message || 'स्टॉक सारांश लोड नहीं हो सका।')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchStock() }, [fetchStock])

  const computedStats = useMemo(() => {
    if (quickStats) return quickStats
    return {
      totalProducts: items.length,
      totalAvailable: items.reduce((a, r) => a + r.available, 0),
      totalValue: items.reduce((a, r) => a + r.value, 0),
      lowStock: items.filter((r) => r.status === 'लो स्टॉक').length,
      outOfStock: items.filter((r) => r.status === 'आउट ऑफ स्टॉक').length,
      todaySaleQty: items.reduce((a, r) => a + r.sale, 0),
    }
  }, [items, quickStats])

  const categoryValue = useMemo(() => {
    const map = {}
    items.forEach((r) => { map[r.category] = (map[r.category] || 0) + r.value })
    return Object.entries(map).map(([name, value], i) => ({
      name,
      value,
      color: PALETTE[i % PALETTE.length],
    }))
  }, [items])

  const categories = useMemo(() => ['सभी', ...Array.from(new Set(items.map((s) => s.category)))], [items])

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase()
    const list = items.filter((s) => {
      if (tab === 'लो स्टॉक' && s.status !== 'लो स्टॉक') return false
      if (tab === 'आउट ऑफ स्टॉक' && s.status !== 'आउट ऑफ स्टॉक') return false
      if (tab === 'स्टॉक मूवमेंट' && !(s.purchase > 0 || s.sale > 0)) return false
      if (category !== 'सभी' && s.category !== category) return false
      if (!q) return true
      return s.name.toLowerCase().includes(q) || s.code.toLowerCase().includes(q)
    })
    if (tab === 'स्टॉक मूवमेंट') list.sort((a, b) => b.purchase + b.sale - (a.purchase + a.sale))
    else if (sortBy === 'name') list.sort((a, b) => a.name.localeCompare(b.name, 'hi'))
    else if (sortBy === 'low') list.sort((a, b) => a.available - b.available)
    else if (sortBy === 'high') list.sort((a, b) => b.available - a.available)
    return list
  }, [items, tab, query, category, sortBy])

  const totalPages = Math.max(1, Math.ceil(rows.length / pageSize))
  const curPage = Math.min(page, totalPages)
  const pageRows = rows.slice((curPage - 1) * pageSize, curPage * pageSize)
  const visibleCols = COLUMNS.filter((c) => !hiddenCols[c.key])
  const top5 = [...items].sort((a, b) => b.available - a.available).slice(0, 5)
  const catTotal = categoryValue.reduce((a, c) => a + c.value, 0)

  const stats = [
    { icon: Package, tone: 'blue', label: 'कुल उत्पाद', value: computedStats.totalProducts, sub: 'सभी उत्पाद' },
    { icon: Boxes, tone: 'green', label: 'कुल उपलब्ध स्टॉक', value: formatNumber(computedStats.totalAvailable), sub: 'कुल मात्रा (Qty)' },
    { icon: IndianRupee, tone: 'purple', label: 'कुल स्टॉक मूल्य', value: formatINR(computedStats.totalValue), sub: 'कीमत (₹)' },
    { icon: AlertTriangle, tone: 'orange', label: 'लो स्टॉक', value: computedStats.lowStock, sub: 'ध्यान देने योग्य' },
    { icon: XCircle, tone: 'red', label: 'आउट ऑफ स्टॉक', value: computedStats.outOfStock, sub: 'स्टॉक उपलब्ध नहीं' },
    { icon: BarChart3, tone: 'sky', label: 'बिक्री (Qty)', value: computedStats.todaySaleQty, sub: 'कुल बेची गई मात्रा' },
  ]

  const resetAll = () => { setQuery(''); setTab('सभी उत्पाद'); setCategory('सभी'); setPage(1) }
  const pickTab = (t) => { setTab(t); setPage(1); setOpenRow(null) }

  const exportExcel = () => {
    if (rows.length === 0) return pushToast('एक्सपोर्ट के लिए कोई डेटा नहीं है', 'warn')
    const head = ['कोड', 'उत्पाद', 'श्रेणी', 'ओपनिंग', 'खरीद', 'बिक्री', 'रिटर्न', 'ट्रांसफर', 'उपलब्ध', 'मूल्य (₹)', 'स्थिति']
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`
    const body = rows.map((r) => [r.code, r.name, r.category, r.opening, r.purchase, r.sale, r.returns, r.transfer, r.available, r.value, statusLabel(r.status)])
    const csv = '\uFEFF' + [head, ...body].map((l) => l.map(esc).join(',')).join('\r\n')
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }))
    const a = document.createElement('a')
    a.href = url
    a.download = 'stock-summary.csv'
    a.click()
    URL.revokeObjectURL(url)
    pushToast('स्टॉक सारांश एक्सपोर्ट हो गया')
  }

  return (
    <Layout title="स्टॉक सारांश" subtitle="आपके व्यवसाय के सभी उत्पादों का स्टॉक विवरण देखें">
      {/* ===================== DESKTOP ===================== */}
      <div className="hidden lg:block">
        <PageHeader
          code="SCR-012"
          title="स्टॉक सारांश (Stock Summary)"
          subtitle="आपके व्यवसाय के सभी उत्पादों का स्टॉक विवरण देखें"
          actions={
            <>
              <Button variant="outline" icon={FileSpreadsheet} size="sm" onClick={exportExcel}>Excel में निर्यात करें</Button>
              <Button variant="outline" icon={Printer} size="sm" onClick={() => window.print()}>प्रिंट करें</Button>
            </>
          }
        />

        {error && (
          <div className="mb-4 flex items-center justify-between rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            <span>{error}</span>
            <button type="button" onClick={fetchStock} className="rounded-lg bg-red-600 px-3 py-1 text-xs font-semibold text-white">पुनः प्रयास करें</button>
          </div>
        )}

        <div className="grid grid-cols-[minmax(0,1fr)_268px] gap-4">
          <div className="min-w-0 space-y-4">
            <div className="flex items-end gap-3 rounded-xl bg-white p-3 border" style={{ borderColor: C.border }}>
              <div className="relative flex-1 max-w-[330px]">
                <input value={query} onChange={(e) => { setQuery(e.target.value); setPage(1) }} placeholder="उत्पाद का नाम / कोड खोजें" className="w-full h-12 rounded-lg border bg-white pl-4 pr-11 text-[13px] outline-none focus:border-green-600" style={{ borderColor: C.field }} />
                <Search size={18} className="absolute right-3.5 top-1/2 -translate-y-1/2" style={{ color: C.muted }} />
              </div>
              <FilterSelect label="श्रेणी (Category)" value={category} onChange={(v) => { setCategory(v); setPage(1) }} options={categories} />
              <OutlineBtn icon={RefreshCcw} iconColor={C.label} tall onClick={resetAll}>रीसेट करें</OutlineBtn>
            </div>

            <div className="grid grid-cols-3 gap-3">
              {stats.map((s) => <StatBox key={s.label} {...s} tone={STAT_TONES[s.tone]} />)}
            </div>

            <div className="relative flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 overflow-x-auto">
                {TABS.map((t) => (
                  <button key={t} type="button" onClick={() => pickTab(t)} className="px-4 h-9 text-[13px] font-semibold rounded-md whitespace-nowrap" style={tab === t ? { background: C.green, color: '#fff' } : { color: C.label }}>{t}</button>
                ))}
              </div>
              <button type="button" onClick={() => setShowCols((v) => !v)} className="h-10 px-3 rounded-lg border bg-white text-[12.5px] font-semibold inline-flex items-center gap-2" style={{ borderColor: C.field, color: C.label }}>
                <Settings size={17} /> कॉलम सेटिंग
              </button>
              {showCols && (
                <div className="absolute right-0 top-full mt-1 z-20 w-56 rounded-lg bg-white p-3 shadow-lg border" style={{ borderColor: C.border }}>
                  <p className="text-[12px] font-bold mb-2">दिखाने वाले कॉलम</p>
                  {COLUMNS.filter((c) => c.optional).map((c) => (
                    <label key={c.key} className="flex items-center gap-2 py-1 text-[12.5px] cursor-pointer">
                      <input type="checkbox" checked={!hiddenCols[c.key]} onChange={() => setHiddenCols((p) => ({ ...p, [c.key]: !p[c.key] }))} className="accent-green-700" />
                      {c.title}
                    </label>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-lg bg-white overflow-hidden border" style={{ borderColor: C.border }}>
              <div className="overflow-x-auto">
                <table className="w-full text-[12.5px] border-collapse">
                  <thead>
                    <tr style={{ background: '#f8fafc' }}>
                      {visibleCols.map((c) => (
                        <th key={c.key} className={`px-3 py-3 font-semibold whitespace-pre-line leading-snug ${c.align === 'left' ? 'text-left pl-4' : 'text-center'}`}>{c.label}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {pageRows.length === 0 && (
                      <tr><td colSpan={visibleCols.length} className="text-center py-8 text-[13px]" style={{ color: C.muted }}>{loading ? 'लोड हो रहा है...' : 'कोई उत्पाद नहीं मिला'}</td></tr>
                    )}
                    {pageRows.map((r) => {
                      const t = st(r.status)
                      return (
                        <tr key={r.code} style={{ borderTop: `1px solid ${C.border}` }}>
                          {visibleCols.map((c) => {
                            switch (c.key) {
                              case 'name':
                                return (
                                  <td key={c.key} className="pl-4 pr-3 h-[54px]" style={{ borderLeft: `3px solid ${t.strip}` }}>
                                    <p className="text-[13px] font-semibold">{r.name}</p>
                                    <p className="text-[11px]" style={{ color: C.muted }}>{r.code} | {r.category}</p>
                                  </td>
                                )
                              case 'opening': return <Num key={c.key} color={C.text}>{formatNumber(r.opening)}</Num>
                              case 'purchase': return <Num key={c.key} color="#16a34a">{formatNumber(r.purchase)}</Num>
                              case 'sale': return <Num key={c.key} color="#dc2626">{formatNumber(r.sale)}</Num>
                              case 'returns': return <Num key={c.key} color="#dc2626">{formatNumber(r.returns)}</Num>
                              case 'transfer': return <Num key={c.key} color={C.text}>{r.transfer > 0 ? `+${r.transfer}` : r.transfer}</Num>
                              case 'available': return <Num key={c.key} color={t.qty} bold>{formatNumber(r.available)}</Num>
                              case 'value': return <Num key={c.key} color={C.text}>{formatINR(r.value)}</Num>
                              default:
                                return (
                                  <td key={c.key} className="px-2 text-center">
                                    <span className="inline-block rounded-md px-3 py-1 text-[12px] font-medium whitespace-nowrap" style={{ background: t.bg, border: `1px solid ${t.border}`, color: t.text }}>{r.status}</span>
                                  </td>
                                )
                            }
                          })}
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="flex items-center justify-between text-[12.5px]">
              <p className="font-medium">कुल रिकॉर्ड: {rows.length}</p>
              <div className="flex items-center gap-2">
                <PageBtn onClick={() => setPage(Math.max(1, curPage - 1))} aria="पिछला"><ChevronLeft size={14} /></PageBtn>
                <span className="px-2 font-semibold">{curPage} / {totalPages}</span>
                <PageBtn onClick={() => setPage(Math.min(totalPages, curPage + 1))} aria="अगला"><ChevronRight size={14} /></PageBtn>
              </div>
            </div>
          </div>

          <div className="space-y-3.5">
            <Panel title="टॉप 5 अधिक स्टॉक वाले उत्पाद">
              {top5.length === 0 ? <p className="text-xs text-slate-400">कोई डेटा नहीं</p> : (
                <ol className="space-y-2.5 text-[12.5px]">
                  {top5.map((s, i) => (
                    <li key={s.code} className="flex justify-between gap-2"><span>{i + 1}. {s.name}</span><span className="font-semibold">{formatNumber(s.available)}</span></li>
                  ))}
                </ol>
              )}
            </Panel>

            <Panel title="स्टॉक मूल्य (श्रेणी अनुसार)">
              {categoryValue.length === 0 ? <p className="text-xs text-slate-400">कोई डेटा नहीं</p> : (
                <>
                  <div className="h-[120px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={categoryValue} dataKey="value" nameKey="name" innerRadius={30} outerRadius={50} stroke="none">
                          {categoryValue.map((c) => <Cell key={c.name} fill={c.color} />)}
                        </Pie>
                        <Tooltip formatter={(v) => formatINR(v)} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="flex justify-between mt-2 text-[12.5px] font-bold">
                    <span>कुल</span><span>{formatINR(catTotal)}</span>
                  </div>
                </>
              )}
            </Panel>
          </div>
        </div>
      </div>

      {/* ===================== MOBILE ===================== */}
      <div className="lg:hidden fixed inset-x-0 top-0 bottom-[56px] z-30 mx-auto w-full max-w-[900px] bg-white flex flex-col overflow-hidden">
        <MobileHeader />
        <main className="flex-1 overflow-y-auto px-[clamp(12px,4vw,28px)] pt-1 pb-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <div className="text-center mb-3">
            <span className="inline-flex items-center rounded-md px-3 py-1 text-xs font-bold text-white" style={{ background: C.green }}>SCR-012</span>
            <h1 className="mt-2 text-lg font-bold" style={{ color: C.label }}>स्टॉक सारांश (Stock Summary)</h1>
          </div>
          {error && <div className="mb-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">{error}</div>}
          <div className="grid grid-cols-3 gap-2 mb-3">
            {stats.map((s) => <StatBox key={s.label} {...s} tone={STAT_TONES[s.tone]} />)}
          </div>
          <div className="relative mb-3">
            <input value={query} onChange={(e) => { setQuery(e.target.value); setPage(1) }} placeholder="उत्पाद खोजें..." className="w-full h-11 rounded-lg border px-3 pr-10 text-sm" style={{ borderColor: C.field }} />
            <Search size={17} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" />
          </div>
          <div className="space-y-2">
            {pageRows.length === 0 && <p className="text-center py-8 text-sm text-slate-400">{loading ? 'लोड हो रहा है...' : 'कोई उत्पाद नहीं मिला'}</p>}
            {pageRows.map((r) => {
              const t = st(r.status)
              return (
                <div key={r.code} className="rounded-lg bg-white p-3 border" style={{ borderColor: C.border, borderLeft: `4px solid ${t.strip}` }}>
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-bold text-sm truncate">{r.name}</p>
                    <span className="text-xs font-bold px-2 py-0.5 rounded" style={{ background: t.bg, color: t.text }}>{r.available} ({statusLabel(r.status)})</span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">{r.code} | {r.category} | मूल्य: {formatINR(r.value)}</p>
                </div>
              )
            })}
          </div>
        </main>
      </div>
    </Layout>
  )
}

function OutlineBtn({ icon: Icon, iconColor, tall, onClick, children }) {
  return (
    <button type="button" onClick={onClick} className={`inline-flex items-center justify-center gap-2 rounded-lg border bg-white px-4 text-[12.5px] font-semibold whitespace-nowrap ${tall ? 'h-11 lg:h-12' : 'h-11'}`} style={{ borderColor: C.field, color: C.label }}>
      <Icon size={18} style={{ color: iconColor }} />{children}
    </button>
  )
}
function FilterSelect({ label, value = 'सभी', onChange, options }) {
  return (
    <div className="rounded-lg px-2.5 pt-1.5 pb-2 w-[190px] bg-white border" style={{ borderColor: C.border }}>
      <p className="text-[12px] font-semibold mb-1">{label}</p>
      <select value={value} onChange={(e) => onChange?.(e.target.value)} className="w-full h-9 rounded-md border bg-white px-2 text-[12.5px] font-semibold" style={{ borderColor: C.field }}>
        {options.map((o) => <option key={o}>{o}</option>)}
      </select>
    </div>
  )
}
function StatBox({ icon: Icon, label, value, sub, tone }) {
  return (
    <div className="rounded-xl px-2.5 py-2.5 min-w-0" style={{ background: tone.bg, border: `1px solid ${tone.border}` }}>
      <div className="flex items-start gap-2">
        <span className="rounded-full flex items-center justify-center text-white shrink-0 w-8 h-8" style={{ background: tone.circle }}><Icon size={16} /></span>
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-semibold leading-tight" style={{ color: tone.label || C.text }}>{label}</p>
          <p className="text-[15px] font-bold leading-tight mt-0.5 truncate">{value}</p>
          <p className="text-[10px] mt-0.5" style={{ color: C.muted }}>{sub}</p>
        </div>
      </div>
    </div>
  )
}
function Num({ children, color, bold }) { return <td className="px-2 text-center text-[13px]" style={{ color, fontWeight: bold ? 700 : 600 }}>{children}</td> }
function PageBtn({ children, onClick, aria }) {
  return <button type="button" onClick={onClick} aria-label={aria} className="min-w-[30px] h-[30px] px-1.5 rounded-md border bg-white inline-flex items-center justify-center" style={{ borderColor: C.field }}>{children}</button>
}
function Panel({ title, children }) {
  return <div className="rounded-xl bg-white p-4 border" style={{ borderColor: C.border }}><h3 className="text-[13.5px] font-semibold mb-3" style={{ color: C.green }}>{title}</h3>{children}</div>
}