import { randomUUID } from 'node:crypto';
import bcrypt from 'bcrypt';
import pool from './db.js';

const SALT_ROUNDS = 10;   // standaard balans tussen veiligheid en snelheid bij lokaal testen
const UUID_V4_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

async function upsertUser(connection, { email, password, role, companyId = null }) {
  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  const [existing] = await connection.query(
    'SELECT id FROM users WHERE email = ?',
    [email],
  );

  if (existing.length > 0) {
    await connection.query(
      'UPDATE users SET password_hash = ?, role = ?, company_id = ?, is_active = 1 WHERE id = ?',
      [passwordHash, role, companyId, existing[0].id],
    );
    return existing[0].id;
  }

  const [result] = await connection.query(
    'INSERT INTO users (email, password_hash, role, company_id, is_active) VALUES (?, ?, ?, ?, 1)',
    [email, passwordHash, role, companyId],
  );
  return result.insertId;
}

async function seed() {
  const adminEmail = process.env.SEED_ADMIN_EMAIL?.trim();
  const adminPassword = process.env.SEED_ADMIN_PASSWORD;
  const clientEmail = process.env.SEED_CLIENT_EMAIL?.trim();
  const clientPassword = process.env.SEED_CLIENT_PASSWORD;
  const clientCompanyId = Number(process.env.SEED_CLIENT_COMPANY_ID);

  if (!adminEmail || !adminPassword) {
    throw new Error('SEED_ADMIN_EMAIL en SEED_ADMIN_PASSWORD moeten in .env staan');
  }

  if (!clientEmail || !clientPassword || !Number.isInteger(clientCompanyId) || clientCompanyId <= 0) {
    throw new Error('SEED_CLIENT_EMAIL, SEED_CLIENT_PASSWORD en SEED_CLIENT_COMPANY_ID moeten geldig in .env staan');
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    await upsertUser(connection, {
      email: adminEmail,
      password: adminPassword,
      role: 'superadmin',
    });

    await upsertUser(connection, {
      email: 'noc@badgemanagement.be',
      password: 'NocAdmin123!',
      role: 'noc_admin',
    });

    await upsertUser(connection, {
      email: 'security@badgemanagement.be',
      password: 'Security123!',
      role: 'security',
    });

    const clientAId = await upsertUser(connection, {
      email: clientEmail,
      password: clientPassword,
      role: 'client',
      companyId: clientCompanyId,
    });

    await upsertUser(connection, {
      email: 'clientb@datashield.be',
      password: 'ClientB123!',
      role: 'client',
      companyId: 2,
    });

    // Badgeowners krijgen company_id NULL op users; hun bedrijf hangt aan de badgeowners-tabel
    const badgeownerUserId = await upsertUser(connection, {
      email: 'badgeowner@cloudcore.be',
      password: 'BadgeOwner123!',
      role: 'badgeowner',
      companyId: null,
    });

    const [existingBadgeowner] = await connection.query(
      'SELECT id, badge_number FROM badgeowners WHERE user_id = ? LIMIT 1',
      [badgeownerUserId],
    );

    let badgeownerId;
    if (existingBadgeowner.length > 0) {
      badgeownerId = existingBadgeowner[0].id;
      // Behoud bestaande UUID bij heruitvoeren van seed; vervang verouderde tekstcodes
      const badgeNumber = UUID_V4_REGEX.test(existingBadgeowner[0].badge_number)
        ? existingBadgeowner[0].badge_number
        : randomUUID();
      await connection.query(
        `UPDATE badgeowners
         SET user_id = ?, company_id = 1, created_by = ?, first_name = ?, last_name = ?,
             email = ?, phone = ?, badge_number = ?, badge_type = 'langdurig',
             valid_until = NULL, status = 'actief'
         WHERE id = ?`,
        [
          badgeownerUserId,
          clientAId,
          'Jan',
          'Peeters',
          'badgeowner@cloudcore.be',
          '+32470112233',
          badgeNumber,
          badgeownerId,
        ],
      );
    } else {
      const badgeNumber = randomUUID();
      const [badgeResult] = await connection.query(
        `INSERT INTO badgeowners
           (user_id, company_id, created_by, first_name, last_name, email, phone, badge_number, badge_type, valid_until, status)
         VALUES (?, 1, ?, ?, ?, ?, ?, ?, 'langdurig', NULL, 'actief')`,
        [
          badgeownerUserId,
          clientAId,
          'Jan',
          'Peeters',
          'badgeowner@cloudcore.be',
          '+32470112233',
          badgeNumber,
        ],
      );
      badgeownerId = badgeResult.insertId;
    }

    await connection.query(
      `INSERT INTO badgeowner_access (badgeowner_id, server_room_id, company_id, granted_by)
       VALUES (?, 1, 1, ?)
       ON DUPLICATE KEY UPDATE granted_by = ?`,
      [badgeownerId, clientAId, clientAId],
    );

    await connection.commit();
    console.log('Seed voltooid voor superadmin, noc_admin, security, clients en badgeowner');
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

try {
  await seed();
} catch (error) {
  console.error('Fout tijdens seeden:', error.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
