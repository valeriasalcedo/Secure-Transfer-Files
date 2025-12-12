import express from 'express';
import cors from 'cors';
import session from 'express-session';
import { existsSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

import { config } from './src/config/index.js';
import { UserService } from './src/services/user.js';
import { CryptoService } from './src/services/crypto.js';
import { ReceptorService } from './src/services/receptor.js';
import { createAuthRoutes } from './src/routes/auth.js';
import { createFileRoutes } from './src/routes/files.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const app = express();

const uploadsDir = join(__dirname, config.uploadsDir);
const keysDir = join(__dirname, config.keysDir);
if (!existsSync(uploadsDir)) mkdirSync(uploadsDir, { recursive: true });
if (!existsSync(keysDir)) mkdirSync(keysDir, { recursive: true });

app.use(cors({ 
  origin: config.corsOrigin, 
  credentials: true 
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(session({
  secret: config.sessionSecret,
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: false,
    httpOnly: true,
    maxAge: config.sessionMaxAge,
    sameSite: 'lax'
  }
}));
app.use(express.static(config.publicDir));

// Servicios
const userService = new UserService();
const cryptoService = new CryptoService(keysDir);
const receptorService = new ReceptorService();

cryptoService.generateOrLoadRSAKeyPair();

// Rutas
app.use('/api/auth', createAuthRoutes(userService));
app.use('/api', createFileRoutes(cryptoService, receptorService, uploadsDir));

app.listen(config.port, () => {
  console.log('═══════════════════════════════════════════════');
  console.log('SERVIDOR EMISOR');
  console.log('═══════════════════════════════════════════════');
  console.log(`URL: http://localhost:${config.port}`);
  console.log(` Demo: ${config.demoUsers.admin.username} / ${config.demoUsers.admin.password}`);
  console.log('═══════════════════════════════════════════════');
});
