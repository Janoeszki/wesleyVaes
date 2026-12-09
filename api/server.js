import path from 'node:path';
import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import authRoutes from './routes/auth.js';
import companyRoutes from './routes/companies.js';
import locationRoutes from './routes/locations.js';
import clientRoutes from './routes/clients.js';
import badgeownerRoutes from './routes/badgeowners.js';
import incidentRoutes from './routes/incidents.js';
import errorHandler from './middleware/errorHandler.js';

const app = express();

if (process.env.CORS_ORIGIN) {
  app.use(cors({ origin: process.env.CORS_ORIGIN, credentials: true }));
}
app.use(express.json());
app.use(cookieParser());
// Absolute path so static files still resolve when started outside api/
app.use(express.static(path.join(import.meta.dirname, 'public')));

app.use(authRoutes);
app.use('/companies', companyRoutes);
app.use(locationRoutes);
app.use('/clients', clientRoutes);
app.use(badgeownerRoutes);
app.use('/incidents', incidentRoutes);

app.use((req, res) => {
  res.status(404).json({ error: 'Route niet gevonden' });
});

app.use(errorHandler);

const port = Number(process.env.PORT) || 3000;
app.listen(port, () => {
  console.log(`Server draait op poort ${port}`);
});
