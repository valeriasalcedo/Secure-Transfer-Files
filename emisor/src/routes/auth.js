import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';

export function createAuthRoutes(userService) {
  const router = Router();

  router.post('/register', async (req, res) => {
    try {
      const { username, password } = req.body;
      const user = await userService.register(username, password);
      res.json({ message: 'Usuario registrado exitosamente', username: user.username });
    } catch (error) {
      res.status(400).json({ error: error.message });
    }
  });

  router.post('/login', async (req, res) => {
    try {
      const { username, password } = req.body;
      const user = await userService.authenticate(username, password);
      req.session.user = { username: user.username };
      res.json({ message: 'Login exitoso', username: user.username });
    } catch (error) {
      res.status(401).json({ error: error.message });
    }
  });

  router.post('/logout', (req, res) => {
    req.session.destroy((err) => {
      if (err) {
        return res.status(500).json({ error: 'Error al cerrar sesión' });
      }
      res.json({ message: 'Logout exitoso' });
    });
  });

  router.get('/status', requireAuth, (req, res) => {
    res.json({ authenticated: true, username: req.session.user.username });
  });

  return router;
}
