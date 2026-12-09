import express from 'express';
import pool from '../db.js';
import { auth, requireRole, companyScope } from '../middleware/auth.js';
import { parsePositiveInt, isNonEmptyString } from '../utils/validation.js';

const router = express.Router();

// ---------- Datacenters ----------

router.get('/datacenters', auth, requireRole('superadmin', 'noc_admin', 'security'), async (req, res) => {
  const [rows] = await pool.query(
    'SELECT id, name, address, created_at FROM datacenters ORDER BY id'
  );
  return res.json(rows);
});

router.post('/datacenters', auth, requireRole('superadmin'), async (req, res) => {
  const { name, address } = req.body ?? {};

  if (!isNonEmptyString(name, 255)) {   // overeenkomstig VARCHAR(255) in datacenters
    return res.status(400).json({ error: 'Naam is verplicht en maximaal 255 tekens' });
  }
  if (!isNonEmptyString(address, 255)) {   // overeenkomstig VARCHAR(255) in datacenters
    return res.status(400).json({ error: 'Adres is verplicht en maximaal 255 tekens' });
  }

  const [result] = await pool.query(
    'INSERT INTO datacenters (name, address) VALUES (?, ?)',
    [name.trim(), address.trim()]
  );

  const [rows] = await pool.query(
    'SELECT id, name, address, created_at FROM datacenters WHERE id = ?',
    [result.insertId]
  );
  return res.status(201).json(rows[0]);
});

router.put('/datacenters/:id', auth, requireRole('superadmin'), async (req, res) => {
  const id = parsePositiveInt(req.params.id);
  if (!id) {
    return res.status(400).json({ error: 'Ongeldig datacenter-id' });
  }

  const { name, address } = req.body ?? {};

  if (!isNonEmptyString(name, 255)) {
    return res.status(400).json({ error: 'Naam is verplicht en maximaal 255 tekens' });
  }
  if (!isNonEmptyString(address, 255)) {
    return res.status(400).json({ error: 'Adres is verplicht en maximaal 255 tekens' });
  }

  const [result] = await pool.query(
    'UPDATE datacenters SET name = ?, address = ? WHERE id = ?',
    [name.trim(), address.trim(), id]
  );
  if (result.affectedRows === 0) {
    return res.status(404).json({ error: 'Datacenter niet gevonden' });
  }

  const [rows] = await pool.query(
    'SELECT id, name, address, created_at FROM datacenters WHERE id = ?',
    [id]
  );
  return res.json(rows[0]);
});

router.delete('/datacenters/:id', auth, requireRole('superadmin'), async (req, res) => {
  const id = parsePositiveInt(req.params.id);
  if (!id) {
    return res.status(400).json({ error: 'Ongeldig datacenter-id' });
  }

  const [result] = await pool.query('DELETE FROM datacenters WHERE id = ?', [id]);
  if (result.affectedRows === 0) {
    return res.status(404).json({ error: 'Datacenter niet gevonden' });
  }

  return res.status(204).send();
});

// ---------- Zalen ----------

const hallSelectSql = `
  SELECT h.id, h.datacenter_id, h.name, d.name AS datacenter_name
  FROM halls h
  JOIN datacenters d ON d.id = h.datacenter_id
`;

router.get('/halls', auth, requireRole('superadmin', 'noc_admin', 'security'), async (req, res) => {
  const rawDatacenterId = req.query.datacenterId;
  let sql = hallSelectSql;
  const params = [];

  if (rawDatacenterId !== undefined && rawDatacenterId !== '') {
    const datacenterId = parsePositiveInt(rawDatacenterId);
    if (!datacenterId) {
      return res.status(400).json({ error: 'Ongeldig datacenterId' });
    }
    sql += ' WHERE h.datacenter_id = ?';
    params.push(datacenterId);
  }

  sql += ' ORDER BY h.id';

  const [rows] = await pool.query(sql, params);
  return res.json(rows);
});

