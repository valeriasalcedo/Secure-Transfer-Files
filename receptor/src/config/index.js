export const config = {
  port: 3002,
  sessionSecret: 'receptor-secret-key-change-in-production',
  sessionMaxAge: 24 * 60 * 60 * 1000,
  corsOrigin: 'http://localhost:3002',
  
  receivedDir: 'received',
  keysDir: 'keys',
  dbDir: 'db',
  publicDir: 'public',
  
  bcryptSaltRounds: 10,
  
  demoUsers: {
    receptor: {
      username: 'receptor',
      password: 'receptor123'
    }
  }
};
