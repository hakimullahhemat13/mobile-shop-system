import { useEffect, useState } from 'react';

type Lang = 'ps' | 'fa' | 'en';
type User = {
  id: string;
  branch_id: string | null;
  branch_name: string | null;
  full_name: string;
  username: string;
  role: string;
};
type Phone = {
  id: string;
  branch_id: string;
  branch_name: string | null;
  brand: string;
  model: string;
  ram_gb: number | null;
  storage_gb: number | null;
  color: string | null;
  phone_condition: string;
  imei1: string;
  imei2: string | null;
  serial_no: string | null;
  battery_health: number | null;
  purchase_price: number | null;
  sale_price: number;
  currency: string;
  warranty_months: number;
  warranty_type: string;
  status: string;
  is_blacklisted: number;
  notes: string | null;
  stock_since: string;
};
type Summary = {
  phones_in_stock: number;
  stock_sale_value: number;
  sales_today_count: number;
  sales_today_amount_afn: number;
  overdue_installments_count: number;
  overdue_installments_amount: number;
  repairs_pending: number;
  customers_count: number;
  branches_count: number;
};

const API = `http://${window.location.hostname}:5001/api`;

const T = {
  ps: {
    title: 'د موبایل دوکان سیسټم',
    subtitle: 'Hemat Software House',
    username: 'کارکوونکې نوم',
    password: 'پاسورډ',
    fullName: 'بشپړ نوم',
    confirmPassword: 'پاسورډ بیا ولیکه',
    login: 'ننوتل',
    createAdmin: 'لومړی Admin جوړ کړه',
    setupTitle: 'لومړی ځل چمتووالی',
    setupText: 'لا هېڅ کاروونکی نشته. خپل لومړی Admin جوړ کړه.',
    logout: 'وتل',
    dashboard: 'ډشبورډ',
    phones: 'موبایلونه',
    sales: 'خرڅلاو',
    installments: 'قسطونه',
    repairs: 'ترمیم',
    reports: 'راپورونه',
    settings: 'تنظیمات',
    soon: 'بل پړاو کې راځي',
    welcome: 'ښه راغلې',
    phonesInStock: 'په سټاک کې موبایلونه',
    stockValue: 'د سټاک ارزښت (AFN)',
    salesToday: 'د نن خرڅلاو',
    overdue: 'ځنډېدلي قسطونه',
    repairsPending: 'پاتې ترمیمونه',
    customers: 'مشتریان',
    branches: 'څانګې',
    loading: 'بارېږي...',
    serverError: 'سرور ته لاسرسی نشته. Backend چالان دی؟',
    invalidCredentials: 'کارکوونکې نوم یا پاسورډ سم نه دی.',
    passwordMismatch: 'دوه پاسورډونه یو شان نه دي.',
    passwordShort: 'پاسورډ لږ تر لږه ۴ توري وي.',
    tooMany: 'ډېرې هڅې وشوې. لږ وروسته بیا هڅه وکړه.',
    genericError: 'تېروتنه وشوه. بیا هڅه وکړه.',
  },
  fa: {
    title: 'سیستم دکان موبایل',
    subtitle: 'Hemat Software House',
    username: 'نام کاربر',
    password: 'رمز عبور',
    fullName: 'نام کامل',
    confirmPassword: 'رمز عبور را دوباره بنویسید',
    login: 'ورود',
    createAdmin: 'ایجاد اولین Admin',
    setupTitle: 'آماده‌سازی اولین بار',
    setupText: 'هنوز هیچ کاربری نیست. اولین Admin خود را ایجاد کنید.',
    logout: 'خروج',
    dashboard: 'داشبورد',
    phones: 'موبایل‌ها',
    sales: 'فروش',
    installments: 'اقساط',
    repairs: 'ترمیم',
    reports: 'گزارش‌ها',
    settings: 'تنظیمات',
    soon: 'در مرحله بعد می‌آید',
    welcome: 'خوش آمدید',
    phonesInStock: 'موبایل‌های موجود در انبار',
    stockValue: 'ارزش انبار (AFN)',
    salesToday: 'فروش امروز',
    overdue: 'اقساط عقب‌افتاده',
    repairsPending: 'ترمیم‌های باقی‌مانده',
    customers: 'مشتریان',
    branches: 'شعبه‌ها',
    loading: 'در حال بارگذاری...',
    serverError: 'سرور در دسترس نیست. Backend روشن است؟',
    invalidCredentials: 'نام کاربر یا رمز عبور درست نیست.',
    passwordMismatch: 'دو رمز عبور یکسان نیستند.',
    passwordShort: 'رمز عبور حداقل ۴ حرف باشد.',
    tooMany: 'تلاش‌های زیادی شد. کمی بعد دوباره تلاش کنید.',
    genericError: 'خطا رخ داد. دوباره تلاش کنید.',
  },
  en: {
    title: 'Mobile Shop System',
    subtitle: 'Hemat Software House',
    username: 'Username',
    password: 'Password',
    fullName: 'Full name',
    confirmPassword: 'Confirm password',
    login: 'Login',
    createAdmin: 'Create first Admin',
    setupTitle: 'First-time setup',
    setupText: 'There are no users yet. Create your first Admin.',
    logout: 'Logout',
    dashboard: 'Dashboard',
    phones: 'Phones',
    sales: 'Sales',
    installments: 'Installments',
    repairs: 'Repairs',
    reports: 'Reports',
    settings: 'Settings',
    soon: 'Coming in the next phase',
    welcome: 'Welcome',
    phonesInStock: 'Phones in stock',
    stockValue: 'Stock value (AFN)',
    salesToday: "Today's sales",
    overdue: 'Overdue installments',
    repairsPending: 'Pending repairs',
    customers: 'Customers',
    branches: 'Branches',
    loading: 'Loading...',
    serverError: 'Cannot reach the server. Is the backend running?',
    invalidCredentials: 'Username or password is not correct.',
    passwordMismatch: 'The two passwords do not match.',
    passwordShort: 'Password must be at least 4 characters.',
    tooMany: 'Too many attempts. Try again later.',
    genericError: 'Something went wrong. Try again.',
  },
} as const;

