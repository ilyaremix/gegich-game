// Локальный MQTT-брокер поверх WebSocket для онлайн-теста (вместо публичных брокеров).
// node tools/test/broker.mjs [port ...] - несколько портов = несколько независимых брокеров (как 4 публичных, этап 6.2)
import { Aedes } from 'aedes';
import { WebSocketServer, createWebSocketStream } from 'ws';

const ports = process.argv.slice(2).map(Number).filter(Boolean);
if (!ports.length) ports.push(18883);
for (const port of ports) {
  const broker = await Aedes.createBroker();
  const wss = new WebSocketServer({ port, handleProtocols: (protocols) => (protocols.has('mqtt') ? 'mqtt' : false) });
  wss.on('connection', (ws) => broker.handle(createWebSocketStream(ws)));
  let pubs = 0;
  broker.on('publish', (p, client) => { if (client) pubs++; });
  setInterval(() => { if (pubs) { console.log(port, 'publishes', pubs); pubs = 0; } }, 5000).unref();
  console.log('broker ws://127.0.0.1:' + port);
}
