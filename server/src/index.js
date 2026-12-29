'use strict';

require('dotenv').config();

const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const mysql = require('mysql2/promise');
const crypto = require('crypto');

const PORT = Number(process.env.PORT || 5001);
const JWT_SECRET = process.env.JWT_SECRET || 'dev-only-secret-change-in-env';
if (!process.env.JWT_SECRET || process.env.JWT_SECRET.includes('change-this')) {
  console.warn('WARNING: set a long random JWT_SECRET in server/.env');
}

const pool = mysql.createPool({
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'mobile_shop_db',
  waitForConnections: true,
  connectionLimit: 10,
  charset: 'utf8mb4',
  // Local MySQL caching_sha2_password full auth after a MySQL restart.
  allowPublicKeyRetrieval: true,
});

const app = express();
app.use(cors({ origin: [/^http:\/\/localhost:\d+$/, /^http:\/\/127\.0\.0\.1:\d+$/] }));
app.use(express.json({ limit: '1mb' }));

const DUMMY_HASH = bcrypt.hashSync('dummy-password-for-timing', 10);
const loginAttempts = new Map();

function publicUser(row) {
  return {
    id: row.id,
    branch_id: row.branch_id,
    branch_name: row.branch_name || null,
    full_name: row.full_name,
    username: row.username,
    role: row.role,
  };
}

function signToken(user) {
  return jwt.sign(
    { sub: user.id, username: user.username, role: user.role, branch_id: user.branch_id, tv: user.token_version },
    JWT_SECRET,
    { expiresIn: '30d' }
  );
}

async function audit(branchId, userId, action, entityType, entityId, details) {
  try {
    await pool.query(
      'INSERT INTO audit_logs (id, branch_id, user_id, action, entity_type, entity_id, details) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [crypto.randomUUID(), branchId || null, userId || null, action, entityType || null, entityId || null,
       details ? JSON.stringify(details) : null]
    );
  } catch (err) {
    console.error('audit failed:', err.message);
  }
}

async function authRequired(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    if (!token) return res.status(401).json({ error: 'unauthorized' });
    const payload = jwt.verify(token, JWT_SECRET);
    const [rows] = await pool.query(
      `SELECT u.*, b.name AS branch_name FROM users u
       LEFT JOIN branches b ON b.id = u.branch_id
       WHERE u.id = ? AND u.is_deleted = 0 AND u.is_active = 1 LIMIT 1`,
      [payload.sub]
    );
    const user = rows[0];
    if (!user || Number(payload.tv || 0) !== Number(user.token_version)) {
      return res.status(401).json({ error: 'unauthorized' });
    }
    req.user = user;
    return next();
  } catch (err) {
    return res.status(401).json({ error: 'unauthorized' });
  }
}

function branchScope(user) {
  // Main admin sees every branch; everyone else only their own.
  if (user.role === 'main_admin') return { sql: '', params: [] };
  return { sql: ' AND branch_id = ?', params: [user.branch_id] };
}

app.get('/api/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ ok: true, db: 'connected', service: 'mobile-shop', version: '0.5.9-print-fix' });
  } catch (err) {
    res.status(500).json({ ok: false, db: 'not connected', error: err.code || err.message });
  }
});

app.get('/api/setup/status', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT COUNT(*) AS c FROM users WHERE is_deleted = 0');
    res.json({ needsSetup: Number(rows[0].c) === 0 });
  } catch (err) {
    res.status(500).json({ error: 'db_error', message: err.code || err.message });
  }
});

app.post('/api/setup/first-admin', async (req, res) => {
  const fullName = String(req.body.full_name || '').trim();
  const username = String(req.body.username || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  if (!fullName || !username || password.length < 4) {
    return res.status(400).json({ error: 'invalid_input' });
  }
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [existing] = await conn.query('SELECT COUNT(*) AS c FROM users WHERE is_deleted = 0 FOR UPDATE');
    if (Number(existing[0].c) > 0) {
      await conn.rollback();
      return res.status(409).json({ error: 'already_setup' });
    }
    const [branches] = await conn.query(
      "SELECT id, name FROM branches WHERE code = 'MAIN' AND is_deleted = 0 LIMIT 1"
    );
    let branch = branches[0];
    if (!branch) {
      const branchId = crypto.randomUUID();
      await conn.query(
        "INSERT INTO branches (id, name, code, is_main) VALUES (?, 'Main Branch', 'MAIN', 1)",
        [branchId]
      );
      branch = { id: branchId, name: 'Main Branch' };
    }
    const userId = crypto.randomUUID();
    const hash = await bcrypt.hash(password, 10);
    await conn.query(
      `INSERT INTO users (id, branch_id, full_name, username, password_hash, role)
       VALUES (?, ?, ?, ?, ?, 'main_admin')`,
      [userId, branch.id, fullName, username, hash]
    );
    await conn.commit();
    const user = {
      id: userId, branch_id: branch.id, branch_name: branch.name,
      full_name: fullName, username, role: 'main_admin', token_version: 0,
    };
    await audit(branch.id, userId, 'setup.first_admin', 'users', userId, { username });
    return res.status(201).json({ token: signToken(user), user: publicUser(user) });
  } catch (err) {
    await conn.rollback();
    if (err.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: 'username_taken' });
    console.error(err);
    return res.status(500).json({ error: 'db_error', message: err.code || err.message });
  } finally {
    conn.release();
  }
});

app.post('/api/auth/login', async (req, res) => {
  const username = String(req.body.username || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  if (!username || !password) return res.status(400).json({ error: 'invalid_input' });

  const key = `${req.ip}:${username}`;
  const now = Date.now();
  const attempts = (loginAttempts.get(key) || []).filter((t) => now - t < 10 * 60 * 1000);
  if (attempts.length >= 10) return res.status(429).json({ error: 'too_many_attempts' });

  try {
    const [rows] = await pool.query(
      `SELECT u.*, b.name AS branch_name FROM users u
       LEFT JOIN branches b ON b.id = u.branch_id
       WHERE u.username = ? AND u.is_deleted = 0 AND u.is_active = 1 LIMIT 1`,
      [username]
    );
    const user = rows[0];
    const ok = await bcrypt.compare(password, user ? user.password_hash : DUMMY_HASH);
    if (!user || !ok) {
      attempts.push(now);
      loginAttempts.set(key, attempts);
      return res.status(401).json({ error: 'invalid_credentials' });
    }
    loginAttempts.delete(key);
    await audit(user.branch_id, user.id, 'auth.login', 'users', user.id, null);
    return res.json({ token: signToken(user), user: publicUser(user) });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'db_error', message: err.code || err.message });
  }
});

app.get('/api/auth/me', authRequired, (req, res) => {
  res.json({ user: publicUser(req.user) });
});

