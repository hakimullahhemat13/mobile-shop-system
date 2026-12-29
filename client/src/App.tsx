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
  barcode: string | null;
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
  created_at: string;
};
type Accessory = {
  id: string;
  branch_id: string;
  branch_name: string | null;
  name: string;
  category: string | null;
  barcode: string | null;
  purchase_price: number | null;
  sale_price: number;
  currency: string;
  quantity: number;
  reorder_level: number;
  created_at: string;
};
type Summary = {
  phones_in_stock: number;
  accessories_count: number;
  accessories_qty: number;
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
    accessories: 'لوازم',
    sales: 'خرڅلاو',
    installments: 'قسطونه',
    repairs: 'ترمیم',
    reports: 'راپورونه',
    settings: 'تنظیمات',
    soon: 'بل پړاو کې راځي',
    welcome: 'ښه راغلې',
    phonesInStock: 'په سټاک کې موبایلونه',
    accessoriesInStock: 'په سټاک کې لوازم',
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
    accessories: 'لوازم جانبی',
    sales: 'فروش',
    installments: 'اقساط',
    repairs: 'ترمیم',
    reports: 'گزارش‌ها',
    settings: 'تنظیمات',
    soon: 'در مرحله بعد می‌آید',
    welcome: 'خوش آمدید',
    phonesInStock: 'موبایل‌های موجود در انبار',
    accessoriesInStock: 'لوازم موجود در انبار',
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
    accessories: 'Accessories',
    sales: 'Sales',
    installments: 'Installments',
    repairs: 'Repairs',
    reports: 'Reports',
    settings: 'Settings',
    soon: 'Coming in the next phase',
    welcome: 'Welcome',
    phonesInStock: 'Phones in stock',
    accessoriesInStock: 'Accessories in stock',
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
    addPhone: 'نوی موبایل اضافه کړه', editPhone: 'موبایل سم کړه', search: 'لټون: برانډ، ماډل، IMEI، بارکوډ...',
    allStatuses: 'ټول حالتونه', allConditions: 'ټول ډولونه', brand: 'برانډ', model: 'ماډل', ram: 'RAM (GB)',
    storage: 'حافظه (GB)', color: 'رنګ', condition: 'ډول', imei1: 'IMEI 1', imei2: 'IMEI 2', barcode: 'بارکوډ',
    serial: 'سېریال نمبر', battery: 'د بېټرۍ روغتیا ٪', purchasePrice: 'د پېرود بیه', salePrice: 'د خرڅلاو بیه',
    currency: 'اسعار', warrantyMonths: 'وارنټي (میاشتې)', warrantyType: 'د وارنټي ډول', status: 'حالت',
    notes: 'یادښت', save: 'خوندي کړه', cancel: 'بند کړه', actions: 'کارونه', branch: 'څانګه', registeredDate: 'د ثبت نېټه',
    phone: 'موبایل', price: 'بیه', warranty: 'وارنټي', empty: 'لا هېڅ موبایل نشته. لومړی موبایل اضافه کړه.',
    noResult: 'په دې لټون کې هېڅ موبایل ونه موندل شو.', total: 'ټول', inStockCount: 'په سټاک کې',
    deleteConfirm: 'دا موبایل له لیست څخه پاک شي؟', months: 'میاشتې',
    cond: { new: 'نوی', used: 'مستعمل', refurbished: 'جوړ شوی' } as Record<string, string>,
    stat: { in_stock: 'په سټاک کې', reserved: 'ساتل شوی', sold: 'پلورل شوی', in_repair: 'په ترمیم کې', in_transit: 'په لاره کې', returned: 'بېرته راغلی', damaged: 'خراب', lost: 'ورک' } as Record<string, string>,
    wtype: { shop: 'د دوکان', company: 'د کمپنۍ', none: 'نشته' } as Record<string, string>,
    imeiExists: 'دا IMEI مخکې ثبت شوی دی. یو IMEI دوه ځله نه ثبتېږي.',
    imeiBlacklisted: 'خبرداری: دا IMEI په تور لیست کې دی!',
    invalidImei: 'IMEI سم نه دی. لږ تر لږه ۸ توري/شمېرې ولیکه.',
    barcodeExists: 'دا بارکوډ مخکې ثبت شوی دی. یو بارکوډ دوه ځله نه ثبتېږي.',
    invalidBarcode: 'بارکوډ سم نه دی. لږ تر لږه ۴ توري/شمېرې ولیکه.',
    saleBelowCost: 'د خرڅلاو بیه له پېرود بیې څخه کمه نه شي کېدای.',
    phoneSold: 'پلورل شوی موبایل نه پاکېږي.', required: 'برانډ، ماډل او IMEI 1 اړین دي.',
    saved: 'خوندي شو.', deleted: 'پاک شو.',
  },
  fa: {
    addPhone: 'افزودن موبایل جدید', editPhone: 'ویرایش موبایل', search: 'جستجو: برند، مدل، IMEI، بارکد...',
    allStatuses: 'همه حالت‌ها', allConditions: 'همه نوع‌ها', brand: 'برند', model: 'مدل', ram: 'RAM (GB)',
    storage: 'حافظه (GB)', color: 'رنگ', condition: 'نوع', imei1: 'IMEI 1', imei2: 'IMEI 2', barcode: 'بارکد',
    serial: 'شماره سریال', battery: 'سلامت باتری ٪', purchasePrice: 'قیمت خرید', salePrice: 'قیمت فروش',
    currency: 'ارز', warrantyMonths: 'گارانتی (ماه)', warrantyType: 'نوع گارانتی', status: 'حالت',
    notes: 'یادداشت', save: 'ذخیره', cancel: 'بستن', actions: 'کارها', branch: 'شعبه', registeredDate: 'تاریخ ثبت',
    phone: 'موبایل', price: 'قیمت', warranty: 'گارانتی', empty: 'هنوز هیچ موبایلی نیست. اولین موبایل را اضافه کنید.',
    noResult: 'در این جستجو موبایلی یافت نشد.', total: 'مجموع', inStockCount: 'موجود در انبار',
    deleteConfirm: 'این موبایل از لیست حذف شود؟', months: 'ماه',
    cond: { new: 'جدید', used: 'مستعمل', refurbished: 'بازسازی‌شده' } as Record<string, string>,
    stat: { in_stock: 'موجود', reserved: 'رزرو شده', sold: 'فروخته شده', in_repair: 'در ترمیم', in_transit: 'در راه', returned: 'برگشته', damaged: 'خراب', lost: 'گم‌شده' } as Record<string, string>,
    wtype: { shop: 'دکان', company: 'شرکت', none: 'ندارد' } as Record<string, string>,
    imeiExists: 'این IMEI قبلاً ثبت شده است. یک IMEI دو بار ثبت نمی‌شود.',
    imeiBlacklisted: 'هشدار: این IMEI در لیست سیاه است!',
    invalidImei: 'IMEI درست نیست. حداقل ۸ حرف/عدد بنویسید.',
    barcodeExists: 'این بارکد قبلاً ثبت شده است. یک بارکد دو بار ثبت نمی‌شود.',
    invalidBarcode: 'بارکد درست نیست. حداقل ۴ حرف/عدد بنویسید.',
    saleBelowCost: 'قیمت فروش از قیمت خرید کمتر شده نمی‌تواند.',
    phoneSold: 'موبایل فروخته‌شده حذف نمی‌شود.', required: 'برند، مدل و IMEI 1 ضروری است.',
    saved: 'ذخیره شد.', deleted: 'حذف شد.',
  },
  en: {
    addPhone: 'Add new phone', editPhone: 'Edit phone', search: 'Search: brand, model, IMEI, barcode...',
    allStatuses: 'All statuses', allConditions: 'All conditions', brand: 'Brand', model: 'Model', ram: 'RAM (GB)',
    storage: 'Storage (GB)', color: 'Colour', condition: 'Condition', imei1: 'IMEI 1', imei2: 'IMEI 2', barcode: 'Barcode',
    serial: 'Serial number', battery: 'Battery health %', purchasePrice: 'Purchase price', salePrice: 'Sale price',
    currency: 'Currency', warrantyMonths: 'Warranty (months)', warrantyType: 'Warranty type', status: 'Status',
    notes: 'Notes', save: 'Save', cancel: 'Cancel', actions: 'Actions', branch: 'Branch', registeredDate: 'Registered date',
    phone: 'Phone', price: 'Price', warranty: 'Warranty', empty: 'No phones yet. Add the first phone.',
    noResult: 'No phone found in this search.', total: 'Total', inStockCount: 'In stock',
    deleteConfirm: 'Delete this phone from the list?', months: 'months',
    cond: { new: 'New', used: 'Used', refurbished: 'Refurbished' } as Record<string, string>,
    stat: { in_stock: 'In stock', reserved: 'Reserved', sold: 'Sold', in_repair: 'In repair', in_transit: 'In transit', returned: 'Returned', damaged: 'Damaged', lost: 'Lost' } as Record<string, string>,
    wtype: { shop: 'Shop', company: 'Company', none: 'None' } as Record<string, string>,
    imeiExists: 'This IMEI is already registered. One IMEI cannot be registered twice.',
    imeiBlacklisted: 'Warning: this IMEI is blacklisted!',
    invalidImei: 'IMEI is not valid. Write at least 8 letters/digits.',
    barcodeExists: 'This barcode is already registered. One barcode cannot be registered twice.',
    invalidBarcode: 'Barcode is not valid. Write at least 4 letters/digits.',
    saleBelowCost: 'Sale price cannot be lower than purchase price.',
    phoneSold: 'A sold phone cannot be deleted.', required: 'Brand, model and IMEI 1 are required.',
    saved: 'Saved.', deleted: 'Deleted.',
  },
} as const;

