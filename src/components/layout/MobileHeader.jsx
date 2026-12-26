import React, { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bell, ChevronDown, PlusCircle, Store } from 'lucide-react'
import Logo from '../common/Logo'
import { useApp } from '../../context/AppContext'

/* Shared mobile top bar (phone/tablet, < lg): logo + tagline on the left,
   active company chip + bell on the right. */
const C = { label: '#1e3a8a' }

export default function MobileHeader({ notifications = 0, onBellClick }) {
  const { company } = useApp()
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef(null)
  const navigate = useNavigate()

  const companyName = company?.name || company?.company_name || 'व्यवसाय'
  const ownerName = company?.owner_name || company?.ownerName || ''

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  return (
    <header className="lg:hidden shrink-0 flex items-center justify-between gap-2 px-[clamp(12px,4vw,28px)] pt-[max(0.75rem,env(safe-area-inset-top))] pb-2 bg-white border-b border-slate-100">
      <div className="flex flex-col items-start min-w-0">
        <div className="h-[32px] flex items-center [&_img]:h-full [&_img]:w-auto [&_img]:max-w-none [&_svg]:h-full [&_svg]:w-auto">
          <Logo size="md" />
        </div>
        <p className="mt-0.5 text-[clamp(10px,2.8vw,12px)] font-bold leading-none whitespace-nowrap" style={{ color: C.label }}>
          आपके व्यापार का सच्चा साथी
        </p>
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        <div className="relative" ref={menuRef}>
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5 text-xs font-semibold text-slate-700"
          >
            <Store size={14} className="text-emerald-700 shrink-0" />
            <span className="max-w-[90px] sm:max-w-[140px] truncate">{companyName}</span>
            <ChevronDown size={13} className="text-slate-400 shrink-0" />
          </button>

          {menuOpen && (
            <div className="absolute right-0 mt-2 w-56 bg-white border border-slate-200 rounded-xl shadow-lg py-1.5 z-50">
              <div className="px-3.5 py-2 border-b border-slate-100">
                <p className="text-[11px] text-slate-400">सक्रिय व्यवसाय</p>
                <p className="text-sm font-bold text-slate-800 truncate">{companyName}</p>
                {ownerName && <p className="text-xs text-slate-500 truncate">{ownerName}</p>}
              </div>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false)
                  navigate('/company-setup', { state: { fromDashboard: true } })
                }}
                className="w-full flex items-center gap-2 text-left px-3.5 py-2.5 text-sm font-semibold text-emerald-700 hover:bg-emerald-50"
              >
                <PlusCircle size={15} />
                नया व्यवसाय जोड़ें
              </button>
            </div>
          )}
        </div>

        <button
          type="button"
          aria-label="Notifications"
          onClick={onBellClick || (() => navigate('/reports'))}
          className="relative w-9 h-9 flex items-center justify-center shrink-0"
          style={{ color: C.label }}
        >
          <Bell size={22} />
          {notifications > 0 && (
            <span className="absolute top-0.5 right-0 min-w-[16px] h-[16px] px-1 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center">
              {notifications}
            </span>
          )}
        </button>
      </div>
    </header>
  )
}