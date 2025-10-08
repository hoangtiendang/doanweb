// app.js
const express = require('express');
const fs = require('fs');
const path = require('path');
const { body, validationResult } = require('express-validator');
const cors = require('cors');
const { nanoid } = require('nanoid');

const APP_PORT = process.env.PORT || 3000;
const DATA_DIR = path.join(__dirname, 'data');

if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });

// helper: read/write json file
function readJson(fname, fallback = []) {
  const p = path.join(DATA_DIR, fname);
  if (!fs.existsSync(p)) {
    fs.writeFileSync(p, JSON.stringify(fallback, null, 2));
    return fallback;
  }
  const raw = fs.readFileSync(p, 'utf8');
  try {
    return JSON.parse(raw);
  } catch (err) {
    return fallback;
  }
}
function writeJson(fname, data) {
  const p = path.join(DATA_DIR, fname);
  fs.writeFileSync(p, JSON.stringify(data, null, 2));
}

// initial sample data if empty
if (readJson('cars.json', []).length === 0) {
  writeJson('cars.json', [
    { id: "p718c", name: "Porsche 718 Cayman", price: 3850000000, from: "3,850,000,000 VND", img: "/img/Xe-Porsche-718-Cayman.jpg", desc: "Xe thể thao coupe hai cửa, 2 chỗ." },
    { id: "p718b", name: "Porsche 718 Boxster", price: 3690000000, from: "3,690,000,000 VND", img: "/img/Xe-Porsche-718-Boxster.jpg", desc: "Roadster hiệu năng cao." },
    { id: "pttct", name: "Porsche Taycan Cross Turismo", price: 5060000000, from: "5,060,000,000 VND", img: "/img/Xe-Porsche-Taycan-Cross-Turismo.jpg", desc: "Xe điện hiệu suất cao." },
    { id: "p911g", name: "Porsche 911 GT3", price: 13095000000, from: "13,095,000,000 VND", img: "/img/Xe-Porsche-911-GT3.jpg", desc: "Xe đua đường phố mạnh mẽ." }
  ]);
}
if (readJson('news.json', []).length === 0) {
  writeJson('news.json', [
    { id: nanoid(), title: "Ưu đãi Dịch vụ Làm đẹp xe Cao cấp", date: "2024-10-01", summary: "Ưu đãi chăm sóc ngoại thất nội thất..." },
    { id: nanoid(), title: "Bản tin Dịch Vụ Porsche 2024", date: "2024-08-15", summary: "Cập nhật tin tức dịch vụ Porsche..." }
  ]);
}
if (readJson('bookings.json', []).length === 0) {
  writeJson('bookings.json', []);
}

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// serve frontend static: đặt HTML/CSS/IMG vào ./public
app.use('/', express.static(path.join(__dirname, 'public')));

// --- API routes ---

// GET /api/cars  - danh sách xe
app.get('/api/cars', (req, res) => {
  const cars = readJson('cars.json');
  res.json(cars);
});

// GET /api/cars/:id - chi tiết
app.get('/api/cars/:id', (req, res) => {
  const cars = readJson('cars.json');
  const car = cars.find(c => c.id === req.params.id);
  if (!car) return res.status(404).json({ error: 'Car not found' });
  res.json(car);
});

// GET /api/news
app.get('/api/news', (req, res) => {
  res.json(readJson('news.json'));
});

// POST /api/contact
app.post('/api/contact',
  body('name').isString().trim().isLength({ min: 2 }),
  body('email').isEmail(),
  body('message').isString().trim().isLength({ min: 5 }),
  (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const contacts = readJson('contacts.json', []);
    const item = {
      id: nanoid(),
      name: req.body.name,
      email: req.body.email,
      phone: req.body.phone || null,
      message: req.body.message,
      createdAt: new Date().toISOString()
    };
    contacts.unshift(item);
    writeJson('contacts.json', contacts);
    res.status(201).json({ ok: true, item });
  }
);

// POST /api/bookings/testdrive
app.post('/api/bookings/testdrive',
  body('carId').isString().notEmpty(),
  body('name').isString().trim().isLength({ min: 2 }),
  body('phone').isString().trim().isLength({ min: 6 }),
  body('date').isISO8601().optional({ nullable: true }),
  (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const cars = readJson('cars.json');
    if (!cars.find(c => c.id === req.body.carId)) {
      return res.status(400).json({ error: 'Invalid carId' });
    }

    const bookings = readJson('bookings.json');
    const bk = {
      id: nanoid(),
      type: 'testdrive',
      carId: req.body.carId,
      name: req.body.name,
      phone: req.body.phone,
      email: req.body.email || null,
      date: req.body.date || null,
      createdAt: new Date().toISOString()
    };
    bookings.unshift(bk);
    writeJson('bookings.json', bookings);
    res.status(201).json({ ok: true, booking: bk });
  }
);

// POST /api/bookings/service
app.post('/api/bookings/service',
  body('serviceType').isString().trim().isLength({ min: 3 }),
  body('name').isString().trim().isLength({ min: 2 }),
  body('phone').isString().trim().isLength({ min: 6 }),
  body('date').isISO8601().optional({ nullable: true }),
  (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const bookings = readJson('bookings.json');
    const bk = {
      id: nanoid(),
      type: 'service',
      serviceType: req.body.serviceType,
      name: req.body.name,
      phone: req.body.phone,
      email: req.body.email || null,
      date: req.body.date || null,
      createdAt: new Date().toISOString()
    };
    bookings.unshift(bk);
    writeJson('bookings.json', bookings);
    res.status(201).json({ ok: true, booking: bk });
  }
);

// Admin/debug route: list bookings (in production protect it!)
app.get('/api/admin/bookings', (req, res) => {
  res.json(readJson('bookings.json'));
});

// fallback
app.use((req, res) => res.status(404).json({ error: 'Not found' }));

app.listen(APP_PORT, () => {
  console.log(`Server running on http://localhost:${APP_PORT}`);
});