app.get('/api/dashboard/summary', authRequired, async (req, res) => {
  try {
    const scope = branchScope(req.user);
    const one = async (sql, params) => {
      const [rows] = await pool.query(sql, params);
      return rows[0];
    };
    const [stock, accessories, salesToday, overdue, repairs, customers, branches] = await Promise.all([
      one(`SELECT COUNT(*) AS phones_in_stock,
                  COALESCE(SUM(CASE WHEN currency = 'AFN' THEN sale_price ELSE 0 END), 0) AS stock_sale_value
           FROM phones WHERE status = 'in_stock' AND is_deleted = 0${scope.sql}`, scope.params),
      one(`SELECT COUNT(DISTINCT a.id) AS accessories_count,
                  COALESCE(SUM(st.quantity), 0) AS accessories_qty
           FROM accessories a
           LEFT JOIN accessory_stock st ON st.accessory_id = a.id AND st.branch_id = a.branch_id AND st.is_deleted = 0
           WHERE a.is_deleted = 0${scope.sql ? ' AND a.branch_id = ?' : ''}`, scope.params),
      one(`SELECT COUNT(*) AS sales_today_count,
                  COALESCE(SUM(total_amount * exchange_rate), 0) AS sales_today_amount_afn
           FROM sales WHERE sale_date = CURRENT_DATE AND status <> 'voided' AND is_deleted = 0${scope.sql}`, scope.params),
      one(`SELECT COUNT(*) AS overdue_count, COALESCE(SUM(remaining_amount), 0) AS overdue_amount
           FROM vw_overdue_installments WHERE 1 = 1${scope.sql}`, scope.params),
      one(`SELECT COUNT(*) AS repairs_pending FROM repairs
           WHERE status IN ('received','in_progress','waiting_parts','ready') AND is_deleted = 0${scope.sql}`, scope.params),
      one(`SELECT COUNT(*) AS customers_count FROM customers WHERE is_deleted = 0${scope.sql}`, scope.params),
      one(`SELECT COUNT(*) AS branches_count FROM branches WHERE is_deleted = 0 AND is_active = 1`, []),
    ]);
    res.json({
      phones_in_stock: Number(stock.phones_in_stock),
      accessories_count: Number(accessories.accessories_count),
      accessories_qty: Number(accessories.accessories_qty),
      stock_sale_value: Number(stock.stock_sale_value),
      sales_today_count: Number(salesToday.sales_today_count),
      sales_today_amount_afn: Number(salesToday.sales_today_amount_afn),
      overdue_installments_count: Number(overdue.overdue_count),
      overdue_installments_amount: Number(overdue.overdue_amount),
      repairs_pending: Number(repairs.repairs_pending),
      customers_count: Number(customers.customers_count),
      branches_count: Number(branches.branches_count),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'db_error', message: err.code || err.message });
  }
});

// ---------- Phones / stock by IMEI ----------
const PHONE_CONDITIONS = ['new', 'used', 'refurbished'];
const PHONE_STATUSES = ['in_stock', 'reserved', 'sold', 'in_repair', 'in_transit', 'returned', 'damaged', 'lost'];
const CURRENCIES = ['AFN', 'USD', 'PKR'];
const WARRANTY_TYPES = ['shop', 'company', 'none'];

function canManagePhones(user) {
  return user.role === 'main_admin' || user.role === 'branch_admin';
}

function cleanPhoneInput(body) {
  const str = (v, max) => {
    const s = String(v ?? '').trim();
    return s ? s.slice(0, max) : null;
  };
  const intOrNull = (v) => {
    if (v === '' || v === null || v === undefined) return null;
    const n = Number(v);
    return Number.isFinite(n) ? Math.trunc(n) : NaN;
  };
  const money = (v) => {
    const n = Number(v ?? 0);
    return Number.isFinite(n) ? Math.round(n * 100) / 100 : NaN;
  };
  return {
    brand: str(body.brand, 80),
    model: str(body.model, 120),
    ram_gb: intOrNull(body.ram_gb),
    storage_gb: intOrNull(body.storage_gb),
    color: str(body.color, 60),
    phone_condition: PHONE_CONDITIONS.includes(body.phone_condition) ? body.phone_condition : 'new',
    imei1: str(body.imei1, 20),
    barcode: str(body.barcode, 64),
    imei2: str(body.imei2, 20),
    serial_no: str(body.serial_no, 80),
    battery_health: intOrNull(body.battery_health),
    purchase_price: money(body.purchase_price),
    sale_price: money(body.sale_price),
    currency: CURRENCIES.includes(body.currency) ? body.currency : 'AFN',
    warranty_months: intOrNull(body.warranty_months) ?? 0,
    warranty_type: WARRANTY_TYPES.includes(body.warranty_type) ? body.warranty_type : 'shop',
    status: PHONE_STATUSES.includes(body.status) ? body.status : 'in_stock',
    notes: str(body.notes, 1000),
  };
}

function validatePhone(p) {
  if (!p.brand || !p.model || !p.imei1) return 'invalid_input';
  if (!/^[A-Za-z0-9-]{8,20}$/.test(p.imei1)) return 'invalid_imei';
  if (p.imei2 && !/^[A-Za-z0-9-]{8,20}$/.test(p.imei2)) return 'invalid_imei';
  if (p.imei2 && p.imei2 === p.imei1) return 'invalid_imei';
  if (p.barcode && !/^[A-Za-z0-9-]{4,64}$/.test(p.barcode)) return 'invalid_barcode';
  if ([p.ram_gb, p.storage_gb, p.battery_health, p.warranty_months].some((n) => Number.isNaN(n))) return 'invalid_input';
  if (p.battery_health !== null && (p.battery_health < 0 || p.battery_health > 100)) return 'invalid_input';
  if (Number.isNaN(p.purchase_price) || Number.isNaN(p.sale_price) || p.purchase_price < 0 || p.sale_price < 0) return 'invalid_input';
  if (p.sale_price > 0 && p.sale_price < p.purchase_price) return 'sale_below_cost';
  return null;
}

async function findImeiConflict(imei1, imei2, excludeId, barcode) {
  const imeis = [imei1, imei2].filter(Boolean);
  if (!imeis.length && !barcode) return null;
  const marks = imeis.map(() => '?').join(',');
  const [rows] = await pool.query(
    `SELECT id, brand, model, status, is_blacklisted, blacklist_reason, is_deleted,
            (barcode IS NOT NULL AND barcode = ?) AS barcode_match
     FROM phones WHERE ((imei1 IN (${marks}) OR imei2 IN (${marks})) OR (barcode IS NOT NULL AND barcode = ?))
       AND id <> ? LIMIT 1`,
    [barcode || '', ...imeis, ...imeis, barcode || '', excludeId || '']
  );
  return rows[0] || null;
}

async function phoneHistory(phoneId, branchId, userId, eventType, description) {
  try {
    await pool.query(
      'INSERT INTO phone_history (id, phone_id, branch_id, event_type, description, created_by) VALUES (?, ?, ?, ?, ?, ?)',
      [crypto.randomUUID(), phoneId, branchId || null, eventType, description || null, userId || null]
    );
  } catch (err) {
    console.error('phone history failed:', err.message);
  }
}

app.get('/api/phones', authRequired, async (req, res) => {
  try {
    const scope = branchScope(req.user);
    const where = ['p.is_deleted = 0'];
    const params = [];
    if (scope.sql) {
      where.push('p.branch_id = ?');
      params.push(req.user.branch_id);
    }
    const search = String(req.query.search || '').trim();
    if (search) {
      where.push('(p.brand LIKE ? OR p.model LIKE ? OR p.imei1 LIKE ? OR p.imei2 LIKE ? OR p.barcode LIKE ? OR p.serial_no LIKE ? OR p.color LIKE ?)');
      const like = `%${search}%`;
      params.push(like, like, like, like, like, like, like);
    }
    if (PHONE_STATUSES.includes(req.query.status)) {
      where.push('p.status = ?');
      params.push(req.query.status);
    }
    if (PHONE_CONDITIONS.includes(req.query.condition)) {
      where.push('p.phone_condition = ?');
      params.push(req.query.condition);
    }
    const [rows] = await pool.query(
      `SELECT p.*, b.name AS branch_name FROM phones p
       LEFT JOIN branches b ON b.id = p.branch_id
       WHERE ${where.join(' AND ')}
       ORDER BY p.created_at DESC, p.id DESC LIMIT 500`,
      params
    );
    const hideCost = req.user.role === 'cashier';
    res.json({
      phones: rows.map((r) => ({
        ...r,
        ram_gb: r.ram_gb === null ? null : Number(r.ram_gb),
        storage_gb: r.storage_gb === null ? null : Number(r.storage_gb),
        battery_health: r.battery_health === null ? null : Number(r.battery_health),
        warranty_months: Number(r.warranty_months),
        purchase_price: hideCost ? null : Number(r.purchase_price),
        sale_price: Number(r.sale_price),
        is_blacklisted: Number(r.is_blacklisted),
      })),
      can_manage: canManagePhones(req.user),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'db_error', message: err.code || err.message });
  }
});

