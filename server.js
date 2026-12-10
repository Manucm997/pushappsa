const express = require('express');
const webpush = require('web-push');
const fs = require('fs');

const load = (f, d) => fs.existsSync(f) ? JSON.parse(fs.readFileSync(f)) : d;
const save = (f, v) => fs.writeFileSync(f, JSON.stringify(v));
let keys = load('keys.json', null);
if (!keys) {
  keys = webpush.generateVAPIDKeys();
  save('keys.json', keys);
}
// Change to your real email before going live
webpush.setVapidDetails('mailto:you@example.com', keys.publicKey, keys.privateKey);

const POST_KEY = process.env.POST_KEY || 'changeme';
let subs = load('subs.json', []);
const app = express();
app.use(express.json());
app.use(express.static('public'));

app.get('/key', (req, res) => res.send(keys.publicKey));

app.post('/subscribe', (req, res) => {
  if (!req.body.endpoint) return res.sendStatus(400);
  subs = subs.filter(s => s.endpoint !== req.body.endpoint).concat(req.body);
  save('subs.json', subs);
  res.sendStatus(201);
});

app.post('/post', async (req, res) => {
  const { text, password } = req.body;
  if (password !== POST_KEY) return res.status(401).json({ error: 'Wrong password' });
  if (!text?.trim()) return res.status(400).json({ error: 'Write something first' });
  const payload = JSON.stringify({ title: 'New post', body: text.slice(0, 500) });
  let sent = 0;
  const dead = new Set();
  await Promise.all(subs.map(s => webpush.sendNotification(s, payload)
    .then(() => sent++)
    .catch(e => { if ([404, 410].includes(e.statusCode)) dead.add(s.endpoint); })));
  subs = subs.filter(s => !dead.has(s.endpoint));
  save('subs.json', subs);
  res.json({ sent });
});

app.listen(process.env.PORT || 3000, () => console.log('http://localhost:' + (process.env.PORT || 3000)));
