// Локальный MQTT-брокер поверх WebSocket для онлайн-теста (вместо публичных брокеров).
// node tools/test/broker.mjs [port]
import { Aedes } from 'aedes';
import { WebSocketServer, createWebSocketStream } from 'ws';

const port = Number(process.argv[2] || 18883);
const broker = await Aedes.createBroker();
const wss = new WebSocketServer({ port, handleProtocols: (protocols) => (protocols.has('mqtt') ? 'mqtt' : false) });
wss.on('connection', (ws) => broker.handle(createWebSocketStream(ws)));
let pubs = 0;
broker.on('publish', (p, client) => { if (client) pubs++; });
setInterval(() => { if (pubs) { console.log('publishes', pubs); pubs = 0; } }, 5000).unref();
console.log('broker ws://127.0.0.1:' + port);
