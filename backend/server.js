const express = require('express');
const client = require('@prometheus-io/client');
const pino = require('pino');

// One JSON object per line. "level" is written as text so Loki can filter on it
const logger = pino({
  formatters: { level: (label) => ({ level: label }) },
  timestamp: pino.stdTimeFunctions.isoTime,
});

const app = express();

// Log every request. The status code decides the level
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const level = res.statusCode >= 500 ? 'error' : res.statusCode >= 400 ? 'warn' : 'info';
    logger[level]({
      method: req.method,
      path: req.originalUrl,
      status: res.statusCode,
      durationMs: Date.now() - start,
      err: res.locals.err,
    }, 'request completed');
  });
  next();
});

app.use(express.json()); // lets us read JSON sent by the client

// Data kept in memory: it is lost when the server restarts
const todos = new Map();

// Metrics for Prometheus
client.collectDefaultMetrics();
const requests = new client.Counter({
  name: 'http_requests_total',
  help: 'Number of HTTP requests',
  labelNames: ['method', 'status'],
});
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type');
  res.on('finish', () => requests.inc({ method: req.method, status: res.statusCode }));
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});

// Read all
app.get('/api/todolist', (req, res) => {
  res.json([...todos.values()]);
});

// Add
app.post('/api/todolist/row/:id', (req, res) => {
  const { id } = req.params;
  const { title = 'New Todo', done = false } = req.body ?? {};
  if (typeof title !== 'string' || !title.trim() || typeof done !== 'boolean') {
    return res.status(400).json({ error: 'title is required, done must be true/false' });
  }
  if (todos.has(id)) return res.status(409).json({ error: 'id already exists' });
  const todo = { id, title: title.trim(), done };
  todos.set(id, todo);
  res.status(201).json(todo);
});

// Rename and/or change true/false
app.patch('/api/todolist/row/:id', (req, res) => {
  const todo = todos.get(req.params.id);
  if (!todo) return res.status(404).json({ error: 'not found' });
  const { title, done } = req.body ?? {};
  if ((title === undefined && done === undefined) ||
      (title !== undefined && (typeof title !== 'string' || !title.trim())) ||
      (done !== undefined && typeof done !== 'boolean')) {
    return res.status(400).json({ error: 'send a valid title and/or done' });
  }
  if (title !== undefined) todo.title = title;
  if (done !== undefined) todo.done = done;
  res.json(todo);
});

// Delete
app.delete('/api/todolist/row/:id', (req, res) => {
  if (!todos.delete(req.params.id)) return res.status(404).json({ error: 'not found' });
  res.status(204).end();
});

app.get('/health', (req, res) => res.json({ status: 'ok' }));

app.get('/metrics', async (req, res) => {
  res.set('Content-Type', client.register.contentType);
  res.end(await client.register.metrics());
});

// Errors end up here: invalid JSON (400) or a bug in our code (500)
app.use((err, req, res, next) => {
  const status = err.status || 500;
  if (status >= 500) res.locals.err = pino.stdSerializers.err(err);
  res.status(status).json({ error: status >= 500 ? 'internal error' : 'bad request' });
});

if (require.main === module) {
  const PORT = process.env.PORT || 8000;
  app.listen(PORT, () => logger.info({ port: Number(PORT) }, 'API started'));
}

module.exports = app;