app.post('/api/phones', authRequired, async (req, res) => {
  if (!canManagePhones(req.user)) return res.status(403).json({ error: 'forbidden' });
  const p = cleanPhoneInput(req.body || {});
  const invalid = validatePhone(p);
  if (invalid) return res.status(400).json({ error: invalid });
  try {
    const conflict = await findImeiConflict(p.imei1, p.imei2, null, p.barcode);
    if (conflict) {
      return res.status(409).json({
        error: conflict.is_blacklisted ? 'imei_blacklisted' : (Number(conflict.barcode_match) ? 'barcode_exists' : 'imei_exists'),
        phone: { brand: conflict.brand, model: conflict.model, status: conflict.status },
      });
    }
    const id = crypto.randomUUID();
    await pool.query(
      `INSERT INTO phones
       (id, branch_id, brand, model, ram_gb, storage_gb, color, phone_condition, imei1, imei2, barcode, serial_no,
        battery_health, purchase_price, sale_price, currency, warranty_months, warranty_type, status, notes, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, req.user.branch_id, p.brand, p.model, p.ram_gb, p.storage_gb, p.color, p.phone_condition,
       p.imei1, p.imei2, p.barcode, p.serial_no, p.battery_health, p.purchase_price, p.sale_price, p.currency,
       p.warranty_months, p.warranty_type, p.status, p.notes, req.user.id]
    );
    await phoneHistory(id, req.user.branch_id, req.user.id, 'in_stock', `${p.brand} ${p.model} · IMEI ${p.imei1}`);
    await audit(req.user.branch_id, req.user.id, 'phones.create', 'phones', id, { brand: p.brand, model: p.model, imei1: p.imei1 });
    return res.status(201).json({ id });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: String(err.message).includes('barcode') ? 'barcode_exists' : 'imei_exists' });
    console.error(err);
    return res.status(500).json({ error: 'db_error', message: err.code || err.message });
  }
});

app.put('/api/phones/:id', authRequired, async (req, res) => {
  if (!canManagePhones(req.user)) return res.status(403).json({ error: 'forbidden' });
  const p = cleanPhoneInput(req.body || {});
  const invalid = validatePhone(p);
  if (invalid) return res.status(400).json({ error: invalid });
  try {
    const scope = branchScope(req.user);
    const [rows] = await pool.query(
      `SELECT * FROM phones WHERE id = ? AND is_deleted = 0${scope.sql} LIMIT 1`,
      [req.params.id, ...scope.params]
    );
    const existing = rows[0];
    if (!existing) return res.status(404).json({ error: 'not_found' });
    const conflict = await findImeiConflict(p.imei1, p.imei2, req.params.id, p.barcode);
    if (conflict) {
      return res.status(409).json({
        error: conflict.is_blacklisted ? 'imei_blacklisted' : (Number(conflict.barcode_match) ? 'barcode_exists' : 'imei_exists'),
        phone: { brand: conflict.brand, model: conflict.model, status: conflict.status },
      });
    }
    await pool.query(
      `UPDATE phones SET brand = ?, model = ?, ram_gb = ?, storage_gb = ?, color = ?, phone_condition = ?,
       imei1 = ?, imei2 = ?, barcode = ?, serial_no = ?, battery_health = ?, purchase_price = ?, sale_price = ?,
       currency = ?, warranty_months = ?, warranty_type = ?, status = ?, notes = ?, sync_status = 'pending'
       WHERE id = ?`,
      [p.brand, p.model, p.ram_gb, p.storage_gb, p.color, p.phone_condition, p.imei1, p.imei2, p.barcode, p.serial_no,
       p.battery_health, p.purchase_price, p.sale_price, p.currency, p.warranty_months, p.warranty_type,
       p.status, p.notes, req.params.id]
    );
    if (Number(existing.sale_price) !== p.sale_price || Number(existing.purchase_price) !== p.purchase_price) {
      await phoneHistory(req.params.id, existing.branch_id, req.user.id, 'price_changed',
        `Purchase ${existing.purchase_price} -> ${p.purchase_price}, Sale ${existing.sale_price} -> ${p.sale_price} ${p.currency}`);
    }
    await audit(existing.branch_id, req.user.id, 'phones.update', 'phones', req.params.id, { brand: p.brand, model: p.model, imei1: p.imei1 });
    return res.json({ ok: true });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: String(err.message).includes('barcode') ? 'barcode_exists' : 'imei_exists' });
    console.error(err);
    return res.status(500).json({ error: 'db_error', message: err.code || err.message });
  }
});

app.delete('/api/phones/:id', authRequired, async (req, res) => {
  if (!canManagePhones(req.user)) return res.status(403).json({ error: 'forbidden' });
  try {
    const scope = branchScope(req.user);
    const [rows] = await pool.query(
      `SELECT * FROM phones WHERE id = ? AND is_deleted = 0${scope.sql} LIMIT 1`,
      [req.params.id, ...scope.params]
    );
    const existing = rows[0];
    if (!existing) return res.status(404).json({ error: 'not_found' });
    if (existing.status === 'sold') return res.status(409).json({ error: 'phone_sold' });
    await pool.query("UPDATE phones SET is_deleted = 1, sync_status = 'pending' WHERE id = ?", [req.params.id]);
    await phoneHistory(req.params.id, existing.branch_id, req.user.id, 'other', 'Deleted from stock list');
    await audit(existing.branch_id, req.user.id, 'phones.delete', 'phones', req.params.id, { brand: existing.brand, model: existing.model, imei1: existing.imei1 });
    return res.json({ ok: true });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'db_error', message: err.code || err.message });
  }
});


// ---------- Accessories / quantity stock with barcode (v16) ----------
function cleanAccessoryInput(body) {
  const str = (v, max) => {
    const x = String(v ?? '').trim();
    return x ? x.slice(0, max) : null;
  };
  const intOr = (v, fallback) => {
    if (v === '' || v === null || v === undefined) return fallback;
    const n = Number(v);
    return Number.isFinite(n) ? Math.trunc(n) : NaN;
  };
  const money = (v) => {
    const n = Number(v ?? 0);
    return Number.isFinite(n) ? Math.round(n * 100) / 100 : NaN;
  };
  return {
    name: str(body.name, 150),
    category: str(body.category, 80),
    barcode: str(body.barcode, 64),
    purchase_price: money(body.purchase_price),
    sale_price: money(body.sale_price),
    currency: CURRENCIES.includes(body.currency) ? body.currency : 'AFN',
    quantity: intOr(body.quantity, 0),
    reorder_level: intOr(body.reorder_level, 0),
  };
}

function validateAccessory(a) {
  if (!a.name) return 'invalid_input';
  if (a.barcode && !/^[A-Za-z0-9-]{4,64}$/.test(a.barcode)) return 'invalid_barcode';
  if ([a.quantity, a.reorder_level].some((n) => Number.isNaN(n) || n < 0)) return 'invalid_input';
  if (Number.isNaN(a.purchase_price) || Number.isNaN(a.sale_price) || a.purchase_price < 0 || a.sale_price < 0) return 'invalid_input';
  if (a.sale_price > 0 && a.sale_price < a.purchase_price) return 'sale_below_cost';
  return null;
}

async function findAccessoryBarcodeConflict(barcode, excludeId) {
  if (!barcode) return null;
  const [rows] = await pool.query(
    `SELECT id, name FROM accessories WHERE barcode = ? AND id <> ? LIMIT 1`,
    [barcode, excludeId || '']
  );
  if (rows[0]) return rows[0];
  // A barcode must not clash with a phone barcode/IMEI either, or a scan is ambiguous.
  const [phoneRows] = await pool.query(
    'SELECT id FROM phones WHERE barcode = ? OR imei1 = ? OR imei2 = ? LIMIT 1',
    [barcode, barcode, barcode]
  );
  return phoneRows[0] || null;
}

async function setAccessoryStock(conn, branchId, accessoryId, quantity) {
  await conn.query(
    `INSERT INTO accessory_stock (id, branch_id, accessory_id, quantity)
     VALUES (?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE quantity = VALUES(quantity), is_deleted = 0, sync_status = 'pending'`,
    [crypto.randomUUID(), branchId, accessoryId, quantity]
  );
}

app.get('/api/accessories', authRequired, async (req, res) => {
  try {
    const where = ['a.is_deleted = 0'];
    const params = [];
    if (req.user.role !== 'main_admin') {
      where.push('a.branch_id = ?');
      params.push(req.user.branch_id);
    }
    const search = String(req.query.search || '').trim();
    if (search) {
      where.push('(a.name LIKE ? OR a.category LIKE ? OR a.barcode LIKE ?)');
      const like = `%${search}%`;
      params.push(like, like, like);
    }
    const [rows] = await pool.query(
      `SELECT a.*, b.name AS branch_name, COALESCE(st.quantity, 0) AS quantity
       FROM accessories a
       LEFT JOIN branches b ON b.id = a.branch_id
       LEFT JOIN accessory_stock st ON st.accessory_id = a.id AND st.branch_id = a.branch_id AND st.is_deleted = 0
       WHERE ${where.join(' AND ')}
       ORDER BY a.created_at DESC, a.id DESC LIMIT 500`,
      params
    );
    const hideCost = req.user.role === 'cashier';
    res.json({
      accessories: rows.map((r) => ({
        ...r,
        quantity: Number(r.quantity),
        reorder_level: Number(r.reorder_level),
        purchase_price: hideCost ? null : Number(r.purchase_price),
        sale_price: Number(r.sale_price),
      })),
      can_manage: canManagePhones(req.user),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'db_error', message: err.code || err.message });
  }
});

app.post('/api/accessories', authRequired, async (req, res) => {
  if (!canManagePhones(req.user)) return res.status(403).json({ error: 'forbidden' });
  const a = cleanAccessoryInput(req.body || {});
  const invalid = validateAccessory(a);
  if (invalid) return res.status(400).json({ error: invalid });
  const conn = await pool.getConnection();
  try {
    const conflict = await findAccessoryBarcodeConflict(a.barcode, null);
    if (conflict) return res.status(409).json({ error: 'barcode_exists' });
    const id = crypto.randomUUID();
    await conn.beginTransaction();
    await conn.query(
      `INSERT INTO accessories
       (id, branch_id, name, category, barcode, purchase_price, sale_price, currency, reorder_level, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, req.user.branch_id, a.name, a.category, a.barcode, a.purchase_price, a.sale_price,
       a.currency, a.reorder_level, req.user.id]
    );
    await setAccessoryStock(conn, req.user.branch_id, id, a.quantity);
    await conn.commit();
    await audit(req.user.branch_id, req.user.id, 'accessories.create', 'accessories', id,
      { name: a.name, barcode: a.barcode, quantity: a.quantity });
    return res.status(201).json({ id });
  } catch (err) {
    await conn.rollback().catch(() => undefined);
    if (err.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: 'barcode_exists' });
    console.error(err);
    return res.status(500).json({ error: 'db_error', message: err.code || err.message });
  } finally {
    conn.release();
  }
});

