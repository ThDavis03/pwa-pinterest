require('dotenv').config();

const express = require('express');
const cors = require('cors');
const webpush = require('web-push');

const app = express();
const PORT = process.env.PORT || 3000;
const VAPID_PUBLIC_KEY = process.env.VAPID_PUBLIC_KEY;
const VAPID_PRIVATE_KEY = process.env.VAPID_PRIVATE_KEY;
const VAPID_EMAIL = process.env.VAPID_EMAIL || 'mailto:admin@pinpicsum.local';

if (!VAPID_PUBLIC_KEY || !VAPID_PRIVATE_KEY) {
  console.error('Faltan VAPID_PUBLIC_KEY o VAPID_PRIVATE_KEY en las variables de entorno.');
  process.exit(1);
}

webpush.setVapidDetails(VAPID_EMAIL, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY);

app.use(cors());
app.use(express.json());

let subscriptions = [];

app.get('/', (_req, res) => {
  res.json({
    ok: true,
    message: 'Servidor Push activo',
    subscriptions: subscriptions.length,
  });
});

app.get('/vapid-public-key', (_req, res) => {
  res.json({ publicKey: VAPID_PUBLIC_KEY });
});

app.post('/subscribe', (req, res) => {
  const subscription = req.body;

  if (!subscription || typeof subscription.endpoint !== 'string' || !subscription.endpoint) {
    return res.status(400).json({
      ok: false,
      message: 'Objeto de suscripción inválido.',
    });
  }

  const existe = subscriptions.some((item) => item.endpoint === subscription.endpoint);
  if (!existe) {
    subscriptions.push(subscription);
  }

  return res.status(201).json({
    ok: true,
    message: existe ? 'Suscripción ya registrada.' : 'Suscripción guardada correctamente.',
    totalSubscriptions: subscriptions.length,
  });
});

app.post('/notify', async (req, res) => {
  const { title, body, url } = req.body || {};

  const payload = JSON.stringify({
    notification: {
      title: title || 'Pin del día',
      body: body || 'Descubre un nuevo pin destacado en la galería.',
      icon: 'icons/icon-192x192.png',
      vibrate: [100, 50, 100],
      data: { url: url || '/' },
    },
  });

  if (subscriptions.length === 0) {
    return res.json({
      ok: true,
      sent: 0,
      failed: 0,
      removed: 0,
      message: 'No hay clientes suscritos.',
    });
  }

  const expirados = new Set();
  let sent = 0;
  let failed = 0;

  await Promise.all(
    subscriptions.map(async (sub) => {
      try {
        await webpush.sendNotification(sub, payload);
        sent += 1;
      } catch (err) {
        failed += 1;
        if (err && (err.statusCode === 404 || err.statusCode === 410)) {
          expirados.add(sub.endpoint);
        } else {
          console.error('Error enviando notificación push:', err.message || err);
        }
      }
    })
  );

  if (expirados.size > 0) {
    subscriptions = subscriptions.filter((sub) => !expirados.has(sub.endpoint));
  }

  return res.json({
    ok: true,
    sent,
    failed,
    removed: expirados.size,
    totalSubscriptions: subscriptions.length,
  });
});

app.listen(PORT, () => {
  console.log(`Servidor Push escuchando en http://localhost:${PORT}`);
});
