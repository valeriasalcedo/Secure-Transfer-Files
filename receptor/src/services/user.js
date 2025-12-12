import bcrypt from 'bcryptjs';
import { config } from '../config/index.js';


export class UserService {
  constructor() {
    this.users = new Map();
    this.initDemoUsers();
  }

  async initDemoUsers() {
    for (const [username, userData] of Object.entries(config.demoUsers)) {
      const hashedPassword = await bcrypt.hash(userData.password, config.bcryptSaltRounds);
      this.users.set(username, { username, password: hashedPassword });
    }
    console.log(' Usuarios demo inicializados');
  }

  async register(username, password) {
    if (!username || !password) {
      throw new Error('Usuario y contraseña requeridos');
    }
    if (this.users.has(username)) {
      throw new Error('Usuario ya existe');
    }

    const hashedPassword = await bcrypt.hash(password, config.bcryptSaltRounds);
    this.users.set(username, { username, password: hashedPassword });
    return { username };
  }

  async authenticate(username, password) {
    const user = this.users.get(username);
    if (!user) {
      throw new Error('Credenciales inválidas');
    }

    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) {
      throw new Error('Credenciales inválidas');
    }

    return { username: user.username };
  }
}