app.put('/api/accessories/:id', authRequired, async (req, res) => {
  if (!canManagePhones(req.user)) return res.status(403).json({ error: 'forbidden' });
  const a = cleanAccessoryInput(req.body || {});
  const invalid = validateAccessory(a);
  if (invalid) return res.status(400).json({ error: invalid });
  const conn = await pool.getConnection();
  try {
    const scope = branchScope(req.user);
    const [rows] = await conn.query(
      `SELECT * FROM accessories WHERE id = ? AND is_deleted = 0${scope.sql} LIMIT 1`,
      [req.params.id, ...scope.params]
    );
    const existing = rows[0];
    if (!existing) return res.status(404).json({ error: 'not_found' });
    const conflict = await findAccessoryBarcodeConflict(a.barcode, req.params.id);
    if (conflict) return res.status(409).json({ error: 'barcode_exists' });
    await conn.beginTransaction();
    await conn.query(
      `UPDATE accessories SET name = ?, category = ?, barcode = ?, purchase_price = ?, sale_price = ?,
       currency = ?, reorder_level = ?, sync_status = 'pending' WHERE id = ?`,
      [a.name, a.category, a.barcode, a.purchase_price, a.sale_price, a.currency, a.reorder_level, req.params.id]
    );
    await setAccessoryStock(conn, existing.branch_id, req.params.id, a.quantity);
    await conn.commit();
    await audit(existing.branch_id, req.user.id, 'accessories.update', 'accessories', req.params.id,
      { name: a.name, barcode: a.barcode, quantity: a.quantity });
    return res.json({ ok: true });
  } catch (err) {
    await conn.rollback().catch(() => undefined);
    if (err.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: 'barcode_exists' });
    console.error(err);
    return res.status(500).json({ error: 'db_error', message: err.code || err.message });
  } finally {
    conn.release();
  }
});

app.delete('/api/accessories/:id', authRequired, async (req, res) => {
  if (!canManagePhones(req.user)) return res.status(403).json({ error: 'forbidden' });
  try {
    const scope = branchScope(req.user);
    const [rows] = await pool.query(
      `SELECT * FROM accessories WHERE id = ? AND is_deleted = 0${scope.sql} LIMIT 1`,
      [req.params.id, ...scope.params]
    );
    const existing = rows[0];
    if (!existing) return res.status(404).json({ error: 'not_found' });
    await pool.query("UPDATE accessories SET is_deleted = 1, sync_status = 'pending' WHERE id = ?", [req.params.id]);
    await audit(existing.branch_id, req.user.id, 'accessories.delete', 'accessories', req.params.id,
      { name: existing.name, barcode: existing.barcode });
    return res.json({ ok: true });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'db_error', message: err.code || err.message });
  }
});

// ---------- Customers, Sales, Installments (v12) ----------
const PAYMENT_TYPES = ['cash', 'credit', 'installment'];
const money2 = (v) => Math.round(Number(v || 0) * 100) / 100;

function isAdmin(user) {
  return user.role === 'main_admin' || user.role === 'branch_admin';
}

app.get('/api/customers', authRequired, async (req, res) => {
  try {
    const scope = branchScope(req.user);
    const where = ['is_deleted = 0'];
    const params = [];
    if (scope.sql) { where.push('branch_id = ?'); params.push(req.user.branch_id); }
    const search = String(req.query.search || '').trim();
    if (search) {
      where.push('(full_name LIKE ? OR phone LIKE ? OR whatsapp LIKE ? OR national_id LIKE ?)');
      const like = `%${search}%`;
      params.push(like, like, like, like);
    }
    const [rows] = await pool.query(
      `SELECT id, branch_id, full_name, phone, whatsapp, address, national_id, notes, created_at
       FROM customers WHERE ${where.join(' AND ')} ORDER BY created_at DESC, id DESC LIMIT 500`,
      params
    );
    res.json({ customers: rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'db_error', message: err.code || err.message });
  }
});

