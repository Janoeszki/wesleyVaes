import { randomUUID } from 'node:crypto';
import express from 'express';
import bcrypt from 'bcrypt';
import pool from '../db.js';
import { auth, requireRole, companyScope } from '../middleware/auth.js';
import {
  parsePositiveInt,
  isValidEmail,
  isValidPassword,
  isNonEmptyString,
  parseDateTime,
  formatMysqlDateTime
} from '../utils/validation.js';

const router = express.Router();

const VALID_STATUSES = ['actief', 'geblokkeerd', 'ingetrokken'];
const VALID_TYPES = ['langdurig', 'tijdelijk'];

const IS_VALID_EXPR =
  "(b.status = 'actief' AND b.valid_from <= NOW() AND (b.valid_until IS NULL OR b.valid_until > NOW())) AS is_valid";

const BADGEOWNER_SELECT = `
  SELECT b.id, b.user_id, b.company_id, c.name AS company_name, b.created_by,
         b.first_name, b.last_name, b.email, b.phone, b.badge_number,
         b.badge_type, b.valid_from, b.valid_until, b.status,
         b.created_at, b.updated_at,
         ${IS_VALID_EXPR}
  FROM badgeowners b
  JOIN companies c ON c.id = b.company_id
`;

const ACCESS_SELECT = `
  SELECT sr.id, sr.name, sr.hall_id, h.name AS hall_name,
         h.datacenter_id, d.name AS datacenter_name,
         sr.company_id, ba.granted_by, ba.granted_at
  FROM badgeowner_access ba
  JOIN server_rooms sr ON sr.id = ba.server_room_id
  JOIN halls h ON h.id = sr.hall_id
  JOIN datacenters d ON d.id = h.datacenter_id
  WHERE ba.badgeowner_id = ?
  ORDER BY d.name, h.name, sr.name
`;

function mapBadgeowner(row) {
  return {
    ...row,
    is_valid: Boolean(row.is_valid)
  };
}

// Loads one badgeowner optionally scoped to a company, returning null if not found.
async function findBadgeownerById(db, id, scopeCompanyId = null) {
  let sql = `${BADGEOWNER_SELECT} WHERE b.id = ?`;
  const params = [id];

  if (scopeCompanyId !== null) {
    sql += ' AND b.company_id = ?';
    params.push(scopeCompanyId);
  }

  const [rows] = await db.query(sql, params);
  return rows[0] ? mapBadgeowner(rows[0]) : null;
}

