import express from 'express';
import cors from 'cors';
import session from 'express-session';
import http from 'http';
import { existsSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

import { config } from './src/config/index.js';
import { UserService } from './src/services/user.js';
import { CryptoService } from './src/services/crypto.js';
import { FileManager } from './src/services/fileManager.js';
import { WebSocketService } from './src/services/websocket.js';
import { createAuthRoutes } from './src/routes/auth.js';
import { createFileRoutes } from './src/routes/files.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const app = express();
const server = http.createServer(app);

const receivedDir = join(__dirname, config.receivedDir);
const keysDir = join(__dirname, config.keysDir);
const dbDir = join(__dirname, config.dbDir);
[receivedDir, keysDir, dbDir].forEach(dir => {
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
});

app.use(cors({ 
  origin: config.corsOrigin, 
  credentials: true 
}));
app.use(express.json({ limit: '50mb' }));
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

const userService = new UserService();
const cryptoService = new CryptoService(keysDir);
const fileManager = new FileManager(join(dbDir, 'files.json'));
const wsService = new WebSocketService(server);

cryptoService.generateOrLoadRSAKeyPair();

app.use('/api/auth', createAuthRoutes(userService));
app.use('/api', createFileRoutes(cryptoService, fileManager, wsService, receivedDir));

server.listen(config.port, () => {
  console.log('═══════════════════════════════════════════════');
  console.log('SERVIDOR RECEPTOR');
  console.log('═══════════════════════════════════════════════');
  console.log(` URL: http://localhost:${config.port}`);
  console.log(` Demo: ${config.demoUsers.receptor.username} / ${config.demoUsers.receptor.password}`);
  console.log(` WebSocket activo`);
  console.log('═══════════════════════════════════════════════');
});