router.post('/halls', auth, requireRole('superadmin'), async (req, res) => {
  const { datacenterId, datacenter_id, name } = req.body ?? {};
  const parsedDatacenterId = parsePositiveInt(datacenterId ?? datacenter_id);

  if (!parsedDatacenterId) {
    return res.status(400).json({ error: 'Ongeldig datacenterId' });
  }
  if (!isNonEmptyString(name, 100)) {   // overeenkomstig VARCHAR(100) in halls
    return res.status(400).json({ error: 'Naam is verplicht en maximaal 100 tekens' });
  }

  // Expliciete check geeft een duidelijke 400 in plaats van een vage FK-fout
  const [datacenters] = await pool.query(
    'SELECT id FROM datacenters WHERE id = ?',
    [parsedDatacenterId]
  );
  if (datacenters.length === 0) {
    return res.status(400).json({ error: 'Datacenter bestaat niet' });
  }

  const [result] = await pool.query(
    'INSERT INTO halls (datacenter_id, name) VALUES (?, ?)',
    [parsedDatacenterId, name.trim()]
  );

  const [rows] = await pool.query(`${hallSelectSql} WHERE h.id = ?`, [result.insertId]);
  return res.status(201).json(rows[0]);
});

router.put('/halls/:id', auth, requireRole('superadmin'), async (req, res) => {
  const id = parsePositiveInt(req.params.id);
  if (!id) {
    return res.status(400).json({ error: 'Ongeldig zaal-id' });
  }

  const { datacenterId, datacenter_id, name } = req.body ?? {};
  const parsedDatacenterId = parsePositiveInt(datacenterId ?? datacenter_id);

  if (!parsedDatacenterId) {
    return res.status(400).json({ error: 'Ongeldig datacenterId' });
  }
  if (!isNonEmptyString(name, 100)) {
    return res.status(400).json({ error: 'Naam is verplicht en maximaal 100 tekens' });
  }

  const [existing] = await pool.query('SELECT id FROM halls WHERE id = ?', [id]);
  if (existing.length === 0) {
    return res.status(404).json({ error: 'Zaal niet gevonden' });
  }

  const [datacenters] = await pool.query(
    'SELECT id FROM datacenters WHERE id = ?',
    [parsedDatacenterId]
  );
  if (datacenters.length === 0) {
    return res.status(400).json({ error: 'Datacenter bestaat niet' });
  }

  await pool.query(
    'UPDATE halls SET datacenter_id = ?, name = ? WHERE id = ?',
    [parsedDatacenterId, name.trim(), id]
  );

  const [rows] = await pool.query(`${hallSelectSql} WHERE h.id = ?`, [id]);
  return res.json(rows[0]);
});

router.delete('/halls/:id', auth, requireRole('superadmin'), async (req, res) => {
  const id = parsePositiveInt(req.params.id);
  if (!id) {
    return res.status(400).json({ error: 'Ongeldig zaal-id' });
  }

  const [result] = await pool.query('DELETE FROM halls WHERE id = ?', [id]);
  if (result.affectedRows === 0) {
    return res.status(404).json({ error: 'Zaal niet gevonden' });
  }

  return res.status(204).send();
});

// ---------- Serverruimtes ----------

const serverRoomSelectSql = `
  SELECT sr.id, sr.hall_id, sr.company_id, sr.name,
         h.name AS hall_name, h.datacenter_id,
         d.name AS datacenter_name,
         c.name AS company_name
  FROM server_rooms sr
  JOIN halls h ON h.id = sr.hall_id
  JOIN datacenters d ON d.id = h.datacenter_id
  JOIN companies c ON c.id = sr.company_id
`;

router.get('/server-rooms', auth, requireRole('superadmin', 'noc_admin', 'security', 'client'), async (req, res) => {
  const scopeId = companyScope(req);
  const conditions = [];
  const params = [];

  if (scopeId !== null) {
    // Negeer ?companyId= voor clients zodat zij enkel eigen serverruimtes kunnen zien
    conditions.push('sr.company_id = ?');
    params.push(scopeId);
  } else if (req.query.companyId !== undefined && req.query.companyId !== '') {
    const companyId = parsePositiveInt(req.query.companyId);
    if (!companyId) {
      return res.status(400).json({ error: 'Ongeldig companyId' });
    }
    conditions.push('sr.company_id = ?');
    params.push(companyId);
  }

  if (req.query.hallId !== undefined && req.query.hallId !== '') {
    const hallId = parsePositiveInt(req.query.hallId);
    if (!hallId) {
      return res.status(400).json({ error: 'Ongeldig hallId' });
    }
    conditions.push('sr.hall_id = ?');
    params.push(hallId);
  }

  let sql = serverRoomSelectSql;

  if (conditions.length > 0) {
    sql += ` WHERE ${conditions.join(' AND ')}`;
  }

  sql += ' ORDER BY sr.id';

  const [rows] = await pool.query(sql, params);
  return res.json(rows);
});

