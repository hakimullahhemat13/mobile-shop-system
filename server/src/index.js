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
    res.json({ ok: true, db: 'connected', service: 'mobile-shop', version: '0.2.0-phones' });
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
    const [stock, salesToday, overdue, repairs, customers, branches] = await Promise.all([
      one(`SELECT COUNT(*) AS phones_in_stock,
                  COALESCE(SUM(CASE WHEN currency = 'AFN' THEN sale_price ELSE 0 END), 0) AS stock_sale_value
           FROM phones WHERE status = 'in_stock' AND is_deleted = 0${scope.sql}`, scope.params),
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
  if ([p.ram_gb, p.storage_gb, p.battery_health, p.warranty_months].some((n) => Number.isNaN(n))) return 'invalid_input';
  if (p.battery_health !== null && (p.battery_health < 0 || p.battery_health > 100)) return 'invalid_input';
  if (Number.isNaN(p.purchase_price) || Number.isNaN(p.sale_price) || p.purchase_price < 0 || p.sale_price < 0) return 'invalid_input';
  if (p.sale_price > 0 && p.sale_price < p.purchase_price) return 'sale_below_cost';
  return null;
}

async function findImeiConflict(imei1, imei2, excludeId) {
  const imeis = [imei1, imei2].filter(Boolean);
  if (!imeis.length) return null;
  const marks = imeis.map(() => '?').join(',');
  const [rows] = await pool.query(
    `SELECT id, brand, model, status, is_blacklisted, blacklist_reason, is_deleted
     FROM phones WHERE (imei1 IN (${marks}) OR imei2 IN (${marks})) AND id <> ? LIMIT 1`,
    [...imeis, ...imeis, excludeId || '']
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
      where.push('(p.brand LIKE ? OR p.model LIKE ? OR p.imei1 LIKE ? OR p.imei2 LIKE ? OR p.serial_no LIKE ? OR p.color LIKE ?)');
      const like = `%${search}%`;
      params.push(like, like, like, like, like, like);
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
    const conflict = await findImeiConflict(p.imei1, p.imei2, null);
    if (conflict) {
      return res.status(409).json({
        error: conflict.is_blacklisted ? 'imei_blacklisted' : 'imei_exists',
        phone: { brand: conflict.brand, model: conflict.model, status: conflict.status },
      });
    }
    const id = crypto.randomUUID();
    await pool.query(
      `INSERT INTO phones
       (id, branch_id, brand, model, ram_gb, storage_gb, color, phone_condition, imei1, imei2, serial_no,
        battery_health, purchase_price, sale_price, currency, warranty_months, warranty_type, status, notes, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, req.user.branch_id, p.brand, p.model, p.ram_gb, p.storage_gb, p.color, p.phone_condition,
       p.imei1, p.imei2, p.serial_no, p.battery_health, p.purchase_price, p.sale_price, p.currency,
       p.warranty_months, p.warranty_type, p.status, p.notes, req.user.id]
    );
    await phoneHistory(id, req.user.branch_id, req.user.id, 'in_stock', `${p.brand} ${p.model} · IMEI ${p.imei1}`);
    await audit(req.user.branch_id, req.user.id, 'phones.create', 'phones', id, { brand: p.brand, model: p.model, imei1: p.imei1 });
    return res.status(201).json({ id });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: 'imei_exists' });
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
    const conflict = await findImeiConflict(p.imei1, p.imei2, req.params.id);
    if (conflict) {
      return res.status(409).json({
        error: conflict.is_blacklisted ? 'imei_blacklisted' : 'imei_exists',
        phone: { brand: conflict.brand, model: conflict.model, status: conflict.status },
      });
    }
    await pool.query(
      `UPDATE phones SET brand = ?, model = ?, ram_gb = ?, storage_gb = ?, color = ?, phone_condition = ?,
       imei1 = ?, imei2 = ?, serial_no = ?, battery_health = ?, purchase_price = ?, sale_price = ?,
       currency = ?, warranty_months = ?, warranty_type = ?, status = ?, notes = ?, sync_status = 'pending'
       WHERE id = ?`,
      [p.brand, p.model, p.ram_gb, p.storage_gb, p.color, p.phone_condition, p.imei1, p.imei2, p.serial_no,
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
    if (err.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: 'imei_exists' });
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

app.use('/api', (req, res) => res.status(404).json({ error: 'not_found' }));

if (require.main === module) {
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Mobile Shop server running on http://localhost:${PORT}`);
    console.log(`Health check: http://localhost:${PORT}/api/health`);
  });
}

module.exports = app;
