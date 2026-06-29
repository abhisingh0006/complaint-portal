// server.js
// Simple REST API backend for the Customer Complaint Portal.
// Storage: a local JSON file (complaints.json) acting as a tiny "database".
// This is intentionally dependency-light so you can run it immediately,
// then later swap `db.js` for a real database (Postgres/MySQL/MongoDB)
// without touching the route logic below.

const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');

const app = express();
const PORT = process.env.PORT || 4000;
const DB_FILE = path.join(__dirname, 'complaints.json');

app.use(cors());            // allow the frontend (different origin/port) to call this API
app.use(express.json());    // parse JSON request bodies

// ---------- tiny "database" helpers ----------
function readDB() {
  if (!fs.existsSync(DB_FILE)) return [];
  const raw = fs.readFileSync(DB_FILE, 'utf-8').trim();
  return raw ? JSON.parse(raw) : [];
}

function writeDB(data) {
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
}

const companySegments = {
  'Ghadi': 'Home Care',
  'Xpert': 'Personal Care',
  'Namaste': 'Home Care',
  'Red Chief': 'Personal Care',
  'Furo': 'Personal Care',
  'RSPL Group': 'Other'
};

// ---------- routes ----------

// Health check
app.get('/api/health', (req, res) => res.json({ ok: true }));

// GET /api/complaints?userId=xxx&category=yyy
// Returns complaints, optionally filtered by user and/or category.
app.get('/api/complaints', (req, res) => {
  const { userId, category } = req.query;
  let data = readDB();

  if (userId) data = data.filter(c => c.userId === userId);
  if (category && category !== 'All') data = data.filter(c => c.category === category);

  // newest first
  data.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
  res.json(data);
});

// POST /api/complaints
// Creates a new complaint. Body: { title, company, category, description, userId }
app.post('/api/complaints', (req, res) => {
  const { title, company, category, description, userId } = req.body;

  if (!title?.trim() || !company || !category || !description?.trim() || !userId) {
    return res.status(400).json({ error: 'Missing required fields.' });
  }

  const complaint = {
    id: uuidv4(),
    title: title.trim(),
    company,
    segment: companySegments[company] || 'Other',
    category,
    description: description.trim(),
    userId,
    status: 'Open',
    timestamp: new Date().toISOString()
  };

  const data = readDB();
  data.push(complaint);
  writeDB(data);

  res.status(201).json(complaint);
});

// DELETE /api/complaints/:id
app.delete('/api/complaints/:id', (req, res) => {
  const { id } = req.params;
  const data = readDB();
  const next = data.filter(c => c.id !== id);

  if (next.length === data.length) {
    return res.status(404).json({ error: 'Complaint not found.' });
  }

  writeDB(next);
  res.json({ success: true });
});

// PATCH /api/complaints/:id  (e.g. to update status)
app.patch('/api/complaints/:id', (req, res) => {
  const { id } = req.params;
  const data = readDB();
  const idx = data.findIndex(c => c.id === id);

  if (idx === -1) return res.status(404).json({ error: 'Complaint not found.' });

  data[idx] = { ...data[idx], ...req.body, id: data[idx].id };
  writeDB(data);
  res.json(data[idx]);
});

app.listen(PORT, () => {
  console.log(`Complaint portal API running on http://localhost:${PORT}`);
});
