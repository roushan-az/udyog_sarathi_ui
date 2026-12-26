import React, { useCallback, useEffect, useState } from 'react'
import {
  FileSpreadsheet, FileText, CalendarDays, ChevronDown, Search, ArrowRight,
  ShoppingCart, ShoppingBag, IndianRupee, Coins, TrendingUp, Package, AlertTriangle,
  Banknote, Landmark, ArrowDownToLine, ArrowUpToLine, Wallet, PieChart as PieIcon,
  BarChart3, Users, Box, Award, MoreHorizontal, Store, Settings, Info, RefreshCw,
} from 'lucide-react'
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as RTooltip, ResponsiveContainer,
  PieChart, Pie, Cell, BarChart, Bar,
} from 'recharts'
import Layout from '../components/layout/Layout'
import MobileHeader from '../components/layout/MobileHeader'
import { useApp } from '../context/AppContext'
import { udyogApi } from '../api/udyogApi'

const C = {
  green: '#14612e',
  label: '#1e3a8a',
  text: '#1f2937',
  muted: '#6b7280',
  border: '#e9ecf0',
  field: '#d9dde3',
}

const inr = (v) => Number(v || 0).toLocaleString('en-IN')
const lakh = (v) => (v === 0 ? '0' : `${Math.round(v / 1000)}K`)

const TONES = {
  green: { bg: '#f2faf4', border: '#cfe8d6', icon: '#16a34a', circle: '#e3f3e8', title: '#15803d' },
  blue: { bg: '#f3f7ff', border: '#d6e2fb', icon: '#2563eb', circle: '#e1ebfd', title: '#1d4ed8' },
  orange: { bg: '#fff8f0', border: '#fde3bd', icon: '#ea580c', circle: '#ffecd6', title: '#c2410c' },
  red: { bg: '#fff4f4', border: '#fbd0d0', icon: '#dc2626', circle: '#fde0e0', title: '#dc2626' },
  purple: { bg: '#f8f4ff', border: '#e0d5f7', icon: '#7c3aed', circle: '#ece3fc', title: '#6d28d9' },
  gray: { bg: '#f8fafc', border: '#e2e8f0', icon: '#334155', circle: '#e8edf3', title: '#1f2937' },
}

const SUMMARY_CARDS = [
  { key: 'total_sales', label: 'कुल बिक्री (₹)', tone: 'green', icon: ShoppingCart },
  { key: 'total_purchase', label: 'कुल खरीद (₹)', tone: 'blue', icon: ShoppingBag },
  { key: 'total_receipt', label: 'कुल प्राप्ति (₹)', tone: 'orange', icon: IndianRupee },
  { key: 'total_payment', label: 'कुल भुगतान (₹)', tone: 'red', icon: IndianRupee },
  { key: 'total_expense', label: 'कुल खर्च (₹)', tone: 'purple', icon: Coins },
  { key: 'net_profit', label: 'शुद्ध लाभ (₹)', tone: 'green', icon: TrendingUp },
]

const REPORTS = [
  { key: 'sales', title: 'बिक्री रिपोर्ट', desc: 'सभी बिक्री बिल की पूरी जानकारी', tone: 'green', icon: ShoppingCart },
  { key: 'purchase', title: 'खरीद रिपोर्ट', desc: 'सभी खरीद बिल की पूरी जानकारी', tone: 'blue', icon: ShoppingBag },
  { key: 'stock', title: 'स्टॉक रिपोर्ट', desc: 'स्टॉक स्थिति एवं मूल्य की जानकारी', tone: 'orange', icon: Package },
  { key: 'lowstock', title: 'लो स्टॉक रिपोर्ट', desc: 'कम स्टॉक वाले प्रोडक्ट्स की सूची', tone: 'red', icon: AlertTriangle },
  { key: 'cash', title: 'नकद बही (Cash Book)', desc: 'सभी नकद लेन-देन की जानकारी', tone: 'green', icon: Banknote },
  { key: 'bank', title: 'बैंक बही (Bank Book)', desc: 'सभी बैंक लेन-देन की जानकारी', tone: 'blue', icon: Landmark },
  { key: 'receipt', title: 'प्राप्ति रिपोर्ट', desc: 'सभी प्राप्ति (Receipts) की जानकारी', tone: 'blue', icon: ArrowDownToLine },
  { key: 'payment', title: 'भुगतान रिपोर्ट', desc: 'सभी भुगतान (Payments) की जानकारी', tone: 'purple', icon: ArrowUpToLine },
  { key: 'expense', title: 'खर्च रिपोर्ट', desc: 'सभी खर्चों की पूरी जानकारी', tone: 'orange', icon: Wallet },
  { key: 'pnl', title: 'व्यवसाय लाभ (P&L)', desc: 'लाभ एवं हानि की पूरी रिपोर्ट', tone: 'green', icon: PieIcon },
  { key: 'party', title: 'पार्टी रिपोर्ट', desc: 'ग्राहक और सप्लायर का लेन-देन विवरण', tone: 'orange', icon: Users },
  { key: 'product', title: 'प्रोडक्ट रिपोर्ट', desc: 'प्रोडक्ट अनुसार बिक्री, खरीद और स्टॉक', tone: 'green', icon: Box },
]

