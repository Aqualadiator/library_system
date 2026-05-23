import express from 'express';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import pool from './db.js';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();
const PORT = 3001;
const JWT_SECRET = 'library_system_secret_key_2024';

app.use(cors({ origin: 'http://localhost:5173' }));
app.use(express.json());

// ── Auth Middleware ──────────────────────────────────────────────────────────
function authMiddleware(req, res, next) {
  const token = req.headers.authorization?.replace('Bearer ', '');
  if (!token) return res.status(401).json({ error: 'Unauthorized' });
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: 'Invalid token' });
  }
}

// ── AUTH ROUTES ──────────────────────────────────────────────────────────────
app.post('/api/auth/signup', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'Email and password required' });
  try {
    const existing = await pool.query('SELECT id FROM users WHERE email = $1', [email]);
    if (existing.rows.length > 0) return res.status(400).json({ error: 'Email already registered' });
    const hash = await bcrypt.hash(password, 10);
    const id = uuidv4();
    await pool.query('INSERT INTO users (id, email, password) VALUES ($1, $2, $3)', [id, email, hash]);
    const token = jwt.sign({ id, email }, JWT_SECRET, { expiresIn: '7d' });
    res.json({ token, user: { id, email } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/auth/signin', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'Email and password required' });
  try {
    const result = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
    if (result.rows.length === 0) return res.status(401).json({ error: 'Invalid email or password' });
    const user = result.rows[0];
    const valid = await bcrypt.compare(password, user.password);
    if (!valid) return res.status(401).json({ error: 'Invalid email or password' });
    const token = jwt.sign({ id: user.id, email: user.email }, JWT_SECRET, { expiresIn: '7d' });
    res.json({ token, user: { id: user.id, email: user.email } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── BOOKS ROUTES ─────────────────────────────────────────────────────────────
app.get('/api/books', authMiddleware, async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM books ORDER BY created_at DESC');
    res.json(result.rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post('/api/books', authMiddleware, async (req, res) => {
  const { title, author, isbn, category, status } = req.body;
  if (!title || !author) return res.status(400).json({ error: 'Title and author required' });
  try {
    const id = uuidv4();
    const result = await pool.query(
      'INSERT INTO books (id, title, author, isbn, category, status) VALUES ($1,$2,$3,$4,$5,$6) RETURNING *',
      [id, title, author, isbn || null, category || null, status || 'available']
    );
    res.json(result.rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.patch('/api/books/:id', authMiddleware, async (req, res) => {
  const { title, author, isbn, category, status } = req.body;
  try {
    const result = await pool.query(
      'UPDATE books SET title=$1, author=$2, isbn=$3, category=$4, status=$5 WHERE id=$6 RETURNING *',
      [title, author, isbn || null, category || null, status, req.params.id]
    );
    res.json(result.rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

//recently added
app.get('/api/books/:id', authMiddleware, async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM books WHERE id=$1', [req.params.id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Book not found' });
    res.json(result.rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.put('/api/books/:id', authMiddleware, async (req, res) => {
  const { title, author, isbn, category, status } = req.body;
  if (!title || !author) return res.status(400).json({ error: 'Title and author required' });
  try {
    const result = await pool.query(
      'UPDATE books SET title=$1, author=$2, isbn=$3, category=$4, status=$5 WHERE id=$6 RETURNING *',
      [title, author, isbn || null, category || null, status, req.params.id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Book not found' });
    res.json(result.rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});
// till here

app.delete('/api/books/:id', authMiddleware, async (req, res) => {
  try {
    await pool.query('DELETE FROM books WHERE id=$1', [req.params.id]);
    res.json({ success: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// ── BORROWERS ROUTES ─────────────────────────────────────────────────────────
app.get('/api/borrowers', authMiddleware, async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM borrowers ORDER BY created_at DESC');
    res.json(result.rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post('/api/borrowers', authMiddleware, async (req, res) => {
  const { full_name, email, phone } = req.body;
  if (!full_name || !email) return res.status(400).json({ error: 'Name and email required' });
  try {
    const id = uuidv4();
    const result = await pool.query(
      'INSERT INTO borrowers (id, full_name, email, phone) VALUES ($1,$2,$3,$4) RETURNING *',
      [id, full_name, email, phone || null]
    );
    res.json(result.rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.patch('/api/borrowers/:id', authMiddleware, async (req, res) => {
  const { full_name, email, phone } = req.body;
  try {
    const result = await pool.query(
      'UPDATE borrowers SET full_name=$1, email=$2, phone=$3 WHERE id=$4 RETURNING *',
      [full_name, email, phone || null, req.params.id]
    );
    res.json(result.rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

//recently added
app.get('/api/borrowers/:id', authMiddleware, async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM borrowers WHERE id=$1', [req.params.id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Borrower not found' });
    res.json(result.rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.put('/api/borrowers/:id', authMiddleware, async (req, res) => {
  const { full_name, email, phone } = req.body;
  if (!full_name || !email) return res.status(400).json({ error: 'Name and email required' });
  try {
    const result = await pool.query(
      'UPDATE borrowers SET full_name=$1, email=$2, phone=$3 WHERE id=$4 RETURNING *',
      [full_name, email, phone || null, req.params.id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Borrower not found' });
    res.json(result.rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});
//till here

app.delete('/api/borrowers/:id', authMiddleware, async (req, res) => {
  try {
    await pool.query('DELETE FROM borrowers WHERE id=$1', [req.params.id]);
    res.json({ success: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// ── TRANSACTIONS ROUTES ───────────────────────────────────────────────────────
app.get('/api/transactions', authMiddleware, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT t.*, b.title as book_title, br.full_name as borrower_name
      FROM transactions t
      LEFT JOIN books b ON t.book_id = b.id
      LEFT JOIN borrowers br ON t.borrower_id = br.id
      ORDER BY t.created_at DESC
    `);
    res.json(result.rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post('/api/transactions', authMiddleware, async (req, res) => {
  const { book_id, borrower_id, borrow_date, due_date } = req.body;
  if (!book_id || !borrower_id || !borrow_date || !due_date)
    return res.status(400).json({ error: 'All fields required' });
  try {
    const id = uuidv4();
    const result = await pool.query(
      'INSERT INTO transactions (id, book_id, borrower_id, borrow_date, due_date, status) VALUES ($1,$2,$3,$4,$5,$6) RETURNING *',
      [id, book_id, borrower_id, borrow_date, due_date, 'active']
    );
    await pool.query('UPDATE books SET status=$1 WHERE id=$2', ['borrowed', book_id]);
    res.json(result.rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.patch('/api/transactions/:id/return', authMiddleware, async (req, res) => {
  try {
    const today = new Date().toISOString().split('T')[0];
    const result = await pool.query(
      'UPDATE transactions SET return_date=$1, status=$2 WHERE id=$3 RETURNING *',
      [today, 'returned', req.params.id]
    );
    const tx = result.rows[0];
    await pool.query('UPDATE books SET status=$1 WHERE id=$2', ['available', tx.book_id]);
    res.json(tx);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// ── DASHBOARD STATS ───────────────────────────────────────────────────────────
app.get('/api/stats', authMiddleware, async (req, res) => {
  try {
    const today = new Date().toISOString().split('T')[0];
    const [total, available, borrowed, overdue, recent] = await Promise.all([
      pool.query('SELECT COUNT(*) FROM books'),
      pool.query('SELECT COUNT(*) FROM books WHERE status=$1', ['available']),
      pool.query('SELECT COUNT(*) FROM books WHERE status=$1', ['borrowed']),
      pool.query('SELECT COUNT(*) FROM transactions WHERE return_date IS NULL AND due_date < $1', [today]),
      pool.query(`
        SELECT t.*, b.title as book_title, br.full_name as borrower_name
        FROM transactions t
        LEFT JOIN books b ON t.book_id = b.id
        LEFT JOIN borrowers br ON t.borrower_id = br.id
        ORDER BY t.created_at DESC LIMIT 10
      `)
    ]);
    res.json({
      total: parseInt(total.rows[0].count),
      available: parseInt(available.rows[0].count),
      borrowed: parseInt(borrowed.rows[0].count),
      overdue: parseInt(overdue.rows[0].count),
      recent: recent.rows
    });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
