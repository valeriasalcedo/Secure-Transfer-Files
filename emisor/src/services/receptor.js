import axios from 'axios';
import { config } from '../config/index.js';


export class ReceptorService {
  constructor() {
    this.receptorUrl = config.receptorUrl;
  }

  async getPublicKey() {
    try {
      const response = await axios.get(`${this.receptorUrl}/api/public-key`);
      return response.data.publicKey;
    } catch (error) {
      throw new Error('No se pudo obtener la llave pública del receptor');
    }
  }

  async sendEncryptedFile(encryptedData, originalName, sender) {
    try {
      const response = await axios.post(
        `${this.receptorUrl}/api/receive-file`,
        {
          encryptedFile: encryptedData.encryptedFile,
          encryptedSymmetricKey: encryptedData.encryptedSymmetricKey,
          iv: encryptedData.iv,
          originalName,
          sender
        },
        { headers: { 'Content-Type': 'application/json' } }
      );
      return response.data;
    } catch (error) {
      throw new Error(`Error al enviar archivo: ${error.message}`);
    }
  }
}
