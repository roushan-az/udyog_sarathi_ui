import React, { useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { ArrowLeft, CheckCircle2 } from 'lucide-react'
import Logo from '../components/common/Logo'
import { Field, Input, Select, Checkbox } from '../components/common/Form'
import Button from '../components/common/Button'
import { useApp } from '../context/AppContext'
import shopIllustration from '../assets/illus-my-business.png'
import { udyogApi } from '../api/udyogApi'
import { setToken } from '../api/client'

const STEPS = ['कंपनी जानकारी', 'पता जानकारी', 'व्यवसाय विवरण', 'अतिरिक्त जानकारी', 'पूरी करें']
const STEP_TITLES = ['कंपनी जानकारी', 'पता जानकारी', 'व्यवसाय विवरण', 'अतिरिक्त जानकारी', 'पूरी करें']
const MOBILE_TITLES = ['कंपनी / व्यवसाय की जानकारी', 'पता जानकारी', 'व्यवसाय विवरण', 'अतिरिक्त जानकारी']

const NAVY = 'text-[#1b2a5c]'
const GREEN_BG = 'bg-[#0b7a3e] hover:bg-[#096a35]'

const initialForm = {
  companyName: '', companyType: '', ownerName: '', mobile: '',
  address: '', state: '', district: '', city: '', pincode: '',
  businessType: '', mainProduct: '', startDate: '', gst: '',
  pan: '', bankName: '', fyStart: '', confirm: false,
}

const MOBILE_RE = /^[6-9]\d{9}$/
const PINCODE_RE = /^\d{6}$/
const GST_RE = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/i
const PAN_RE = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/i

function validateStep(step, form) {
  const errors = {}

  if (step === 1) {
    if (!form.companyName.trim() || form.companyName.trim().length < 2) {
      errors.companyName = 'कंपनी का नाम कम से कम 2 अक्षरों का होना चाहिए।'
    }
    if (!form.companyType) {
      errors.companyType = 'कृपया कंपनी का प्रकार चुनें।'
    }
    if (!form.ownerName.trim() || form.ownerName.trim().length < 2) {
      errors.ownerName = 'मालिक का नाम कम से कम 2 अक्षरों का होना चाहिए।'
    }
    if (!MOBILE_RE.test(form.mobile.trim())) {
      errors.mobile = 'कृपया 6-9 से शुरू होने वाला 10 अंकों का वैध मोबाइल नंबर दर्ज करें।'
    }
  }

  if (step === 2) {
    if (!form.address.trim() || form.address.trim().length < 5) {
      errors.address = 'पता कम से कम 5 अक्षरों का होना चाहिए।'
    }
    if (!form.state) {
      errors.state = 'कृपया राज्य चुनें।'
    }
    if (!form.district) {
      errors.district = 'कृपया जिला चुनें।'
    }
    if (!form.city.trim() || form.city.trim().length < 2) {
      errors.city = 'कृपया शहर / गाँव का नाम दर्ज करें।'
    }
    if (!PINCODE_RE.test(form.pincode.trim())) {
      errors.pincode = 'कृपया 6 अंकों का वैध पिन कोड दर्ज करें।'
    }
  }

  if (step === 3) {
    if (!form.businessType) {
      errors.businessType = 'कृपया व्यवसाय का प्रकार चुनें।'
    }
    if (!form.startDate) {
      errors.startDate = 'कृपया व्यवसाय शुरू करने की तारीख चुनें।'
    }
    if (form.gst.trim() && !GST_RE.test(form.gst.trim())) {
      errors.gst = 'कृपया 15 अंकों का वैध GST नंबर दर्ज करें (या खाली छोड़ें)।'
    }
  }

  if (step === 4) {
    if (form.pan.trim() && !PAN_RE.test(form.pan.trim())) {
      errors.pan = 'कृपया 10 अंकों का वैध PAN नंबर दर्ज करें (उदा. ABCDE1234F)।'
    }
    if (!form.fyStart) {
      errors.fyStart = 'कृपया वित्तीय वर्ष प्रारंभ माह चुनें।'
    }
    if (!form.confirm) {
      errors.confirm = 'आगे बढ़ने से पहले कृपया पुष्टि चेकबॉक्स चुनें।'
    }
  }

  return errors
}

export default function CompanySetup() {
  const location = useLocation()
  const fromDashboard = Boolean(location.state?.fromDashboard)

  const [step, setStep] = useState(1)
  const [showMobileIntro, setShowMobileIntro] = useState(!fromDashboard)
  const [form, setForm] = useState(initialForm)
  const [touched, setTouched] = useState({})
  const [serverError, setServerError] = useState('')
  const [saving, setSaving] = useState(false)
  const navigate = useNavigate()
  const { setOnboardingCompleted, setCompany } = useApp()

  const stepErrors = useMemo(() => validateStep(step, form), [step, form])
  const isStepValid = Object.keys(stepErrors).length === 0

  const update = (key) => (e) => {
    const val = e.target?.type === 'checkbox' ? e.target.checked : e.target.value
    setForm((f) => ({ ...f, [key]: val }))
    setTouched((t) => ({ ...t, [key]: true }))
    if (serverError) setServerError('')
  }

  const markTouched = (key) => () => setTouched((t) => ({ ...t, [key]: true }))

  const next = () => {
    if (!isStepValid) return
    setServerError('')
    setStep((s) => Math.min(s + 1, STEPS.length))
  }

  const back = () => {
    setServerError('')
    setStep((s) => Math.max(s - 1, 1))
  }

  const goDashboard = () => {
    navigate('/dashboard', { replace: true })
  }

  const handleSave = async () => {
    if (!isStepValid || saving) return
    setSaving(true)
    setServerError('')
    try {
      // Admin mode: create a fresh company record and switch active token to it
      const auth = await udyogApi.register({
        company_name: form.companyName.trim(),
        owner_name: form.ownerName.trim(),
        owner_mobile: form.mobile.trim(),
        password: form.mobile.trim(),
      })
      if (auth?.access_token) {
        setToken(auth.access_token)
      }

      const saved = await udyogApi.completeSetup({
        name: form.companyName.trim(),
        company_type: form.companyType,
        owner_name: form.ownerName.trim(),
        mobile: form.mobile.trim(),
        address: form.address.trim(),
        state: form.state,
        district: form.district,
        city: form.city.trim(),
        pincode: form.pincode.trim(),
        business_type: form.businessType,
        main_product: form.mainProduct.trim() || null,
        business_start_date: form.startDate,
        gst_number: form.gst.trim().toUpperCase() || null,
        pan_number: form.pan.trim().toUpperCase() || null,
        bank_name: form.bankName || null,
        fy_start_month: form.fyStart || 'अप्रैल',
        confirm: form.confirm,
      })
      if (setCompany) setCompany(saved)
      setOnboardingCompleted(true)
      setStep(5)
    } catch (err) {
      setServerError(err.message || 'जानकारी सेव करने में त्रुटि हुई। कृपया फ़ील्ड जाँचें।')
    } finally {
      setSaving(false)
    }
  }

  const finish = () => {
    setOnboardingCompleted(true)
    navigate('/dashboard', { replace: true })
  }

  return (
    <div className="min-h-screen bg-white lg:bg-slate-50">
      {/* ===================== MOBILE (portrait) ===================== */}
      <div className="lg:hidden relative mx-auto w-full max-w-[480px] h-screen h-[100dvh] bg-white flex flex-col overflow-hidden">
        {showMobileIntro ? (
          <>
            <div className="flex-1 overflow-y-auto px-6 pt-14">
              {fromDashboard && (
                <button
                  type="button"
                  onClick={goDashboard}
                  className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[#0b7a3e]"
                >
                  <ArrowLeft size={16} />
                  डैशबोर्ड पर वापस जाएं
                </button>
              )}
              <div className="w-[82%]">
                <Logo variant="stacked" size="xl" className="!w-full" />
              </div>
              <h2 className={`mt-8 text-[19px] font-bold leading-snug ${NAVY}`}>आइए, आपका व्यवसाय सेटअप करें</h2>
              <p className={`mt-3 text-[14px] leading-6 font-medium ${NAVY}`}>
                कुछ आसान जानकारी भरें और अपना व्यवसाय ऐप में शुरू करें।
              </p>
              <div className="mt-6 mx-auto w-[60%] overflow-hidden">
                <img
                  src={shopIllustration}
                  alt=""
                  className="block h-auto"
                  style={{ width: '129.9%', maxWidth: 'none', marginLeft: '-1.95%' }}
                />
              </div>
            </div>
            <div className="px-5 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
              <button
                type="button"
                onClick={() => setShowMobileIntro(false)}
                className={`w-full h-12 rounded-lg text-white text-base font-bold ${GREEN_BG}`}
              >
                शुरू करें
              </button>
            </div>
          </>
        ) : step === 5 ? (
          <>
            <div className="pt-[max(2rem,env(safe-area-inset-top))]">
              <MobileStepper reached={5} />
            </div>
            <div className="flex-1 flex flex-col items-center justify-center text-center gap-3 px-8">
              <CheckCircle2 size={64} className="text-[#0b7a3e]" />
              <h3 className={`text-xl font-bold ${NAVY}`}>बधाई हो!</h3>
              <p className="text-sm text-slate-500">आपकी कंपनी / व्यवसाय की जानकारी सफलतापूर्वक सेव हो गई है। अब आप ऐप का उपयोग शुरू कर सकते हैं।</p>
            </div>
            <div className="px-5 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))] flex items-center gap-3 bg-white">
              <button
                type="button"
                onClick={back}
                className={`flex-1 h-12 rounded-lg border border-slate-300 bg-white text-base font-bold ${NAVY}`}
              >
                वापस
              </button>
              <button type="button" onClick={finish} className={`flex-[2] h-12 rounded-lg text-white text-base font-bold ${GREEN_BG}`}>
                Home Screen पर जाएं
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="pt-[max(1.5rem,env(safe-area-inset-top))] pb-2 px-5">
              {fromDashboard && (
                <button
                  type="button"
                  onClick={goDashboard}
                  className="mb-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[#0b7a3e]"
                >
                  <ArrowLeft size={15} />
                  डैशबोर्ड पर वापस जाएं
                </button>
              )}
              <h3 className={`text-center text-[19px] font-bold ${NAVY}`}>{MOBILE_TITLES[step - 1]}</h3>
              <div className="mt-4"><MobileStepper reached={step + 1} /></div>
            </div>
            <div className="flex-1 overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden px-5 pt-3 pb-3 [&_label]:text-[13px] [&_label]:font-semibold [&_label]:text-[#1b2a5c] [&_input:not([type=checkbox])]:h-11 [&_select]:h-11 [&_input]:rounded-lg [&_select]:rounded-lg [&_input]:text-sm [&_select]:text-sm">
              <StepFields
                step={step}
                form={form}
                update={update}
                markTouched={markTouched}
                errors={stepErrors}
                touched={touched}
                stacked
              />
              {serverError && (
                <p className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                  {serverError}
                </p>
              )}
            </div>
            <div className="px-5 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))] flex items-center gap-3 bg-white">
              <button
                type="button"
                disabled={saving}
                onClick={step === 1 ? (fromDashboard ? goDashboard : () => setShowMobileIntro(true)) : back}
                className={`flex-1 h-12 rounded-lg border border-slate-300 bg-white text-base font-bold disabled:opacity-50 ${NAVY}`}
              >
                {step === 1 && fromDashboard ? 'रद्द करें' : 'वापस'}
              </button>
              <button
                type="button"
                disabled={!isStepValid || saving}
                onClick={step < 4 ? next : handleSave}
                className={`${step < 4 ? 'flex-1' : 'flex-[2]'} h-12 rounded-lg text-white text-base font-bold disabled:opacity-50 disabled:cursor-not-allowed ${GREEN_BG}`}
              >
                {step < 4 ? 'आगे' : saving ? 'सेव हो रहा है...' : 'सेव करें और आगे बढ़ें'}
              </button>
            </div>
          </>
        )}
      </div>

      {/* ===================== DESKTOP (landscape) ===================== */}
      <div className="hidden lg:flex lg:flex-col w-full min-h-screen px-8 xl:px-14 py-6">
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-4">
            {fromDashboard && (
              <button
                type="button"
                onClick={goDashboard}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                <ArrowLeft size={16} />
                डैशबोर्ड पर जाएं
              </button>
            )}
            {step < 5 ? (
              <p className="text-base font-semibold text-brandGreen-700 flex items-center gap-1.5">
                <span className="text-brandGreen-600">➜</span> Step - {step} ({STEP_TITLES[step - 1]})
              </p>
            ) : <span />}
          </div>
          <Logo size="md" />
        </div>

        <div className="flex flex-1 items-stretch gap-6">
          <div className="w-64 xl:w-72 shrink-0 rounded-xl border border-slate-200 bg-white p-4 space-y-2">
            {STEPS.map((label, i) => {
              const idx = i + 1
              const active = idx === step
              return (
                <div key={label} className={`flex items-center gap-3 px-4 py-3.5 rounded-lg text-base font-medium transition-colors ${active ? 'bg-brandGreen-600 text-white' : 'text-slate-500'}`}>
                  <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${active ? 'bg-white text-brandGreen-700' : 'bg-slate-100 text-slate-400'}`}>
                    {idx}
                  </span>
                  {label}
                </div>
              )
            })}
          </div>

          <div className="flex-1 flex flex-col rounded-xl border border-slate-200 bg-white p-8 xl:p-10 text-base [&_input:not([type=checkbox])]:h-12 [&_select]:h-12 [&_input]:text-base [&_select]:text-base">
            {step === 5 ? (
              <div className="flex flex-1 flex-col items-center justify-center text-center gap-3 py-8">
                <CheckCircle2 size={56} className="text-brandGreen-600" />
                <h3 className="text-lg font-bold text-slate-800">बधाई हो!</h3>
                <p className="text-sm text-slate-500 max-w-sm">आपकी कंपनी / व्यवसाय की जानकारी सफलतापूर्वक सेव हो गई है। अब आप ऐप का उपयोग शुरू कर सकते हैं।</p>
                <div className="flex items-center gap-3 mt-2">
                  <Button variant="outline" size="lg" onClick={back}>वापस</Button>
                  <Button variant="primary" size="lg" onClick={finish}>Home Screen पर जाएं (SCR-003)</Button>
                </div>
              </div>
            ) : (
              <>
                <div className="flex-1">
                  <StepFields
                    step={step}
                    form={form}
                    update={update}
                    markTouched={markTouched}
                    errors={stepErrors}
                    touched={touched}
                  />
                  {serverError && (
                    <p className="mt-5 rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-medium text-red-700">
                      {serverError}
                    </p>
                  )}
                </div>
                <div className="flex items-center justify-end gap-3 mt-8 pt-5 border-t border-slate-100">
                  <Button variant="outline" disabled={saving} onClick={step === 1 ? (fromDashboard ? goDashboard : undefined) : back}>
                    {step === 1 ? 'रद्द करें' : 'वापस'}
                  </Button>
                  {step < 4 ? (
                    <Button variant="primary" disabled={!isStepValid} onClick={next}>
                      आगे
                    </Button>
                  ) : (
                    <Button variant="primary" disabled={!isStepValid || saving} onClick={handleSave}>
                      {saving ? 'सेव हो रहा है...' : 'सेव करें और आगे बढ़ें'}
                    </Button>
                  )}
                </div>
              </>
            )}
          </div>
        </div>

        {step < 5 && (
          <p className="text-sm text-slate-400 mt-4">ⓘ नोट: * वाले फ़ील्ड आवश्यक हैं। आप बाद में Settings से जानकारी बदल सकते हैं।</p>
        )}
      </div>
    </div>
  )
}

function FieldError({ show, message }) {
  if (!show || !message) return null
  return <p className="mt-1 text-xs font-medium text-red-600">{message}</p>
}

function MobileStepper({ reached }) {
  return (
    <div className="flex items-center justify-center">
      {[1, 2, 3, 4, 5].map((n) => (
        <React.Fragment key={n}>
          <span
            className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 border-2 ${
              n <= reached ? 'bg-[#0b7a3e] border-[#0b7a3e] text-white' : 'bg-white border-slate-300 text-slate-500'
            }`}
          >
            {n}
          </span>
          {n < 5 && <span className={`h-0.5 w-8 ${n < reached ? 'bg-[#0b7a3e]' : 'bg-slate-300'}`} />}
        </React.Fragment>
      ))}
    </div>
  )
}

function StepFields({ step, form, update, markTouched, errors, touched, stacked = false }) {
  const grid2 = stacked ? 'grid grid-cols-1 gap-4' : 'grid grid-cols-2 gap-6'
  const area = 'w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 resize-none'
  const grid4 = stacked ? 'grid grid-cols-1 gap-4' : 'grid grid-cols-4 gap-6'

  if (step === 1) {
    return (
      <div className={grid2}>
        <div>
          <Field label="कंपनी / व्यवसाय का नाम" required>
            <Input placeholder="नाम दर्ज करें" value={form.companyName} onChange={update('companyName')} onBlur={markTouched('companyName')} />
          </Field>
          <FieldError show={touched.companyName} message={errors.companyName} />
        </div>
        <div>
          <Field label="कंपनी का प्रकार" required>
            <Select value={form.companyType} onChange={update('companyType')} onBlur={markTouched('companyType')}>
              <option value="">चुनें</option>
              <option>एकल स्वामी (Proprietorship)</option>
              <option>पार्टनरशिप</option>
              <option>प्राइवेट लिमिटेड</option>
              <option>अन्य</option>
            </Select>
          </Field>
          <FieldError show={touched.companyType} message={errors.companyType} />
        </div>
        <div>
          <Field label="मालिक का नाम" required>
            <Input placeholder="नाम दर्ज करें" value={form.ownerName} onChange={update('ownerName')} onBlur={markTouched('ownerName')} />
          </Field>
          <FieldError show={touched.ownerName} message={errors.ownerName} />
        </div>
        <div>
          <Field label="मोबाइल नंबर" required>
            <Input placeholder="10 अंकों का मोबाइल नंबर" maxLength={10} value={form.mobile} onChange={update('mobile')} onBlur={markTouched('mobile')} />
          </Field>
          <FieldError show={touched.mobile} message={errors.mobile} />
        </div>
      </div>
    )
  }

  if (step === 2) {
    return (
      <div className={stacked ? 'space-y-4' : 'space-y-6'}>
        <div>
          <Field label="दुकान / कार्यालय का पता" required>
            {stacked
              ? <textarea rows={2} className={area} placeholder="पूरा पता दर्ज करें" value={form.address} onChange={update('address')} onBlur={markTouched('address')} />
              : <Input placeholder="पूरा पता दर्ज करें" value={form.address} onChange={update('address')} onBlur={markTouched('address')} />}
          </Field>
          <FieldError show={touched.address} message={errors.address} />
        </div>
        <div className={grid4}>
          <div>
            <Field label="राज्य" required>
              <Select value={form.state} onChange={update('state')} onBlur={markTouched('state')}>
                <option value="">चुनें</option>
                <option>Bihar</option>
                <option>Uttar Pradesh</option>
                <option>Delhi</option>
                <option>Maharashtra</option>
              </Select>
            </Field>
            <FieldError show={touched.state} message={errors.state} />
          </div>
          <div>
            <Field label="जिला" required>
              <Select value={form.district} onChange={update('district')} onBlur={markTouched('district')}>
                <option value="">चुनें</option>
                <option>Patna</option>
                <option>Gaya</option>
                <option>Muzaffarpur</option>
              </Select>
            </Field>
            <FieldError show={touched.district} message={errors.district} />
          </div>
          <div>
            <Field label="शहर / गाँव" required>
              <Input placeholder="नाम दर्ज करें" value={form.city} onChange={update('city')} onBlur={markTouched('city')} />
            </Field>
            <FieldError show={touched.city} message={errors.city} />
          </div>
          <div>
            <Field label="पिन कोड" required>
              <Input placeholder="6 अंकों का पिन कोड" maxLength={6} value={form.pincode} onChange={update('pincode')} onBlur={markTouched('pincode')} />
            </Field>
            <FieldError show={touched.pincode} message={errors.pincode} />
          </div>
        </div>
      </div>
    )
  }

  if (step === 3) {
    return (
      <div className={grid2}>
        <div>
          <Field label="व्यवसाय का प्रकार" required>
            <Select value={form.businessType} onChange={update('businessType')} onBlur={markTouched('businessType')}>
              <option value="">चुनें</option>
              <option>व्यापार (Trading)</option>
              <option>सेवा (Service)</option>
              <option>निर्माण (Manufacturing)</option>
            </Select>
          </Field>
          <FieldError show={touched.businessType} message={errors.businessType} />
        </div>
        <div>
          <Field label="मुख्य उत्पाद / सेवा">
            {stacked
              ? <textarea rows={2} className={area} placeholder="उदाहरण: कपड़ा, किराना, मोबाइल आदि" value={form.mainProduct} onChange={update('mainProduct')} />
              : <Input placeholder="उदाहरण: कपड़ा, किराना, मोबाइल आदि" value={form.mainProduct} onChange={update('mainProduct')} />}
          </Field>
        </div>
        <div>
          <Field label="व्यवसाय शुरू करने की तारीख" required>
            <Input type="date" value={form.startDate} onChange={update('startDate')} onBlur={markTouched('startDate')} />
          </Field>
          <FieldError show={touched.startDate} message={errors.startDate} />
        </div>
        <div>
          <Field label="GST नंबर (यदि है)">
            <Input placeholder="उदा. 10ABCDE1234F1Z5" maxLength={15} value={form.gst} onChange={update('gst')} onBlur={markTouched('gst')} />
          </Field>
          <FieldError show={touched.gst} message={errors.gst} />
        </div>
      </div>
    )
  }

  // step === 4
  return (
    <div className={stacked ? 'space-y-4' : 'space-y-6'}>
      <div className={grid2}>
        <div>
          <Field label="PAN नंबर (यदि है)">
            <Input placeholder="उदा. ABCDE1234F" maxLength={10} value={form.pan} onChange={update('pan')} onBlur={markTouched('pan')} />
          </Field>
          <FieldError show={touched.pan} message={errors.pan} />
        </div>
        <div>
          <Field label="बैंक खाता (यदि है)">
            <Select value={form.bankName} onChange={update('bankName')}>
              <option value="">बैंक का नाम चुनें</option>
              <option>SBI</option>
              <option>HDFC</option>
              <option>ICICI</option>
              <option>PNB</option>
            </Select>
          </Field>
        </div>
      </div>
      <div>
        <Field label="वित्तीय वर्ष प्रारंभ माह" required>
          <Select value={form.fyStart} onChange={update('fyStart')} onBlur={markTouched('fyStart')}>
            <option value="">चुनें (उदा. अप्रैल)</option>
            <option>अप्रैल</option>
            <option>जनवरी</option>
          </Select>
        </Field>
        <FieldError show={touched.fyStart} message={errors.fyStart} />
      </div>
      <div>
        <Checkbox
          label="मैं ऊपर दी गई जानकारी सही है और इसे भविष्य में उपयोग के लिए सेव करना चाहता हूँ।"
          checked={form.confirm}
          onChange={update('confirm')}
        />
        <FieldError show={touched.confirm} message={errors.confirm} />
      </div>
    </div>
  )
}