// Generates a server-side UUID v4 and retries up to 5 times on a rare UNIQUE collision.
// Rethrows any other database error immediately.
async function insertBadgeownerWithUniqueKey(connection, paramsBeforeBadge, paramsAfterBadge) {
  for (let attempt = 0; attempt < 5; attempt++) {
    const badgeNumber = randomUUID();
    try {
      const [result] = await connection.query(
        `INSERT INTO badgeowners
           (user_id, company_id, created_by, first_name, last_name, email, phone, badge_number, badge_type, valid_from, valid_until)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [...paramsBeforeBadge, badgeNumber, ...paramsAfterBadge]
      );
      return result.insertId;
    } catch (err) {
      const isBadgeDuplicate =
        err.code === 'ER_DUP_ENTRY' && err.sqlMessage?.includes('badge_number');
      if (!isBadgeDuplicate || attempt === 4) {
        throw err;
      }
    }
  }
}

// ---------- Badgeowners ----------

router.get(
  '/badgeowners',
  auth,
  requireRole('superadmin', 'noc_admin', 'security', 'client'),
  async (req, res) => {
    const scopeCompanyId = companyScope(req);
    const conditions = [];
    const params = [];

    if (scopeCompanyId !== null) {
      // Ignore ?companyId= for clients so company isolation cannot be bypassed
      conditions.push('b.company_id = ?');
      params.push(scopeCompanyId);
    } else if (req.query.companyId !== undefined && req.query.companyId !== '') {
      const companyId = parsePositiveInt(req.query.companyId);
      if (!companyId) {
        return res.status(400).json({ error: 'Ongeldige companyId' });
      }
      conditions.push('b.company_id = ?');
      params.push(companyId);
    }

    if (req.query.status !== undefined && req.query.status !== '') {
      if (!VALID_STATUSES.includes(req.query.status)) {
        return res.status(400).json({ error: 'Ongeldige statusfilter' });
      }
      conditions.push('b.status = ?');
      params.push(req.query.status);
    }

    if (req.query.type !== undefined && req.query.type !== '') {
      if (!VALID_TYPES.includes(req.query.type)) {
        return res.status(400).json({ error: 'Ongeldige typefilter' });
      }
      conditions.push('b.badge_type = ?');
      params.push(req.query.type);
    }

    if (typeof req.query.search === 'string' && req.query.search.trim().length > 0) {
      const term = `%${req.query.search.trim()}%`;
      conditions.push(
        '(b.first_name LIKE ? OR b.last_name LIKE ? OR b.email LIKE ? OR b.badge_number LIKE ?)'
      );
      params.push(term, term, term, term);
    }

    let sql = BADGEOWNER_SELECT;
    if (conditions.length > 0) {
      sql += ` WHERE ${conditions.join(' AND ')}`;
    }
    sql += ' ORDER BY b.id';

    const [rows] = await pool.query(sql, params);
    return res.json(rows.map(mapBadgeowner));
  }
);

router.get(
  '/badgeowners/:id',
  auth,
  requireRole('superadmin', 'noc_admin', 'security', 'client'),
  async (req, res) => {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({ error: 'Ongeldig badgeowner-id' });
    }

    const badgeowner = await findBadgeownerById(pool, id, companyScope(req));
    if (!badgeowner) {
      return res.status(404).json({ error: 'Badgeowner niet gevonden' });
    }

    return res.json(badgeowner);
  }
);

// Creates the login account and badgeowner record in one transaction with a server-generated UUID badge number.
router.post(
  '/badgeowners',
  auth,
  requireRole('superadmin', 'noc_admin', 'client'),
  async (req, res) => {
    const {
      first_name,
      last_name,
      email,
      phone,
      badge_type,
      valid_from,
      valid_until,
      initialPassword,
      companyId
    } = req.body ?? {};

    const scopeCompanyId = companyScope(req);
    let targetCompanyId;

    if (scopeCompanyId !== null) {
      // Ignore body companyId so a client can only create badges for its own company
      targetCompanyId = scopeCompanyId;
    } else {
      targetCompanyId = parsePositiveInt(companyId);
      if (!targetCompanyId) {
        return res.status(400).json({ error: 'Ongeldig of ontbrekend companyId' });
      }
      const [companies] = await pool.query('SELECT id FROM companies WHERE id = ?', [targetCompanyId]);
      if (companies.length === 0) {
        return res.status(400).json({ error: 'Bedrijf bestaat niet' });
      }
    }

    if (!isNonEmptyString(first_name, 100)) {   // VARCHAR(100) limit in badgeowners
      return res.status(400).json({ error: 'Voornaam is verplicht en maximaal 100 tekens' });
    }
    if (!isNonEmptyString(last_name, 100)) {   // VARCHAR(100) limit in badgeowners
      return res.status(400).json({ error: 'Achternaam is verplicht en maximaal 100 tekens' });
    }
    if (!isValidEmail(email)) {
      return res.status(400).json({ error: 'Ongeldig e-mailadres' });
    }
    if (phone !== undefined && phone !== null && phone !== '' && !isNonEmptyString(phone, 30)) {   // VARCHAR(30) limit
      return res.status(400).json({ error: 'Telefoonnummer mag maximaal 30 tekens zijn' });
    }
    if (!VALID_TYPES.includes(badge_type)) {
      return res.status(400).json({ error: 'badge_type moet langdurig of tijdelijk zijn' });
    }
    if (!isValidPassword(initialPassword)) {
      return res.status(400).json({ error: 'initialPassword moet tussen 8 en 72 tekens lang zijn' });
    }

    let parsedValidFrom = new Date();
    if (valid_from !== undefined && valid_from !== null && valid_from !== '') {
      parsedValidFrom = parseDateTime(valid_from);
      if (!parsedValidFrom) {
        return res.status(400).json({ error: 'Ongeldige datum voor valid_from' });
      }
    }

    let parsedValidUntil = null;
    if (valid_until !== undefined && valid_until !== null && valid_until !== '') {
      parsedValidUntil = parseDateTime(valid_until);
      if (!parsedValidUntil) {
        return res.status(400).json({ error: 'Ongeldige datum voor valid_until' });
      }
    }

    if (badge_type === 'tijdelijk') {
      if (!parsedValidUntil) {
        return res.status(400).json({ error: 'valid_until is verplicht voor een tijdelijke badge' });
      }
      if (parsedValidUntil <= new Date()) {
        return res.status(400).json({ error: 'valid_until moet in de toekomst liggen' });
      }
    }

    if (parsedValidUntil !== null && parsedValidUntil <= parsedValidFrom) {
      return res.status(400).json({ error: 'valid_until moet na valid_from liggen' });
    }

    const cleanEmail = email.trim().toLowerCase();
    const cleanPhone = phone === undefined || phone === null || phone === '' ? null : phone.trim();
    const passwordHash = await bcrypt.hash(initialPassword, 10);

    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      // Create the login account first so user_id can be linked on badgeowners
      const [userResult] = await connection.query(
        "INSERT INTO users (email, password_hash, role, company_id) VALUES (?, ?, 'badgeowner', NULL)",
        [cleanEmail, passwordHash]
      );

      const badgeId = await insertBadgeownerWithUniqueKey(
        connection,
        [
          userResult.insertId,
          targetCompanyId,
          req.user.id,
          first_name.trim(),
          last_name.trim(),
          cleanEmail,
          cleanPhone
        ],
        [
          badge_type,
          formatMysqlDateTime(parsedValidFrom),
          parsedValidUntil ? formatMysqlDateTime(parsedValidUntil) : null
        ]
      );

      const created = await findBadgeownerById(connection, badgeId);
      await connection.commit();

      return res.status(201).json(created);
    } catch (err) {
      await connection.rollback();
      throw err;
    } finally {
      connection.release();
    }
  }
);

// Updates editable badgeowner fields and syncs users.email in one transaction; badge_number stays immutable.
router.put(
  '/badgeowners/:id',
  auth,
  requireRole('superadmin', 'noc_admin'),
  async (req, res) => {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({ error: 'Ongeldig badgeowner-id' });
    }

    const {
      first_name,
      last_name,
      email,
      phone,
      badge_type,
      valid_from,
      valid_until,
      status,
      companyId
    } = req.body ?? {};

    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      const [existingRows] = await connection.query(
        'SELECT * FROM badgeowners WHERE id = ?',
        [id]
      );
      const existing = existingRows[0];
      if (!existing) {
        await connection.rollback();
        return res.status(404).json({ error: 'Badgeowner niet gevonden' });
      }

      let nextCompanyId = existing.company_id;
      if (companyId !== undefined) {
        const parsedCompanyId = parsePositiveInt(companyId);
        if (!parsedCompanyId) {
          await connection.rollback();
          return res.status(400).json({ error: 'Ongeldig companyId' });
        }
        const [companies] = await connection.query(
          'SELECT id FROM companies WHERE id = ?',
          [parsedCompanyId]
        );
        if (companies.length === 0) {
          await connection.rollback();
          return res.status(400).json({ error: 'Bedrijf bestaat niet' });
        }
        nextCompanyId = parsedCompanyId;
      }

      let nextFirstName = existing.first_name;
      if (first_name !== undefined) {
        if (!isNonEmptyString(first_name, 100)) {
          await connection.rollback();
          return res.status(400).json({ error: 'Voornaam is verplicht en maximaal 100 tekens' });
        }
        nextFirstName = first_name.trim();
      }

      let nextLastName = existing.last_name;
      if (last_name !== undefined) {
        if (!isNonEmptyString(last_name, 100)) {
          await connection.rollback();
          return res.status(400).json({ error: 'Achternaam is verplicht en maximaal 100 tekens' });
        }
        nextLastName = last_name.trim();
      }

      let nextEmail = existing.email;
      if (email !== undefined) {
        if (!isValidEmail(email)) {
          await connection.rollback();
          return res.status(400).json({ error: 'Ongeldig e-mailadres' });
        }
        nextEmail = email.trim().toLowerCase();
      }

      let nextPhone = existing.phone;
      if (phone !== undefined) {
        if (phone === null || phone === '') {
          nextPhone = null;
        } else if (!isNonEmptyString(phone, 30)) {
          await connection.rollback();
          return res.status(400).json({ error: 'Telefoonnummer mag maximaal 30 tekens zijn' });
        } else {
          nextPhone = phone.trim();
        }
      }

      let nextBadgeType = existing.badge_type;
      if (badge_type !== undefined) {
        if (!VALID_TYPES.includes(badge_type)) {
          await connection.rollback();
          return res.status(400).json({ error: 'badge_type moet langdurig of tijdelijk zijn' });
        }
        nextBadgeType = badge_type;
      }

      let nextStatus = existing.status;
      if (status !== undefined) {
        if (!VALID_STATUSES.includes(status)) {
          await connection.rollback();
          return res.status(400).json({ error: 'Ongeldige badge-status' });
        }
        nextStatus = status;
      }

      let nextValidFrom = new Date(existing.valid_from);
      if (valid_from !== undefined) {
        const parsedFrom = parseDateTime(valid_from);
        if (!parsedFrom) {
          await connection.rollback();
          return res.status(400).json({ error: 'Ongeldige datum voor valid_from' });
        }
        nextValidFrom = parsedFrom;
      }

      let nextValidUntil = existing.valid_until ? new Date(existing.valid_until) : null;
      if (valid_until !== undefined) {
        if (valid_until === null || valid_until === '') {
          nextValidUntil = null;
        } else {
          const parsedUntil = parseDateTime(valid_until);
          if (!parsedUntil) {
            await connection.rollback();
            return res.status(400).json({ error: 'Ongeldige datum voor valid_until' });
          }
          nextValidUntil = parsedUntil;
        }
      }

      if (nextBadgeType === 'tijdelijk' && !nextValidUntil) {
        await connection.rollback();
        return res.status(400).json({ error: 'valid_until is verplicht voor een tijdelijke badge' });
      }
      if (nextValidUntil !== null && nextValidUntil <= nextValidFrom) {
        await connection.rollback();
        return res.status(400).json({ error: 'valid_until moet na valid_from liggen' });
      }

      // Keep badge_number out of UPDATE so an issued key cannot be overwritten
      await connection.query(
        `UPDATE badgeowners
         SET company_id = ?, first_name = ?, last_name = ?, email = ?, phone = ?,
             badge_type = ?, valid_from = ?, valid_until = ?, status = ?
         WHERE id = ?`,
        [
          nextCompanyId,
          nextFirstName,
          nextLastName,
          nextEmail,
          nextPhone,
          nextBadgeType,
          formatMysqlDateTime(nextValidFrom),
          nextValidUntil ? formatMysqlDateTime(nextValidUntil) : null,
          nextStatus,
          id
        ]
      );

      if (nextEmail !== existing.email && existing.user_id !== null) {
        await connection.query(
          'UPDATE users SET email = ? WHERE id = ?',
          [nextEmail, existing.user_id]
        );
      }

      const updated = await findBadgeownerById(connection, id);
      await connection.commit();

      return res.json(updated);
    } catch (err) {
      await connection.rollback();
      throw err;
    } finally {
      connection.release();
    }
  }
);

router.patch(
  '/badgeowners/:id/status',
  auth,
  requireRole('superadmin', 'noc_admin'),
  async (req, res) => {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({ error: 'Ongeldig badgeowner-id' });
    }

    const { status } = req.body ?? {};
    if (!VALID_STATUSES.includes(status)) {
      return res.status(400).json({ error: 'Ongeldige badge-status' });
    }

    const [result] = await pool.query(
      'UPDATE badgeowners SET status = ? WHERE id = ?',
      [status, id]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Badgeowner niet gevonden' });
    }

    const updated = await findBadgeownerById(pool, id);
    return res.json(updated);
  }
);

// Deletes the badgeowner and its linked badgeowner login account in one transaction.
router.delete(
  '/badgeowners/:id',
  auth,
  requireRole('superadmin', 'noc_admin'),
  async (req, res) => {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({ error: 'Ongeldig badgeowner-id' });
    }

    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      const [existingRows] = await connection.query(
        'SELECT id, user_id FROM badgeowners WHERE id = ?',
        [id]
      );
      const existing = existingRows[0];
      if (!existing) {
        await connection.rollback();
        return res.status(404).json({ error: 'Badgeowner niet gevonden' });
      }

      await connection.query('DELETE FROM badgeowners WHERE id = ?', [id]);

      // Remove the linked login account after the badgeowner row is deleted
      if (existing.user_id !== null) {
        await connection.query(
          "DELETE FROM users WHERE id = ? AND role = 'badgeowner'",
          [existing.user_id]
        );
      }

      await connection.commit();
      return res.status(204).send();
    } catch (err) {
      await connection.rollback();
      throw err;
    } finally {
      connection.release();
    }
  }
);

// ---------- Access rights ----------

router.get(
  '/badgeowners/:id/access',
  auth,
  requireRole('superadmin', 'noc_admin', 'security', 'client'),
  async (req, res) => {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({ error: 'Ongeldig badgeowner-id' });
    }

    const badgeowner = await findBadgeownerById(pool, id, companyScope(req));
    if (!badgeowner) {
      return res.status(404).json({ error: 'Badgeowner niet gevonden' });
    }

    const [rows] = await pool.query(ACCESS_SELECT, [id]);
    return res.json(rows);
  }
);

// Replaces all room assignments atomically after verifying every room belongs to the badgeowner's company.
router.put(
  '/badgeowners/:id/access',
  auth,
  requireRole('superadmin', 'noc_admin', 'client'),
  async (req, res) => {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({ error: 'Ongeldig badgeowner-id' });
    }

    const { serverRoomIds } = req.body ?? {};
    if (!Array.isArray(serverRoomIds)) {
      return res.status(400).json({ error: 'serverRoomIds moet een array zijn' });
    }

    const parsedIds = [];
    for (const rawId of serverRoomIds) {
      const parsed = parsePositiveInt(rawId);
      if (!parsed) {
        return res.status(400).json({ error: 'Ongeldig serverRoomId in lijst' });
      }
      parsedIds.push(parsed);
    }
    const uniqueRoomIds = [...new Set(parsedIds)];

    const scopeCompanyId = companyScope(req);
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      const badgeowner = await findBadgeownerById(connection, id, scopeCompanyId);
      if (!badgeowner) {
        await connection.rollback();
        return res.status(404).json({ error: 'Badgeowner niet gevonden' });
      }

      if (uniqueRoomIds.length > 0) {
        const placeholders = uniqueRoomIds.map(() => '?').join(', ');
        const [rooms] = await connection.query(
          `SELECT id, company_id FROM server_rooms WHERE id IN (${placeholders})`,
          uniqueRoomIds
        );

        const allMatchCompany =
          rooms.length === uniqueRoomIds.length &&
          rooms.every((room) => room.company_id === badgeowner.company_id);

        if (!allMatchCompany) {
          await connection.rollback();
          return res.status(400).json({
            error: 'Lokaal hoort niet bij de werkgever van deze badgeowner'
          });
        }
      }

      await connection.query(
        'DELETE FROM badgeowner_access WHERE badgeowner_id = ?',
        [badgeowner.id]
      );

      for (const roomId of uniqueRoomIds) {
        await connection.query(
          'INSERT INTO badgeowner_access (badgeowner_id, server_room_id, company_id, granted_by) VALUES (?, ?, ?, ?)',
          [badgeowner.id, roomId, badgeowner.company_id, req.user.id]
        );
      }

      const [updatedAccess] = await connection.query(ACCESS_SELECT, [badgeowner.id]);
      await connection.commit();

      return res.json(updatedAccess);
    } catch (err) {
      await connection.rollback();
      throw err;
    } finally {
      connection.release();
    }
  }
);

// ---------- Access check ----------

// Access check: always returns HTTP 200 with { allowed, reason } for gate verification.
router.get(
  '/access-check',
  auth,
  requireRole('superadmin', 'noc_admin', 'security'),
  async (req, res) => {
    const { badgeNumber, serverRoomId } = req.query;

    if (!isNonEmptyString(badgeNumber, 50)) {
      return res.status(400).json({ error: 'Ongeldig of ontbrekend badgeNumber' });
    }

    const parsedRoomId = parsePositiveInt(serverRoomId);
    if (!parsedRoomId) {
      return res.status(400).json({ error: 'Ongeldig of ontbrekend serverRoomId' });
    }

    const [badges] = await pool.query(
      `SELECT b.id, b.status, ${IS_VALID_EXPR}
       FROM badgeowners b
       WHERE b.badge_number = ?`,
      [badgeNumber.trim()]
    );

    const badge = badges[0];
    if (!badge) {
      return res.json({ allowed: false, reason: 'onbekende badge' });
    }
    if (badge.status === 'geblokkeerd') {
      return res.json({ allowed: false, reason: 'badge geblokkeerd' });
    }
    if (badge.status === 'ingetrokken') {
      return res.json({ allowed: false, reason: 'badge ingetrokken' });
    }
    if (!Boolean(badge.is_valid)) {
      return res.json({ allowed: false, reason: 'badge verlopen' });
    }

    const [accessRows] = await pool.query(
      'SELECT 1 FROM badgeowner_access WHERE badgeowner_id = ? AND server_room_id = ?',
      [badge.id, parsedRoomId]
    );
    if (accessRows.length === 0) {
      return res.json({ allowed: false, reason: 'geen toegang tot dit lokaal' });
    }

    return res.json({ allowed: true, reason: null });
  }
);

export default router;