const todayIso = () => new Date().toISOString().slice(0, 10)
const monthStartIso = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`
}

export default function Reports() {
  const { pushToast } = useApp()
  const [from, setFrom] = useState(monthStartIso)
  const [to, setTo] = useState(todayIso)
  const [q, setQ] = useState('')
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const fetchReports = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const res = await udyogApi.getReportsOverview({ from_date: from, to_date: to })
      setData(res)
    } catch (err) {
      setError(err.message || 'रिपोर्ट डेटा लोड नहीं हो सका।')
    } finally {
      setLoading(false)
    }
  }, [from, to])

  useEffect(() => { fetchReports() }, [fetchReports])

  const summary = data?.summary || {
    total_sales: 0, total_purchase: 0, total_receipt: 0,
    total_payment: 0, total_expense: 0, net_profit: 0,
  }
  const salesVsPurchase = data?.sales_vs_purchase || []
  const expenseBreakup = data?.expense_breakup || []
  const counts = data?.counts || { sales_bills: 0, purchase_bills: 0, customers: 0, suppliers: 0, products: 0 }
  const reports = REPORTS.filter((r) => !q || r.title.toLowerCase().includes(q.toLowerCase()))

  return (
    <Layout title="रिपोर्ट्स" subtitle="अपने व्यवसाय की हर जानकारी रिपोर्ट्स के रूप में देखें">
      {/* ===================== DESKTOP ===================== */}
      <div className="hidden lg:block">
        <div className="flex flex-wrap items-start justify-between gap-4 mb-4">
          <div className="flex items-start gap-3">
            <span className="mt-1 inline-flex items-center rounded-lg px-3.5 py-2 text-[13px] font-bold text-white" style={{ background: C.green }}>SCR-013</span>
            <div>
              <h1 className="text-[22px] font-bold" style={{ color: C.text }}>रिपोर्ट्स (Reports)</h1>
              <p className="text-[13px] font-medium" style={{ color: C.muted }}>अपने व्यवसाय की हर जानकारी रिपोर्ट्स के रूप में देखें</p>
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="h-10 rounded-lg border px-3 text-xs font-semibold" style={{ borderColor: C.field }} />
            <span className="text-xs font-bold text-slate-500">से</span>
            <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="h-10 rounded-lg border px-3 text-xs font-semibold" style={{ borderColor: C.field }} />
            <button type="button" onClick={fetchReports} className="h-10 px-3 rounded-lg border bg-white text-xs font-semibold inline-flex items-center gap-1.5" style={{ borderColor: C.field, color: C.label }}>
              <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> रिफ्रेश
            </button>
            <button type="button" onClick={() => window.print()} className="h-10 px-3 rounded-lg border bg-white text-xs font-semibold inline-flex items-center gap-1.5" style={{ borderColor: C.field, color: C.label }}>
              <FileText size={15} className="text-red-600" /> PDF / प्रिंट
            </button>
          </div>
        </div>

        {error && (
          <div className="mb-4 flex items-center justify-between rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            <span>{error}</span>
            <button type="button" onClick={fetchReports} className="rounded-lg bg-red-600 px-3 py-1 text-xs font-semibold text-white">पुनः प्रयास करें</button>
          </div>
        )}

        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3 mb-6">
          {SUMMARY_CARDS.map((c) => {
            const t = TONES[c.tone]
            const Icon = c.icon
            return (
              <div key={c.key} className="rounded-xl px-3.5 py-3.5" style={{ background: t.bg, border: `1px solid ${t.border}` }}>
                <div className="flex items-center gap-3">
                  <span className="w-10 h-10 rounded-full flex items-center justify-center shrink-0" style={{ background: t.circle }}>
                    <Icon size={20} style={{ color: t.icon }} />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[11.5px] font-semibold leading-tight" style={{ color: t.title }}>{c.label}</p>
                    <p className="text-[19px] font-bold leading-tight mt-1 whitespace-nowrap" style={{ color: C.text }}>
                      {inr(summary[c.key])}
                    </p>
                  </div>
                </div>
              </div>
            )
          })}
        </div>

        <div className="flex items-center justify-between gap-3 mb-3">
          <h2 className="text-[18px] font-bold" style={{ color: C.label }}>रिपोर्ट्स चुनें</h2>
          <div className="relative w-[260px]">
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="रिपोर्ट खोजें..." className="w-full h-10 rounded-lg border bg-white pl-3.5 pr-9 text-[13px]" style={{ borderColor: C.field }} />
            <Search size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" />
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3 mb-6">
          {reports.map((r) => {
            const t = TONES[r.tone]
            const Icon = r.icon
            return (
              <div key={r.key} className="rounded-xl p-3.5 flex flex-col" style={{ background: t.bg, border: `1px solid ${t.border}` }}>
                <div className="flex items-start gap-2.5">
                  <span className="w-10 h-10 rounded-full flex items-center justify-center shrink-0" style={{ background: t.circle }}>
                    <Icon size={20} style={{ color: t.icon }} />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[13px] font-bold leading-tight" style={{ color: t.title }}>{r.title}</p>
                    <p className="text-[11px] leading-snug mt-1" style={{ color: C.text }}>{r.desc}</p>
                  </div>
                </div>
                <button type="button" onClick={() => pushToast(`${r.title} डेटा लाइव सिंक है`, 'info')} className="mt-2.5 mx-auto inline-flex items-center justify-center gap-1 h-7 px-3 rounded-md bg-white text-[12px] font-semibold" style={{ border: `1px solid ${t.border}`, color: t.title }}>
                  देखें <ArrowRight size={13} />
                </button>
              </div>
            )
          })}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="rounded-xl bg-white p-4 border" style={{ borderColor: C.border }}>
            <p className="text-[13px] font-semibold mb-2">बिक्री बनाम खरीद (₹)</p>
            <div className="h-[160px]">
              {salesVsPurchase.length === 0 ? (
                <div className="h-full flex items-center justify-center text-xs text-slate-400">{loading ? 'लोड हो रहा है...' : 'कोई डेटा नहीं'}</div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={salesVsPurchase}>
                    <CartesianGrid stroke="#f1f3f6" vertical={false} />
                    <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                    <YAxis tick={{ fontSize: 10 }} tickFormatter={lakh} />
                    <RTooltip formatter={(v) => `₹ ${inr(v)}`} />
                    <Line type="monotone" dataKey="sales" name="बिक्री" stroke="#15803d" strokeWidth={2} />
                    <Line type="monotone" dataKey="purchase" name="खरीद" stroke="#2563eb" strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          <div className="rounded-xl bg-white p-4 border" style={{ borderColor: C.border }}>
            <p className="text-[13px] font-semibold mb-2">खर्च का विभाजन</p>
            <div className="h-[160px]">
              {expenseBreakup.length === 0 ? (
                <div className="h-full flex items-center justify-center text-xs text-slate-400">{loading ? 'लोड हो रहा है...' : 'कोई खर्च दर्ज नहीं'}</div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={expenseBreakup} dataKey="value" nameKey="name" innerRadius={35} outerRadius={60} stroke="none">
                      {expenseBreakup.map((c, idx) => <Cell key={c.name} fill={c.color || ['#16a34a', '#2563eb', '#f59e0b', '#7c3aed'][idx % 4]} />)}
                    </Pie>
                    <RTooltip formatter={(v) => `₹ ${inr(v)}`} />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          <div className="rounded-xl bg-white p-4 border" style={{ borderColor: C.border }}>
            <p className="text-[13px] font-semibold mb-3">मुख्य सारांश</p>
            <ul className="space-y-2.5 text-[12.5px]">
              {[
                [CalendarDays, 'कुल बिक्री बिल', counts.sales_bills],
                [ShoppingBag, 'कुल खरीद बिल', counts.purchase_bills],
                [Users, 'कुल ग्राहक', counts.customers],
                [Store, 'कुल सप्लायर', counts.suppliers],
                [Settings, 'कुल प्रोडक्ट्स', counts.products],
              ].map(([Icon, l, v]) => (
                <li key={l} className="flex items-center gap-3">
                  <Icon size={16} style={{ color: C.label }} />
                  <span className="flex-1">{l}</span>
                  <span className="font-bold">{v}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* ===================== MOBILE ===================== */}
      <div className="lg:hidden fixed inset-x-0 top-0 bottom-[56px] z-30 mx-auto w-full max-w-[900px] bg-white flex flex-col overflow-hidden">
        <MobileHeader />
        <main className="flex-1 overflow-y-auto px-[clamp(12px,4vw,28px)] pt-1 pb-6 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <div className="text-center mb-3">
            <span className="inline-flex items-center rounded-md px-3 py-1 text-xs font-bold text-white" style={{ background: C.green }}>SCR-013</span>
            <h1 className="mt-2 text-lg font-bold" style={{ color: C.label }}>रिपोर्ट्स (Reports)</h1>
          </div>
          {error && <div className="mb-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">{error}</div>}
          <div className="grid grid-cols-2 gap-2 mb-3">
            <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="h-10 rounded-lg border px-2 text-xs font-semibold" />
            <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="h-10 rounded-lg border px-2 text-xs font-semibold" />
          </div>
          <div className="grid grid-cols-2 gap-2.5 mb-4">
            {SUMMARY_CARDS.map((c) => {
              const t = TONES[c.tone]
              return (
                <div key={c.key} className="rounded-xl p-3" style={{ background: t.bg, border: `1px solid ${t.border}` }}>
                  <p className="text-xs font-semibold" style={{ color: t.title }}>{c.label}</p>
                  <p className="text-base font-bold mt-1">₹ {inr(summary[c.key])}</p>
                </div>
              )
            })}
          </div>
        </main>
      </div>
    </Layout>
  )
}