type Customer = { id: string; full_name: string; phone: string | null };
type Sale = {
  id: string; invoice_no: string; sale_date: string; payment_type: string; currency: string;
  subtotal: number; discount_amount: number; total_amount: number; paid_amount: number; due_amount: number;
  status: string; customer_name: string | null; customer_phone: string | null;
  phones_list: string | null; items_count: number; warranty_until: string | null;
  installment_id: string | null; installment_months: number | null; monthly_amount: number | null;
  salesperson_name: string | null; branch_name: string | null; notes: string | null;
};
type SaleItem = {
  id: string; phone_id: string | null; accessory_id: string | null;
  brand: string | null; model: string | null; imei1: string | null; imei2: string | null;
  phone_barcode: string | null;
  accessory_name: string | null; accessory_category: string | null; accessory_barcode: string | null;
  color: string | null; ram_gb: number | null; storage_gb: number | null;
  quantity: number;
  unit_price: number; discount_percent: number; line_total: number;
  warranty_months: number; warranty_type: string | null;
};
type ScheduleRow = {
  id: string; installment_no: number; due_date: string; amount: number;
  paid_amount: number; remaining_amount: number; status: string;
};
type SaleDetail = {
  sale: Sale; items: SaleItem[]; can_void: boolean;
  installment: {
    id: string; months: number; monthly_amount: number; down_payment: number;
    guarantor_name: string | null; guarantor_phone: string | null; status: string;
    schedule: ScheduleRow[];
  } | null;
};
type Installment = {
  id: string; sale_id: string; invoice_no: string; customer_name: string; customer_phone: string | null;
  phones_list: string | null; currency: string; months: number; monthly_amount: number;
  down_payment: number; remaining_amount: number; status: string;
  next_due_date: string | null; next_due_amount: number | null; overdue_count: number;
  guarantor_name: string | null; guarantor_phone: string | null;
};

const ST = {
  ps: {
    newSale: 'نوی خرڅلاو', searchSales: 'لټون: بیل، مشتری، موبایل، IMEI...',
    searchStock: 'موبایل یا لوازم ولټوه یا بارکوډ سکین کړه: نوم، برانډ، IMEI، بارکوډ...',
    invoice: 'بیل', date: 'نېټه', customer: 'مشتری', phone: 'موبایل', total: 'ټول',
    paid: 'ورکړل شوي', due: 'پاتې پور', paymentType: 'د ورکړې ډول', status: 'حالت', actions: 'کارونه',
    cash: 'نغد', credit: 'پور', installment: 'قسط', walkIn: 'بې نومه مشتری',
    emptySales: 'لا هېڅ خرڅلاو نشته. لومړی خرڅلاو وکړه.',
    noResult: 'په دې لټون کې هېڅ ونه موندل شو.',
    allTypes: 'ټول ډولونه', addToBill: 'بیل ته یې واچوه', inBill: 'په بیل کې دی',
    billLines: 'د بیل توکي', price: 'بیه', discount: 'Dis%', lineTotal: 'ټول',
    remove: 'لرې کړه', chooseCustomer: 'مشتری وټاکه', newCustomer: 'نوی مشتری',
    customerName: 'د مشتری نوم', customerPhone: 'د مشتری شمېره',
    paidNow: 'اوس ورکړل شوي', downPayment: 'لومړنۍ ورکړه (پیشکي)', months: 'میاشتې',
    monthly: 'میاشتنی قسط', guarantorName: 'د ضامن نوم', guarantorPhone: 'د ضامن شمېره',
    saveSale: 'خرڅلاو خوندي کړه', cancel: 'بند کړه', subtotal: 'ټول بیه', discountTotal: 'تخفیف',
    grandTotal: 'وروستی ټول', remaining: 'پاتې',
    needPhone: 'لومړی یو موبایل یا لوازم بیل ته واچوه.',
    needCustomer: 'د پور او قسط لپاره مشتری اړین دی.',
    saleSaved: 'خرڅلاو خوندي شو.', printBill: 'بیل چاپ کړه', billTitle: 'د خرڅلاو بیل',
    warranty: 'وارنټي', warrantyUntil: 'وارنټي تر', salesperson: 'پلورونکی', branch: 'څانګه',
    signatureCustomer: 'د مشتری لاسلیک', signatureShop: 'د دوکان لاسلیک / ټاپه',
    schedule: 'د قسطونو جدول', firstDue: 'لومړی قسط', installmentNo: 'قسط', dueDate: 'د ورکړې نېټه', amount: 'مقدار',
    pay: 'ورکړه واخله', payAmount: 'د ورکړې مقدار', voidSale: 'خرڅلاو باطل کړه',
    voidConfirm: 'دا خرڅلاو باطل شي؟ توکي به بېرته سټاک ته ولاړ شي.',
    voided: 'باطل شوی', completed: 'بشپړ', active: 'روان', overdue: 'ځنډېدلی',
    viewBill: 'بیل وګوره', nextDue: 'راتلونکی قسط', guarantor: 'ضامن',
    emptyInstallments: 'لا هېڅ قسط نشته.', searchInstallments: 'لټون: مشتری، شمېره، بیل...',
    paymentSaved: 'ورکړه خوندي شوه.', monthsWord: 'میاشتې',
    errBelowCost: 'بیه له پېرود بیې څخه کمه نه شي کېدای. په بیل کې یو موبایل له خپلې اخیستې بیې کم پلورل کيږي.',
    errNotInStock: 'دا موبایل په سټاک کې نشته، کېدای شي پلورل شوی وي.',
    errInvalidPaid: 'ورکړل شوی مقدار سم نه دی.',
    errDownTooBig: 'لومړنۍ ورکړه له ټولې بیې څخه کمه وي، ګنې نغد خرڅلاو دی.',
    errAboveDue: 'مقدار له پاتې پور څخه زیات دی.',
    errMonths: 'میاشتې سمې ولیکه (۱ څخه تر ۶۰).',
    errGuarantorPhone: 'د ضامن شمېره سمه ولیکه، کټ مټ ۱۰ شمېرې.',
    errPhone: 'د موبایل شمېره سمه ولیکه، کټ مټ ۱۰ شمېرې.',
    item: 'توکی', qty: 'شمېر', phonesSection: '📱 موبایلونه', accessoriesSection: '🎧 لوازم',
    errOutOfStock: 'په سټاک کې دومره لوازم نشته. شمېر یې کم کړه.',
    schedStatus: { pending: 'پاتې', partially_paid: 'نیم ورکړل شوی', paid: 'ورکړل شوی', overdue: 'ځنډېدلی', waived: 'بښل شوی' } as Record<string, string>,
    instStatus: { active: 'روان', completed: 'بشپړ', overdue: 'ځنډېدلی', defaulted: 'نه ورکړل شوی', cancelled: 'باطل' } as Record<string, string>,
  },
  fa: {
    newSale: 'فروش جدید', searchSales: 'جستجو: بل، مشتری، موبایل، IMEI...',
    searchStock: 'موبایل یا لوازم را جستجو یا بارکد را اسکن کنید: نام، برند، IMEI، بارکد...',
    invoice: 'بل', date: 'تاریخ', customer: 'مشتری', phone: 'موبایل', total: 'مجموع',
    paid: 'پرداخت‌شده', due: 'باقی‌مانده', paymentType: 'نوع پرداخت', status: 'حالت', actions: 'کارها',
    cash: 'نقد', credit: 'قرض', installment: 'قسط', walkIn: 'مشتری بدون نام',
    emptySales: 'هنوز فروشی نیست. اولین فروش را انجام دهید.',
    noResult: 'در این جستجو چیزی یافت نشد.',
    allTypes: 'همه نوع‌ها', addToBill: 'به بل اضافه کن', inBill: 'در بل است',
    billLines: 'اقلام بل', price: 'قیمت', discount: 'Dis%', lineTotal: 'مجموع',
    remove: 'حذف', chooseCustomer: 'مشتری را انتخاب کنید', newCustomer: 'مشتری جدید',
    customerName: 'نام مشتری', customerPhone: 'شماره مشتری',
    paidNow: 'پرداخت فعلی', downPayment: 'پیش‌پرداخت', months: 'ماه‌ها',
    monthly: 'قسط ماهانه', guarantorName: 'نام ضامن', guarantorPhone: 'شماره ضامن',
    saveSale: 'ذخیره فروش', cancel: 'بستن', subtotal: 'قیمت مجموع', discountTotal: 'تخفیف',
    grandTotal: 'مجموع نهایی', remaining: 'باقی',
    needPhone: 'اول یک موبایل یا لوازم به بل اضافه کنید.',
    needCustomer: 'برای قرض و قسط مشتری ضروری است.',
    saleSaved: 'فروش ذخیره شد.', printBill: 'چاپ بل', billTitle: 'بل فروش',
    warranty: 'گارانتی', warrantyUntil: 'گارانتی تا', salesperson: 'فروشنده', branch: 'شعبه',
    signatureCustomer: 'امضای مشتری', signatureShop: 'امضا / مهر دکان',
    schedule: 'جدول اقساط', firstDue: 'قسط اول', installmentNo: 'قسط', dueDate: 'تاریخ پرداخت', amount: 'مقدار',
    pay: 'دریافت پرداخت', payAmount: 'مقدار پرداخت', voidSale: 'باطل کردن فروش',
    voidConfirm: 'این فروش باطل شود؟ اقلام به انبار برمی‌گردند.',
    voided: 'باطل‌شده', completed: 'کامل', active: 'جاری', overdue: 'عقب‌افتاده',
    viewBill: 'دیدن بل', nextDue: 'قسط بعدی', guarantor: 'ضامن',
    emptyInstallments: 'هنوز قسطی نیست.', searchInstallments: 'جستجو: مشتری، شماره، بل...',
    paymentSaved: 'پرداخت ذخیره شد.', monthsWord: 'ماه',
    errBelowCost: 'قیمت از قیمت خرید کمتر شده نمی‌تواند.',
    errNotInStock: 'این موبایل در انبار نیست، شاید فروخته شده باشد.',
    errInvalidPaid: 'مقدار پرداخت درست نیست.',
    errDownTooBig: 'پیش‌پرداخت باید از مجموع کمتر باشد، وگرنه فروش نقد است.',
    errAboveDue: 'مقدار از باقی‌مانده بیشتر است.',
    errMonths: 'ماه‌ها را درست بنویسید (۱ تا ۶۰).',
    errGuarantorPhone: 'شماره ضامن را درست بنویسید، دقیقاً ۱۰ رقم.',
    errPhone: 'شماره موبایل را درست بنویسید، دقیقاً ۱۰ رقم.',
    item: 'قلم', qty: 'تعداد', phonesSection: '📱 موبایل‌ها', accessoriesSection: '🎧 لوازم جانبی',
    errOutOfStock: 'به این تعداد در انبار نیست. تعداد را کم کنید.',
    schedStatus: { pending: 'باقی', partially_paid: 'نیم‌پرداخت', paid: 'پرداخت‌شده', overdue: 'عقب‌افتاده', waived: 'بخشیده' } as Record<string, string>,
    instStatus: { active: 'جاری', completed: 'کامل', overdue: 'عقب‌افتاده', defaulted: 'پرداخت‌نشده', cancelled: 'باطل' } as Record<string, string>,
  },
  en: {
    newSale: 'New sale', searchSales: 'Search: bill, customer, phone, IMEI...',
    searchStock: 'Search or scan barcode: name, brand, IMEI, barcode...',
    invoice: 'Bill', date: 'Date', customer: 'Customer', phone: 'Phone', total: 'Total',
    paid: 'Paid', due: 'Due', paymentType: 'Payment type', status: 'Status', actions: 'Actions',
    cash: 'Cash', credit: 'Credit', installment: 'Installment', walkIn: 'Walk-in customer',
    emptySales: 'No sales yet. Make the first sale.',
    noResult: 'Nothing found in this search.',
    allTypes: 'All types', addToBill: 'Add to bill', inBill: 'In bill',
    billLines: 'Items on the bill', price: 'Price', discount: 'Dis%', lineTotal: 'Total',
    remove: 'Remove', chooseCustomer: 'Choose customer', newCustomer: 'New customer',
    customerName: 'Customer name', customerPhone: 'Customer phone',
    paidNow: 'Paid now', downPayment: 'Down payment', months: 'Months',
    monthly: 'Monthly installment', guarantorName: 'Guarantor name', guarantorPhone: 'Guarantor phone',
    saveSale: 'Save sale', cancel: 'Cancel', subtotal: 'Subtotal', discountTotal: 'Discount',
    grandTotal: 'Grand total', remaining: 'Remaining',
    needPhone: 'Add a phone or accessory to the bill first.',
    needCustomer: 'A customer is required for credit and installment.',
    saleSaved: 'Sale saved.', printBill: 'Print bill', billTitle: 'Sales bill',
    warranty: 'Warranty', warrantyUntil: 'Warranty until', salesperson: 'Salesperson', branch: 'Branch',
    signatureCustomer: 'Customer signature', signatureShop: 'Shop signature / stamp',
    schedule: 'Installment schedule', firstDue: 'First installment', installmentNo: 'Installment', dueDate: 'Due date', amount: 'Amount',
    pay: 'Take payment', payAmount: 'Payment amount', voidSale: 'Void sale',
    voidConfirm: 'Void this sale? The items go back to stock.',
    voided: 'Voided', completed: 'Completed', active: 'Active', overdue: 'Overdue',
    viewBill: 'View bill', nextDue: 'Next installment', guarantor: 'Guarantor',
    emptyInstallments: 'No installments yet.', searchInstallments: 'Search: customer, phone, bill...',
    paymentSaved: 'Payment saved.', monthsWord: 'months',
    errBelowCost: 'Price cannot be below purchase price.',
    errNotInStock: 'This phone is not in stock; it may already be sold.',
    errInvalidPaid: 'Paid amount is not correct.',
    errDownTooBig: 'Down payment must be less than the total, otherwise it is a cash sale.',
    errAboveDue: 'Amount is more than the remaining due.',
    errMonths: 'Write the months correctly (1 to 60).',
    errGuarantorPhone: 'Write the guarantor phone correctly, exactly 10 digits.',
    errPhone: 'Write the mobile number correctly, exactly 10 digits.',
    item: 'Item', qty: 'Qty', phonesSection: '📱 Phones', accessoriesSection: '🎧 Accessories',
    errOutOfStock: 'Not enough in stock. Reduce the quantity.',
    schedStatus: { pending: 'Pending', partially_paid: 'Partly paid', paid: 'Paid', overdue: 'Overdue', waived: 'Waived' } as Record<string, string>,
    instStatus: { active: 'Active', completed: 'Completed', overdue: 'Overdue', defaulted: 'Defaulted', cancelled: 'Cancelled' } as Record<string, string>,
  },
} as const;

