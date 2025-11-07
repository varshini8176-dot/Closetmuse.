require('dotenv').config();
const serverless = require('serverless-http');
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const bcrypt = require('bcrypt');

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Temporary upload folder for Vercel
const UPLOADS = path.join('/tmp', 'uploads');
if (!fs.existsSync(UPLOADS)) fs.mkdirSync(UPLOADS, { recursive: true });

// MongoDB setup
const MONGO_URI = process.env.MONGO_URI;
if (!MONGO_URI) console.error('⚠️ MONGO_URI not set!');

let cached = global.mongoose;
if (!cached) cached = global.mongoose = { conn: null, promise: null };

async function connectToMongo() {
  if (cached.conn) return cached.conn;
  if (!cached.promise) {
    cached.promise = mongoose.connect(MONGO_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true
    }).then(m => m);
  }
  cached.conn = await cached.promise;
  return cached.conn;
}

// Schema and model
const userSchema = new mongoose.Schema({
  username: { type: String, unique: true, required: true },
  passwordHash: { type: String, required: true }
});
let User;
async function ensureModels() {
  await connectToMongo();
  User = mongoose.models.User || mongoose.model('User', userSchema);
}

// Multer config
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOADS),
  filename: (req, file, cb) => cb(null, Date.now() + path.extname(file.originalname))
});
const upload = multer({ storage, limits: { fileSize: 10 * 1024 * 1024 } });

// Routes
app.get('/', (req, res) => res.sendFile(path.join(__dirname, '..', 'public', 'index.html')));

app.post('/signup', async (req, res) => {
  try {
    await ensureModels();
    const { username, password } = req.body;
    if (!username || !password) return res.json({ status: 'error', message: 'Missing fields' });
    const existing = await User.findOne({ username });
    if (existing) return res.json({ status: 'error', message: 'Username already exists' });
    const hash = await bcrypt.hash(password, 10);
    const user = new User({ username, passwordHash: hash });
    await user.save();
    return res.json({ status: 'success', message: 'Signup successful!' });
  } catch (err) {
    console.error(err);
    return res.json({ status: 'error', message: 'Server error' });
  }
});

app.post('/login', async (req, res) => {
  try {
    await ensureModels();
    const { username, password } = req.body;
    const user = await User.findOne({ username });
    if (!user) return res.json({ status: 'error', message: 'Invalid credentials' });
    const match = await bcrypt.compare(password, user.passwordHash);
    if (!match) return res.json({ status: 'error', message: 'Invalid credentials' });
    return res.json({ status: 'success', message: 'Login successful!' });
  } catch (err) {
    console.error(err);
    return res.json({ status: 'error', message: 'Server error' });
  }
});

app.post('/analyze', upload.single('image'), (req, res) => {
  if (!req.file) return res.json({ status: 'error', message: 'No image uploaded' });
  const colors = ['#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7', '#DDA0DD'];
  const selected = colors.sort(() => 0.5 - Math.random()).slice(0, 4);
  const outfits = [
    { icon: '👗', title: 'Elegant Dress', desc: 'Perfect for formal occasions', link: 'https://www.myntra.com/dresses' },
    { icon: '👔', title: 'Business Casual', desc: 'Professional & confident', link: 'https://www.myntra.com/formal-shirts' },
    { icon: '👕', title: 'Casual Chic', desc: 'Relaxed yet stylish', link: 'https://www.myntra.com/tshirts' },
    { icon: '💎', title: 'Jewelry Set', desc: 'Elegant accessories', link: 'https://www.tanishq.co.in/' }
  ];
  return res.json({ status: 'success', colors: selected, outfits });
});

module.exports = serverless(app);
