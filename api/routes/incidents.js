import express from 'express';
import pool from '../db.js';
import { auth, requireRole } from '../middleware/auth.js';
import { parsePositiveInt, isNonEmptyString } from '../utils/validation.js';

const router = express.Router();

const VALID_INCIDENT_STATUSES = ['open', 'afgehandeld'];

const INCIDENT_SELECT = `
  SELECT ir.id, ir.badgeowner_id, ir.reported_by, ir.reason, ir.status, ir.created_at,
         b.badge_number, b.first_name, b.last_name, b.status AS badge_status,
         u.email AS reported_by_email, u.role AS reported_by_role
  FROM incident_reports ir
  JOIN badgeowners b ON b.id = ir.badgeowner_id
  JOIN users u ON u.id = ir.reported_by
`;

// Returns the incident with joined badgeowner and reporter details, or null if not found.
async function findIncidentById(id) {
  const [rows] = await pool.query(`${INCIDENT_SELECT} WHERE ir.id = ?`, [id]);
  return rows[0] ?? null;
}

router.get('/', auth, requireRole('superadmin', 'noc_admin', 'security'), async (req, res) => {
  const { status } = req.query;
  let sql = INCIDENT_SELECT;
  const params = [];

  if (status !== undefined && status !== '') {
    if (!VALID_INCIDENT_STATUSES.includes(status)) {
      return res.status(400).json({ error: 'Ongeldige statusfilter' });
    }
    sql += ' WHERE ir.status = ?';
    params.push(status);
  }

  sql += ' ORDER BY ir.created_at DESC, ir.id DESC';

  const [rows] = await pool.query(sql, params);
  return res.json(rows);
});

router.post('/', auth, requireRole('superadmin', 'noc_admin', 'security'), async (req, res) => {
  const { badgeownerId, reason } = req.body ?? {};

  const parsedBadgeownerId = parsePositiveInt(badgeownerId);
  if (!parsedBadgeownerId) {
    return res.status(400).json({ error: 'Ongeldige badgeownerId' });
  }
  if (!isNonEmptyString(reason, 500)) {   // VARCHAR(500) limit in incident_reports
    return res.status(400).json({ error: 'Reden is verplicht en maximaal 500 tekens' });
  }

  const [badgeowners] = await pool.query(
    'SELECT id FROM badgeowners WHERE id = ?',
    [parsedBadgeownerId]
  );
  if (badgeowners.length === 0) {
    return res.status(404).json({ error: 'Badgeowner niet gevonden' });
  }

  const [result] = await pool.query(
    'INSERT INTO incident_reports (badgeowner_id, reported_by, reason) VALUES (?, ?, ?)',
    [parsedBadgeownerId, req.user.id, reason.trim()]
  );

  const created = await findIncidentById(result.insertId);
  return res.status(201).json(created);
});

router.patch('/:id', auth, requireRole('superadmin', 'noc_admin'), async (req, res) => {
  const id = parsePositiveInt(req.params.id);
  if (!id) {
    return res.status(400).json({ error: 'Ongeldig incident-id' });
  }

  const { status } = req.body ?? {};
  if (!VALID_INCIDENT_STATUSES.includes(status)) {
    return res.status(400).json({ error: 'Status moet open of afgehandeld zijn' });
  }

  const [result] = await pool.query(
    'UPDATE incident_reports SET status = ? WHERE id = ?',
    [status, id]
  );
  if (result.affectedRows === 0) {
    return res.status(404).json({ error: 'Incident niet gevonden' });
  }

  const updated = await findIncidentById(id);
  return res.json(updated);
});

export default router;