const EMPTY_PHONE = {
  brand: '', model: '', ram_gb: '', storage_gb: '', color: '', phone_condition: 'new',
  imei1: '', imei2: '', barcode: '', serial_no: '', battery_health: '', purchase_price: '', sale_price: '',
  currency: 'AFN', warranty_months: '12', warranty_type: 'shop', status: 'in_stock', notes: '',
};

const AT = {
  ps: {
    add: 'نوي لوازم اضافه کړه', edit: 'لوازم سم کړه',
    search: 'لټون: نوم، ډول، بارکوډ... سکین هم کيږي',
    name: 'نوم', category: 'ډول', barcode: 'بارکوډ', quantity: 'شمېر (Qty)',
    reorder: 'د ختمېدو خبرداری (لږ شمېر)', purchasePrice: 'د پېرود بیه', salePrice: 'د خرڅلاو بیه',
    currency: 'اسعار', branch: 'څانګه', registeredDate: 'د ثبت نېټه', actions: 'کارونه', item: 'توکی',
    save: 'خوندي کړه', cancel: 'بند کړه', total: 'ټول توکي', totalQty: 'ټول شمېر',
    stockValue: 'د سټاک ارزښت', lowStock: 'ختميږي',
    empty: 'لا هېڅ لوازم نشته. لومړی توکی اضافه کړه.',
    noResult: 'په دې لټون کې هېڅ توکی ونه موندل شو.',
    deleteConfirm: 'دا توکی له لیست څخه پاک شي؟',
    required: 'نوم اړین دی.',
    barcodeExists: 'دا بارکوډ مخکې ثبت شوی دی. یو بارکوډ دوه ځله نه ثبتېږي.',
    invalidBarcode: 'بارکوډ سم نه دی. لږ تر لږه ۴ توري/شمېرې ولیکه.',
    saleBelowCost: 'د خرڅلاو بیه له پېرود بیې څخه کمه نه شي کېدای.',
    saved: 'خوندي شو.', deleted: 'پاک شو.',
    namePlaceholder: 'Samsung چارجر', categoryPlaceholder: 'چارجر، کېبل، پوښ...',
    cats: ['چارجر', 'کېبل', 'پوښ', 'هېډفون', 'سکرین', 'میموري کارډ', 'بیټرۍ', 'نور'],
  },
  fa: {
    add: 'افزودن لوازم جدید', edit: 'ویرایش لوازم',
    search: 'جستجو: نام، نوع، بارکد... اسکن هم می‌شود',
    name: 'نام', category: 'نوع', barcode: 'بارکد', quantity: 'تعداد (Qty)',
    reorder: 'هشدار تمام شدن (حداقل تعداد)', purchasePrice: 'قیمت خرید', salePrice: 'قیمت فروش',
    currency: 'ارز', branch: 'شعبه', registeredDate: 'تاریخ ثبت', actions: 'کارها', item: 'قلم',
    save: 'ذخیره', cancel: 'بستن', total: 'مجموع اقلام', totalQty: 'مجموع تعداد',
    stockValue: 'ارزش انبار', lowStock: 'در حال تمام شدن',
    empty: 'هنوز هیچ لوازمی نیست. اولین قلم را اضافه کنید.',
    noResult: 'در این جستجو قلمی یافت نشد.',
    deleteConfirm: 'این قلم از لیست حذف شود؟',
    required: 'نام ضروری است.',
    barcodeExists: 'این بارکد قبلاً ثبت شده است. یک بارکد دو بار ثبت نمی‌شود.',
    invalidBarcode: 'بارکد درست نیست. حداقل ۴ حرف/عدد بنویسید.',
    saleBelowCost: 'قیمت فروش از قیمت خرید کمتر شده نمی‌تواند.',
    saved: 'ذخیره شد.', deleted: 'حذف شد.',
    namePlaceholder: 'چارجر Samsung', categoryPlaceholder: 'چارجر، کیبل، قاب...',
    cats: ['چارجر', 'کیبل', 'قاب', 'هدفون', 'صفحه محافظ', 'کارت حافظه', 'باتری', 'دیگر'],
  },
  en: {
    add: 'Add new accessory', edit: 'Edit accessory',
    search: 'Search: name, category, barcode... scanning works too',
    name: 'Name', category: 'Category', barcode: 'Barcode', quantity: 'Quantity (Qty)',
    reorder: 'Low-stock warning (min qty)', purchasePrice: 'Purchase price', salePrice: 'Sale price',
    currency: 'Currency', branch: 'Branch', registeredDate: 'Registered date', actions: 'Actions', item: 'Item',
    save: 'Save', cancel: 'Cancel', total: 'Total items', totalQty: 'Total qty',
    stockValue: 'Stock value', lowStock: 'Running low',
    empty: 'No accessories yet. Add the first item.',
    noResult: 'No item found in this search.',
    deleteConfirm: 'Delete this item from the list?',
    required: 'Name is required.',
    barcodeExists: 'This barcode is already registered. One barcode cannot be registered twice.',
    invalidBarcode: 'Barcode is not valid. Write at least 4 letters/digits.',
    saleBelowCost: 'Sale price cannot be lower than purchase price.',
    saved: 'Saved.', deleted: 'Deleted.',
    namePlaceholder: 'Samsung charger', categoryPlaceholder: 'Charger, cable, cover...',
    cats: ['Charger', 'Cable', 'Cover', 'Headphones', 'Screen protector', 'Memory card', 'Battery', 'Other'],
  },
} as const;