const PT = {
  ps: {
    addPhone: 'نوی موبایل اضافه کړه', editPhone: 'موبایل سم کړه', search: 'لټون: برانډ، ماډل، IMEI...',
    allStatuses: 'ټول حالتونه', allConditions: 'ټول ډولونه', brand: 'برانډ', model: 'ماډل', ram: 'RAM (GB)',
    storage: 'حافظه (GB)', color: 'رنګ', condition: 'ډول', imei1: 'IMEI 1', imei2: 'IMEI 2',
    serial: 'سېریال نمبر', battery: 'د بېټرۍ روغتیا ٪', purchasePrice: 'د پېرود بیه', salePrice: 'د خرڅلاو بیه',
    currency: 'اسعار', warrantyMonths: 'وارنټي (میاشتې)', warrantyType: 'د وارنټي ډول', status: 'حالت',
    notes: 'یادښت', save: 'خوندي کړه', cancel: 'بند کړه', actions: 'کارونه', branch: 'څانګه',
    phone: 'موبایل', price: 'بیه', warranty: 'وارنټي', empty: 'لا هېڅ موبایل نشته. لومړی موبایل اضافه کړه.',
    noResult: 'په دې لټون کې هېڅ موبایل ونه موندل شو.', total: 'ټول', inStockCount: 'په سټاک کې',
    deleteConfirm: 'دا موبایل له لیست څخه پاک شي؟', months: 'میاشتې',
    cond: { new: 'نوی', used: 'مستعمل', refurbished: 'جوړ شوی' } as Record<string, string>,
    stat: { in_stock: 'په سټاک کې', reserved: 'ساتل شوی', sold: 'پلورل شوی', in_repair: 'په ترمیم کې', in_transit: 'په لاره کې', returned: 'بېرته راغلی', damaged: 'خراب', lost: 'ورک' } as Record<string, string>,
    wtype: { shop: 'د دوکان', company: 'د کمپنۍ', none: 'نشته' } as Record<string, string>,
    imeiExists: 'دا IMEI مخکې ثبت شوی دی. یو IMEI دوه ځله نه ثبتېږي.',
    imeiBlacklisted: 'خبرداری: دا IMEI په تور لیست کې دی!',
    invalidImei: 'IMEI سم نه دی. لږ تر لږه ۸ توري/شمېرې ولیکه.',
    saleBelowCost: 'د خرڅلاو بیه له پېرود بیې څخه کمه نه شي کېدای.',
    phoneSold: 'پلورل شوی موبایل نه پاکېږي.', required: 'برانډ، ماډل او IMEI 1 اړین دي.',
    saved: 'خوندي شو.', deleted: 'پاک شو.',
  },
  fa: {
    addPhone: 'افزودن موبایل جدید', editPhone: 'ویرایش موبایل', search: 'جستجو: برند، مدل، IMEI...',
    allStatuses: 'همه حالت‌ها', allConditions: 'همه نوع‌ها', brand: 'برند', model: 'مدل', ram: 'RAM (GB)',
    storage: 'حافظه (GB)', color: 'رنگ', condition: 'نوع', imei1: 'IMEI 1', imei2: 'IMEI 2',
    serial: 'شماره سریال', battery: 'سلامت باتری ٪', purchasePrice: 'قیمت خرید', salePrice: 'قیمت فروش',
    currency: 'ارز', warrantyMonths: 'گارانتی (ماه)', warrantyType: 'نوع گارانتی', status: 'حالت',
    notes: 'یادداشت', save: 'ذخیره', cancel: 'بستن', actions: 'کارها', branch: 'شعبه',
    phone: 'موبایل', price: 'قیمت', warranty: 'گارانتی', empty: 'هنوز هیچ موبایلی نیست. اولین موبایل را اضافه کنید.',
    noResult: 'در این جستجو موبایلی یافت نشد.', total: 'مجموع', inStockCount: 'موجود در انبار',
    deleteConfirm: 'این موبایل از لیست حذف شود؟', months: 'ماه',
    cond: { new: 'جدید', used: 'مستعمل', refurbished: 'بازسازی‌شده' } as Record<string, string>,
    stat: { in_stock: 'موجود', reserved: 'رزرو شده', sold: 'فروخته شده', in_repair: 'در ترمیم', in_transit: 'در راه', returned: 'برگشته', damaged: 'خراب', lost: 'گم‌شده' } as Record<string, string>,
    wtype: { shop: 'دکان', company: 'شرکت', none: 'ندارد' } as Record<string, string>,
    imeiExists: 'این IMEI قبلاً ثبت شده است. یک IMEI دو بار ثبت نمی‌شود.',
    imeiBlacklisted: 'هشدار: این IMEI در لیست سیاه است!',
    invalidImei: 'IMEI درست نیست. حداقل ۸ حرف/عدد بنویسید.',
    saleBelowCost: 'قیمت فروش از قیمت خرید کمتر شده نمی‌تواند.',
    phoneSold: 'موبایل فروخته‌شده حذف نمی‌شود.', required: 'برند، مدل و IMEI 1 ضروری است.',
    saved: 'ذخیره شد.', deleted: 'حذف شد.',
  },
  en: {
    addPhone: 'Add new phone', editPhone: 'Edit phone', search: 'Search: brand, model, IMEI...',
    allStatuses: 'All statuses', allConditions: 'All conditions', brand: 'Brand', model: 'Model', ram: 'RAM (GB)',
    storage: 'Storage (GB)', color: 'Colour', condition: 'Condition', imei1: 'IMEI 1', imei2: 'IMEI 2',
    serial: 'Serial number', battery: 'Battery health %', purchasePrice: 'Purchase price', salePrice: 'Sale price',
    currency: 'Currency', warrantyMonths: 'Warranty (months)', warrantyType: 'Warranty type', status: 'Status',
    notes: 'Notes', save: 'Save', cancel: 'Cancel', actions: 'Actions', branch: 'Branch',
    phone: 'Phone', price: 'Price', warranty: 'Warranty', empty: 'No phones yet. Add the first phone.',
    noResult: 'No phone found in this search.', total: 'Total', inStockCount: 'In stock',
    deleteConfirm: 'Delete this phone from the list?', months: 'months',
    cond: { new: 'New', used: 'Used', refurbished: 'Refurbished' } as Record<string, string>,
    stat: { in_stock: 'In stock', reserved: 'Reserved', sold: 'Sold', in_repair: 'In repair', in_transit: 'In transit', returned: 'Returned', damaged: 'Damaged', lost: 'Lost' } as Record<string, string>,
    wtype: { shop: 'Shop', company: 'Company', none: 'None' } as Record<string, string>,
    imeiExists: 'This IMEI is already registered. One IMEI cannot be registered twice.',
    imeiBlacklisted: 'Warning: this IMEI is blacklisted!',
    invalidImei: 'IMEI is not valid. Write at least 8 letters/digits.',
    saleBelowCost: 'Sale price cannot be lower than purchase price.',
    phoneSold: 'A sold phone cannot be deleted.', required: 'Brand, model and IMEI 1 are required.',
    saved: 'Saved.', deleted: 'Deleted.',
  },
} as const;

