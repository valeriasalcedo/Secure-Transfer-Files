import { Router } from 'express';
import { writeFileSync, existsSync, unlinkSync } from 'node:fs';
import { join } from 'node:path';
import { requireAuth } from '../middleware/auth.js';

export function createFileRoutes(cryptoService, fileManager, wsService, receivedDir) {
  const router = Router();

  router.post('/receive-file', async (req, res) => {
    try {
      const { encryptedFile, encryptedSymmetricKey, iv, originalName, sender } = req.body;

      const keyPair = cryptoService.generateOrLoadRSAKeyPair();
      
      const decryptedFile = cryptoService.hybridDecrypt(
        encryptedFile,
        encryptedSymmetricKey,
        iv,
        keyPair.privateKey
      );

      const timestamp = Date.now();
      const fileName = `${timestamp}-${originalName}`;
      const filePath = join(receivedDir, fileName);
      writeFileSync(filePath, decryptedFile);

      const fileMetadata = {
        id: timestamp,
        originalName,
        fileName,
        size: decryptedFile.length,
        sender: sender || 'desconocido',
        receivedAt: new Date().toISOString(),
        status: 'descifrado'
      };
      fileManager.addFile(fileMetadata);

      wsService.broadcast({ type: 'NEW_FILE', file: fileMetadata });

      res.json({ 
        message: 'Archivo recibido y descifrado exitosamente', 
        fileId: timestamp 
      });
    } catch (error) {
      console.error('Error al recibir archivo:', error);
      res.status(500).json({ error: error.message });
    }
  });


  router.get('/files', requireAuth, (req, res) => {
    const files = fileManager.getFiles();
    res.json({ files });
  });


  router.get('/files/:id/download', requireAuth, (req, res) => {
    const file = fileManager.getFile(parseInt(req.params.id));
    if (!file) {
      return res.status(404).json({ error: 'Archivo no encontrado' });
    }
    const filePath = join(receivedDir, file.fileName);
    if (!existsSync(filePath)) {
      return res.status(404).json({ error: 'Archivo no existe en disco' });
    }
    res.download(filePath, file.originalName);
  });


  router.delete('/files/:id', requireAuth, async (req, res) => {
    const file = fileManager.getFile(parseInt(req.params.id));
    if (!file) {
      return res.status(404).json({ error: 'Archivo no encontrado' });
    }

    const filePath = join(receivedDir, file.fileName);
    if (existsSync(filePath)) {
      unlinkSync(filePath);
    }

    fileManager.deleteFile(parseInt(req.params.id));
    wsService.broadcast({ type: 'FILE_DELETED', fileId: parseInt(req.params.id) });

    res.json({ message: 'Archivo eliminado exitosamente' });
  });

 
  router.get('/public-key', (req, res) => {
    const keyPair = cryptoService.generateOrLoadRSAKeyPair();
    res.json({ publicKey: keyPair.publicKey });
  });

  return router;
}