const EMPTY_ACCESSORY = {
  name: '', category: '', barcode: '', quantity: '0', reorder_level: '5',
  purchase_price: '', sale_price: '', currency: 'AFN',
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
  const [page, setPage] = useState<'dashboard' | 'phones' | 'accessories' | 'sales' | 'installments'>('dashboard');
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
  const st = ST[lang];
  const at = AT[lang];
  const [sales, setSales] = useState<Sale[]>([]);
  const [canVoid, setCanVoid] = useState(false);
  const [saleSearch, setSaleSearch] = useState('');
  const [saleTypeFilter, setSaleTypeFilter] = useState('');
  const [installments, setInstallments] = useState<Installment[]>([]);
  const [instSearch, setInstSearch] = useState('');
  const [showSaleForm, setShowSaleForm] = useState(false);
  const [stockSearch, setStockSearch] = useState('');
  const [stockPhones, setStockPhones] = useState<Phone[]>([]);
  const [stockAccessories, setStockAccessories] = useState<Accessory[]>([]);
  const [accessories, setAccessories] = useState<Accessory[]>([]);
  const [accSearch, setAccSearch] = useState('');
  const [accForm, setAccForm] = useState({ ...EMPTY_ACCESSORY });
  const [editingAccId, setEditingAccId] = useState<string | null>(null);
  const [showAccForm, setShowAccForm] = useState(false);
  type CartLine =
    | { kind: 'phone'; phone: Phone; quantity: number; unit_price: string; discount_percent: string }
    | { kind: 'accessory'; accessory: Accessory; quantity: number; unit_price: string; discount_percent: string };
  const [cart, setCart] = useState<CartLine[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [customerId, setCustomerId] = useState('');
  const [newCustomer, setNewCustomer] = useState({ full_name: '', phone: '' });
  const [paymentType, setPaymentType] = useState<'cash' | 'credit' | 'installment'>('cash');
  const [paidAmount, setPaidAmount] = useState('');
  const [saleMonths, setSaleMonths] = useState('6');
  const [guarantor, setGuarantor] = useState({ name: '', phone: '' });
  const [billDetail, setBillDetail] = useState<SaleDetail | null>(null);
  const [payTarget, setPayTarget] = useState<{ kind: 'sale' | 'installment'; id: string; due: number; currency: string; label: string } | null>(null);
  const [payAmount, setPayAmount] = useState('');

  async function loadSales() {
    if (!token) return;
    const q = new URLSearchParams();
    if (saleSearch.trim()) q.set('search', saleSearch.trim());
    if (saleTypeFilter) q.set('payment_type', saleTypeFilter);
    const data = await api(`/sales?${q.toString()}`, {}, token);
    setSales(data.sales || []);
    setCanVoid(Boolean(data.can_void));
  }

  async function loadInstallments() {
    if (!token) return;
    const q = new URLSearchParams();
    if (instSearch.trim()) q.set('search', instSearch.trim());
    const data = await api(`/installments?${q.toString()}`, {}, token);
    setInstallments(data.installments || []);
  }

  useEffect(() => {
    if (user && page === 'sales') {
      const id = setTimeout(() => loadSales().catch(() => setError(t.serverError)), 250);
      return () => clearTimeout(id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, page, saleSearch, saleTypeFilter]);

  useEffect(() => {
    if (user && page === 'installments') {
      const id = setTimeout(() => loadInstallments().catch(() => setError(t.serverError)), 250);
      return () => clearTimeout(id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, page, instSearch]);

  useEffect(() => {
    if (!showSaleForm || !token) return;
    const id = setTimeout(() => {
      const q = new URLSearchParams({ status: 'in_stock' });
      if (stockSearch.trim()) q.set('search', stockSearch.trim());
      api(`/phones?${q.toString()}`, {}, token)
        .then((d) => setStockPhones((d.phones || []).filter((p: Phone) => !p.is_blacklisted)))
        .catch(() => setError(t.serverError));
      const aq = new URLSearchParams();
      if (stockSearch.trim()) aq.set('search', stockSearch.trim());
      api(`/accessories?${aq.toString()}`, {}, token)
        .then((d) => setStockAccessories(d.accessories || []))
        .catch(() => undefined);
      api('/customers', {}, token)
        .then((d) => setCustomers(d.customers || []))
        .catch(() => undefined);
    }, 250);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showSaleForm, stockSearch]);

  const cartSubtotal = cart.reduce((sum, l) => sum + l.quantity * (Number(l.unit_price) || 0), 0);
  const cartTotal = cart.reduce(
    (sum, l) => sum + l.quantity * (Number(l.unit_price) || 0) * (1 - (Number(l.discount_percent) || 0) / 100), 0);
  const cartCurrency = (cart[0] ? (cart[0].kind === 'phone' ? cart[0].phone.currency : cart[0].accessory.currency) : 'AFN');
  const cartPaid = paymentType === 'cash' ? cartTotal : Number(paidAmount) || 0;
  const cartRemaining = Math.max(0, cartTotal - cartPaid);
  const cartMonthly = paymentType === 'installment' && Number(saleMonths) > 0
    ? cartRemaining / Number(saleMonths) : 0;

  function saleErrorText(code: string) {
    if (code.startsWith('sale_below_cost')) return st.errBelowCost;
    if (code.startsWith('phone_not_in_stock') || code.startsWith('imei_blacklisted')) return st.errNotInStock;
    if (code.startsWith('accessory_out_of_stock')) return st.errOutOfStock;
    if (code.startsWith('customer_required')) return st.needCustomer;
    if (code.startsWith('invalid_paid_amount') || code.startsWith('invalid_price')) return st.errInvalidPaid;
    if (code.startsWith('down_payment_too_big')) return st.errDownTooBig;
    if (code.startsWith('amount_above_due')) return st.errAboveDue;
    if (code.startsWith('invalid_months')) return st.errMonths;
    if (code.startsWith('invalid_guarantor_phone')) return st.errGuarantorPhone;
    if (code.startsWith('invalid_phone')) return st.errPhone;
    if (code.startsWith('no_items')) return st.needPhone;
    return `${t.genericError} (${code})`;
  }

  function openSaleForm() {
    setCart([]);
    setCustomerId('');
    setNewCustomer({ full_name: '', phone: '' });
    setPaymentType('cash');
    setPaidAmount('');
    setSaleMonths('6');
    setGuarantor({ name: '', phone: '' });
    setStockSearch('');
    setError('');
    setNotice('');
    setShowSaleForm(true);
  }

  async function submitSale(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (!cart.length) return setError(st.needPhone);
    if (paymentType !== 'cash' && !customerId && !newCustomer.full_name.trim()) {
      return setError(st.needCustomer);
    }
    if (!customerId && newCustomer.phone && newCustomer.phone.length !== 10) {
      return setError(st.errPhone);
    }
    if (paymentType === 'installment' && guarantor.phone && guarantor.phone.length !== 10) {
      return setError(st.errGuarantorPhone);
    }
    setBusy(true);
    try {
      const detail = await api('/sales', {
        method: 'POST',
        body: JSON.stringify({
          items: cart.map((l) => (l.kind === 'phone'
            ? {
                phone_id: l.phone.id,
                unit_price: Number(l.unit_price) || 0,
                discount_percent: Number(l.discount_percent) || 0,
              }
            : {
                accessory_id: l.accessory.id,
                quantity: l.quantity,
                unit_price: Number(l.unit_price) || 0,
                discount_percent: Number(l.discount_percent) || 0,
              })),
          customer_id: customerId || null,
          new_customer: !customerId && newCustomer.full_name.trim() ? newCustomer : null,
          payment_type: paymentType,
          paid_amount: paymentType === 'cash' ? cartTotal : Number(paidAmount) || 0,
          months: paymentType === 'installment' ? Number(saleMonths) || 0 : undefined,
          guarantor_name: guarantor.name,
          guarantor_phone: guarantor.phone,
        }),
      }, token);
      setShowSaleForm(false);
      setNotice(st.saleSaved);
      setBillDetail(detail);
      await loadSales();
      if (token) setSummary(await api('/dashboard/summary', {}, token));
    } catch (err) {
      setError(saleErrorText(err instanceof Error ? err.message : 'generic'));
    } finally {
      setBusy(false);
    }
  }

  async function openBill(saleId: string) {
    setError('');
    try {
      setBillDetail(await api(`/sales/${saleId}`, {}, token));
    } catch (err) {
      setError(saleErrorText(err instanceof Error ? err.message : 'generic'));
    }
  }

  async function voidSale(sale: Sale) {
    if (!window.confirm(`${st.voidConfirm}\n${sale.invoice_no}`)) return;
    setError('');
    try {
      await api(`/sales/${sale.id}/void`, { method: 'POST', body: '{}' }, token);
      setBillDetail(null);
      await loadSales();
      if (page === 'installments') await loadInstallments();
      if (token) setSummary(await api('/dashboard/summary', {}, token));
    } catch (err) {
      setError(saleErrorText(err instanceof Error ? err.message : 'generic'));
    }
  }

  async function submitPayment(e: React.FormEvent) {
    e.preventDefault();
    if (!payTarget) return;
    setError('');
    setBusy(true);
    try {
      const path = payTarget.kind === 'sale'
        ? `/sales/${payTarget.id}/payment`
        : `/installments/${payTarget.id}/payment`;
      await api(path, { method: 'POST', body: JSON.stringify({ amount: Number(payAmount) || 0 }) }, token);
      setPayTarget(null);
      setPayAmount('');
      setNotice(st.paymentSaved);
      if (page === 'sales') await loadSales();
      if (page === 'installments') await loadInstallments();
      if (token) setSummary(await api('/dashboard/summary', {}, token));
    } catch (err) {
      setError(saleErrorText(err instanceof Error ? err.message : 'generic'));
    } finally {
      setBusy(false);
    }
  }

  const payTypeLabel = (v: string) =>
    v === 'cash' ? st.cash : v === 'credit' ? st.credit : st.installment;
  const fmtDate = (v: string | null) => (v ? String(v).slice(0, 10) : '—');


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

  async function loadAccessories() {
    if (!token) return;
    const q = new URLSearchParams();
    if (accSearch.trim()) q.set('search', accSearch.trim());
    const data = await api(`/accessories?${q.toString()}`, {}, token);
    setAccessories(data.accessories || []);
    setCanManage(Boolean(data.can_manage));
  }

  useEffect(() => {
    if (user && page === 'accessories') {
      const id = setTimeout(() => loadAccessories().catch(() => setError(t.serverError)), 250);
      return () => clearTimeout(id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, page, accSearch]);

  function accessoryErrorText(code: string) {
    if (code.startsWith('barcode_exists')) return at.barcodeExists;
    if (code.startsWith('invalid_barcode')) return at.invalidBarcode;
    if (code.startsWith('sale_below_cost')) return at.saleBelowCost;
    if (code.startsWith('invalid_input')) return at.required;
    return `${t.genericError} (${code})`;
  }

  async function submitAccessory(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setNotice('');
    if (!accForm.name.trim()) return setError(at.required);
    setBusy(true);
    try {
      if (editingAccId) {
        await api(`/accessories/${editingAccId}`, { method: 'PUT', body: JSON.stringify(accForm) }, token);
      } else {
        await api('/accessories', { method: 'POST', body: JSON.stringify(accForm) }, token);
      }
      setShowAccForm(false);
      setEditingAccId(null);
      setAccForm({ ...EMPTY_ACCESSORY });
      setNotice(at.saved);
      await loadAccessories();
      if (token) setSummary(await api('/dashboard/summary', {}, token));
    } catch (err) {
      setError(accessoryErrorText(err instanceof Error ? err.message : 'generic'));
    } finally {
      setBusy(false);
    }
  }

  function startEditAccessory(acc: Accessory) {
    setEditingAccId(acc.id);
    setAccForm({
      name: acc.name, category: acc.category || '', barcode: acc.barcode || '',
      quantity: String(acc.quantity), reorder_level: String(acc.reorder_level),
      purchase_price: acc.purchase_price === null ? '' : String(acc.purchase_price),
      sale_price: String(acc.sale_price), currency: acc.currency,
    });
    setError('');
    setShowAccForm(true);
  }

  async function deleteAccessory(acc: Accessory) {
    if (!window.confirm(`${at.deleteConfirm}\n${acc.name}`)) return;
    setError('');
    try {
      await api(`/accessories/${acc.id}`, { method: 'DELETE' }, token);
      setNotice(at.deleted);
      await loadAccessories();
      if (token) setSummary(await api('/dashboard/summary', {}, token));
    } catch (err) {
      setError(accessoryErrorText(err instanceof Error ? err.message : 'generic'));
    }
  }

  function addPhoneToCart(ph: Phone) {
    if (cart.some((l) => l.kind === 'phone' && l.phone.id === ph.id)) return;
    setCart([...cart, { kind: 'phone', phone: ph, quantity: 1, unit_price: String(ph.sale_price), discount_percent: '0' }]);
  }

  function addAccessoryToCart(acc: Accessory) {
    const existing = cart.find((l) => l.kind === 'accessory' && l.accessory.id === acc.id);
    if (existing) {
      if (existing.quantity >= acc.quantity) return;
      setCart(cart.map((l) => (l === existing ? { ...l, quantity: l.quantity + 1 } : l)));
    } else if (acc.quantity > 0) {
      setCart([...cart, { kind: 'accessory', accessory: acc, quantity: 1, unit_price: String(acc.sale_price), discount_percent: '0' }]);
    }
  }

  function phoneErrorText(code: string) {
    if (code.startsWith('imei_exists')) return pt.imeiExists;
    if (code.startsWith('imei_blacklisted')) return pt.imeiBlacklisted;
    if (code.startsWith('invalid_imei')) return pt.invalidImei;
    if (code.startsWith('barcode_exists')) return pt.barcodeExists;
    if (code.startsWith('invalid_barcode')) return pt.invalidBarcode;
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
      imei1: ph.imei1, imei2: ph.imei2 || '', barcode: ph.barcode || '', serial_no: ph.serial_no || '',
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
    setSales([]);
    setInstallments([]);
    setBillDetail(null);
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
        ['🎧', t.accessoriesInStock, `${summary.accessories_qty} · ${summary.accessories_count}`],
        ['💰', t.stockValue, summary.stock_sale_value.toLocaleString()],
        ['🧾', t.salesToday, `${summary.sales_today_count} · ${summary.sales_today_amount_afn.toLocaleString()} AFN`],
        ['⏰', t.overdue, `${summary.overdue_installments_count} · ${summary.overdue_installments_amount.toLocaleString()}`],
        ['🔧', t.repairsPending, String(summary.repairs_pending)],
        ['👥', t.customers, String(summary.customers_count)],
        ['🏢', t.branches, String(summary.branches_count)],
      ]
    : [];

  const menu: Array<[string, string, typeof page | null]> = [
    ['🏠', t.dashboard, 'dashboard'],
    ['📱', t.phones, 'phones'],
    ['🎧', t.accessories, 'accessories'],
    ['🧾', t.sales, 'sales'],
    ['🗓️', t.installments, 'installments'],
    ['🔧', t.repairs, null],
    ['📊', t.reports, null],
    ['⚙️', t.settings, null],
  ];

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">
          <img className="brand-logo" src="/hemat-logo-mark.png" alt="Hemat Software House" />
          <div className="logo-text">SOFTWARE HOUSE</div>
        </div>
        <nav>
          {menu.map(([icon, item, target]) => (
            <button
              key={item}
              className={target && page === target ? 'active' : ''}
              disabled={!target}
              title={!target ? t.soon : ''}
              onClick={() => target && setPage(target)}
            >
              <span className="nav-label">
                <span className="nav-icon" aria-hidden="true">{icon}</span>
                {item}
              </span>
              {!target && <small>{t.soon}</small>}
            </button>
          ))}
        </nav>
      </aside>
      <main className="main">
        <header className="topbar">
          <div>
            <h1>{page === 'phones' ? t.phones : page === 'accessories' ? t.accessories : page === 'sales' ? t.sales : page === 'installments' ? t.installments : t.dashboard}</h1>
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
                autoFocus
                onChange={(e) => setPhoneSearch(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key !== 'Enter') return;
                  const code = phoneSearch.trim();
                  const exact = phones.some((ph) => [ph.imei1, ph.imei2, ph.barcode]
                    .some((v) => v && v.toLowerCase() === code.toLowerCase()));
                  if (!exact && canManage && /^[A-Za-z0-9-]{4,64}$/.test(code)) {
                    setEditingId(null);
                    setPhoneForm({ ...EMPTY_PHONE,
                      ...(/^\d{14,17}$/.test(code) ? { imei1: code } : { barcode: code }) });
                    setError('');
                    setPhoneSearch('');
                    setShowPhoneForm(true);
                  }
                }}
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
                    <th>{pt.purchasePrice}</th><th>{pt.salePrice}</th><th>{pt.warranty}</th><th>{pt.registeredDate}</th><th>{pt.branch}</th>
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
                      <td dir="ltr" className="imei-cell">{ph.imei1}{ph.imei2 ? <div className="muted">{ph.imei2}</div> : null}{ph.barcode ? <div className="muted">🏷️ {ph.barcode}</div> : null}</td>
                      <td>{pt.cond[ph.phone_condition] || ph.phone_condition}</td>
                      <td><span className={`badge st-${ph.status}`}>{pt.stat[ph.status] || ph.status}</span></td>
                      <td>{ph.purchase_price === null ? '—' : `${ph.purchase_price.toLocaleString()} ${ph.currency}`}</td>
                      <td><strong>{ph.sale_price.toLocaleString()} {ph.currency}</strong></td>
                      <td>{ph.warranty_months} {pt.months} · {pt.wtype[ph.warranty_type] || ph.warranty_type}</td>
                      <td>{fmtDate(ph.created_at)}</td>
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
                    <tr><td colSpan={canManage ? 11 : 10} className="empty-cell">{phoneSearch || statusFilter || conditionFilter ? pt.noResult : pt.empty}</td></tr>
                  )}
                </tbody>
                {phones.length > 0 && (
                  <tfoot>
                    <tr>
                      <td colSpan={canManage ? 11 : 10}>
                        {pt.total}: {phones.length} · {pt.inStockCount}: {phones.filter((x) => x.status === 'in_stock').length}
                      </td>
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>
          </section>
        ) : page === 'accessories' ? (
          <section className="panel">
            <div className="toolbar">
              <input
                className="search-input"
                value={accSearch}
                autoFocus
                onChange={(e) => setAccSearch(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key !== 'Enter') return;
                  const code = accSearch.trim();
                  const exact = accessories.some((acc) => acc.barcode
                    && acc.barcode.toLowerCase() === code.toLowerCase());
                  if (!exact && canManage && /^[A-Za-z0-9-]{4,64}$/.test(code)) {
                    setEditingAccId(null);
                    setAccForm({ ...EMPTY_ACCESSORY, barcode: code });
                    setError('');
                    setAccSearch('');
                    setShowAccForm(true);
                  }
                }}
                placeholder={at.search}
              />
              {canManage && (
                <button
                  className="primary small-btn"
                  onClick={() => {
                    setEditingAccId(null);
                    setAccForm({ ...EMPTY_ACCESSORY });
                    setError('');
                    setShowAccForm(true);
                  }}
                >
                  ＋ {at.add}
                </button>
              )}
            </div>
            {notice && <div className="notice">{notice}</div>}
            {error && <div className="error">{error}</div>}
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>#</th><th>{at.item}</th><th>{at.barcode}</th><th>{at.quantity}</th>
                    <th>{at.purchasePrice}</th><th>{at.salePrice}</th><th>{at.registeredDate}</th><th>{at.branch}</th>
                    {canManage && <th>{at.actions}</th>}
                  </tr>
                </thead>
                <tbody>
                  {accessories.map((acc, i) => (
                    <tr key={acc.id} className={acc.quantity <= acc.reorder_level ? 'low-stock' : ''}>
                      <td>{accessories.length - i}</td>
                      <td>
                        <strong>{acc.name}</strong>
                        {acc.category ? <div className="muted">{acc.category}</div> : null}
                      </td>
                      <td dir="ltr" className="imei-cell">{acc.barcode ? `🏷️ ${acc.barcode}` : '—'}</td>
                      <td>
                        <strong>{acc.quantity}</strong>
                        {acc.quantity <= acc.reorder_level
                          ? <span className="badge low-badge">⚠️ {at.lowStock}</span> : null}
                      </td>
                      <td>{acc.purchase_price === null ? '—' : `${acc.purchase_price.toLocaleString()} ${acc.currency}`}</td>
                      <td><strong>{acc.sale_price.toLocaleString()} {acc.currency}</strong></td>
                      <td>{fmtDate(acc.created_at)}</td>
                      <td>{acc.branch_name || '—'}</td>
                      {canManage && (
                        <td className="actions-cell">
                          <button className="icon-btn edit" title={at.edit} onClick={() => startEditAccessory(acc)}>✏️</button>
                          <button className="icon-btn del" title={at.deleted} onClick={() => deleteAccessory(acc)}>🗑️</button>
                        </td>
                      )}
                    </tr>
                  ))}
                  {accessories.length === 0 && (
                    <tr><td colSpan={canManage ? 9 : 8} className="empty-cell">{accSearch ? at.noResult : at.empty}</td></tr>
                  )}
                </tbody>
                {accessories.length > 0 && (
                  <tfoot>
                    <tr>
                      <td colSpan={canManage ? 9 : 8}>
                        {at.total}: {accessories.length} · {at.totalQty}:{' '}
                        {accessories.reduce((sum, x) => sum + x.quantity, 0)} · {at.stockValue}:{' '}
                        {accessories.reduce((sum, x) => sum + x.quantity * x.sale_price, 0).toLocaleString()}
                      </td>
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>
          </section>
        ) : page === 'sales' ? (
          <section className="panel">
            <div className="toolbar">
              <input
                className="search-input"
                value={saleSearch}
                onChange={(e) => setSaleSearch(e.target.value)}
                placeholder={st.searchSales}
              />
              <select value={saleTypeFilter} onChange={(e) => setSaleTypeFilter(e.target.value)}>
                <option value="">{st.allTypes}</option>
                <option value="cash">{st.cash}</option>
                <option value="credit">{st.credit}</option>
                <option value="installment">{st.installment}</option>
              </select>
              <button className="primary small-btn" onClick={openSaleForm}>＋ {st.newSale}</button>
            </div>
            {notice && <div className="notice">{notice}</div>}
            {error && <div className="error">{error}</div>}
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>#</th><th>{st.invoice}</th><th>{st.date}</th><th>{st.customer}</th>
                    <th>{st.phone}</th><th>{st.paymentType}</th><th>{st.total}</th>
                    <th>{st.paid}</th><th>{st.due}</th><th>{st.status}</th><th>{st.actions}</th>
                  </tr>
                </thead>
                <tbody>
                  {sales.map((sale, i) => (
                    <tr key={sale.id} className={sale.status === 'voided' ? 'voided-row' : ''}>
                      <td>{sales.length - i}</td>
                      <td dir="ltr"><strong>{sale.invoice_no}</strong></td>
                      <td>{fmtDate(sale.sale_date)}</td>
                      <td>
                        {sale.customer_name || st.walkIn}
                        {sale.customer_phone ? <div className="muted" dir="ltr">{sale.customer_phone}</div> : null}
                      </td>
                      <td>{sale.phones_list || '—'}</td>
                      <td>
                        <span className={`badge pay-${sale.payment_type}`}>{payTypeLabel(sale.payment_type)}</span>
                        {sale.payment_type === 'installment' && sale.installment_months ? (
                          <div className="muted">{sale.installment_months} {st.monthsWord} · {sale.monthly_amount?.toLocaleString()} {sale.currency}</div>
                        ) : null}
                      </td>
                      <td><strong>{sale.total_amount.toLocaleString()} {sale.currency}</strong></td>
                      <td>{sale.paid_amount.toLocaleString()} {sale.currency}</td>
                      <td>{sale.due_amount > 0 && sale.status !== 'voided'
                        ? <strong className="due-text">{sale.due_amount.toLocaleString()} {sale.currency}</strong>
                        : `0 ${sale.currency}`}</td>
                      <td>
                        <span className={`badge ${sale.status === 'voided' ? 'st-damaged' : 'st-in_stock'}`}>
                          {sale.status === 'voided' ? st.voided : st.completed}
                        </span>
                      </td>
                      <td className="actions-cell">
                        <button className="icon-btn edit" title={st.viewBill} onClick={() => openBill(sale.id)}>🧾</button>
                        {sale.status !== 'voided' && sale.due_amount > 0 && sale.payment_type === 'credit' && (
                          <button
                            className="icon-btn edit"
                            title={st.pay}
                            onClick={() => {
                              setPayAmount('');
                              setPayTarget({ kind: 'sale', id: sale.id, due: sale.due_amount, currency: sale.currency, label: sale.invoice_no });
                            }}
                          >💵</button>
                        )}
                        {sale.status !== 'voided' && sale.due_amount > 0 && sale.payment_type === 'installment' && sale.installment_id && (
                          <button
                            className="icon-btn edit"
                            title={st.pay}
                            onClick={() => {
                              setPayAmount('');
                              setPayTarget({ kind: 'installment', id: sale.installment_id as string, due: sale.due_amount, currency: sale.currency, label: sale.invoice_no });
                            }}
                          >💵</button>
                        )}
                        {canVoid && sale.status !== 'voided' && (
                          <button className="icon-btn del" title={st.voidSale} onClick={() => voidSale(sale)}>↩️</button>
                        )}
                      </td>
                    </tr>
                  ))}
                  {sales.length === 0 && (
                    <tr><td colSpan={11} className="empty-cell">{saleSearch || saleTypeFilter ? st.noResult : st.emptySales}</td></tr>
                  )}
                </tbody>
                {sales.length > 0 && (
                  <tfoot>
                    <tr>
                      <td colSpan={11}>
                        {st.total}: {sales.length} · {st.due}:{' '}
                        {sales.filter((s) => s.status !== 'voided').reduce((sum, s) => sum + s.due_amount, 0).toLocaleString()}
                      </td>
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>
          </section>
        ) : page === 'installments' ? (
          <section className="panel">
            <div className="toolbar">
              <input
                className="search-input"
                value={instSearch}
                onChange={(e) => setInstSearch(e.target.value)}
                placeholder={st.searchInstallments}
              />
            </div>
            {notice && <div className="notice">{notice}</div>}
            {error && <div className="error">{error}</div>}
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>#</th><th>{st.invoice}</th><th>{st.customer}</th><th>{st.phone}</th>
                    <th>{st.months}</th><th>{st.monthly}</th><th>{st.due}</th>
                    <th>{st.nextDue}</th><th>{st.guarantor}</th><th>{st.status}</th><th>{st.actions}</th>
                  </tr>
                </thead>
                <tbody>
                  {installments.map((inst, i) => (
                    <tr key={inst.id} className={inst.overdue_count > 0 && inst.status === 'active' ? 'blacklisted' : ''}>
                      <td>{installments.length - i}</td>
                      <td dir="ltr"><strong>{inst.invoice_no}</strong></td>
                      <td>
                        {inst.customer_name}
                        {inst.customer_phone ? <div className="muted" dir="ltr">{inst.customer_phone}</div> : null}
                      </td>
                      <td>{inst.phones_list || '—'}</td>
                      <td>{inst.months} {st.monthsWord}</td>
                      <td>{inst.monthly_amount.toLocaleString()} {inst.currency}</td>
                      <td><strong className={inst.remaining_amount > 0 ? 'due-text' : ''}>
                        {inst.remaining_amount.toLocaleString()} {inst.currency}</strong></td>
                      <td>
                        {inst.next_due_date ? (
                          <>
                            {fmtDate(inst.next_due_date)}
                            <div className="muted">{inst.next_due_amount?.toLocaleString()} {inst.currency}</div>
                            {inst.overdue_count > 0 && inst.status === 'active' && (
                              <span className="badge st-damaged">{st.overdue}: {inst.overdue_count}</span>
                            )}
                          </>
                        ) : '—'}
                      </td>
                      <td>
                        {inst.guarantor_name || '—'}
                        {inst.guarantor_phone ? <div className="muted" dir="ltr">{inst.guarantor_phone}</div> : null}
                      </td>
                      <td>
                        <span className={`badge ${inst.status === 'completed' ? 'st-in_stock' : inst.status === 'cancelled' ? 'st-damaged' : 'st-reserved'}`}>
                          {st.instStatus[inst.status] || inst.status}
                        </span>
                      </td>
                      <td className="actions-cell">
                        <button className="icon-btn edit" title={st.viewBill} onClick={() => openBill(inst.sale_id)}>🧾</button>
                        {inst.status === 'active' && inst.remaining_amount > 0 && (
                          <button
                            className="icon-btn edit"
                            title={st.pay}
                            onClick={() => {
                              setPayAmount('');
                              setPayTarget({ kind: 'installment', id: inst.id, due: inst.remaining_amount, currency: inst.currency, label: inst.invoice_no });
                            }}
                          >💵</button>
                        )}
                      </td>
                    </tr>
                  ))}
                  {installments.length === 0 && (
                    <tr><td colSpan={11} className="empty-cell">{instSearch ? st.noResult : st.emptyInstallments}</td></tr>
                  )}
                </tbody>
                {installments.length > 0 && (
                  <tfoot>
                    <tr>
                      <td colSpan={11}>
                        {st.total}: {installments.length} · {st.due}:{' '}
                        {installments.filter((x) => x.status === 'active').reduce((sum, x) => sum + x.remaining_amount, 0).toLocaleString()}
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
                <label>{pt.brand} *<input autoFocus={Boolean(phoneForm.imei1 || phoneForm.barcode)} value={phoneForm.brand} onChange={(e) => setPhoneForm({ ...phoneForm, brand: e.target.value })} placeholder="Samsung" required /></label>
                <label>{pt.model} *<input value={phoneForm.model} onChange={(e) => setPhoneForm({ ...phoneForm, model: e.target.value })} placeholder="Galaxy A55" required /></label>
                <label>{pt.imei1} *<input autoFocus={!phoneForm.imei1 && !phoneForm.barcode} dir="ltr" value={phoneForm.imei1} onChange={(e) => setPhoneForm({ ...phoneForm, imei1: e.target.value })} onKeyDown={(e) => { if (e.key === 'Enter') e.preventDefault(); }} required /></label>
                <label>{pt.imei2}<input dir="ltr" value={phoneForm.imei2} onChange={(e) => setPhoneForm({ ...phoneForm, imei2: e.target.value })} onKeyDown={(e) => { if (e.key === 'Enter') e.preventDefault(); }} /></label>
                <label>{pt.barcode}<input dir="ltr" value={phoneForm.barcode} onChange={(e) => setPhoneForm({ ...phoneForm, barcode: e.target.value })} onKeyDown={(e) => { if (e.key === 'Enter') e.preventDefault(); }} placeholder="🏷️" /></label>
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
        {showAccForm && (
          <div className="modal-backdrop" onClick={() => setShowAccForm(false)}>
            <form className="modal" onSubmit={submitAccessory} onClick={(e) => e.stopPropagation()}>
              <h2>🎧 {editingAccId ? at.edit : at.add}</h2>
              <div className="form-grid">
                <label>{at.name} *<input autoFocus={Boolean(accForm.barcode)} value={accForm.name}
                  onChange={(e) => setAccForm({ ...accForm, name: e.target.value })}
                  placeholder={at.namePlaceholder} required /></label>
                <label>{at.category}<input value={accForm.category} list="acc-cats"
                  onChange={(e) => setAccForm({ ...accForm, category: e.target.value })}
                  placeholder={at.categoryPlaceholder} /></label>
                <datalist id="acc-cats">
                  {at.cats.map((c) => <option key={c} value={c} />)}
                </datalist>
                <label>{at.barcode}<input dir="ltr" value={accForm.barcode}
                  onChange={(e) => setAccForm({ ...accForm, barcode: e.target.value })}
                  onKeyDown={(e) => { if (e.key === 'Enter') e.preventDefault(); }}
                  placeholder="🏷️" /></label>
                <label>{at.quantity}<input type="number" min="0" value={accForm.quantity}
                  onChange={(e) => setAccForm({ ...accForm, quantity: e.target.value })} /></label>
                <label>{at.reorder}<input type="number" min="0" value={accForm.reorder_level}
                  onChange={(e) => setAccForm({ ...accForm, reorder_level: e.target.value })} /></label>
                <label>{at.purchasePrice}<input type="number" min="0" step="0.01" value={accForm.purchase_price}
                  onChange={(e) => setAccForm({ ...accForm, purchase_price: e.target.value })} /></label>
                <label>{at.salePrice}<input type="number" min="0" step="0.01" value={accForm.sale_price}
                  onChange={(e) => setAccForm({ ...accForm, sale_price: e.target.value })} /></label>
                <label>{at.currency}
                  <select value={accForm.currency} onChange={(e) => setAccForm({ ...accForm, currency: e.target.value })}>
                    <option value="AFN">AFN</option><option value="USD">USD</option><option value="PKR">PKR</option>
                  </select>
                </label>
              </div>
              {error && <div className="error">{error}</div>}
              <div className="modal-actions">
                <button type="button" className="ghost-btn" onClick={() => setShowAccForm(false)}>{at.cancel}</button>
                <button className="primary small-btn" disabled={busy}>{busy ? t.loading : at.save}</button>
              </div>
            </form>
          </div>
        )}
        {showSaleForm && (
          <div className="modal-backdrop" onClick={() => setShowSaleForm(false)}>
            <form className="modal wide-modal" onSubmit={submitSale} onClick={(e) => e.stopPropagation()}>
              <h2>🧾 {st.newSale}</h2>
              <input
                className="search-input sale-stock-search"
                value={stockSearch}
                onChange={(e) => setStockSearch(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key !== 'Enter') return;
                  e.preventDefault();
                  const code = stockSearch.trim().toLowerCase();
                  const foundPhone = stockPhones.find((ph) => [ph.imei1, ph.imei2, ph.barcode]
                    .some((v) => v && v.toLowerCase() === code));
                  if (foundPhone) {
                    addPhoneToCart(foundPhone);
                    setStockSearch('');
                    return;
                  }
                  const foundAcc = stockAccessories.find((acc) => acc.barcode
                    && acc.barcode.toLowerCase() === code);
                  if (foundAcc) {
                    addAccessoryToCart(foundAcc);
                    setStockSearch('');
                  }
                }}
                placeholder={st.searchStock}
              />
              <div className="stock-pick">
                {stockPhones.length > 0 && <div className="stock-section-title">{st.phonesSection}</div>}
                {stockPhones.slice(0, 30).map((ph) => {
                  const inCart = cart.some((l) => l.kind === 'phone' && l.phone.id === ph.id);
                  return (
                    <button
                      type="button"
                      key={ph.id}
                      className={`stock-item ${inCart ? 'in-cart' : ''}`}
                      disabled={inCart}
                      onClick={() => addPhoneToCart(ph)}
                    >
                      <span>
                        <strong>{ph.brand} {ph.model}</strong>
                        <small dir="ltr">{ph.imei1}{ph.barcode ? ` · 🏷️ ${ph.barcode}` : ''}</small>
                      </span>
                      <span className="stock-price">
                        {ph.sale_price.toLocaleString()} {ph.currency}
                        <small>{inCart ? `✓ ${st.inBill}` : `＋ ${st.addToBill}`}</small>
                      </span>
                    </button>
                  );
                })}
                {stockAccessories.length > 0 && <div className="stock-section-title">{st.accessoriesSection}</div>}
                {stockAccessories.slice(0, 30).map((acc) => {
                  const line = cart.find((l) => l.kind === 'accessory' && l.accessory.id === acc.id);
                  const inCartQty = line && line.kind === 'accessory' ? line.quantity : 0;
                  const noStock = acc.quantity <= 0 || inCartQty >= acc.quantity;
                  return (
                    <button
                      type="button"
                      key={acc.id}
                      className={`stock-item ${inCartQty ? 'in-cart' : ''}`}
                      disabled={noStock}
                      onClick={() => addAccessoryToCart(acc)}
                    >
                      <span>
                        <strong>{acc.name}</strong>
                        <small>
                          {acc.category ? `${acc.category} · ` : ''}{st.qty}: {acc.quantity}
                          {acc.barcode ? <span dir="ltr">{` · 🏷️ ${acc.barcode}`}</span> : null}
                        </small>
                      </span>
                      <span className="stock-price">
                        {acc.sale_price.toLocaleString()} {acc.currency}
                        <small>{inCartQty ? `✓ ${st.inBill} ×${inCartQty}` : `＋ ${st.addToBill}`}</small>
                      </span>
                    </button>
                  );
                })}
                {stockPhones.length === 0 && stockAccessories.length === 0 && (
                  <div className="empty-cell">{st.noResult}</div>
                )}
              </div>

              {cart.length > 0 && (
                <div className="table-wrap cart-wrap">
                  <table className="table cart-table">
                    <thead>
                      <tr><th>{st.item}</th><th>{st.qty}</th><th>{st.price}</th><th>{st.discount}</th><th>{st.lineTotal}</th><th>{st.actions}</th></tr>
                    </thead>
                    <tbody>
                      {cart.map((line, idx) => (
                        <tr key={line.kind === 'phone' ? line.phone.id : line.accessory.id}>
                          <td>
                            {line.kind === 'phone' ? (
                              <>
                                <strong>{line.phone.brand} {line.phone.model}</strong>
                                <div className="muted" dir="ltr">{line.phone.imei1}</div>
                              </>
                            ) : (
                              <>
                                <strong>{line.accessory.name}</strong>
                                <div className="muted">
                                  {line.accessory.category || ''}
                                  {line.accessory.barcode ? <span dir="ltr">{` 🏷️ ${line.accessory.barcode}`}</span> : null}
                                </div>
                              </>
                            )}
                          </td>
                          <td>
                            {line.kind === 'phone' ? '1' : (
                              <span className="qty-controls">
                                <button type="button" className="icon-btn qty-btn"
                                  onClick={() => setCart(cart.map((l, i) => (i === idx && l.kind === 'accessory'
                                    ? { ...l, quantity: Math.max(1, l.quantity - 1) } : l)))}>−</button>
                                <input
                                  className="line-input qty-input" type="number" min="1" max={line.accessory.quantity}
                                  value={line.quantity}
                                  onChange={(e) => setCart(cart.map((l, i) => (i === idx && l.kind === 'accessory'
                                    ? { ...l, quantity: Math.min(l.accessory.quantity, Math.max(1, Math.trunc(Number(e.target.value) || 1))) } : l)))}
                                />
                                <button type="button" className="icon-btn qty-btn"
                                  onClick={() => setCart(cart.map((l, i) => (i === idx && l.kind === 'accessory'
                                    ? { ...l, quantity: Math.min(l.accessory.quantity, l.quantity + 1) } : l)))}>＋</button>
                              </span>
                            )}
                          </td>
                          <td>
                            <input
                              className="line-input" type="number" min="0" step="0.01" value={line.unit_price}
                              onChange={(e) => setCart(cart.map((l, i) => (i === idx ? { ...l, unit_price: e.target.value } : l)))}
                            />
                          </td>
                          <td>
                            <input
                              className="line-input small" type="number" min="0" max="100" step="0.01" value={line.discount_percent}
                              onChange={(e) => setCart(cart.map((l, i) => (i === idx ? { ...l, discount_percent: e.target.value } : l)))}
                            />
                          </td>
                          <td><strong>
                            {(line.quantity * (Number(line.unit_price) || 0) * (1 - (Number(line.discount_percent) || 0) / 100)).toLocaleString()}{' '}
                            {line.kind === 'phone' ? line.phone.currency : line.accessory.currency}
                          </strong></td>
                          <td>
                            <button type="button" className="icon-btn del" title={st.remove}
                              onClick={() => setCart(cart.filter((_, i) => i !== idx))}>🗑️</button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              <div className="form-grid sale-form-grid">
                <label>{st.chooseCustomer}
                  <select value={customerId} onChange={(e) => setCustomerId(e.target.value)}>
                    <option value="">{st.newCustomer} / {st.walkIn}</option>
                    {customers.map((c) => (
                      <option key={c.id} value={c.id}>{c.full_name}{c.phone ? ` · ${c.phone}` : ''}</option>
                    ))}
                  </select>
                </label>
                {!customerId && (
                  <>
                    <label>{st.customerName}{paymentType !== 'cash' ? ' *' : ''}
                      <input value={newCustomer.full_name}
                        onChange={(e) => setNewCustomer({ ...newCustomer, full_name: e.target.value })} />
                    </label>
                    <label>{st.customerPhone}
                      <input dir="ltr" maxLength={10} inputMode="numeric" placeholder="0799437279" value={newCustomer.phone}
                        onChange={(e) => setNewCustomer({ ...newCustomer, phone: e.target.value.replace(/\D/g, '').slice(0, 10) })} />
                    </label>
                  </>
                )}
              </div>

              <div className="pay-type-row">
                {(['cash', 'credit', 'installment'] as const).map((v) => (
                  <button
                    type="button" key={v}
                    className={`pay-type ${paymentType === v ? 'selected' : ''}`}
                    onClick={() => setPaymentType(v)}
                  >
                    {v === 'cash' ? '💵' : v === 'credit' ? '📒' : '🗓️'} {payTypeLabel(v)}
                  </button>
                ))}
              </div>

              {paymentType !== 'cash' && (
                <div className="form-grid sale-form-grid">
                  <label>{paymentType === 'installment' ? st.downPayment : st.paidNow}
                    <input type="number" min="0" step="0.01" value={paidAmount}
                      onChange={(e) => setPaidAmount(e.target.value)} />
                  </label>
                  {paymentType === 'installment' && (
                    <>
                      <label>{st.months} *
                        <input type="number" min="1" max="60" value={saleMonths}
                          onChange={(e) => setSaleMonths(e.target.value)} />
                      </label>
                      <label>{st.guarantorName}
                        <input value={guarantor.name} autoComplete="off" placeholder="Ahmad"
                          onChange={(e) => setGuarantor({ ...guarantor, name: e.target.value })} />
                      </label>
                      <label>{st.guarantorPhone}
                        <input dir="ltr" value={guarantor.phone} autoComplete="off" inputMode="numeric" maxLength={10} placeholder="0799437279"
                          onChange={(e) => setGuarantor({ ...guarantor, phone: e.target.value.replace(/\D/g, '').slice(0, 10) })} />
                      </label>
                    </>
                  )}
                </div>
              )}

              <div className="sale-totals">
                <div><span>{st.subtotal}</span><strong>{cartSubtotal.toLocaleString()} {cartCurrency}</strong></div>
                <div><span>{st.discountTotal}</span><strong>{(cartSubtotal - cartTotal).toLocaleString()} {cartCurrency}</strong></div>
                <div className="grand"><span>{st.grandTotal}</span><strong>{cartTotal.toLocaleString()} {cartCurrency}</strong></div>
                <div><span>{st.paid}</span><strong>{cartPaid.toLocaleString()} {cartCurrency}</strong></div>
                <div><span>{st.remaining}</span><strong className={cartRemaining > 0 ? 'due-text' : ''}>{cartRemaining.toLocaleString()} {cartCurrency}</strong></div>
                {paymentType === 'installment' && (
                  <div><span>{st.monthly}</span><strong>{cartMonthly.toLocaleString(undefined, { maximumFractionDigits: 2 })} {cartCurrency}</strong></div>
                )}
              </div>

              {error && <div className="error">{error}</div>}
              <div className="modal-actions">
                <button type="button" className="ghost-btn" onClick={() => setShowSaleForm(false)}>{st.cancel}</button>
                <button className="primary small-btn" disabled={busy || cart.length === 0}>
                  {busy ? t.loading : st.saveSale}
                </button>
              </div>
            </form>
          </div>
        )}

        {billDetail && (
          <div className="modal-backdrop" onClick={() => setBillDetail(null)}>
            <div className="modal bill-modal" onClick={(e) => e.stopPropagation()}>
              <div className="bill-print" id="bill-print">
                <div className="bill-head">
                  <img className="bill-logo" src="/hemat-logo-mark.png" alt="Hemat Software House" />
                  <div className="bill-brand">SOFTWARE HOUSE</div>
                  <h2>{st.billTitle}</h2>
                  <div className="bill-meta">
                    <span>{st.invoice}: <strong dir="ltr">{billDetail.sale.invoice_no}</strong></span>
                    <span>{st.date}: <strong>{fmtDate(billDetail.sale.sale_date)}</strong></span>
                    {billDetail.sale.branch_name && <span>{st.branch}: <strong>{billDetail.sale.branch_name}</strong></span>}
                  </div>
                </div>
                <div className="bill-info">
                  <div>{st.customer}: <strong>{billDetail.sale.customer_name || st.walkIn}</strong>
                    {billDetail.sale.customer_phone ? <span dir="ltr"> · {billDetail.sale.customer_phone}</span> : null}
                  </div>
                  <div>{st.paymentType}: <strong>{payTypeLabel(billDetail.sale.payment_type)}</strong></div>
                  {billDetail.sale.salesperson_name && (
                    <div>{st.salesperson}: <strong>{billDetail.sale.salesperson_name}</strong></div>
                  )}
                  {billDetail.sale.warranty_until && (
                    <div>{st.warrantyUntil}: <strong>{fmtDate(billDetail.sale.warranty_until)}</strong></div>
                  )}
                  {billDetail.sale.status === 'voided' && (
                    <div className="bill-voided">{st.voided}</div>
                  )}
                </div>
                <table className="bill-table">
                  <thead>
                    <tr>
                      <th>#</th><th>{st.item}</th><th>IMEI / {at.barcode}</th><th>{st.qty}</th>
                      {billDetail.items.some((it) => it.phone_id && it.warranty_months > 0) && <th>{st.warranty}</th>}
                      <th>{st.price}</th><th>{st.discount}</th><th>{st.lineTotal}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {billDetail.items.map((it, i) => (
                      <tr key={it.id}>
                        <td>{i + 1}</td>
                        <td>
                          {it.phone_id ? (
                            <>
                              <strong>{it.brand} {it.model}</strong>
                              <div className="muted">
                                {[it.ram_gb ? `${it.ram_gb}GB RAM` : '', it.storage_gb ? `${it.storage_gb}GB` : '', it.color || '']
                                  .filter(Boolean).join(' · ')}
                              </div>
                            </>
                          ) : (
                            <>
                              <strong>{it.accessory_name}</strong>
                              {it.accessory_category ? <div className="muted">{it.accessory_category}</div> : null}
                            </>
                          )}
                        </td>
                        <td dir="ltr">
                          {it.phone_id
                            ? <>{it.imei1}{it.imei2 ? <div className="muted">{it.imei2}</div> : null}
                                {it.phone_barcode ? <div className="muted">🏷️ {it.phone_barcode}</div> : null}</>
                            : (it.accessory_barcode ? `🏷️ ${it.accessory_barcode}` : '—')}
                        </td>
                        <td>{it.quantity}</td>
                        {billDetail.items.some((x) => x.phone_id && x.warranty_months > 0) && (
                          <td>{it.phone_id ? `${it.warranty_months} ${st.monthsWord}` : '—'}</td>
                        )}
                        <td>{it.unit_price.toLocaleString()}</td>
                        <td>{it.discount_percent}%</td>
                        <td><strong>{it.line_total.toLocaleString()}</strong></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <div className="bill-totals">
                  <div><span>{st.subtotal}</span><strong>{billDetail.sale.subtotal.toLocaleString()} {billDetail.sale.currency}</strong></div>
                  <div><span>{st.discountTotal}</span><strong>{billDetail.sale.discount_amount.toLocaleString()} {billDetail.sale.currency}</strong></div>
                  <div className="grand"><span>{st.grandTotal}</span><strong>{billDetail.sale.total_amount.toLocaleString()} {billDetail.sale.currency}</strong></div>
                  <div><span>{st.paid}</span><strong>{billDetail.sale.paid_amount.toLocaleString()} {billDetail.sale.currency}</strong></div>
                  <div><span>{st.due}</span><strong>{billDetail.sale.due_amount.toLocaleString()} {billDetail.sale.currency}</strong></div>
                </div>
                {billDetail.installment && (
                  <h3 className="bill-schedule-title">🗓️ {st.installment}: {billDetail.installment.months} {st.monthsWord} · {st.due}:{' '}
                    {billDetail.sale.due_amount.toLocaleString()} {billDetail.sale.currency}
                    {billDetail.installment.guarantor_name && /\d{7,}/.test(billDetail.installment.guarantor_phone || '')
                      ? ` · ${st.guarantor}: ${billDetail.installment.guarantor_name} (${billDetail.installment.guarantor_phone})`
                      : ''}
                  </h3>
                )}
                <div className="bill-signatures">
                  <div>{st.signatureCustomer}<span /></div>
                  <div>{st.signatureShop}<span /></div>
                </div>
                <div className="bill-foot">© Hemat Software House</div>
              </div>
              <div className="modal-actions no-print">
                <button type="button" className="ghost-btn" onClick={() => setBillDetail(null)}>{st.cancel}</button>
                <button type="button" className="primary small-btn" onClick={() => window.print()}>🖨️ {st.printBill}</button>
              </div>
            </div>
          </div>
        )}

        {payTarget && (
          <div className="modal-backdrop" onClick={() => setPayTarget(null)}>
            <form className="modal pay-modal" onSubmit={submitPayment} onClick={(e) => e.stopPropagation()}>
              <h2>💵 {st.pay}</h2>
              <p className="pay-label">
                <strong dir="ltr">{payTarget.label}</strong> · {st.due}:{' '}
                <strong className="due-text">{payTarget.due.toLocaleString()} {payTarget.currency}</strong>
              </p>
              <div className="form-grid">
                <label className="full">{st.payAmount} ({payTarget.currency}) *
                  <input type="number" min="0" step="0.01" value={payAmount} autoFocus placeholder={String(payTarget.due)}
                    onChange={(e) => setPayAmount(e.target.value)} required />
                </label>
              </div>
              {error && <div className="error">{error}</div>}
              <div className="modal-actions">
                <button type="button" className="ghost-btn" onClick={() => setPayTarget(null)}>{st.cancel}</button>
                <button className="primary small-btn" disabled={busy}>{busy ? t.loading : st.pay}</button>
              </div>
            </form>
          </div>
        )}
        <footer>© Hemat Software House</footer>
      </main>
    </div>
  );
}
