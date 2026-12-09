// Middleware: maps JSON syntax errors and MySQL constraint codes to HTTP responses.
export default function errorHandler(err, req, res, next) {
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({ error: 'Ongeldige JSON in request body' });
  }

  if (err.code === 'ER_DUP_ENTRY') {   // duplicate unique key
    return res.status(409).json({ error: 'Waarde bestaat al' });
  }

  if (err.code === 'ER_ROW_IS_REFERENCED_2') {   // record referenced by a foreign key
    return res.status(409).json({ error: 'Record is nog in gebruik en kan niet verwijderd worden' });
  }

  if (err.code === 'ER_NO_REFERENCED_ROW_2') {   // referenced parent row does not exist
    return res.status(400).json({ error: 'Gekoppeld record bestaat niet' });
  }

  if (err.code === 'ER_CHECK_CONSTRAINT_VIOLATED') {   // database CHECK constraint failed
    return res.status(400).json({ error: 'Ongeldige gegevens volgens databankregels' });
  }

  console.error(err);
  return res.status(500).json({ error: 'Er liep iets mis op de server' });
}
