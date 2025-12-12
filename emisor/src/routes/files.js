import { Router } from 'express';
import multer from 'multer';
import { readFileSync } from 'node:fs';
import { requireAuth } from '../middleware/auth.js';

export function createFileRoutes(cryptoService, receptorService, uploadsDir) {
  const router = Router();

  const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, uploadsDir),
    filename: (req, file, cb) => cb(null, `${Date.now()}-${file.originalname}`)
  });
  const upload = multer({ storage });

  router.post('/upload-and-send', requireAuth, upload.single('file'), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: 'No se subió ningún archivo' });
      }

      const fileBuffer = readFileSync(req.file.path);
      const receptorPublicKey = await receptorService.getPublicKey();
      const encryptedData = cryptoService.hybridEncrypt(fileBuffer, receptorPublicKey);

      const dataToSend = {
        encryptedFile: encryptedData.encryptedFile.toString('base64'),
        encryptedSymmetricKey: encryptedData.encryptedSymmetricKey,
        iv: encryptedData.iv
      };

      const response = await receptorService.sendEncryptedFile(
        dataToSend,
        req.file.originalname,
        req.session.user.username
      );

      res.json({
        message: 'Archivo cifrado y enviado exitosamente',
        fileName: req.file.originalname,
        size: req.file.size,
        status: response
      });
    } catch (error) {
      console.error('Error:', error.message);
      res.status(500).json({ error: error.message });
    }
  });

  router.get('/public-key', (req, res) => {
    const keyPair = cryptoService.generateOrLoadRSAKeyPair();
    res.json({ publicKey: keyPair.publicKey });
  });

  return router;
}