const EMPTY_PHONE = {
  brand: '', model: '', ram_gb: '', storage_gb: '', color: '', phone_condition: 'new',
  imei1: '', imei2: '', serial_no: '', battery_health: '', purchase_price: '', sale_price: '',
  currency: 'AFN', warranty_months: '12', warranty_type: 'shop', status: 'in_stock', notes: '',
};

async function api(path: string, options: RequestInit = {}, token?: string | null) {
  const res = await fetch(`${API}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message ? `${data.error || 'error'}: ${data.message}` : data.error || 'generic');
  return data;
}

export default function App() {
  const [lang, setLang] = useState<Lang>(() => (localStorage.getItem('mobile-lang') as Lang) || 'ps');
  const t = T[lang];
  const [token, setToken] = useState<string | null>(() => sessionStorage.getItem('mobile-token'));
  const [user, setUser] = useState<User | null>(null);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [needsSetup, setNeedsSetup] = useState<boolean | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const [form, setForm] = useState({ full_name: '', username: '', password: '', confirm: '' });
  const [page, setPage] = useState<'dashboard' | 'phones'>('dashboard');
  const [phones, setPhones] = useState<Phone[]>([]);
  const [canManage, setCanManage] = useState(false);
  const [phoneSearch, setPhoneSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [conditionFilter, setConditionFilter] = useState('');
  const [phoneForm, setPhoneForm] = useState({ ...EMPTY_PHONE });
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showPhoneForm, setShowPhoneForm] = useState(false);
  const [notice, setNotice] = useState('');
  const pt = PT[lang];

  useEffect(() => {
    localStorage.setItem('mobile-lang', lang);
    document.documentElement.lang = lang === 'fa' ? 'fa' : lang;
    document.documentElement.dir = lang === 'en' ? 'ltr' : 'rtl';
  }, [lang]);

  useEffect(() => {
    api('/setup/status')
      .then((d) => setNeedsSetup(Boolean(d.needsSetup)))
      .catch(() => setError(t.serverError));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!token) return;
    api('/auth/me', {}, token)
      .then(async (d) => {
        setUser(d.user);
        setSummary(await api('/dashboard/summary', {}, token));
      })
      .catch(() => {
        sessionStorage.removeItem('mobile-token');
        setToken(null);
        setUser(null);
      });
  }, [token]);

  function errorText(code: string) {
    if (code === 'invalid_credentials') return t.invalidCredentials;
    if (code === 'too_many_attempts') return t.tooMany;
    return t.genericError;
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (needsSetup && form.password !== form.confirm) return setError(t.passwordMismatch);
    if (form.password.length < 4) return setError(t.passwordShort);
    setBusy(true);
    try {
      const data = needsSetup
        ? await api('/setup/first-admin', {
            method: 'POST',
            body: JSON.stringify({ full_name: form.full_name, username: form.username, password: form.password }),
          })
        : await api('/auth/login', {
            method: 'POST',
            body: JSON.stringify({ username: form.username, password: form.password }),
          });
      sessionStorage.setItem('mobile-token', data.token);
      setToken(data.token);
      setUser(data.user);
      setNeedsSetup(false);
    } catch (err) {
      setError(errorText(err instanceof Error ? err.message : 'generic'));
    } finally {
      setBusy(false);
    }
  }

  async function loadPhones() {
    if (!token) return;
    const q = new URLSearchParams();
    if (phoneSearch.trim()) q.set('search', phoneSearch.trim());
    if (statusFilter) q.set('status', statusFilter);
    if (conditionFilter) q.set('condition', conditionFilter);
    const data = await api(`/phones?${q.toString()}`, {}, token);
    setPhones(data.phones || []);
    setCanManage(Boolean(data.can_manage));
  }

  useEffect(() => {
    if (user && page === 'phones') {
      const id = setTimeout(() => loadPhones().catch(() => setError(t.serverError)), 250);
      return () => clearTimeout(id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, page, phoneSearch, statusFilter, conditionFilter]);

  function phoneErrorText(code: string) {
    if (code.startsWith('imei_exists')) return pt.imeiExists;
    if (code.startsWith('imei_blacklisted')) return pt.imeiBlacklisted;
    if (code.startsWith('invalid_imei')) return pt.invalidImei;
    if (code.startsWith('sale_below_cost')) return pt.saleBelowCost;
    if (code.startsWith('phone_sold')) return pt.phoneSold;
    if (code.startsWith('invalid_input')) return pt.required;
    return `${t.genericError} (${code})`;
  }

  async function submitPhone(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setNotice('');
    if (!phoneForm.brand.trim() || !phoneForm.model.trim() || !phoneForm.imei1.trim()) {
      return setError(pt.required);
    }
    setBusy(true);
    try {
      if (editingId) {
        await api(`/phones/${editingId}`, { method: 'PUT', body: JSON.stringify(phoneForm) }, token);
      } else {
        await api('/phones', { method: 'POST', body: JSON.stringify(phoneForm) }, token);
      }
      setShowPhoneForm(false);
      setEditingId(null);
      setPhoneForm({ ...EMPTY_PHONE });
      setNotice(pt.saved);
      await loadPhones();
      if (token) setSummary(await api('/dashboard/summary', {}, token));
    } catch (err) {
      setError(phoneErrorText(err instanceof Error ? err.message : 'generic'));
    } finally {
      setBusy(false);
    }
  }

  function startEditPhone(ph: Phone) {
    setEditingId(ph.id);
    setPhoneForm({
      brand: ph.brand, model: ph.model,
      ram_gb: ph.ram_gb === null ? '' : String(ph.ram_gb),
      storage_gb: ph.storage_gb === null ? '' : String(ph.storage_gb),
      color: ph.color || '', phone_condition: ph.phone_condition,
      imei1: ph.imei1, imei2: ph.imei2 || '', serial_no: ph.serial_no || '',
      battery_health: ph.battery_health === null ? '' : String(ph.battery_health),
      purchase_price: ph.purchase_price === null ? '' : String(ph.purchase_price),
      sale_price: String(ph.sale_price), currency: ph.currency,
      warranty_months: String(ph.warranty_months), warranty_type: ph.warranty_type,
      status: ph.status, notes: ph.notes || '',
    });
    setError('');
    setShowPhoneForm(true);
  }

  async function deletePhone(ph: Phone) {
    if (!window.confirm(`${pt.deleteConfirm}\n${ph.brand} ${ph.model} · ${ph.imei1}`)) return;
    setError('');
    try {
      await api(`/phones/${ph.id}`, { method: 'DELETE' }, token);
      setNotice(pt.deleted);
      await loadPhones();
      if (token) setSummary(await api('/dashboard/summary', {}, token));
    } catch (err) {
      setError(phoneErrorText(err instanceof Error ? err.message : 'generic'));
    }
  }


  function logout() {
    sessionStorage.removeItem('mobile-token');
    setToken(null);
    setUser(null);
    setSummary(null);
    setPage('dashboard');
    setPhones([]);
  }

  const languages: Array<{ code: Lang; name: string; flag: string }> = [
    { code: 'ps', name: 'پښتو', flag: '/flag-af.png' },
    { code: 'fa', name: 'دري', flag: '/flag-af.png' },
    { code: 'en', name: 'English', flag: '/flag-us.png' },
  ];
  const currentLang = languages.find((l) => l.code === lang) || languages[0];
  const langSelect = (
    <div className="lang-wrap">
      <button type="button" className="lang-btn" onClick={() => setLangOpen(!langOpen)} aria-label={currentLang.name} title={currentLang.name}>
        <span aria-hidden="true">🌐</span>
        <img className="flag" src={currentLang.flag} alt="" />
      </button>
      {langOpen && (
        <>
          <div className="lang-backdrop" onClick={() => setLangOpen(false)} />
          <div className="lang-menu">
            {languages.map((l) => (
              <button
                key={l.code}
                type="button"
                className={l.code === lang ? 'selected' : ''}
                onClick={() => {
                  setLang(l.code);
                  setLangOpen(false);
                }}
              >
                <img className="flag" src={l.flag} alt="" />
                <span className="lang-name">{l.name}</span>
                {l.code === lang && <span className="lang-check">✓</span>}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );

  if (!user) {
    return (
      <div className="login-page">
        <div className="login-top">{langSelect}</div>
        <form className="login-card" onSubmit={submit}>
          <img className="login-logo" src="/hemat-logo-mark.png" alt="Hemat Software House" />
          <div className="logo-text">SOFTWARE HOUSE</div>
          <h1>{needsSetup ? t.setupTitle : t.title}</h1>
          <p className="subtitle">{t.subtitle}</p>
          {needsSetup && <p className="setup-text">{t.setupText}</p>}
          {needsSetup && (
            <label>
              {t.fullName}
              <input value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} required />
            </label>
          )}
          <label>
            {t.username}
            <input
              value={form.username}
              onChange={(e) => setForm({ ...form, username: e.target.value })}
              autoComplete="username"
              required
            />
          </label>
          <label>
            {t.password}
            <input
              type="password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              autoComplete={needsSetup ? 'new-password' : 'current-password'}
              required
            />
          </label>
          {needsSetup && (
            <label>
              {t.confirmPassword}
              <input
                type="password"
                value={form.confirm}
                onChange={(e) => setForm({ ...form, confirm: e.target.value })}
                autoComplete="new-password"
                required
              />
            </label>
          )}
          {error && <div className="error">{error}</div>}
          <button className="primary" disabled={busy || needsSetup === null}>
            {busy || needsSetup === null ? t.loading : needsSetup ? t.createAdmin : t.login}
          </button>
        </form>
      </div>
    );
  }

  const cards: Array<[string, string, string]> = summary
    ? [
        ['📱', t.phonesInStock, String(summary.phones_in_stock)],
        ['💰', t.stockValue, summary.stock_sale_value.toLocaleString()],
        ['🧾', t.salesToday, `${summary.sales_today_count} · ${summary.sales_today_amount_afn.toLocaleString()} AFN`],
        ['⏰', t.overdue, `${summary.overdue_installments_count} · ${summary.overdue_installments_amount.toLocaleString()}`],
        ['🔧', t.repairsPending, String(summary.repairs_pending)],
        ['👥', t.customers, String(summary.customers_count)],
        ['🏢', t.branches, String(summary.branches_count)],
      ]
    : [];

  const menu: Array<[string, string]> = [
    ['🏠', t.dashboard],
    ['📱', t.phones],
    ['🧾', t.sales],
    ['🗓️', t.installments],
    ['🔧', t.repairs],
    ['📊', t.reports],
    ['⚙️', t.settings],
  ];

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">
          <img className="brand-logo" src="/hemat-logo-mark.png" alt="Hemat Software House" />
          <div className="logo-text">SOFTWARE HOUSE</div>
        </div>
        <nav>
          {menu.map(([icon, item], i) => (
            <button
              key={item}
              className={(i === 0 && page === 'dashboard') || (i === 1 && page === 'phones') ? 'active' : ''}
              disabled={i > 1}
              title={i > 1 ? t.soon : ''}
              onClick={() => i <= 1 && setPage(i === 0 ? 'dashboard' : 'phones')}
            >
              <span className="nav-label">
                <span className="nav-icon" aria-hidden="true">{icon}</span>
                {item}
              </span>
              {i > 1 && <small>{t.soon}</small>}
            </button>
          ))}
        </nav>
      </aside>
      <main className="main">
        <header className="topbar">
          <div>
            <h1>{page === 'phones' ? t.phones : t.dashboard}</h1>
            <p>
              {t.welcome}، {user.full_name}
              {user.branch_name ? ` · ${user.branch_name}` : ''}
            </p>
          </div>
          <div className="top-actions">
            {langSelect}
            <button className="logout" onClick={logout} aria-label={t.logout} title={t.logout}>
              <svg className="logout-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M9 21H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3" />
                <path d="M16 17l5-5-5-5" />
                <path d="M21 12H9" />
              </svg>
            </button>
          </div>
        </header>

        {page === 'phones' ? (
          <section className="panel">
            <div className="toolbar">
              <input
                className="search-input"
                value={phoneSearch}
                onChange={(e) => setPhoneSearch(e.target.value)}
                placeholder={pt.search}
              />
              <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                <option value="">{pt.allStatuses}</option>
                {Object.entries(pt.stat).map(([v, label]) => (
                  <option key={v} value={v}>{label}</option>
                ))}
              </select>
              <select value={conditionFilter} onChange={(e) => setConditionFilter(e.target.value)}>
                <option value="">{pt.allConditions}</option>
                {Object.entries(pt.cond).map(([v, label]) => (
                  <option key={v} value={v}>{label}</option>
                ))}
              </select>
              {canManage && (
                <button
                  className="primary small-btn"
                  onClick={() => {
                    setEditingId(null);
                    setPhoneForm({ ...EMPTY_PHONE });
                    setError('');
                    setShowPhoneForm(true);
                  }}
                >
                  ＋ {pt.addPhone}
                </button>
              )}
            </div>
            {notice && <div className="notice">{notice}</div>}
            {error && <div className="error">{error}</div>}
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>#</th><th>{pt.phone}</th><th>IMEI</th><th>{pt.condition}</th><th>{pt.status}</th>
                    <th>{pt.purchasePrice}</th><th>{pt.salePrice}</th><th>{pt.warranty}</th><th>{pt.branch}</th>
                    {canManage && <th>{pt.actions}</th>}
                  </tr>
                </thead>
                <tbody>
                  {phones.map((ph, i) => (
                    <tr key={ph.id} className={ph.is_blacklisted ? 'blacklisted' : ''}>
                      <td>{phones.length - i}</td>
                      <td>
                        <strong>{ph.brand} {ph.model}</strong>
                        <div className="muted">
                          {[ph.ram_gb ? `${ph.ram_gb}GB RAM` : '', ph.storage_gb ? `${ph.storage_gb}GB` : '', ph.color || '',
                            ph.battery_health !== null ? `🔋 ${ph.battery_health}%` : ''].filter(Boolean).join(' · ')}
                        </div>
                      </td>
                      <td dir="ltr" className="imei-cell">{ph.imei1}{ph.imei2 ? <div className="muted">{ph.imei2}</div> : null}</td>
                      <td>{pt.cond[ph.phone_condition] || ph.phone_condition}</td>
                      <td><span className={`badge st-${ph.status}`}>{pt.stat[ph.status] || ph.status}</span></td>
                      <td>{ph.purchase_price === null ? '—' : `${ph.purchase_price.toLocaleString()} ${ph.currency}`}</td>
                      <td><strong>{ph.sale_price.toLocaleString()} {ph.currency}</strong></td>
                      <td>{ph.warranty_months} {pt.months} · {pt.wtype[ph.warranty_type] || ph.warranty_type}</td>
                      <td>{ph.branch_name || '—'}</td>
                      {canManage && (
                        <td className="actions-cell">
                          <button className="icon-btn edit" title={pt.editPhone} onClick={() => startEditPhone(ph)}>✏️</button>
                          <button className="icon-btn del" title={pt.deleted} onClick={() => deletePhone(ph)}>🗑️</button>
                        </td>
                      )}
                    </tr>
                  ))}
                  {phones.length === 0 && (
                    <tr><td colSpan={canManage ? 10 : 9} className="empty-cell">{phoneSearch || statusFilter || conditionFilter ? pt.noResult : pt.empty}</td></tr>
                  )}
                </tbody>
                {phones.length > 0 && (
                  <tfoot>
                    <tr>
                      <td colSpan={canManage ? 10 : 9}>
                        {pt.total}: {phones.length} · {pt.inStockCount}: {phones.filter((x) => x.status === 'in_stock').length}
                      </td>
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>
          </section>
        ) : summary ? (
          <section className="cards">
            {cards.map(([icon, label, value]) => (
              <div className="card" key={label}>
                <span>
                  <span className="card-icon" aria-hidden="true">{icon}</span> {label}
                </span>
                <strong>{value}</strong>
              </div>
            ))}
          </section>
        ) : (
          <p>{t.loading}</p>
        )}

        {showPhoneForm && (
          <div className="modal-backdrop" onClick={() => setShowPhoneForm(false)}>
            <form className="modal" onSubmit={submitPhone} onClick={(e) => e.stopPropagation()}>
              <h2>📱 {editingId ? pt.editPhone : pt.addPhone}</h2>
              <div className="form-grid">
                <label>{pt.brand} *<input value={phoneForm.brand} onChange={(e) => setPhoneForm({ ...phoneForm, brand: e.target.value })} placeholder="Samsung" required /></label>
                <label>{pt.model} *<input value={phoneForm.model} onChange={(e) => setPhoneForm({ ...phoneForm, model: e.target.value })} placeholder="Galaxy A55" required /></label>
                <label>{pt.imei1} *<input dir="ltr" value={phoneForm.imei1} onChange={(e) => setPhoneForm({ ...phoneForm, imei1: e.target.value })} required /></label>
                <label>{pt.imei2}<input dir="ltr" value={phoneForm.imei2} onChange={(e) => setPhoneForm({ ...phoneForm, imei2: e.target.value })} /></label>
                <label>{pt.ram}<input type="number" min="0" value={phoneForm.ram_gb} onChange={(e) => setPhoneForm({ ...phoneForm, ram_gb: e.target.value })} /></label>
                <label>{pt.storage}<input type="number" min="0" value={phoneForm.storage_gb} onChange={(e) => setPhoneForm({ ...phoneForm, storage_gb: e.target.value })} /></label>
                <label>{pt.color}<input value={phoneForm.color} onChange={(e) => setPhoneForm({ ...phoneForm, color: e.target.value })} /></label>
                <label>{pt.condition}
                  <select value={phoneForm.phone_condition} onChange={(e) => setPhoneForm({ ...phoneForm, phone_condition: e.target.value })}>
                    {Object.entries(pt.cond).map(([v, label]) => <option key={v} value={v}>{label}</option>)}
                  </select>
                </label>
                <label>{pt.serial}<input dir="ltr" value={phoneForm.serial_no} onChange={(e) => setPhoneForm({ ...phoneForm, serial_no: e.target.value })} /></label>
                <label>{pt.battery}<input type="number" min="0" max="100" value={phoneForm.battery_health} onChange={(e) => setPhoneForm({ ...phoneForm, battery_health: e.target.value })} /></label>
                <label>{pt.purchasePrice}<input type="number" min="0" step="0.01" value={phoneForm.purchase_price} onChange={(e) => setPhoneForm({ ...phoneForm, purchase_price: e.target.value })} /></label>
                <label>{pt.salePrice}<input type="number" min="0" step="0.01" value={phoneForm.sale_price} onChange={(e) => setPhoneForm({ ...phoneForm, sale_price: e.target.value })} /></label>
                <label>{pt.currency}
                  <select value={phoneForm.currency} onChange={(e) => setPhoneForm({ ...phoneForm, currency: e.target.value })}>
                    <option value="AFN">AFN</option><option value="USD">USD</option><option value="PKR">PKR</option>
                  </select>
                </label>
                <label>{pt.warrantyMonths}<input type="number" min="0" value={phoneForm.warranty_months} onChange={(e) => setPhoneForm({ ...phoneForm, warranty_months: e.target.value })} /></label>
                <label>{pt.warrantyType}
                  <select value={phoneForm.warranty_type} onChange={(e) => setPhoneForm({ ...phoneForm, warranty_type: e.target.value })}>
                    {Object.entries(pt.wtype).map(([v, label]) => <option key={v} value={v}>{label}</option>)}
                  </select>
                </label>
                <label>{pt.status}
                  <select value={phoneForm.status} onChange={(e) => setPhoneForm({ ...phoneForm, status: e.target.value })}>
                    {Object.entries(pt.stat).map(([v, label]) => <option key={v} value={v}>{label}</option>)}
                  </select>
                </label>
                <label className="full">{pt.notes}<input value={phoneForm.notes} onChange={(e) => setPhoneForm({ ...phoneForm, notes: e.target.value })} /></label>
              </div>
              {error && <div className="error">{error}</div>}
              <div className="modal-actions">
                <button type="button" className="ghost-btn" onClick={() => setShowPhoneForm(false)}>{pt.cancel}</button>
                <button className="primary small-btn" disabled={busy}>{busy ? t.loading : pt.save}</button>
              </div>
            </form>
          </div>
        )}
        <footer>© Hemat Software House</footer>
      </main>
    </div>
  );
}
