import crypto from 'node:crypto';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';


export class CryptoService {
  constructor(keysDir) {
    this.keysDir = keysDir;
  }


  generateOrLoadRSAKeyPair() {
    const keyPairPath = join(this.keysDir, 'emisor-keypair.json');
    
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


  hybridEncrypt(fileBuffer, receptorPublicKey) {
    // 1. Generar llave simétrica AES-256
    const symmetricKey = crypto.randomBytes(32);
    const iv = crypto.randomBytes(16);

    // 2. Cifrar archivo con AES-256-CBC
    const cipher = crypto.createCipheriv('aes-256-cbc', symmetricKey, iv);
    const encryptedFile = Buffer.concat([
      cipher.update(fileBuffer),
      cipher.final()
    ]);

    // 3. Cifrar llave simétrica con RSA
    const encryptedSymmetricKey = crypto.publicEncrypt(
      {
        key: receptorPublicKey,
        padding: crypto.constants.RSA_PKCS1_OAEP_PADDING,
        oaepHash: 'sha256'
      },
      symmetricKey
    );

    return {
      encryptedFile,
      encryptedSymmetricKey: encryptedSymmetricKey.toString('base64'),
      iv: iv.toString('base64')
    };
  }
}
