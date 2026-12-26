import React, { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Menu, Bell, ChevronDown, Store, Globe, PlusCircle } from 'lucide-react'
import { useApp } from '../../context/AppContext'
import Logo from '../common/Logo'

export default function Header({ title, subtitle }) {
  const { setSidebarOpen, company, language, setLanguage } = useApp()
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef(null)
  const navigate = useNavigate()

  const companyName = company?.name || company?.company_name || 'कंपनी चुनें'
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

  const handleAddCompany = () => {
    setMenuOpen(false)
    navigate('/company-setup', { state: { fromDashboard: true } })
  }

  return (
    <header className="sticky top-0 z-30 bg-white border-b border-slate-200">
      <div className="flex items-center justify-between gap-3 px-4 py-3 lg:px-6">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            className="lg:hidden p-2 -ml-2 text-slate-600 hover:bg-slate-100 rounded-md focus-ring"
            onClick={() => setSidebarOpen(true)}
            aria-label="मेन्यू खोलें"
          >
            <Menu size={22} />
          </button>
          <div className="lg:hidden">
            <Logo size="sm" withTagline={false} />
          </div>
          {title && (
            <div className="hidden lg:block min-w-0">
              <div className="text-lg font-bold text-slate-800 truncate">{title}</div>
              {subtitle && <p className="text-xs text-slate-400 truncate">{subtitle}</p>}
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <div className="relative hidden sm:block">
            <button
              type="button"
              onClick={() => setLanguage(language === 'hi' ? 'en' : 'hi')}
              className="flex items-center gap-1.5 text-sm text-slate-600 border border-slate-200 rounded-lg px-2.5 py-1.5 hover:bg-slate-50 focus-ring"
            >
              <Globe size={15} />
              {language === 'hi' ? 'हिंदी' : 'English'}
              <ChevronDown size={14} />
            </button>
          </div>

          <button
            type="button"
            onClick={() => navigate('/reports')}
            className="relative p-2 text-slate-500 hover:bg-slate-100 rounded-full focus-ring"
            aria-label="सूचनाएं"
          >
            <Bell size={19} />
          </button>

          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              className="flex items-center gap-2 rounded-lg border border-slate-200 px-2.5 py-1.5 hover:bg-slate-50 focus-ring"
            >
              <span className="w-7 h-7 rounded-full bg-navy-600 text-white flex items-center justify-center shrink-0">
                <Store size={14} />
              </span>
              <span className="hidden sm:block text-sm font-medium text-slate-700 max-w-[160px] truncate">
                {companyName}
              </span>
              <ChevronDown size={14} className="text-slate-400 shrink-0" />
            </button>
            {menuOpen && (
              <div className="absolute right-0 mt-2 w-60 bg-white border border-slate-200 rounded-xl shadow-lg py-1.5 z-40">
                <div className="px-3.5 py-2 border-b border-slate-100">
                  <p className="text-[11px] font-medium text-slate-400">सक्रिय व्यवसाय</p>
                  <p className="text-sm font-bold text-slate-800 truncate mt-0.5">{companyName}</p>
                  {ownerName && <p className="text-xs text-slate-500 truncate">{ownerName}</p>}
                </div>
                <button
                  type="button"
                  onClick={handleAddCompany}
                  className="w-full flex items-center gap-2 text-left px-3.5 py-2.5 text-sm font-semibold text-emerald-700 hover:bg-emerald-50"
                >
                  <PlusCircle size={16} />
                  नया व्यवसाय जोड़ें
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  )
}