async function createCustomer(conn, branchId, userId, body) {
  const fullName = String(body.full_name || '').trim().slice(0, 120);
  if (!fullName) return null;
  const id = crypto.randomUUID();
  const clean = (v, max) => {
    const s = String(v ?? '').trim();
    return s ? s.slice(0, max) : null;
  };
  await conn.query(
    `INSERT INTO customers (id, branch_id, full_name, phone, whatsapp, address, national_id, notes, created_by)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [id, branchId, fullName, clean(body.phone, 30), clean(body.whatsapp, 30),
     clean(body.address, 255), clean(body.national_id, 50), clean(body.notes, 1000), userId]
  );
  return id;
}

app.post('/api/customers', authRequired, async (req, res) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const id = await createCustomer(conn, req.user.branch_id, req.user.id, req.body || {});
    if (!id) {
      await conn.rollback();
      return res.status(400).json({ error: 'invalid_input' });
    }
    await conn.commit();
    await audit(req.user.branch_id, req.user.id, 'customers.create', 'customers', id, null);
    return res.status(201).json({ id });
  } catch (err) {
    await conn.rollback();
    if (err.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: 'national_id_exists' });
    console.error(err);
    return res.status(500).json({ error: 'db_error', message: err.code || err.message });
  } finally {
    conn.release();
  }
});

const SALE_SELECT = `
  SELECT s.*, c.full_name AS customer_name, c.phone AS customer_phone,
         b.name AS branch_name, u.full_name AS salesperson_name,
         (SELECT GROUP_CONCAT(
            CASE WHEN si.phone_id IS NOT NULL THEN CONCAT(p.brand, ' ', p.model)
                 ELSE CONCAT(a.name, ' ×', si.quantity) END
            ORDER BY si.created_at SEPARATOR ', ')
          FROM sale_items si
          LEFT JOIN phones p ON p.id = si.phone_id
          LEFT JOIN accessories a ON a.id = si.accessory_id
          WHERE si.sale_id = s.id AND si.is_deleted = 0) AS phones_list,
         (SELECT COUNT(*) FROM sale_items si WHERE si.sale_id = s.id AND si.is_deleted = 0) AS items_count,
         i.id AS installment_id, i.months AS installment_months, i.monthly_amount,
         i.status AS installment_status
  FROM sales s
  LEFT JOIN customers c ON c.id = s.customer_id
  LEFT JOIN branches b ON b.id = s.branch_id
  LEFT JOIN users u ON u.id = s.salesperson_id
  LEFT JOIN installments i ON i.sale_id = s.id AND i.is_deleted = 0`;

function publicSale(r, hideCost) {
  return {
    ...r,
    subtotal: Number(r.subtotal), discount_amount: Number(r.discount_amount),
    total_amount: Number(r.total_amount), paid_amount: Number(r.paid_amount),
    due_amount: Number(r.due_amount), items_count: Number(r.items_count || 0),
    installment_months: r.installment_months === null || r.installment_months === undefined ? null : Number(r.installment_months),
    monthly_amount: r.monthly_amount === null || r.monthly_amount === undefined ? null : Number(r.monthly_amount),
    ...(hideCost ? {} : {}),
  };
}

app.get('/api/sales', authRequired, async (req, res) => {
  try {
    const scope = branchScope(req.user);
    const where = ['s.is_deleted = 0'];
    const params = [];
    if (scope.sql) { where.push('s.branch_id = ?'); params.push(req.user.branch_id); }
    const search = String(req.query.search || '').trim();
    if (search) {
      where.push(`(s.invoice_no LIKE ? OR c.full_name LIKE ? OR c.phone LIKE ? OR EXISTS (
        SELECT 1 FROM sale_items si
        LEFT JOIN phones p ON p.id = si.phone_id
        LEFT JOIN accessories a ON a.id = si.accessory_id
        WHERE si.sale_id = s.id AND (p.brand LIKE ? OR p.model LIKE ? OR p.imei1 LIKE ? OR p.imei2 LIKE ?
          OR p.barcode LIKE ? OR a.name LIKE ? OR a.category LIKE ? OR a.barcode LIKE ?)))`);
      const like = `%${search}%`;
      params.push(like, like, like, like, like, like, like, like, like, like, like);
    }
    if (PAYMENT_TYPES.includes(req.query.payment_type)) {
      where.push('s.payment_type = ?');
      params.push(req.query.payment_type);
    }
    const [rows] = await pool.query(
      `${SALE_SELECT} WHERE ${where.join(' AND ')} ORDER BY s.created_at DESC, s.id DESC LIMIT 500`,
      params
    );
    res.json({ sales: rows.map((r) => publicSale(r, req.user.role === 'cashier')), can_void: isAdmin(req.user) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'db_error', message: err.code || err.message });
  }
});

async function saleDetail(saleId, user) {
  const scope = branchScope(user);
  const where = ['s.id = ?', 's.is_deleted = 0'];
  const params = [saleId];
  if (scope.sql) { where.push('s.branch_id = ?'); params.push(user.branch_id); }
  const [rows] = await pool.query(`${SALE_SELECT} WHERE ${where.join(' AND ')} LIMIT 1`, params);
  const sale = rows[0];
  if (!sale) return null;
  const [items] = await pool.query(
    `SELECT si.id, si.phone_id, si.accessory_id, si.quantity, si.cost_price, si.unit_price,
            si.discount_percent, si.line_total,
            p.brand, p.model, p.imei1, p.imei2, p.barcode AS phone_barcode, p.serial_no, p.color,
            p.ram_gb, p.storage_gb, p.phone_condition, p.warranty_months, p.warranty_type,
            a.name AS accessory_name, a.category AS accessory_category, a.barcode AS accessory_barcode
     FROM sale_items si
     LEFT JOIN phones p ON p.id = si.phone_id
     LEFT JOIN accessories a ON a.id = si.accessory_id
     WHERE si.sale_id = ? AND si.is_deleted = 0 ORDER BY si.created_at ASC`,
    [saleId]
  );
  const hideCost = user.role === 'cashier';
  let installment = null;
  if (sale.installment_id) {
    const [instRows] = await pool.query('SELECT * FROM installments WHERE id = ? LIMIT 1', [sale.installment_id]);
    const [schedule] = await pool.query(
      `SELECT id, installment_no, due_date, amount, paid_amount, remaining_amount, status
       FROM installment_schedule WHERE installment_id = ? AND is_deleted = 0 ORDER BY installment_no ASC`,
      [sale.installment_id]
    );
    if (instRows[0]) {
      installment = {
        ...instRows[0],
        total_amount: Number(instRows[0].total_amount),
        down_payment: Number(instRows[0].down_payment),
        months: Number(instRows[0].months),
        monthly_amount: Number(instRows[0].monthly_amount),
        schedule: schedule.map((s) => ({
          ...s, amount: Number(s.amount), paid_amount: Number(s.paid_amount),
          remaining_amount: Number(s.remaining_amount),
        })),
      };
    }
  }
  return {
    sale: publicSale(sale, hideCost),
    items: items.map((it) => ({
      ...it,
      quantity: Number(it.quantity),
      cost_price: hideCost ? null : Number(it.cost_price),
      unit_price: Number(it.unit_price),
      discount_percent: Number(it.discount_percent),
      line_total: Number(it.line_total),
      warranty_months: Number(it.warranty_months),
    })),
    installment,
    can_void: isAdmin(user),
  };
}

app.get('/api/sales/:id', authRequired, async (req, res) => {
  try {
    const detail = await saleDetail(req.params.id, req.user);
    if (!detail) return res.status(404).json({ error: 'not_found' });
    return res.json(detail);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'db_error', message: err.code || err.message });
  }
});

app.post('/api/sales', authRequired, async (req, res) => {
  const body = req.body || {};
  const items = Array.isArray(body.items) ? body.items : [];
  const paymentType = PAYMENT_TYPES.includes(body.payment_type) ? body.payment_type : 'cash';
  if (!items.length) return res.status(400).json({ error: 'no_items' });
  const phoneIds = items.filter((it) => it.phone_id).map((it) => String(it.phone_id));
  const accessoryQty = new Map();
  for (const it of items) {
    const hasPhone = Boolean(it.phone_id);
    const hasAccessory = Boolean(it.accessory_id);
    if (hasPhone === hasAccessory) return res.status(400).json({ error: 'invalid_input' });
    if (hasAccessory) {
      const qty = Math.trunc(Number(it.quantity || 1));
      if (!Number.isFinite(qty) || qty < 1) return res.status(400).json({ error: 'invalid_quantity' });
      const id = String(it.accessory_id);
      const prev = accessoryQty.get(id);
      accessoryQty.set(id, { quantity: (prev ? prev.quantity : 0) + qty, item: it });
    }
  }
  if (new Set(phoneIds).size !== phoneIds.length) {
    return res.status(400).json({ error: 'invalid_input' });
  }
  const accessoryIds = [...accessoryQty.keys()];
  const newCustomerPhone = body.new_customer && body.new_customer.phone;
  if (newCustomerPhone && String(newCustomerPhone).replace(/\D/g, '').length !== 10) {
    return res.status(400).json({ error: 'invalid_phone' });
  }
  if (body.guarantor_phone && String(body.guarantor_phone).replace(/\D/g, '').length !== 10) {
    return res.status(400).json({ error: 'invalid_guarantor_phone' });
  }
  const months = Math.trunc(Number(body.months || 0));
  if (paymentType === 'installment' && (!Number.isFinite(months) || months < 1 || months > 60)) {
    return res.status(400).json({ error: 'invalid_months' });
  }
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    let phones = [];
    if (phoneIds.length) {
      const marks = phoneIds.map(() => '?').join(',');
      [phones] = await conn.query(
        `SELECT * FROM phones WHERE id IN (${marks}) AND is_deleted = 0 FOR UPDATE`,
        phoneIds
      );
    }
    if (phones.length !== phoneIds.length) {
      await conn.rollback();
      return res.status(404).json({ error: 'phone_not_found' });
    }
    let accessories = [];
    if (accessoryIds.length) {
      const marks = accessoryIds.map(() => '?').join(',');
      [accessories] = await conn.query(
        `SELECT a.*, COALESCE(st.quantity, 0) AS stock_quantity, st.id AS stock_id
         FROM accessories a
         LEFT JOIN accessory_stock st ON st.accessory_id = a.id AND st.branch_id = a.branch_id AND st.is_deleted = 0
         WHERE a.id IN (${marks}) AND a.is_deleted = 0 FOR UPDATE`,
        accessoryIds
      );
    }
    if (accessories.length !== accessoryIds.length) {
      await conn.rollback();
      return res.status(404).json({ error: 'accessory_not_found' });
    }
    const branchId = (phones[0] || accessories[0]).branch_id;
    if (phones.some((p) => p.branch_id !== branchId) || accessories.some((a) => a.branch_id !== branchId)) {
      await conn.rollback();
      return res.status(400).json({ error: 'mixed_branches' });
    }
    if (req.user.role !== 'main_admin' && branchId !== req.user.branch_id) {
      await conn.rollback();
      return res.status(403).json({ error: 'forbidden' });
    }
    const notAvailable = phones.find((p) => p.status !== 'in_stock' || Number(p.is_blacklisted) === 1);
    if (notAvailable) {
      await conn.rollback();
      return res.status(409).json({
        error: Number(notAvailable.is_blacklisted) === 1 ? 'imei_blacklisted' : 'phone_not_in_stock',
        phone: { brand: notAvailable.brand, model: notAvailable.model, status: notAvailable.status },
      });
    }
    const outOfStock = accessories.find((a) => accessoryQty.get(a.id).quantity > Number(a.stock_quantity));
    if (outOfStock) {
      await conn.rollback();
      return res.status(409).json({
        error: 'accessory_out_of_stock',
        accessory: { name: outOfStock.name, available: Number(outOfStock.stock_quantity) },
      });
    }
    const currency = (phones[0] || accessories[0]).currency;
    if (phones.some((p) => p.currency !== currency) || accessories.some((a) => a.currency !== currency)) {
      await conn.rollback();
      return res.status(400).json({ error: 'mixed_currencies' });
    }

    let subtotal = 0;
    let discountAmount = 0;
    const makeLine = (it, record, quantity) => {
      const unitPrice = it.unit_price === '' || it.unit_price === null || it.unit_price === undefined
        ? Number(record.sale_price) : money2(it.unit_price);
      const discountPercent = money2(it.discount_percent || 0);
      const lineTotal = money2(quantity * unitPrice * (1 - discountPercent / 100));
      subtotal = money2(subtotal + quantity * unitPrice);
      discountAmount = money2(discountAmount + (quantity * unitPrice - lineTotal));
      return { record, quantity, unitPrice, discountPercent, lineTotal, costPrice: Number(record.purchase_price) };
    };
    const lines = [
      ...items.filter((it) => it.phone_id).map((it) => ({
        ...makeLine(it, phones.find((p) => p.id === it.phone_id), 1), kind: 'phone',
      })),
      ...accessoryIds.map((id) => {
        const entry = accessoryQty.get(id);
        return {
          ...makeLine(entry.item, accessories.find((a) => a.id === id), entry.quantity),
          kind: 'accessory',
        };
      }),
    ];
    const badLine = lines.find((l) =>
      !Number.isFinite(l.unitPrice) || l.unitPrice <= 0 ||
      !Number.isFinite(l.discountPercent) || l.discountPercent < 0 || l.discountPercent > 100);
    if (badLine) {
      await conn.rollback();
      return res.status(400).json({ error: 'invalid_price' });
    }
    const belowCost = lines.find((l) => l.lineTotal < money2(l.costPrice * l.quantity));
    if (belowCost) {
      await conn.rollback();
      return res.status(400).json({
        error: 'sale_below_cost',
        phone: belowCost.kind === 'phone'
          ? { brand: belowCost.record.brand, model: belowCost.record.model }
          : { brand: belowCost.record.name, model: belowCost.record.category || '' },
      });
    }
    const total = money2(lines.reduce((sum, l) => sum + l.lineTotal, 0));
    let paid = paymentType === 'cash' ? total : money2(body.paid_amount || 0);
    if (!Number.isFinite(paid) || paid < 0 || paid > total) {
      await conn.rollback();
      return res.status(400).json({ error: 'invalid_paid_amount' });
    }
    if (paymentType === 'installment' && paid >= total) {
      await conn.rollback();
      return res.status(400).json({ error: 'down_payment_too_big' });
    }

    let customerId = body.customer_id ? String(body.customer_id) : null;
    if (!customerId && body.new_customer && String(body.new_customer.full_name || '').trim()) {
      customerId = await createCustomer(conn, branchId, req.user.id, body.new_customer);
    }
    if (paymentType !== 'cash' && !customerId) {
      await conn.rollback();
      return res.status(400).json({ error: 'customer_required' });
    }
    if (customerId) {
      const [cust] = await conn.query(
        'SELECT id, branch_id FROM customers WHERE id = ? AND is_deleted = 0 LIMIT 1',
        [customerId]
      );
      if (!cust[0]) {
        await conn.rollback();
        return res.status(404).json({ error: 'customer_not_found' });
      }
    }

    const [countRows] = await conn.query(
      'SELECT COUNT(*) AS c FROM sales WHERE branch_id = ?',
      [branchId]
    );
    const invoiceNo = `SALE-${String(Number(countRows[0].c) + 1).padStart(4, '0')}`;
    const maxWarranty = Math.max(0, ...phones.map((p) => Number(p.warranty_months || 0)));
    const saleId = crypto.randomUUID();
    await conn.query(
      `INSERT INTO sales
       (id, branch_id, customer_id, invoice_no, sale_date, payment_type, currency, subtotal,
        discount_amount, total_amount, paid_amount, warranty_until, status, salesperson_id, notes, created_by)
       VALUES (?, ?, ?, ?, CURRENT_DATE, ?, ?, ?, ?, ?, ?,
               CASE WHEN ? > 0 THEN DATE_ADD(CURRENT_DATE, INTERVAL ? MONTH) ELSE NULL END,
               'completed', ?, ?, ?)`,
      [saleId, branchId, customerId, invoiceNo, paymentType, currency, subtotal, discountAmount,
       total, paid, maxWarranty, maxWarranty, req.user.id,
       body.notes ? String(body.notes).slice(0, 1000) : null, req.user.id]
    );
    for (const line of lines) {
      await conn.query(
        `INSERT INTO sale_items (id, sale_id, phone_id, accessory_id, quantity, cost_price, unit_price, discount_percent)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [crypto.randomUUID(), saleId,
         line.kind === 'phone' ? line.record.id : null,
         line.kind === 'accessory' ? line.record.id : null,
         line.quantity, line.costPrice, line.unitPrice, line.discountPercent]
      );
      if (line.kind === 'phone') {
        await conn.query(
          "UPDATE phones SET status = 'sold', sync_status = 'pending' WHERE id = ?",
          [line.record.id]
        );
      } else {
        const [stockUpdate] = await conn.query(
          `UPDATE accessory_stock SET quantity = quantity - ?, sync_status = 'pending'
           WHERE id = ? AND quantity >= ?`,
          [line.quantity, line.record.stock_id, line.quantity]
        );
        if (!stockUpdate.affectedRows) {
          await conn.rollback();
          return res.status(409).json({ error: 'accessory_out_of_stock' });
        }
      }
    }
    if (paid > 0 && customerId) {
      await conn.query(
        `INSERT INTO customer_payments (id, branch_id, customer_id, sale_id, amount, currency, received_by, notes)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [crypto.randomUUID(), branchId, customerId, saleId, paid, currency, req.user.id,
         paymentType === 'installment' ? 'Down payment' : 'Sale payment']
      );
    }

    let installmentId = null;
    if (paymentType === 'installment') {
      installmentId = crypto.randomUUID();
      const remaining = money2(total - paid);
      const monthly = money2(remaining / months);
      const clean = (v, max) => {
        const s = String(v ?? '').trim();
        return s ? s.slice(0, max) : null;
      };
      await conn.query(
        `INSERT INTO installments
         (id, branch_id, sale_id, customer_id, total_amount, down_payment, months, monthly_amount,
          currency, start_date, guarantor_name, guarantor_phone, guarantor_national_id, status, created_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_DATE, ?, ?, ?, 'active', ?)`,
        [installmentId, branchId, saleId, customerId, total, paid, months, monthly, currency,
         clean(body.guarantor_name, 120), clean(body.guarantor_phone, 30),
         clean(body.guarantor_national_id, 50), req.user.id]
      );
      let allocated = 0;
      for (let n = 1; n <= months; n += 1) {
        const amount = n === months ? money2(remaining - allocated) : monthly;
        allocated = money2(allocated + amount);
        await conn.query(
          `INSERT INTO installment_schedule (id, installment_id, installment_no, due_date, amount, status)
           VALUES (?, ?, ?, DATE_ADD(CURRENT_DATE, INTERVAL ? MONTH), ?, 'pending')`,
          [crypto.randomUUID(), installmentId, n, n, amount]
        );
      }
    }
    await conn.commit();

    for (const line of lines) {
      if (line.kind === 'phone') {
        await phoneHistory(line.record.id, branchId, req.user.id, 'sold',
          `${invoiceNo} · ${line.lineTotal} ${currency}`);
      }
    }
    await audit(branchId, req.user.id, 'sales.create', 'sales', saleId,
      { invoice_no: invoiceNo, payment_type: paymentType, total, paid, currency });
    const detail = await saleDetail(saleId, req.user);
    return res.status(201).json({ ...detail, installment_id: installmentId });
  } catch (err) {
    await conn.rollback();
    if (err.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: 'duplicate_entry' });
    console.error(err);
    return res.status(500).json({ error: 'db_error', message: err.code || err.message });
  } finally {
    conn.release();
  }
});

app.post('/api/sales/:id/payment', authRequired, async (req, res) => {
  const amount = money2(req.body && req.body.amount);
  if (!Number.isFinite(amount) || amount <= 0) return res.status(400).json({ error: 'invalid_amount' });
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const scope = branchScope(req.user);
    const where = ['id = ?', 'is_deleted = 0'];
    const params = [req.params.id];
    if (scope.sql) { where.push('branch_id = ?'); params.push(req.user.branch_id); }
    const [rows] = await conn.query(`SELECT * FROM sales WHERE ${where.join(' AND ')} LIMIT 1 FOR UPDATE`, params);
    const sale = rows[0];
    if (!sale) {
      await conn.rollback();
      return res.status(404).json({ error: 'not_found' });
    }
    if (sale.status === 'voided') {
      await conn.rollback();
      return res.status(409).json({ error: 'sale_voided' });
    }
    if (sale.payment_type === 'installment') {
      await conn.rollback();
      return res.status(400).json({ error: 'pay_via_installment' });
    }
    const due = money2(Number(sale.total_amount) - Number(sale.paid_amount));
    if (amount > due) {
      await conn.rollback();
      return res.status(400).json({ error: 'amount_above_due', due });
    }
    if (!sale.customer_id) {
      await conn.rollback();
      return res.status(400).json({ error: 'customer_required' });
    }
    await conn.query(
      'UPDATE sales SET paid_amount = paid_amount + ?, sync_status = \'pending\' WHERE id = ?',
      [amount, sale.id]
    );
    await conn.query(
      `INSERT INTO customer_payments (id, branch_id, customer_id, sale_id, amount, currency, received_by, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'Credit payment')`,
      [crypto.randomUUID(), sale.branch_id, sale.customer_id, sale.id, amount, sale.currency, req.user.id]
    );
    await conn.commit();
    await audit(sale.branch_id, req.user.id, 'sales.payment', 'sales', sale.id, { amount });
    return res.json(await saleDetail(sale.id, req.user));
  } catch (err) {
    await conn.rollback();
    console.error(err);
    return res.status(500).json({ error: 'db_error', message: err.code || err.message });
  } finally {
    conn.release();
  }
});

app.post('/api/sales/:id/void', authRequired, async (req, res) => {
  if (!isAdmin(req.user)) return res.status(403).json({ error: 'forbidden' });
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const scope = branchScope(req.user);
    const where = ['id = ?', 'is_deleted = 0'];
    const params = [req.params.id];
    if (scope.sql) { where.push('branch_id = ?'); params.push(req.user.branch_id); }
    const [rows] = await conn.query(`SELECT * FROM sales WHERE ${where.join(' AND ')} LIMIT 1 FOR UPDATE`, params);
    const sale = rows[0];
    if (!sale) {
      await conn.rollback();
      return res.status(404).json({ error: 'not_found' });
    }
    if (sale.status === 'voided') {
      await conn.rollback();
      return res.status(409).json({ error: 'sale_voided' });
    }
    const [items] = await conn.query(
      'SELECT phone_id, accessory_id, quantity FROM sale_items WHERE sale_id = ? AND is_deleted = 0',
      [sale.id]
    );
    await conn.query("UPDATE sales SET status = 'voided', sync_status = 'pending' WHERE id = ?", [sale.id]);
    await conn.query(
      "UPDATE installments SET status = 'cancelled', sync_status = 'pending' WHERE sale_id = ? AND is_deleted = 0",
      [sale.id]
    );
    for (const item of items) {
      if (item.phone_id) {
        await conn.query(
          "UPDATE phones SET status = 'in_stock', sync_status = 'pending' WHERE id = ? AND status = 'sold'",
          [item.phone_id]
        );
      }
      if (item.accessory_id) {
        await conn.query(
          `INSERT INTO accessory_stock (id, branch_id, accessory_id, quantity)
           VALUES (?, ?, ?, ?)
           ON DUPLICATE KEY UPDATE quantity = quantity + VALUES(quantity), is_deleted = 0, sync_status = 'pending'`,
          [crypto.randomUUID(), sale.branch_id, item.accessory_id, Number(item.quantity)]
        );
      }
    }
    await conn.commit();
    for (const item of items) {
      if (item.phone_id) {
        await phoneHistory(item.phone_id, sale.branch_id, req.user.id, 'returned',
          `Sale ${sale.invoice_no} voided, back in stock`);
      }
    }
    await audit(sale.branch_id, req.user.id, 'sales.void', 'sales', sale.id, { invoice_no: sale.invoice_no });
    return res.json(await saleDetail(sale.id, req.user));
  } catch (err) {
    await conn.rollback();
    console.error(err);
    return res.status(500).json({ error: 'db_error', message: err.code || err.message });
  } finally {
    conn.release();
  }
});

app.get('/api/installments', authRequired, async (req, res) => {
  try {
    const scope = branchScope(req.user);
    const where = ['i.is_deleted = 0', "s.status <> 'voided'"];
    const params = [];
    if (scope.sql) { where.push('i.branch_id = ?'); params.push(req.user.branch_id); }
    const search = String(req.query.search || '').trim();
    if (search) {
      where.push('(c.full_name LIKE ? OR c.phone LIKE ? OR s.invoice_no LIKE ?)');
      const like = `%${search}%`;
      params.push(like, like, like);
    }
    if (['active', 'completed', 'overdue', 'defaulted', 'cancelled'].includes(req.query.status)) {
      where.push('i.status = ?');
      params.push(req.query.status);
    }
    const [rows] = await pool.query(
      `SELECT i.*, c.full_name AS customer_name, c.phone AS customer_phone,
              s.invoice_no, s.total_amount AS sale_total, s.paid_amount AS sale_paid,
              (s.total_amount - s.paid_amount) AS remaining_amount,
              (SELECT GROUP_CONCAT(
            CASE WHEN si.phone_id IS NOT NULL THEN CONCAT(p.brand, ' ', p.model)
                 ELSE CONCAT(a.name, ' ×', si.quantity) END
            SEPARATOR ', ')
          FROM sale_items si
          LEFT JOIN phones p ON p.id = si.phone_id
          LEFT JOIN accessories a ON a.id = si.accessory_id
          WHERE si.sale_id = s.id AND si.is_deleted = 0) AS phones_list,
              (SELECT MIN(sc.due_date) FROM installment_schedule sc
               WHERE sc.installment_id = i.id AND sc.is_deleted = 0
                 AND sc.status IN ('pending','partially_paid','overdue')) AS next_due_date,
              (SELECT sc.remaining_amount FROM installment_schedule sc
               WHERE sc.installment_id = i.id AND sc.is_deleted = 0
                 AND sc.status IN ('pending','partially_paid','overdue')
               ORDER BY sc.installment_no ASC LIMIT 1) AS next_due_amount,
              (SELECT COUNT(*) FROM installment_schedule sc
               WHERE sc.installment_id = i.id AND sc.is_deleted = 0
                 AND sc.status IN ('pending','partially_paid','overdue')
                 AND sc.due_date < CURRENT_DATE) AS overdue_count
       FROM installments i
       JOIN sales s ON s.id = i.sale_id
       JOIN customers c ON c.id = i.customer_id
       WHERE ${where.join(' AND ')}
       ORDER BY i.created_at DESC, i.id DESC LIMIT 500`,
      params
    );
    res.json({
      installments: rows.map((r) => ({
        ...r,
        total_amount: Number(r.total_amount), down_payment: Number(r.down_payment),
        months: Number(r.months), monthly_amount: Number(r.monthly_amount),
        sale_total: Number(r.sale_total), sale_paid: Number(r.sale_paid),
        remaining_amount: Number(r.remaining_amount),
        next_due_amount: r.next_due_amount === null ? null : Number(r.next_due_amount),
        overdue_count: Number(r.overdue_count || 0),
      })),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'db_error', message: err.code || err.message });
  }
});

app.post('/api/installments/:id/payment', authRequired, async (req, res) => {
  const amount = money2(req.body && req.body.amount);
  if (!Number.isFinite(amount) || amount <= 0) return res.status(400).json({ error: 'invalid_amount' });
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const scope = branchScope(req.user);
    const where = ['i.id = ?', 'i.is_deleted = 0'];
    const params = [req.params.id];
    if (scope.sql) { where.push('i.branch_id = ?'); params.push(req.user.branch_id); }
    const [rows] = await conn.query(
      `SELECT i.*, s.status AS sale_status, s.total_amount AS sale_total, s.paid_amount AS sale_paid
       FROM installments i JOIN sales s ON s.id = i.sale_id
       WHERE ${where.join(' AND ')} LIMIT 1 FOR UPDATE`,
      params
    );
    const inst = rows[0];
    if (!inst) {
      await conn.rollback();
      return res.status(404).json({ error: 'not_found' });
    }
    if (inst.sale_status === 'voided' || inst.status === 'cancelled') {
      await conn.rollback();
      return res.status(409).json({ error: 'sale_voided' });
    }
    const due = money2(Number(inst.sale_total) - Number(inst.sale_paid));
    if (amount > due) {
      await conn.rollback();
      return res.status(400).json({ error: 'amount_above_due', due });
    }
    const [schedule] = await conn.query(
      `SELECT * FROM installment_schedule
       WHERE installment_id = ? AND is_deleted = 0 AND status IN ('pending','partially_paid','overdue')
       ORDER BY installment_no ASC FOR UPDATE`,
      [inst.id]
    );
    let left = amount;
    let firstScheduleId = null;
    for (const row of schedule) {
      if (left <= 0) break;
      const remaining = money2(Number(row.amount) - Number(row.paid_amount));
      const pay = Math.min(left, remaining);
      const newPaid = money2(Number(row.paid_amount) + pay);
      const newStatus = newPaid >= Number(row.amount) ? 'paid' : 'partially_paid';
      await conn.query(
        "UPDATE installment_schedule SET paid_amount = ?, status = ?, sync_status = 'pending' WHERE id = ?",
        [newPaid, newStatus, row.id]
      );
      if (!firstScheduleId) firstScheduleId = row.id;
      left = money2(left - pay);
    }
    await conn.query(
      "UPDATE sales SET paid_amount = paid_amount + ?, sync_status = 'pending' WHERE id = ?",
      [amount, inst.sale_id]
    );
    await conn.query(
      `INSERT INTO installment_payments
       (id, branch_id, installment_id, schedule_id, amount, currency, received_by, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'Installment payment')`,
      [crypto.randomUUID(), inst.branch_id, inst.id, firstScheduleId, amount, inst.currency, req.user.id]
    );
    await conn.query(
      `INSERT INTO customer_payments (id, branch_id, customer_id, sale_id, amount, currency, received_by, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'Installment payment')`,
      [crypto.randomUUID(), inst.branch_id, inst.customer_id, inst.sale_id, amount, inst.currency, req.user.id]
    );
    const newDue = money2(due - amount);
    await conn.query(
      "UPDATE installments SET status = ?, sync_status = 'pending' WHERE id = ?",
      [newDue <= 0 ? 'completed' : 'active', inst.id]
    );
    await conn.commit();
    await audit(inst.branch_id, req.user.id, 'installments.payment', 'installments', inst.id, { amount });
    return res.json(await saleDetail(inst.sale_id, req.user));
  } catch (err) {
    await conn.rollback();
    console.error(err);
    return res.status(500).json({ error: 'db_error', message: err.code || err.message });
  } finally {
    conn.release();
  }
});

app.use('/api', (req, res) => res.status(404).json({ error: 'not_found' }));

async function ensurePhoneBarcodeColumn() {
  const [cols] = await pool.query(
    `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'phones' AND COLUMN_NAME = 'barcode'`);
  if (!cols.length) {
    await pool.query('ALTER TABLE phones ADD COLUMN barcode VARCHAR(64) NULL AFTER imei2');
    await pool.query('ALTER TABLE phones ADD UNIQUE KEY uq_phones_barcode (barcode)');
    console.log('Migration: phones.barcode column added.');
  }
}

if (require.main === module) {
  ensurePhoneBarcodeColumn().catch((err) => console.error('barcode migration failed:', err.message));
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Mobile Shop server running on http://localhost:${PORT}`);
    console.log(`Health check: http://localhost:${PORT}/api/health`);
  });
}

module.exports = app;
