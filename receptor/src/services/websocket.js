import { WebSocketServer } from 'ws';


export class WebSocketService {
  constructor(server) {
    this.wss = new WebSocketServer({ server });
    this.clients = new Set();
    this.init();
  }

  init() {
    this.wss.on('connection', (ws) => {
      console.log('🔌 Cliente WebSocket conectado');
      this.clients.add(ws);

      ws.on('close', () => {
        console.log('Cliente WebSocket desconectado');
        this.clients.delete(ws);
      });

      ws.on('error', (error) => {
        console.error('Error WebSocket:', error);
        this.clients.delete(ws);
      });
    });
  }

  broadcast(data) {
    const message = JSON.stringify(data);
    this.clients.forEach(client => {
      if (client.readyState === 1) {
        client.send(message);
      }
    });
  }
}
