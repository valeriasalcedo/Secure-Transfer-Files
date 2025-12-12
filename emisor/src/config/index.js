export const config = {
  port: 3001,
  receptorUrl: 'http://localhost:3002',
  sessionSecret: 'emisor-secret-key-change-in-production',
  sessionMaxAge: 24 * 60 * 60 * 1000,
  corsOrigin: 'http://localhost:3001',
  
  uploadsDir: 'uploads',
  keysDir: 'keys',
  publicDir: 'public',
  
  bcryptSaltRounds: 10,
  
  demoUsers: {
    admin: {
      username: 'admin',
      password: 'admin123'
    }
  }
};
