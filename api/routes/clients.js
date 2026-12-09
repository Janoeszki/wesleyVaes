import express from 'express';
import bcrypt from 'bcrypt';
import pool from '../db.js';
import { auth, requireRole } from '../middleware/auth.js';
import { parsePositiveInt, isValidEmail, isValidPassword } from '../utils/validation.js';

const router = express.Router();

const clientSelectSql = `
  SELECT u.id, u.email, u.role, u.company_id, u.is_active, u.created_at,
         c.name AS company_name
  FROM users u
  JOIN companies c ON c.id = u.company_id
  WHERE u.role = 'client'
`;

// Converts boolean or 0/1 to MySQL TINYINT(1), returning null on invalid values.
function parseIsActive(value) {
  if (value === true || value === 1) {
    return 1;
  }
  if (value === false || value === 0) {
    return 0;
  }
  return null;
}

router.get('/', auth, requireRole('superadmin', 'noc_admin'), async (req, res) => {
  const [rows] = await pool.query(`${clientSelectSql} ORDER BY u.id`);
  return res.json(rows);
});

router.get('/:id', auth, requireRole('superadmin', 'noc_admin'), async (req, res) => {
  const id = parsePositiveInt(req.params.id);
  if (!id) {
    return res.status(400).json({ error: 'Ongeldig client-id' });
  }

  const [rows] = await pool.query(`${clientSelectSql} AND u.id = ?`, [id]);
  if (rows.length === 0) {
    return res.status(404).json({ error: 'Client niet gevonden' });
  }

  return res.json(rows[0]);
});

router.post('/', auth, requireRole('superadmin', 'noc_admin'), async (req, res) => {
  const { email, password, companyId, company_id } = req.body ?? {};
  const parsedCompanyId = parsePositiveInt(companyId ?? company_id);

  if (!isValidEmail(email)) {
    return res.status(400).json({ error: 'Ongeldig e-mailadres' });
  }
  if (!isValidPassword(password)) {
    return res.status(400).json({ error: 'Wachtwoord moet tussen 8 en 72 tekens lang zijn' });
  }
  if (!parsedCompanyId) {
    return res.status(400).json({ error: 'Ongeldig companyId' });
  }

  const [companies] = await pool.query('SELECT id FROM companies WHERE id = ?', [parsedCompanyId]);
  if (companies.length === 0) {
    return res.status(400).json({ error: 'Bedrijf bestaat niet' });
  }

  const normalizedEmail = email.trim().toLowerCase();
  const passwordHash = await bcrypt.hash(password, 10);

  // Role is forced server-side so callers cannot escalate privileges
  const [result] = await pool.query(
    "INSERT INTO users (email, password_hash, role, company_id) VALUES (?, ?, 'client', ?)",
    [normalizedEmail, passwordHash, parsedCompanyId]
  );

  return res.status(201).json({
    id: result.insertId,
    email: normalizedEmail,
    role: 'client',
    company_id: parsedCompanyId,
    is_active: 1
  });
});

router.put('/:id', auth, requireRole('superadmin', 'noc_admin'), async (req, res) => {
  const id = parsePositiveInt(req.params.id);
  if (!id) {
    return res.status(400).json({ error: 'Ongeldig client-id' });
  }

  const [existingRows] = await pool.query(
    "SELECT id, email, company_id, is_active FROM users WHERE id = ? AND role = 'client'",
    [id]
  );
  if (existingRows.length === 0) {
    return res.status(404).json({ error: 'Client niet gevonden' });
  }

  const existing = existingRows[0];
  const { email, companyId, company_id, is_active } = req.body ?? {};
  const rawCompanyId = companyId ?? company_id;

  let nextEmail = existing.email;
  if (email !== undefined) {
    if (!isValidEmail(email)) {
      return res.status(400).json({ error: 'Ongeldig e-mailadres' });
    }
    nextEmail = email.trim().toLowerCase();
  }

  let nextCompanyId = existing.company_id;
  if (rawCompanyId !== undefined) {
    const parsedCompanyId = parsePositiveInt(rawCompanyId);
    if (!parsedCompanyId) {
      return res.status(400).json({ error: 'Ongeldig companyId' });
    }
    const [companies] = await pool.query('SELECT id FROM companies WHERE id = ?', [parsedCompanyId]);
    if (companies.length === 0) {
      return res.status(400).json({ error: 'Bedrijf bestaat niet' });
    }
    nextCompanyId = parsedCompanyId;
  }

  let nextIsActive = existing.is_active;
  if (is_active !== undefined) {
    const parsedActive = parseIsActive(is_active);
    if (parsedActive === null) {
      return res.status(400).json({ error: 'Ongeldige waarde voor is_active' });
    }
    nextIsActive = parsedActive;
  }

  await pool.query(
    "UPDATE users SET email = ?, company_id = ?, is_active = ? WHERE id = ? AND role = 'client'",
    [nextEmail, nextCompanyId, nextIsActive, id]
  );

  const [rows] = await pool.query(`${clientSelectSql} AND u.id = ?`, [id]);
  return res.json(rows[0]);
});

// Soft delete: sets is_active = 0 so badgeowners.created_by references remain valid
router.delete('/:id', auth, requireRole('superadmin', 'noc_admin'), async (req, res) => {
  const id = parsePositiveInt(req.params.id);
  if (!id) {
    return res.status(400).json({ error: 'Ongeldig client-id' });
  }

  const [result] = await pool.query(
    "UPDATE users SET is_active = 0 WHERE id = ? AND role = 'client'",
    [id]
  );
  if (result.affectedRows === 0) {
    return res.status(404).json({ error: 'Client niet gevonden' });
  }

  return res.status(204).send();
});

export default router;
