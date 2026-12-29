-- ============================================================
-- Hemat Software House - Mobile Shop Management System
-- Database v1 (2026-12-28)
-- Offline-first + Online sync + many Branches
-- Every table: UUID id, branch_id (where it belongs to a branch),
-- sync_status, created_at, updated_at, is_deleted
-- Run once:  mysql -u root -p -e "SOURCE mobile-shop-database-v1.sql"
-- ============================================================

CREATE DATABASE IF NOT EXISTS mobile_shop_db
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE mobile_shop_db;

SET NAMES utf8mb4;

-- ---------- Branches ----------
CREATE TABLE IF NOT EXISTS branches (
  id CHAR(36) NOT NULL DEFAULT (UUID()),
  name VARCHAR(120) NOT NULL,
  code VARCHAR(30) NOT NULL,
  address VARCHAR(255) NULL,
  phone VARCHAR(30) NULL,
  is_main TINYINT(1) NOT NULL DEFAULT 0,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  sync_status ENUM('pending','synced','conflict') NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  is_deleted TINYINT(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  UNIQUE KEY uq_branches_code (code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------- Users ----------
CREATE TABLE IF NOT EXISTS users (
  id CHAR(36) NOT NULL DEFAULT (UUID()),
  branch_id CHAR(36) NULL,
  full_name VARCHAR(120) NOT NULL,
  username VARCHAR(60) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('main_admin','branch_admin','cashier','technician') NOT NULL DEFAULT 'cashier',
  phone VARCHAR(30) NULL,
  email VARCHAR(150) NULL,
  commission_percent DECIMAL(5,2) NOT NULL DEFAULT 0,
  token_version INT NOT NULL DEFAULT 0,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  sync_status ENUM('pending','synced','conflict') NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  is_deleted TINYINT(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_username (username),
  UNIQUE KEY uq_users_email (email),
  KEY idx_users_branch (branch_id),
  CONSTRAINT FK_Users_Branches FOREIGN KEY (branch_id) REFERENCES branches (id),
  CONSTRAINT CK_Users_Commission CHECK (commission_percent >= 0 AND commission_percent <= 100)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------- Customers ----------
CREATE TABLE IF NOT EXISTS customers (
  id CHAR(36) NOT NULL DEFAULT (UUID()),
  branch_id CHAR(36) NOT NULL,
  full_name VARCHAR(120) NOT NULL,
  phone VARCHAR(30) NULL,
  whatsapp VARCHAR(30) NULL,
  address VARCHAR(255) NULL,
  national_id VARCHAR(50) NULL,
  photo_path VARCHAR(255) NULL,
  notes TEXT NULL,
  created_by CHAR(36) NULL,
  sync_status ENUM('pending','synced','conflict') NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  is_deleted TINYINT(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  UNIQUE KEY uq_customers_national_id (national_id),
  KEY idx_customers_branch (branch_id),
  KEY idx_customers_phone (phone),
  KEY idx_customers_name (full_name),
  CONSTRAINT FK_Customers_Branches FOREIGN KEY (branch_id) REFERENCES branches (id),
  CONSTRAINT FK_Customers_Users FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------- Suppliers / Companies ----------
CREATE TABLE IF NOT EXISTS suppliers (
  id CHAR(36) NOT NULL DEFAULT (UUID()),
  branch_id CHAR(36) NOT NULL,
  name VARCHAR(150) NOT NULL,
  phone VARCHAR(30) NULL,
  whatsapp VARCHAR(30) NULL,
  address VARCHAR(255) NULL,
  notes TEXT NULL,
  created_by CHAR(36) NULL,
  sync_status ENUM('pending','synced','conflict') NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  is_deleted TINYINT(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  UNIQUE KEY uq_suppliers_branch_name (branch_id, name),
  KEY idx_suppliers_phone (phone),
  CONSTRAINT FK_Suppliers_Branches FOREIGN KEY (branch_id) REFERENCES branches (id),
  CONSTRAINT FK_Suppliers_Users FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------- Exchange rates (AFN is the base currency) ----------
CREATE TABLE IF NOT EXISTS exchange_rates (
  id CHAR(36) NOT NULL DEFAULT (UUID()),
  currency ENUM('AFN','USD','PKR') NOT NULL,
  rate_to_afn DECIMAL(14,6) NOT NULL,
  rate_date DATE NOT NULL,
  created_by CHAR(36) NULL,
  sync_status ENUM('pending','synced','conflict') NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  is_deleted TINYINT(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  UNIQUE KEY uq_exchange_rates_currency_date (currency, rate_date),
  CONSTRAINT FK_ExchangeRates_Users FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE SET NULL,
  CONSTRAINT CK_ExchangeRates_Rate CHECK (rate_to_afn > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------- Settings ----------
CREATE TABLE IF NOT EXISTS settings (
  id CHAR(36) NOT NULL DEFAULT (UUID()),
  branch_id CHAR(36) NULL,
  setting_key VARCHAR(100) NOT NULL,
  setting_value TEXT NULL,
  sync_status ENUM('pending','synced','conflict') NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  is_deleted TINYINT(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  UNIQUE KEY uq_settings_branch_key (branch_id, setting_key),
  CONSTRAINT FK_Settings_Branches FOREIGN KEY (branch_id) REFERENCES branches (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------- Phones: every phone is ONE unit, known by IMEI ----------
CREATE TABLE IF NOT EXISTS phones (
  id CHAR(36) NOT NULL DEFAULT (UUID()),
  branch_id CHAR(36) NOT NULL,
  brand VARCHAR(80) NOT NULL,
  model VARCHAR(120) NOT NULL,
  ram_gb INT NULL,
  storage_gb INT NULL,
  color VARCHAR(60) NULL,
  phone_condition ENUM('new','used','refurbished') NOT NULL DEFAULT 'new',
  imei1 VARCHAR(20) NOT NULL,
  imei2 VARCHAR(20) NULL,
  barcode VARCHAR(64) NULL,
  serial_no VARCHAR(80) NULL,
  battery_health INT NULL,
  source_type ENUM('supplier','customer','trade_in','other') NOT NULL DEFAULT 'supplier',
  supplier_id CHAR(36) NULL,
  purchased_from_customer_id CHAR(36) NULL,
  purchase_price DECIMAL(14,2) NOT NULL DEFAULT 0,
  sale_price DECIMAL(14,2) NOT NULL DEFAULT 0,
  currency ENUM('AFN','USD','PKR') NOT NULL DEFAULT 'AFN',
  warranty_months INT NOT NULL DEFAULT 0,
  warranty_type ENUM('shop','company','none') NOT NULL DEFAULT 'shop',
  status ENUM('in_stock','reserved','sold','in_repair','in_transit','returned','damaged','lost') NOT NULL DEFAULT 'in_stock',
  is_blacklisted TINYINT(1) NOT NULL DEFAULT 0,
  blacklist_reason VARCHAR(255) NULL,
  photo_path VARCHAR(255) NULL,
  notes TEXT NULL,
  stock_since DATE NOT NULL DEFAULT (CURRENT_DATE),
  created_by CHAR(36) NULL,
  sync_status ENUM('pending','synced','conflict') NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  is_deleted TINYINT(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  UNIQUE KEY uq_phones_imei1 (imei1),
  UNIQUE KEY uq_phones_imei2 (imei2),
  UNIQUE KEY uq_phones_barcode (barcode),
  KEY idx_phones_branch_status (branch_id, status),
  KEY idx_phones_brand_model (brand, model),
  KEY idx_phones_stock_since (stock_since),
  CONSTRAINT FK_Phones_Branches FOREIGN KEY (branch_id) REFERENCES branches (id),
  CONSTRAINT FK_Phones_Suppliers FOREIGN KEY (supplier_id) REFERENCES suppliers (id),
  CONSTRAINT FK_Phones_Customers FOREIGN KEY (purchased_from_customer_id) REFERENCES customers (id),
  CONSTRAINT FK_Phones_Users FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE SET NULL,
  CONSTRAINT CK_Phones_Prices CHECK (purchase_price >= 0 AND sale_price >= 0),
  CONSTRAINT CK_Phones_Warranty CHECK (warranty_months >= 0),
  CONSTRAINT CK_Phones_Battery CHECK (battery_health IS NULL OR (battery_health >= 0 AND battery_health <= 100))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------- Accessories: counted by quantity ----------
CREATE TABLE IF NOT EXISTS accessories (
  id CHAR(36) NOT NULL DEFAULT (UUID()),
  branch_id CHAR(36) NOT NULL,
  name VARCHAR(150) NOT NULL,
  category VARCHAR(80) NULL,
  barcode VARCHAR(80) NULL,
  purchase_price DECIMAL(14,2) NOT NULL DEFAULT 0,
  sale_price DECIMAL(14,2) NOT NULL DEFAULT 0,
  currency ENUM('AFN','USD','PKR') NOT NULL DEFAULT 'AFN',
  reorder_level INT NOT NULL DEFAULT 0,
  created_by CHAR(36) NULL,
  sync_status ENUM('pending','synced','conflict') NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  is_deleted TINYINT(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  UNIQUE KEY uq_accessories_barcode (barcode),
  KEY idx_accessories_branch (branch_id),
  KEY idx_accessories_name (name),
  CONSTRAINT FK_Accessories_Branches FOREIGN KEY (branch_id) REFERENCES branches (id),
  CONSTRAINT FK_Accessories_Users FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE SET NULL,
  CONSTRAINT CK_Accessories_Prices CHECK (purchase_price >= 0 AND sale_price >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS accessory_stock (
  id CHAR(36) NOT NULL DEFAULT (UUID()),
  branch_id CHAR(36) NOT NULL,
  accessory_id CHAR(36) NOT NULL,
  quantity INT NOT NULL DEFAULT 0,
  sync_status ENUM('pending','synced','conflict') NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  is_deleted TINYINT(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  UNIQUE KEY uq_accessory_stock_branch_item (branch_id, accessory_id),
  CONSTRAINT FK_AccessoryStock_Branches FOREIGN KEY (branch_id) REFERENCES branches (id),
  CONSTRAINT FK_AccessoryStock_Accessories FOREIGN KEY (accessory_id) REFERENCES accessories (id),
  CONSTRAINT CK_AccessoryStock_Qty CHECK (quantity >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------- Full history of every phone ----------
CREATE TABLE IF NOT EXISTS phone_history (
  id CHAR(36) NOT NULL DEFAULT (UUID()),
  phone_id CHAR(36) NOT NULL,
  branch_id CHAR(36) NULL,
  event_type ENUM('purchased','in_stock','reserved','sold','returned','repair','warranty','transferred','blacklisted','price_changed','other') NOT NULL,
  description VARCHAR(255) NULL,
  reference_type VARCHAR(50) NULL,
  reference_id CHAR(36) NULL,
  created_by CHAR(36) NULL,
  sync_status ENUM('pending','synced','conflict') NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  is_deleted TINYINT(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  KEY idx_phone_history_phone (phone_id, created_at),
  CONSTRAINT FK_PhoneHistory_Phones FOREIGN KEY (phone_id) REFERENCES phones (id),
  CONSTRAINT FK_PhoneHistory_Branches FOREIGN KEY (branch_id) REFERENCES branches (id),
  CONSTRAINT FK_PhoneHistory_Users FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------- Purchases from suppliers ----------
CREATE TABLE IF NOT EXISTS purchases (
  id CHAR(36) NOT NULL DEFAULT (UUID()),
  branch_id CHAR(36) NOT NULL,
  supplier_id CHAR(36) NOT NULL,
  invoice_no VARCHAR(60) NOT NULL,
  purchase_date DATE NOT NULL DEFAULT (CURRENT_DATE),
  currency ENUM('AFN','USD','PKR') NOT NULL DEFAULT 'AFN',
  exchange_rate DECIMAL(14,6) NOT NULL DEFAULT 1,
  total_amount DECIMAL(14,2) NOT NULL DEFAULT 0,
  paid_amount DECIMAL(14,2) NOT NULL DEFAULT 0,
  due_amount DECIMAL(14,2) GENERATED ALWAYS AS (total_amount - paid_amount) STORED,
  status ENUM('completed','voided') NOT NULL DEFAULT 'completed',
  notes TEXT NULL,
  created_by CHAR(36) NULL,
  sync_status ENUM('pending','synced','conflict') NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  is_deleted TINYINT(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  UNIQUE KEY uq_purchases_invoice (branch_id, supplier_id, invoice_no),
  KEY idx_purchases_branch_date (branch_id, purchase_date),
  CONSTRAINT FK_Purchases_Branches FOREIGN KEY (branch_id) REFERENCES branches (id),
  CONSTRAINT FK_Purchases_Suppliers FOREIGN KEY (supplier_id) REFERENCES suppliers (id),
  CONSTRAINT FK_Purchases_Users FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE SET NULL,
  CONSTRAINT CK_Purchases_Amounts CHECK (total_amount >= 0 AND paid_amount >= 0 AND exchange_rate > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS purchase_items (
  id CHAR(36) NOT NULL DEFAULT (UUID()),
  purchase_id CHAR(36) NOT NULL,
  phone_id CHAR(36) NULL,
  accessory_id CHAR(36) NULL,
  quantity INT NOT NULL DEFAULT 1,
  unit_cost DECIMAL(14,2) NOT NULL DEFAULT 0,
  line_total DECIMAL(14,2) GENERATED ALWAYS AS (quantity * unit_cost) STORED,
  sync_status ENUM('pending','synced','conflict') NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  is_deleted TINYINT(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  KEY idx_purchase_items_purchase (purchase_id),
  CONSTRAINT FK_PurchaseItems_Purchases FOREIGN KEY (purchase_id) REFERENCES purchases (id),
  CONSTRAINT FK_PurchaseItems_Phones FOREIGN KEY (phone_id) REFERENCES phones (id),
  CONSTRAINT FK_PurchaseItems_Accessories FOREIGN KEY (accessory_id) REFERENCES accessories (id),
  CONSTRAINT CK_PurchaseItems_Item CHECK (phone_id IS NOT NULL OR accessory_id IS NOT NULL),
  CONSTRAINT CK_PurchaseItems_Amounts CHECK (quantity > 0 AND unit_cost >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------- Sales ----------
CREATE TABLE IF NOT EXISTS sales (
  id CHAR(36) NOT NULL DEFAULT (UUID()),
  branch_id CHAR(36) NOT NULL,
  customer_id CHAR(36) NULL,
  invoice_no VARCHAR(60) NOT NULL,
  sale_date DATE NOT NULL DEFAULT (CURRENT_DATE),
  payment_type ENUM('cash','credit','installment','mixed') NOT NULL DEFAULT 'cash',
  currency ENUM('AFN','USD','PKR') NOT NULL DEFAULT 'AFN',
  exchange_rate DECIMAL(14,6) NOT NULL DEFAULT 1,
  subtotal DECIMAL(14,2) NOT NULL DEFAULT 0,
  discount_amount DECIMAL(14,2) NOT NULL DEFAULT 0,
  total_amount DECIMAL(14,2) NOT NULL DEFAULT 0,
  paid_amount DECIMAL(14,2) NOT NULL DEFAULT 0,
  due_amount DECIMAL(14,2) GENERATED ALWAYS AS (total_amount - paid_amount) STORED,
  warranty_until DATE NULL,
  qr_code VARCHAR(120) NULL,
  status ENUM('completed','voided','partially_returned','returned') NOT NULL DEFAULT 'completed',
  salesperson_id CHAR(36) NULL,
  notes TEXT NULL,
  created_by CHAR(36) NULL,
  sync_status ENUM('pending','synced','conflict') NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  is_deleted TINYINT(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  UNIQUE KEY uq_sales_invoice (branch_id, invoice_no),
  UNIQUE KEY uq_sales_qr (qr_code),
  KEY idx_sales_branch_date (branch_id, sale_date),
  KEY idx_sales_customer (customer_id),
  CONSTRAINT FK_Sales_Branches FOREIGN KEY (branch_id) REFERENCES branches (id),
  CONSTRAINT FK_Sales_Customers FOREIGN KEY (customer_id) REFERENCES customers (id),
  CONSTRAINT FK_Sales_Salesperson FOREIGN KEY (salesperson_id) REFERENCES users (id) ON DELETE SET NULL,
  CONSTRAINT FK_Sales_Users FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE SET NULL,
  CONSTRAINT CK_Sales_Amounts CHECK (subtotal >= 0 AND discount_amount >= 0 AND total_amount >= 0 AND paid_amount >= 0 AND exchange_rate > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS sale_items (
  id CHAR(36) NOT NULL DEFAULT (UUID()),
  sale_id CHAR(36) NOT NULL,
  phone_id CHAR(36) NULL,
  accessory_id CHAR(36) NULL,
  quantity INT NOT NULL DEFAULT 1,
  cost_price DECIMAL(14,2) NOT NULL DEFAULT 0,
  unit_price DECIMAL(14,2) NOT NULL DEFAULT 0,
  discount_percent DECIMAL(5,2) NOT NULL DEFAULT 0,
  line_total DECIMAL(14,2) GENERATED ALWAYS AS (quantity * unit_price * (1 - discount_percent / 100)) STORED,
  is_returned TINYINT(1) NOT NULL DEFAULT 0,
  sync_status ENUM('pending','synced','conflict') NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  is_deleted TINYINT(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  KEY idx_sale_items_sale (sale_id),
  KEY idx_sale_items_phone (phone_id),
  CONSTRAINT FK_SaleItems_Sales FOREIGN KEY (sale_id) REFERENCES sales (id),
  CONSTRAINT FK_SaleItems_Phones FOREIGN KEY (phone_id) REFERENCES phones (id),
  CONSTRAINT FK_SaleItems_Accessories FOREIGN KEY (accessory_id) REFERENCES accessories (id),
  CONSTRAINT CK_SaleItems_Item CHECK (phone_id IS NOT NULL OR accessory_id IS NOT NULL),
  CONSTRAINT CK_SaleItems_Amounts CHECK (quantity > 0 AND cost_price >= 0 AND unit_price >= 0 AND discount_percent >= 0 AND discount_percent <= 100)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------- Payments (money records only grow, never overwritten) ----------
CREATE TABLE IF NOT EXISTS customer_payments (
  id CHAR(36) NOT NULL DEFAULT (UUID()),
  branch_id CHAR(36) NOT NULL,
  customer_id CHAR(36) NOT NULL,
  sale_id CHAR(36) NULL,
  amount DECIMAL(14,2) NOT NULL,
  currency ENUM('AFN','USD','PKR') NOT NULL DEFAULT 'AFN',
  exchange_rate DECIMAL(14,6) NOT NULL DEFAULT 1,
  method ENUM('cash','bank','mobile_money','card','other') NOT NULL DEFAULT 'cash',
  paid_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  notes VARCHAR(255) NULL,
  received_by CHAR(36) NULL,
  sync_status ENUM('pending','synced','conflict') NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  is_deleted TINYINT(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  KEY idx_customer_payments_customer (customer_id, paid_at),
  CONSTRAINT FK_CustomerPayments_Branches FOREIGN KEY (branch_id) REFERENCES branches (id),
  CONSTRAINT FK_CustomerPayments_Customers FOREIGN KEY (customer_id) REFERENCES customers (id),
  CONSTRAINT FK_CustomerPayments_Sales FOREIGN KEY (sale_id) REFERENCES sales (id),
  CONSTRAINT FK_CustomerPayments_Users FOREIGN KEY (received_by) REFERENCES users (id) ON DELETE SET NULL,
  CONSTRAINT CK_CustomerPayments_Amount CHECK (amount > 0 AND exchange_rate > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS supplier_payments (
  id CHAR(36) NOT NULL DEFAULT (UUID()),
  branch_id CHAR(36) NOT NULL,
  supplier_id CHAR(36) NOT NULL,
  purchase_id CHAR(36) NULL,
  amount DECIMAL(14,2) NOT NULL,
  currency ENUM('AFN','USD','PKR') NOT NULL DEFAULT 'AFN',
  exchange_rate DECIMAL(14,6) NOT NULL DEFAULT 1,
  method ENUM('cash','bank','mobile_money','card','other') NOT NULL DEFAULT 'cash',
  paid_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  notes VARCHAR(255) NULL,
  paid_by CHAR(36) NULL,
  sync_status ENUM('pending','synced','conflict') NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  is_deleted TINYINT(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  KEY idx_supplier_payments_supplier (supplier_id, paid_at),
  CONSTRAINT FK_SupplierPayments_Branches FOREIGN KEY (branch_id) REFERENCES branches (id),
  CONSTRAINT FK_SupplierPayments_Suppliers FOREIGN KEY (supplier_id) REFERENCES suppliers (id),
  CONSTRAINT FK_SupplierPayments_Purchases FOREIGN KEY (purchase_id) REFERENCES purchases (id),
  CONSTRAINT FK_SupplierPayments_Users FOREIGN KEY (paid_by) REFERENCES users (id) ON DELETE SET NULL,
  CONSTRAINT CK_SupplierPayments_Amount CHECK (amount > 0 AND exchange_rate > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------- Installments ----------
CREATE TABLE IF NOT EXISTS installments (
  id CHAR(36) NOT NULL DEFAULT (UUID()),
  branch_id CHAR(36) NOT NULL,
  sale_id CHAR(36) NOT NULL,
  customer_id CHAR(36) NOT NULL,
  total_amount DECIMAL(14,2) NOT NULL,
  down_payment DECIMAL(14,2) NOT NULL DEFAULT 0,
  months INT NOT NULL,
  monthly_amount DECIMAL(14,2) NOT NULL,
  currency ENUM('AFN','USD','PKR') NOT NULL DEFAULT 'AFN',
  start_date DATE NOT NULL DEFAULT (CURRENT_DATE),
  guarantor_name VARCHAR(120) NULL,
  guarantor_phone VARCHAR(30) NULL,
  guarantor_national_id VARCHAR(50) NULL,
  status ENUM('active','completed','overdue','defaulted','cancelled') NOT NULL DEFAULT 'active',
  notes TEXT NULL,
  created_by CHAR(36) NULL,
  sync_status ENUM('pending','synced','conflict') NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  is_deleted TINYINT(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  KEY idx_installments_customer (customer_id),
  KEY idx_installments_status (branch_id, status),
  CONSTRAINT FK_Installments_Branches FOREIGN KEY (branch_id) REFERENCES branches (id),
  CONSTRAINT FK_Installments_Sales FOREIGN KEY (sale_id) REFERENCES sales (id),
  CONSTRAINT FK_Installments_Customers FOREIGN KEY (customer_id) REFERENCES customers (id),
  CONSTRAINT FK_Installments_Users FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE SET NULL,
  CONSTRAINT CK_Installments_Amounts CHECK (total_amount > 0 AND down_payment >= 0 AND months > 0 AND monthly_amount > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS installment_schedule (
  id CHAR(36) NOT NULL DEFAULT (UUID()),
  installment_id CHAR(36) NOT NULL,
  installment_no INT NOT NULL,
  due_date DATE NOT NULL,
  amount DECIMAL(14,2) NOT NULL,
  paid_amount DECIMAL(14,2) NOT NULL DEFAULT 0,
  remaining_amount DECIMAL(14,2) GENERATED ALWAYS AS (amount - paid_amount) STORED,
  status ENUM('pending','partially_paid','paid','overdue','waived') NOT NULL DEFAULT 'pending',
  reminder_sent_at TIMESTAMP NULL,
  sync_status ENUM('pending','synced','conflict') NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  is_deleted TINYINT(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  UNIQUE KEY uq_installment_schedule_no (installment_id, installment_no),
  KEY idx_installment_schedule_due (due_date, status),
  CONSTRAINT FK_InstallmentSchedule_Installments FOREIGN KEY (installment_id) REFERENCES installments (id),
  CONSTRAINT CK_InstallmentSchedule_Amounts CHECK (amount > 0 AND paid_amount >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS installment_payments (
  id CHAR(36) NOT NULL DEFAULT (UUID()),
  branch_id CHAR(36) NOT NULL,
  installment_id CHAR(36) NOT NULL,
  schedule_id CHAR(36) NULL,
  amount DECIMAL(14,2) NOT NULL,
  currency ENUM('AFN','USD','PKR') NOT NULL DEFAULT 'AFN',
  exchange_rate DECIMAL(14,6) NOT NULL DEFAULT 1,
  method ENUM('cash','bank','mobile_money','card','other') NOT NULL DEFAULT 'cash',
  paid_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  notes VARCHAR(255) NULL,
  received_by CHAR(36) NULL,
  sync_status ENUM('pending','synced','conflict') NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  is_deleted TINYINT(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  KEY idx_installment_payments_installment (installment_id, paid_at),
  CONSTRAINT FK_InstallmentPayments_Branches FOREIGN KEY (branch_id) REFERENCES branches (id),
  CONSTRAINT FK_InstallmentPayments_Installments FOREIGN KEY (installment_id) REFERENCES installments (id),
  CONSTRAINT FK_InstallmentPayments_Schedule FOREIGN KEY (schedule_id) REFERENCES installment_schedule (id),
  CONSTRAINT FK_InstallmentPayments_Users FOREIGN KEY (received_by) REFERENCES users (id) ON DELETE SET NULL,
  CONSTRAINT CK_InstallmentPayments_Amount CHECK (amount > 0 AND exchange_rate > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------- Trade-in / used phone bought from a customer ----------
CREATE TABLE IF NOT EXISTS trade_ins (
  id CHAR(36) NOT NULL DEFAULT (UUID()),
  branch_id CHAR(36) NOT NULL,
  customer_id CHAR(36) NOT NULL,
  phone_id CHAR(36) NOT NULL,
  sale_id CHAR(36) NULL,
  agreed_value DECIMAL(14,2) NOT NULL DEFAULT 0,
  currency ENUM('AFN','USD','PKR') NOT NULL DEFAULT 'AFN',
  condition_checklist JSON NULL,
  seller_national_id VARCHAR(50) NULL,
  notes TEXT NULL,
  created_by CHAR(36) NULL,
  sync_status ENUM('pending','synced','conflict') NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  is_deleted TINYINT(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  KEY idx_trade_ins_customer (customer_id),
  CONSTRAINT FK_TradeIns_Branches FOREIGN KEY (branch_id) REFERENCES branches (id),
  CONSTRAINT FK_TradeIns_Customers FOREIGN KEY (customer_id) REFERENCES customers (id),
  CONSTRAINT FK_TradeIns_Phones FOREIGN KEY (phone_id) REFERENCES phones (id),
  CONSTRAINT FK_TradeIns_Sales FOREIGN KEY (sale_id) REFERENCES sales (id),
  CONSTRAINT FK_TradeIns_Users FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE SET NULL,
  CONSTRAINT CK_TradeIns_Value CHECK (agreed_value >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------- Repairs ----------
CREATE TABLE IF NOT EXISTS repairs (
  id CHAR(36) NOT NULL DEFAULT (UUID()),
  branch_id CHAR(36) NOT NULL,
  customer_id CHAR(36) NOT NULL,
  phone_id CHAR(36) NULL,
  device_description VARCHAR(200) NOT NULL,
  imei VARCHAR(20) NULL,
  problem TEXT NOT NULL,
  estimate_amount DECIMAL(14,2) NOT NULL DEFAULT 0,
  final_amount DECIMAL(14,2) NOT NULL DEFAULT 0,
  paid_amount DECIMAL(14,2) NOT NULL DEFAULT 0,
  currency ENUM('AFN','USD','PKR') NOT NULL DEFAULT 'AFN',
  status ENUM('received','in_progress','waiting_parts','ready','delivered','cancelled') NOT NULL DEFAULT 'received',
  technician_id CHAR(36) NULL,
  received_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  promised_date DATE NULL,
  delivered_at TIMESTAMP NULL,
  repair_warranty_days INT NOT NULL DEFAULT 0,
  notes TEXT NULL,
  created_by CHAR(36) NULL,
  sync_status ENUM('pending','synced','conflict') NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  is_deleted TINYINT(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  KEY idx_repairs_branch_status (branch_id, status),
  KEY idx_repairs_customer (customer_id),
  KEY idx_repairs_imei (imei),
  CONSTRAINT FK_Repairs_Branches FOREIGN KEY (branch_id) REFERENCES branches (id),
  CONSTRAINT FK_Repairs_Customers FOREIGN KEY (customer_id) REFERENCES customers (id),
  CONSTRAINT FK_Repairs_Phones FOREIGN KEY (phone_id) REFERENCES phones (id),
  CONSTRAINT FK_Repairs_Technician FOREIGN KEY (technician_id) REFERENCES users (id) ON DELETE SET NULL,
  CONSTRAINT FK_Repairs_Users FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE SET NULL,
  CONSTRAINT CK_Repairs_Amounts CHECK (estimate_amount >= 0 AND final_amount >= 0 AND paid_amount >= 0 AND repair_warranty_days >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS repair_photos (
  id CHAR(36) NOT NULL DEFAULT (UUID()),
  repair_id CHAR(36) NOT NULL,
  photo_path VARCHAR(255) NOT NULL,
  photo_type ENUM('before','after','other') NOT NULL DEFAULT 'before',
  sync_status ENUM('pending','synced','conflict') NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  is_deleted TINYINT(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  KEY idx_repair_photos_repair (repair_id),
  CONSTRAINT FK_RepairPhotos_Repairs FOREIGN KEY (repair_id) REFERENCES repairs (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS repair_parts (
  id CHAR(36) NOT NULL DEFAULT (UUID()),
  repair_id CHAR(36) NOT NULL,
  accessory_id CHAR(36) NULL,
  part_name VARCHAR(150) NOT NULL,
  quantity INT NOT NULL DEFAULT 1,
  unit_cost DECIMAL(14,2) NOT NULL DEFAULT 0,
  unit_price DECIMAL(14,2) NOT NULL DEFAULT 0,
  sync_status ENUM('pending','synced','conflict') NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  is_deleted TINYINT(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  KEY idx_repair_parts_repair (repair_id),
  CONSTRAINT FK_RepairParts_Repairs FOREIGN KEY (repair_id) REFERENCES repairs (id),
  CONSTRAINT FK_RepairParts_Accessories FOREIGN KEY (accessory_id) REFERENCES accessories (id),
  CONSTRAINT CK_RepairParts_Amounts CHECK (quantity > 0 AND unit_cost >= 0 AND unit_price >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------- Warranty claims ----------
CREATE TABLE IF NOT EXISTS warranty_claims (
  id CHAR(36) NOT NULL DEFAULT (UUID()),
  branch_id CHAR(36) NOT NULL,
  phone_id CHAR(36) NOT NULL,
  customer_id CHAR(36) NULL,
  sale_id CHAR(36) NULL,
  claim_date DATE NOT NULL DEFAULT (CURRENT_DATE),
  warranty_until DATE NULL,
  problem TEXT NOT NULL,
  resolution TEXT NULL,
  cost_amount DECIMAL(14,2) NOT NULL DEFAULT 0,
  status ENUM('open','in_progress','resolved','rejected') NOT NULL DEFAULT 'open',
  created_by CHAR(36) NULL,
  sync_status ENUM('pending','synced','conflict') NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  is_deleted TINYINT(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  KEY idx_warranty_claims_phone (phone_id),
  KEY idx_warranty_claims_status (branch_id, status),
  CONSTRAINT FK_WarrantyClaims_Branches FOREIGN KEY (branch_id) REFERENCES branches (id),
  CONSTRAINT FK_WarrantyClaims_Phones FOREIGN KEY (phone_id) REFERENCES phones (id),
  CONSTRAINT FK_WarrantyClaims_Customers FOREIGN KEY (customer_id) REFERENCES customers (id),
  CONSTRAINT FK_WarrantyClaims_Sales FOREIGN KEY (sale_id) REFERENCES sales (id),
  CONSTRAINT FK_WarrantyClaims_Users FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE SET NULL,
  CONSTRAINT CK_WarrantyClaims_Cost CHECK (cost_amount >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------- Transfers between branches ----------
CREATE TABLE IF NOT EXISTS branch_transfers (
  id CHAR(36) NOT NULL DEFAULT (UUID()),
  from_branch_id CHAR(36) NOT NULL,
  to_branch_id CHAR(36) NOT NULL,
  status ENUM('in_transit','received','cancelled') NOT NULL DEFAULT 'in_transit',
  sent_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  received_at TIMESTAMP NULL,
  sent_by CHAR(36) NULL,
  received_by CHAR(36) NULL,
  notes TEXT NULL,
  sync_status ENUM('pending','synced','conflict') NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  is_deleted TINYINT(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  KEY idx_branch_transfers_from (from_branch_id, status),
  KEY idx_branch_transfers_to (to_branch_id, status),
  CONSTRAINT FK_BranchTransfers_From FOREIGN KEY (from_branch_id) REFERENCES branches (id),
  CONSTRAINT FK_BranchTransfers_To FOREIGN KEY (to_branch_id) REFERENCES branches (id),
  CONSTRAINT FK_BranchTransfers_SentBy FOREIGN KEY (sent_by) REFERENCES users (id) ON DELETE SET NULL,
  CONSTRAINT FK_BranchTransfers_ReceivedBy FOREIGN KEY (received_by) REFERENCES users (id) ON DELETE SET NULL,
  CONSTRAINT CK_BranchTransfers_Branches CHECK (from_branch_id <> to_branch_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS branch_transfer_items (
  id CHAR(36) NOT NULL DEFAULT (UUID()),
  transfer_id CHAR(36) NOT NULL,
  phone_id CHAR(36) NULL,
  accessory_id CHAR(36) NULL,
  quantity INT NOT NULL DEFAULT 1,
  is_received TINYINT(1) NOT NULL DEFAULT 0,
  sync_status ENUM('pending','synced','conflict') NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  is_deleted TINYINT(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  UNIQUE KEY uq_transfer_items_phone (transfer_id, phone_id),
  KEY idx_transfer_items_transfer (transfer_id),
  CONSTRAINT FK_TransferItems_Transfers FOREIGN KEY (transfer_id) REFERENCES branch_transfers (id),
  CONSTRAINT FK_TransferItems_Phones FOREIGN KEY (phone_id) REFERENCES phones (id),
  CONSTRAINT FK_TransferItems_Accessories FOREIGN KEY (accessory_id) REFERENCES accessories (id),
  CONSTRAINT CK_TransferItems_Item CHECK (phone_id IS NOT NULL OR accessory_id IS NOT NULL),
  CONSTRAINT CK_TransferItems_Qty CHECK (quantity > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------- Stock count by scanning IMEI ----------
CREATE TABLE IF NOT EXISTS stock_counts (
  id CHAR(36) NOT NULL DEFAULT (UUID()),
  branch_id CHAR(36) NOT NULL,
  count_date DATE NOT NULL DEFAULT (CURRENT_DATE),
  status ENUM('in_progress','completed','cancelled') NOT NULL DEFAULT 'in_progress',
  counted_by CHAR(36) NULL,
  notes TEXT NULL,
  sync_status ENUM('pending','synced','conflict') NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  is_deleted TINYINT(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  KEY idx_stock_counts_branch (branch_id, count_date),
  CONSTRAINT FK_StockCounts_Branches FOREIGN KEY (branch_id) REFERENCES branches (id),
  CONSTRAINT FK_StockCounts_Users FOREIGN KEY (counted_by) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS stock_count_items (
  id CHAR(36) NOT NULL DEFAULT (UUID()),
  stock_count_id CHAR(36) NOT NULL,
  phone_id CHAR(36) NOT NULL,
  result ENUM('found','missing','extra') NOT NULL DEFAULT 'found',
  scanned_at TIMESTAMP NULL,
  sync_status ENUM('pending','synced','conflict') NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  is_deleted TINYINT(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  UNIQUE KEY uq_stock_count_items_phone (stock_count_id, phone_id),
  CONSTRAINT FK_StockCountItems_Counts FOREIGN KEY (stock_count_id) REFERENCES stock_counts (id),
  CONSTRAINT FK_StockCountItems_Phones FOREIGN KEY (phone_id) REFERENCES phones (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------- Expenses and Day Close ----------
CREATE TABLE IF NOT EXISTS expenses (
  id CHAR(36) NOT NULL DEFAULT (UUID()),
  branch_id CHAR(36) NOT NULL,
  title VARCHAR(150) NOT NULL,
  category VARCHAR(80) NULL,
  amount DECIMAL(14,2) NOT NULL,
  currency ENUM('AFN','USD','PKR') NOT NULL DEFAULT 'AFN',
  exchange_rate DECIMAL(14,6) NOT NULL DEFAULT 1,
  expense_date DATE NOT NULL DEFAULT (CURRENT_DATE),
  notes TEXT NULL,
  created_by CHAR(36) NULL,
  sync_status ENUM('pending','synced','conflict') NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  is_deleted TINYINT(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  KEY idx_expenses_branch_date (branch_id, expense_date),
  CONSTRAINT FK_Expenses_Branches FOREIGN KEY (branch_id) REFERENCES branches (id),
  CONSTRAINT FK_Expenses_Users FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE SET NULL,
  CONSTRAINT CK_Expenses_Amount CHECK (amount > 0 AND exchange_rate > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS day_closes (
  id CHAR(36) NOT NULL DEFAULT (UUID()),
  branch_id CHAR(36) NOT NULL,
  close_date DATE NOT NULL,
  expected_cash DECIMAL(14,2) NOT NULL DEFAULT 0,
  counted_cash DECIMAL(14,2) NOT NULL DEFAULT 0,
  difference_amount DECIMAL(14,2) GENERATED ALWAYS AS (counted_cash - expected_cash) STORED,
  notes TEXT NULL,
  closed_by CHAR(36) NULL,
  closed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  sync_status ENUM('pending','synced','conflict') NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  is_deleted TINYINT(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  UNIQUE KEY uq_day_closes_branch_date (branch_id, close_date),
  CONSTRAINT FK_DayCloses_Branches FOREIGN KEY (branch_id) REFERENCES branches (id),
  CONSTRAINT FK_DayCloses_Users FOREIGN KEY (closed_by) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------- Approvals: below-cost sale, big discount, void, delete ----------
CREATE TABLE IF NOT EXISTS approval_requests (
  id CHAR(36) NOT NULL DEFAULT (UUID()),
  branch_id CHAR(36) NOT NULL,
  request_type ENUM('below_cost','large_discount','void_sale','delete_record','price_change','other') NOT NULL,
  reference_type VARCHAR(50) NULL,
  reference_id CHAR(36) NULL,
  reason VARCHAR(255) NULL,
  status ENUM('pending','approved','rejected') NOT NULL DEFAULT 'pending',
  requested_by CHAR(36) NULL,
  decided_by CHAR(36) NULL,
  decided_at TIMESTAMP NULL,
  sync_status ENUM('pending','synced','conflict') NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  is_deleted TINYINT(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  KEY idx_approvals_branch_status (branch_id, status),
  CONSTRAINT FK_Approvals_Branches FOREIGN KEY (branch_id) REFERENCES branches (id),
  CONSTRAINT FK_Approvals_RequestedBy FOREIGN KEY (requested_by) REFERENCES users (id) ON DELETE SET NULL,
  CONSTRAINT FK_Approvals_DecidedBy FOREIGN KEY (decided_by) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------- Audit log ----------
CREATE TABLE IF NOT EXISTS audit_logs (
  id CHAR(36) NOT NULL DEFAULT (UUID()),
  branch_id CHAR(36) NULL,
  user_id CHAR(36) NULL,
  action VARCHAR(100) NOT NULL,
  entity_type VARCHAR(50) NULL,
  entity_id CHAR(36) NULL,
  details JSON NULL,
  sync_status ENUM('pending','synced','conflict') NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  is_deleted TINYINT(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  KEY idx_audit_logs_branch_time (branch_id, created_at),
  KEY idx_audit_logs_entity (entity_type, entity_id),
  CONSTRAINT FK_AuditLogs_Branches FOREIGN KEY (branch_id) REFERENCES branches (id),
  CONSTRAINT FK_AuditLogs_Users FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------- Sync queue: offline changes waiting for internet ----------
CREATE TABLE IF NOT EXISTS sync_queue (
  id CHAR(36) NOT NULL DEFAULT (UUID()),
  branch_id CHAR(36) NULL,
  entity_type VARCHAR(50) NOT NULL,
  entity_id CHAR(36) NOT NULL,
  operation ENUM('insert','update','delete') NOT NULL,
  payload JSON NULL,
  status ENUM('pending','sent','failed','conflict') NOT NULL DEFAULT 'pending',
  attempts INT NOT NULL DEFAULT 0,
  last_error TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  is_deleted TINYINT(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  KEY idx_sync_queue_status (status, created_at),
  KEY idx_sync_queue_entity (entity_type, entity_id),
  CONSTRAINT FK_SyncQueue_Branches FOREIGN KEY (branch_id) REFERENCES branches (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------- Useful views ----------
CREATE OR REPLACE VIEW vw_available_phones AS
SELECT p.*, b.name AS branch_name,
       DATEDIFF(CURRENT_DATE, p.stock_since) AS days_in_stock
FROM phones p
JOIN branches b ON b.id = p.branch_id
WHERE p.status = 'in_stock' AND p.is_deleted = 0 AND p.is_blacklisted = 0;

CREATE OR REPLACE VIEW vw_overdue_installments AS
SELECT s.*, i.customer_id, i.branch_id, c.full_name AS customer_name, c.phone AS customer_phone
FROM installment_schedule s
JOIN installments i ON i.id = s.installment_id
JOIN customers c ON c.id = i.customer_id
WHERE s.status IN ('pending','partially_paid','overdue')
  AND s.due_date < CURRENT_DATE AND s.is_deleted = 0;

CREATE OR REPLACE VIEW vw_stock_value_by_branch AS
SELECT branch_id, COUNT(*) AS phones_count,
       SUM(purchase_price) AS stock_cost_value,
       SUM(sale_price) AS stock_sale_value
FROM phones
WHERE status = 'in_stock' AND is_deleted = 0
GROUP BY branch_id;

-- ---------- First data: Main Branch and default settings ----------
INSERT INTO branches (name, code, is_main)
SELECT 'Main Branch', 'MAIN', 1
WHERE NOT EXISTS (SELECT 1 FROM branches WHERE code = 'MAIN');

INSERT INTO settings (branch_id, setting_key, setting_value)
SELECT NULL, 'shop_name', 'Mobile Shop'
WHERE NOT EXISTS (SELECT 1 FROM settings WHERE branch_id IS NULL AND setting_key = 'shop_name');

INSERT INTO settings (branch_id, setting_key, setting_value)
SELECT NULL, 'default_currency', 'AFN'
WHERE NOT EXISTS (SELECT 1 FROM settings WHERE branch_id IS NULL AND setting_key = 'default_currency');

INSERT INTO settings (branch_id, setting_key, setting_value)
SELECT NULL, 'default_language', 'ps'
WHERE NOT EXISTS (SELECT 1 FROM settings WHERE branch_id IS NULL AND setting_key = 'default_language');

INSERT INTO settings (branch_id, setting_key, setting_value)
SELECT NULL, 'edition', 'standard'
WHERE NOT EXISTS (SELECT 1 FROM settings WHERE branch_id IS NULL AND setting_key = 'edition');

-- ---------- Check: how many tables were made ----------
SELECT COUNT(*) AS tables_count
FROM information_schema.TABLES
WHERE TABLE_SCHEMA = 'mobile_shop_db' AND TABLE_TYPE = 'BASE TABLE';

SHOW TABLES;
