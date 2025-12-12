import crypto from 'node:crypto';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';


export class CryptoService {
  constructor(keysDir) {
    this.keysDir = keysDir;
  }


  generateOrLoadRSAKeyPair() {
    const keyPairPath = join(this.keysDir, 'receptor-keypair.json');
    
    if (existsSync(keyPairPath)) {
      return JSON.parse(readFileSync(keyPairPath, 'utf8'));
    }

    const { publicKey, privateKey } = crypto.generateKeyPairSync('rsa', {
      modulusLength: 2048,
      publicKeyEncoding: { type: 'spki', format: 'pem' },
      privateKeyEncoding: { type: 'pkcs8', format: 'pem' }
    });

    const keyPair = { publicKey, privateKey };
    writeFileSync(keyPairPath, JSON.stringify(keyPair, null, 2));
    console.log(' Par de llaves RSA generado');
    return keyPair;
  }


  hybridDecrypt(encryptedFileBase64, encryptedKeyBase64, ivBase64, privateKey) {
    // 1. Descifrar llave simétrica con RSA
    const encryptedSymmetricKey = Buffer.from(encryptedKeyBase64, 'base64');
    const symmetricKey = crypto.privateDecrypt(
      {
        key: privateKey,
        padding: crypto.constants.RSA_PKCS1_OAEP_PADDING,
        oaepHash: 'sha256'
      },
      encryptedSymmetricKey
    );

    // 2. Descifrar archivo con AES
    const iv = Buffer.from(ivBase64, 'base64');
    const encryptedFile = Buffer.from(encryptedFileBase64, 'base64');
    const decipher = crypto.createDecipheriv('aes-256-cbc', symmetricKey, iv);
    
    return Buffer.concat([
      decipher.update(encryptedFile),
      decipher.final()
    ]);
  }
}
