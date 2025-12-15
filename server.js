// server.js
const express = require("express");
const path = require("path");
const fs = require("fs");
const { v4: uuidv4 } = require("uuid");
const multer = require("multer");
const cookieParser = require('cookie-parser');

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// static files
app.use(express.static(path.join(__dirname)));

// ensure data directory
const DATA_DIR = path.join(__dirname, "data");
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR);

// json files
const MEMBERS_FILE = path.join(DATA_DIR, "members.json");
const DONATIONS_FILE = path.join(DATA_DIR, "donations.json");
if (!fs.existsSync(MEMBERS_FILE)) fs.writeFileSync(MEMBERS_FILE, JSON.stringify([], null, 2));
if (!fs.existsSync(DONATIONS_FILE)) fs.writeFileSync(DONATIONS_FILE, JSON.stringify([], null, 2));

// ensure uploads/images
const UPLOADS_DIR = path.join(__dirname, "uploads");
const IMAGES_DIR = path.join(UPLOADS_DIR, "images");
if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR);
if (!fs.existsSync(IMAGES_DIR)) fs.mkdirSync(IMAGES_DIR);

// multer storage
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, IMAGES_DIR),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname) || ".jpg";
    cb(null, `${Date.now()}-${Math.round(Math.random()*1e9)}${ext}`);
  }
});
const upload = multer({ storage, limits: { fileSize: 20 * 1024 * 1024 } });

// helpers
function readJson(file) { try { return JSON.parse(fs.readFileSync(file, "utf8") || "[]"); } catch(e){console.error(e); return []; } }
function writeJson(file, data) {
  // atomic write: write to temp then rename
  const tmp = file + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2));
  fs.renameSync(tmp, file);
}

// ADMIN PASS (set via env). Never expose this to client-side code.
const ADMIN_PASS = process.env.ADMIN_PASS || "DekiQuiha2025";

function isAdminRequest(req) {
  try {
    if (req.cookies && req.cookies.isAdmin === '1') return true;
    if (req.body && req.body.adminPass && req.body.adminPass === ADMIN_PASS) return true;
  } catch (e) {}
  return false;
}

// Auth endpoint: POST { adminPass } -> sets HttpOnly cookie when valid
app.post('/api/auth', (req, res) => {
  const { adminPass } = req.body || {};
  if (adminPass === ADMIN_PASS) {
    res.cookie('isAdmin', '1', { httpOnly: true, sameSite: 'lax', maxAge: 24 * 3600 * 1000 });
    return res.json({ success: true });
  }
  res.status(401).json({ success: false, error: 'Unauthorized' });
});

// API: join (store as pending)
app.post("/api/join", (req, res) => {
  const { firstName, lastName, phone, plan, feePaid } = req.body || {};
  if (!firstName || !lastName || !plan) return res.status(400).json({ success:false, error:"Missing required fields" });
  const members = readJson(MEMBERS_FILE);
  const newMember = { id: uuidv4(), firstName:String(firstName), lastName:String(lastName), phone:String(phone||""), plan:String(plan), feePaid:String(feePaid||"no"), approved:false, createdAt:new Date().toISOString() };
  members.push(newMember);
  writeJson(MEMBERS_FILE, members);
  res.json({ success:true, id:newMember.id });
});

// API: donate
app.post("/api/donate", (req,res) => {
  const { donorName, donorPhone, donation } = req.body || {};
  if (!donorName || !donation) return res.status(400).json({ success:false, error:"Missing fields" });
  const donations = readJson(DONATIONS_FILE);
  const newDonation = { id: uuidv4(), donorName:String(donorName), donorPhone:String(donorPhone||""), donation:Number(donation), createdAt:new Date().toISOString() };
  donations.push(newDonation);
  writeJson(DONATIONS_FILE, donations);
  res.json({ success:true, id:newDonation.id });
});

// API: list approved members
app.get("/api/members", (req,res) => {
  const members = readJson(MEMBERS_FILE).filter(m => m.approved);
  res.json(members);
});

// API: pending members
app.get("/api/pending", (req,res) => {
  const pending = readJson(MEMBERS_FILE).filter(m => !m.approved);
  res.json(pending);
});

// API: approve
app.post("/api/approve", (req,res) => {
  const { id } = req.body || {};
  if (!isAdminRequest(req)) return res.status(401).json({ success:false, error:"Unauthorized" });
  if (!id) return res.status(400).json({ success:false, error:"Missing id" });
  const members = readJson(MEMBERS_FILE);
  const idx = members.findIndex(m => m.id === id);
  if (idx === -1) return res.status(404).json({ success:false, error:"Member not found" });
  members[idx].approved = true;
  members[idx].approvedAt = new Date().toISOString();
  writeJson(MEMBERS_FILE, members);
  res.json({ success:true, member:members[idx] });
});

// API: reject (remove)
app.post("/api/reject", (req,res) => {
  const { id } = req.body || {};
  if (!isAdminRequest(req)) return res.status(401).json({ success:false, error:"Unauthorized" });
  if (!id) return res.status(400).json({ success:false, error:"Missing id" });
  let members = readJson(MEMBERS_FILE);
  const idx = members.findIndex(m => m.id === id);
  if (idx === -1) return res.status(404).json({ success:false, error:"Member not found" });
  members.splice(idx,1);
  writeJson(MEMBERS_FILE, members);
  res.json({ success:true });
});

// API: upload photo (admin)
app.post("/api/upload-photo", upload.single("photo"), (req,res) => {
  const ok = isAdminRequest(req);
  if (!ok) {
    if (req.file && req.file.path) try { fs.unlinkSync(req.file.path); } catch(e){}
    return res.status(401).json({ success:false, error:"Unauthorized" });
  }
  if (!req.file) return res.status(400).json({ success:false, error:"No file uploaded" });
  res.json({ success:true, file:req.file.filename, url:`/uploads/images/${req.file.filename}` });
});

// API: list photos
app.get("/api/photos", (req,res) => {
  fs.readdir(IMAGES_DIR, (err, files) => {
    if (err) return res.json([]);
    const photos = files.filter(f => !f.startsWith('.')).map(f => ({ url:`/uploads/images/${f}`, file:f }));
    res.json(photos);
  });
});

// API: delete photo
app.post("/api/delete-photo", (req,res) => {
  const { file } = req.body || {};
  if (!isAdminRequest(req)) return res.status(401).json({ success:false, error:"Unauthorized" });
  if (!file) return res.status(400).json({ success:false, error:"Missing file name" });
  const safeName = path.basename(String(file));
  if (safeName !== file) return res.status(400).json({ success:false, error:"Invalid file name" });
  const target = path.resolve(IMAGES_DIR, safeName);
  const imagesRoot = path.resolve(IMAGES_DIR);
  if (!target.startsWith(imagesRoot)) return res.status(400).json({ success:false, error:"Invalid file path" });
  if (fs.existsSync(target)) { try { fs.unlinkSync(target); } catch(e){}; return res.json({ success:true }); }
  res.status(404).json({ success:false, error:"File not found" });
});

// serve admin page
app.get("/admin.html", (req,res) => res.sendFile(path.join(__dirname, "admin.html")));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
