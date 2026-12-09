import express from 'express';
import bcrypt from 'bcrypt';
import pool from '../db.js';
import { auth, requireRole, createToken } from '../middleware/auth.js';
import { isValidEmail, isValidPassword, isNonEmptyString } from '../utils/validation.js';

const router = express.Router();

const BADGEOWNER_SELECT = `
  SELECT b.id, b.user_id, b.company_id, b.created_by, b.first_name, b.last_name,
         b.email, b.phone, b.badge_number, b.badge_type, b.valid_from, b.valid_until,
         b.status, b.created_at, b.updated_at,
         (b.status = 'actief' AND b.valid_from <= NOW() AND (b.valid_until IS NULL OR b.valid_until > NOW())) AS is_valid
  FROM badgeowners b
  WHERE b.user_id = ?
`;

const ALLOWED_SELF_FIELDS = new Set(['first_name', 'last_name', 'phone', 'email']);

// Validates email and password against active users.
// Returns the user row, or null when credentials are invalid or inactive.
async function authenticateCredentials(email, password) {
  if (!isValidEmail(email) || !isValidPassword(password)) {
    return null;
  }

  const [rows] = await pool.query(
    'SELECT id, email, password_hash, role, company_id, is_active FROM users WHERE email = ?',
    [email.trim()]
  );

  const user = rows[0];
  if (!user || !user.is_active) {
    return null;
  }

  const matches = await bcrypt.compare(password, user.password_hash);
  if (!matches) {
    return null;
  }

  return user;
}

function getCookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'strict',
    secure: process.env.NODE_ENV === 'production'
  };
}

// ---------- Authentication ----------

// Token login: returns a signed JWT in the JSON response
router.post('/login', async (req, res) => {
  const { email, password } = req.body ?? {};
  const user = await authenticateCredentials(email, password);
  if (!user) {
    // Always return the same error so callers cannot probe valid email addresses
    return res.status(401).json({ error: 'E-mail of wachtwoord is fout' });
  }

  const token = createToken(user);
  return res.json({ token });
});

// Cookie login: stores the JWT in an httpOnly cookie
router.post('/login-cookie', async (req, res) => {
  const { email, password } = req.body ?? {};
  const user = await authenticateCredentials(email, password);
  if (!user) {
    return res.status(401).json({ error: 'E-mail of wachtwoord is fout' });
  }

  const token = createToken(user);
  res.cookie('token', token, {
    ...getCookieOptions(),
    maxAge: 60 * 60 * 1000   // 1 hour, matching JWT expiry
  });
  return res.json({ message: 'Ingelogd' });
});

router.post('/logout', (req, res) => {
  res.clearCookie('token', getCookieOptions());
  return res.status(204).send();
});

// ---------- Own profile ----------

router.get('/me', auth, async (req, res) => {
  const profile = {
    id: req.user.id,
    email: req.user.email,
    role: req.user.role,
    company_id: req.user.company_id
  };

  if (req.user.role === 'badgeowner') {
    const [rows] = await pool.query(BADGEOWNER_SELECT, [req.user.id]);
    const badgeowner = rows[0];
    profile.badgeowner = badgeowner
      ? { ...badgeowner, is_valid: Boolean(badgeowner.is_valid) }
      : null;
  }

  return res.json(profile);
});

// Self-service profile update: accepts only the 4 whitelisted fields and syncs users.email in one transaction.
router.patch('/me', auth, requireRole('badgeowner'), async (req, res) => {
  const body = req.body ?? {};
  if (typeof body !== 'object' || Array.isArray(body)) {
    return res.status(400).json({ error: 'Ongeldige request body' });
  }

  const keys = Object.keys(body);
  if (keys.some((key) => !ALLOWED_SELF_FIELDS.has(key))) {
    return res.status(400).json({
      error: 'Alleen first_name, last_name, phone en email mogen aangepast worden'
    });
  }

  if (keys.length === 0) {
    return res.status(400).json({ error: 'Geen velden om bij te werken' });
  }

  const { first_name, last_name, phone, email } = body;

  if (first_name !== undefined && !isNonEmptyString(first_name, 100)) {   // VARCHAR(100) limit
    return res.status(400).json({ error: 'Voornaam is verplicht en maximaal 100 tekens' });
  }
  if (last_name !== undefined && !isNonEmptyString(last_name, 100)) {   // VARCHAR(100) limit
    return res.status(400).json({ error: 'Achternaam is verplicht en maximaal 100 tekens' });
  }
  if (email !== undefined && !isValidEmail(email)) {
    return res.status(400).json({ error: 'Ongeldig e-mailadres' });
  }
  if (phone !== undefined && phone !== null && phone !== '' && !isNonEmptyString(phone, 30)) {   // VARCHAR(30) limit
    return res.status(400).json({ error: 'Telefoonnummer mag maximaal 30 tekens zijn' });
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const [existingRows] = await connection.query(
      'SELECT id, first_name, last_name, phone, email FROM badgeowners WHERE user_id = ?',
      [req.user.id]
    );
    const existing = existingRows[0];
    if (!existing) {
      await connection.rollback();
      return res.status(404).json({ error: 'Badgeowner niet gevonden' });
    }

    const nextFirstName = first_name !== undefined ? first_name.trim() : existing.first_name;
    const nextLastName = last_name !== undefined ? last_name.trim() : existing.last_name;
    const nextEmail = email !== undefined ? email.trim() : existing.email;
    let nextPhone = existing.phone;
    if (phone !== undefined) {
      nextPhone = phone === null || phone === '' ? null : phone.trim();
    }

    await connection.query(
      'UPDATE badgeowners SET first_name = ?, last_name = ?, phone = ?, email = ? WHERE id = ?',
      [nextFirstName, nextLastName, nextPhone, nextEmail, existing.id]
    );

    if (email !== undefined) {
      await connection.query(
        'UPDATE users SET email = ? WHERE id = ?',
        [nextEmail, req.user.id]
      );
    }

    const [updatedRows] = await connection.query(BADGEOWNER_SELECT, [req.user.id]);
    await connection.commit();

    const updated = updatedRows[0];
    return res.json({ ...updated, is_valid: Boolean(updated.is_valid) });
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
});

// Verifies the current password before hashing and saving the new one.
router.patch('/me/password', auth, async (req, res) => {
  const { currentPassword, newPassword } = req.body ?? {};
  if (typeof currentPassword !== 'string' || !currentPassword) {
    return res.status(400).json({ error: 'Huidig wachtwoord is verplicht' });
  }
  if (!isValidPassword(newPassword)) {
    return res.status(400).json({ error: 'Nieuw wachtwoord moet tussen 8 en 72 tekens lang zijn' });
  }

  const [rows] = await pool.query(
    'SELECT password_hash FROM users WHERE id = ?',
    [req.user.id]
  );
  const user = rows[0];
  if (!user) {
    return res.status(401).json({ error: 'Authenticatie vereist' });
  }

  const matches = await bcrypt.compare(currentPassword, user.password_hash);
  if (!matches) {
    return res.status(401).json({ error: 'Huidig wachtwoord is fout' });
  }

  const passwordHash = await bcrypt.hash(newPassword, 10);
  await pool.query(
    'UPDATE users SET password_hash = ? WHERE id = ?',
    [passwordHash, req.user.id]
  );

  return res.status(204).send();
});

export default router;