router.post('/server-rooms', auth, requireRole('superadmin'), async (req, res) => {
  const { hallId, hall_id, companyId, company_id, name } = req.body ?? {};
  const parsedHallId = parsePositiveInt(hallId ?? hall_id);
  const parsedCompanyId = parsePositiveInt(companyId ?? company_id);

  if (!parsedHallId) {
    return res.status(400).json({ error: 'Ongeldig hallId' });
  }
  if (!parsedCompanyId) {
    return res.status(400).json({ error: 'Ongeldig companyId' });
  }
  if (!isNonEmptyString(name, 100)) {   // overeenkomstig VARCHAR(100) in server_rooms
    return res.status(400).json({ error: 'Naam is verplicht en maximaal 100 tekens' });
  }

  const [halls] = await pool.query('SELECT id FROM halls WHERE id = ?', [parsedHallId]);
  if (halls.length === 0) {
    return res.status(400).json({ error: 'Zaal bestaat niet' });
  }

  const [companies] = await pool.query('SELECT id FROM companies WHERE id = ?', [parsedCompanyId]);
  if (companies.length === 0) {
    return res.status(400).json({ error: 'Bedrijf bestaat niet' });
  }

  const [result] = await pool.query(
    'INSERT INTO server_rooms (hall_id, company_id, name) VALUES (?, ?, ?)',
    [parsedHallId, parsedCompanyId, name.trim()]
  );

  const [rows] = await pool.query(`${serverRoomSelectSql} WHERE sr.id = ?`, [result.insertId]);
  return res.status(201).json(rows[0]);
});

router.put('/server-rooms/:id', auth, requireRole('superadmin'), async (req, res) => {
  const id = parsePositiveInt(req.params.id);
  if (!id) {
    return res.status(400).json({ error: 'Ongeldig serverruimte-id' });
  }

  const { hallId, hall_id, companyId, company_id, name } = req.body ?? {};
  const parsedHallId = parsePositiveInt(hallId ?? hall_id);
  const parsedCompanyId = parsePositiveInt(companyId ?? company_id);

  if (!parsedHallId) {
    return res.status(400).json({ error: 'Ongeldig hallId' });
  }
  if (!parsedCompanyId) {
    return res.status(400).json({ error: 'Ongeldig companyId' });
  }
  if (!isNonEmptyString(name, 100)) {
    return res.status(400).json({ error: 'Naam is verplicht en maximaal 100 tekens' });
  }

  const [existing] = await pool.query('SELECT id FROM server_rooms WHERE id = ?', [id]);
  if (existing.length === 0) {
    return res.status(404).json({ error: 'Serverruimte niet gevonden' });
  }

  const [halls] = await pool.query('SELECT id FROM halls WHERE id = ?', [parsedHallId]);
  if (halls.length === 0) {
    return res.status(400).json({ error: 'Zaal bestaat niet' });
  }

  const [companies] = await pool.query('SELECT id FROM companies WHERE id = ?', [parsedCompanyId]);
  if (companies.length === 0) {
    return res.status(400).json({ error: 'Bedrijf bestaat niet' });
  }

  await pool.query(
    'UPDATE server_rooms SET hall_id = ?, company_id = ?, name = ? WHERE id = ?',
    [parsedHallId, parsedCompanyId, name.trim(), id]
  );

  const [rows] = await pool.query(`${serverRoomSelectSql} WHERE sr.id = ?`, [id]);
  return res.json(rows[0]);
});

router.delete('/server-rooms/:id', auth, requireRole('superadmin'), async (req, res) => {
  const id = parsePositiveInt(req.params.id);
  if (!id) {
    return res.status(400).json({ error: 'Ongeldig serverruimte-id' });
  }

  const [result] = await pool.query('DELETE FROM server_rooms WHERE id = ?', [id]);
  if (result.affectedRows === 0) {
    return res.status(404).json({ error: 'Serverruimte niet gevonden' });
  }

  return res.status(204).send();
});

export default router;
