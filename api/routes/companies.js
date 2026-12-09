import express from 'express';
import pool from '../db.js';
import { auth, requireRole, companyScope } from '../middleware/auth.js';
import { parsePositiveInt, isNonEmptyString } from '../utils/validation.js';

const router = express.Router();

// Trims an optional VAT number and returns { valid, value }, using null for empty input.
function normalizeVatNumber(value) {
  if (value === undefined || value === null) {
    return { valid: true, value: null };
  }
  if (typeof value !== 'string') {
    return { valid: false, value: null };
  }
  const trimmed = value.trim();
  if (trimmed.length === 0) {
    return { valid: true, value: null };
  }
  if (trimmed.length > 50) {   // matches VARCHAR(50) in companies
    return { valid: false, value: null };
  }
  return { valid: true, value: trimmed };
}

router.get('/', auth, requireRole('superadmin', 'noc_admin', 'security', 'client'), async (req, res) => {
  const scopeId = companyScope(req);

  if (scopeId !== null) {
    const [rows] = await pool.query(
      'SELECT id, name, vat_number, created_at FROM companies WHERE id = ? ORDER BY id',
      [scopeId]
    );
    return res.json(rows);
  }

  const [rows] = await pool.query(
    'SELECT id, name, vat_number, created_at FROM companies ORDER BY id'
  );
  return res.json(rows);
});

router.get('/:id', auth, requireRole('superadmin', 'noc_admin', 'security', 'client'), async (req, res) => {
  const id = parsePositiveInt(req.params.id);
  if (!id) {
    return res.status(400).json({ error: 'Ongeldig bedrijfs-id' });
  }

  const scopeId = companyScope(req);
  // Return 404 instead of 403 so a client cannot infer whether other companies exist
  if (scopeId !== null && id !== scopeId) {
    return res.status(404).json({ error: 'Bedrijf niet gevonden' });
  }

  const [rows] = await pool.query(
    'SELECT id, name, vat_number, created_at FROM companies WHERE id = ?',
    [id]
  );
  if (rows.length === 0) {
    return res.status(404).json({ error: 'Bedrijf niet gevonden' });
  }

  return res.json(rows[0]);
});

router.post('/', auth, requireRole('superadmin'), async (req, res) => {
  const { name, vat_number } = req.body ?? {};

  if (!isNonEmptyString(name, 255)) {   // matches VARCHAR(255) in companies
    return res.status(400).json({ error: 'Naam is verplicht en maximaal 255 tekens' });
  }

  const vat = normalizeVatNumber(vat_number);
  if (!vat.valid) {
    return res.status(400).json({ error: 'Ongeldig btw-nummer (maximaal 50 tekens)' });
  }

  const [result] = await pool.query(
    'INSERT INTO companies (name, vat_number) VALUES (?, ?)',
    [name.trim(), vat.value]
  );

  const [rows] = await pool.query(
    'SELECT id, name, vat_number, created_at FROM companies WHERE id = ?',
    [result.insertId]
  );
  return res.status(201).json(rows[0]);
});

router.put('/:id', auth, requireRole('superadmin'), async (req, res) => {
  const id = parsePositiveInt(req.params.id);
  if (!id) {
    return res.status(400).json({ error: 'Ongeldig bedrijfs-id' });
  }

  const { name, vat_number } = req.body ?? {};

  if (!isNonEmptyString(name, 255)) {
    return res.status(400).json({ error: 'Naam is verplicht en maximaal 255 tekens' });
  }

  const vat = normalizeVatNumber(vat_number);
  if (!vat.valid) {
    return res.status(400).json({ error: 'Ongeldig btw-nummer (maximaal 50 tekens)' });
  }

  const [result] = await pool.query(
    'UPDATE companies SET name = ?, vat_number = ? WHERE id = ?',
    [name.trim(), vat.value, id]
  );
  if (result.affectedRows === 0) {
    return res.status(404).json({ error: 'Bedrijf niet gevonden' });
  }

  const [rows] = await pool.query(
    'SELECT id, name, vat_number, created_at FROM companies WHERE id = ?',
    [id]
  );
  return res.json(rows[0]);
});

router.delete('/:id', auth, requireRole('superadmin'), async (req, res) => {
  const id = parsePositiveInt(req.params.id);
  if (!id) {
    return res.status(400).json({ error: 'Ongeldig bedrijfs-id' });
  }

  const [result] = await pool.query('DELETE FROM companies WHERE id = ?', [id]);
  if (result.affectedRows === 0) {
    return res.status(404).json({ error: 'Bedrijf niet gevonden' });
  }

  return res.status(204).send();
});

export default router;
