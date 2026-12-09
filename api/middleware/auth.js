import jwt from 'jsonwebtoken';
import pool from '../db.js';

export function createToken(user) {
  return jwt.sign(
    { id: user.id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: '1h' }
  );
}

// Checks Authorization: Bearer first, then falls back to the token cookie.
// Returns null when no token is present.
export function getToken(req) {
  const authHeader = req.headers.authorization;
  if (typeof authHeader === 'string') {
    const parts = authHeader.split(' ');
    if (parts.length === 2 && parts[0] === 'Bearer' && parts[1]) {
      return parts[1];
    }
  }

  return typeof req.cookies?.token === 'string' && req.cookies.token
    ? req.cookies.token
    : null;
}

// Verifies the JWT and loads the active user.
// Returns null when the token is invalid or the account is inactive.
export async function findUserByToken(token) {
  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return null;
  }

  if (!payload || typeof payload !== 'object' || !payload.id) {
    return null;
  }

  const [users] = await pool.query(
    'SELECT id, email, role, company_id, is_active FROM users WHERE id = ?',
    [payload.id]
  );

  const user = users[0];
  if (!user || !user.is_active) {
    return null;
  }

  // For a badgeowner, company_id lives on the linked badgeowners row rather than users
  if (user.role === 'badgeowner') {
    const [badgeowners] = await pool.query(
      'SELECT id, company_id FROM badgeowners WHERE user_id = ?',
      [user.id]
    );
    const badgeowner = badgeowners[0];
    if (badgeowner) {
      user.badgeowner_id = badgeowner.id;
      user.company_id = badgeowner.company_id;
    }
  }

  return user;
}

// Middleware: verifies the JWT from header or cookie and attaches req.user
export async function auth(req, res, next) {
  const token = getToken(req);
  if (!token) {
    return res.status(401).json({ error: 'Authenticatie vereist' });
  }

  const user = await findUserByToken(token);
  if (!user) {
    return res.status(401).json({ error: 'Authenticatie vereist' });
  }

  req.user = user;
  next();
}

// Middleware: restricts access to the given roles, returning 403 otherwise
export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Geen toegang voor deze rol' });
    }
    next();
  };
}

// Returns company_id for client users, or null for unrestricted roles.
export function companyScope(req) {
  if (req.user?.role === 'client') {
    return req.user.company_id;
  }
  return null;
}
