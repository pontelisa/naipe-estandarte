import multer from 'multer';
import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_PATH = path.join(__dirname, 'db.json');
const uploadsDir = path.join(__dirname, 'uploads');
const PORT = process.env.PORT || 3000;

// Cria a pasta backend/uploads se ainda não existir
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const COLECOES = ['membros', 'passos', 'estandartes', 'musicas', 'festivais', 'ensaios'];

const app = express();
app.use(cors());
app.use(express.json({ limit: '200mb' }));
app.use(express.urlencoded({ limit: '200mb', extended: true }));

// Configuração de onde e com que nome guardar cada ficheiro
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadsDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    const nomeUnico = `${Date.now()}-${Math.round(Math.random() * 1e6)}${ext}`;
    cb(null, nomeUnico);
  }
});
const upload = multer({ storage });

// Permite ao frontend abrir os ficheiros em http://localhost:3000/uploads/...
app.use('/uploads', express.static(uploadsDir));

// Rota para fazer upload de um vídeo ou GIF
app.post('/api/upload', upload.single('ficheiro'), (req, res) => {
  if (!req.file) return res.status(400).json({ erro: 'Nenhum ficheiro enviado' });
  res.json({
    url: `http://localhost:${PORT}/uploads/${req.file.filename}`,
    tipo: req.file.mimetype
  });
});

// Helpers para ler e guardar no db.json
function lerDB() {
  const data = fs.readFileSync(DB_PATH, 'utf-8');
  return JSON.parse(data);
}

function guardarDB(db) {
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), 'utf-8');
}

// Middleware para validar se a coleção existe
function validarColecao(req, res, next) {
  if (!COLECOES.includes(req.params.colecao)) {
    return res.status(404).json({ erro: 'Coleção não encontrada.' });
  }
  next();
}

// Rota de teste
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'API Naipe de Estandarte a correr!' });
});

// GET tudo (útil para o frontend carregar tudo de uma vez ao abrir)
app.get('/api/all', (req, res) => {
  res.json(lerDB());
});

// GET lista de uma coleção (ex: GET /api/musicas)
app.get('/api/:colecao', validarColecao, (req, res) => {
  const db = lerDB();
  res.json(db[req.params.colecao]);
});

// POST criar novo item (ex: POST /api/festivais)
app.post('/api/:colecao', validarColecao, (req, res) => {
  const db = lerDB();
  const col = req.params.colecao;
  const item = req.body;

  if (!item.id) {
    item.id = Math.random().toString(36).slice(2, 9);
  }

  db[col].push(item);
  guardarDB(db);
  res.status(201).json(item);
});

// PUT atualizar item existente (ex: PUT /api/membros/elisa)
app.put('/api/:colecao/:id', validarColecao, (req, res) => {
  const db = lerDB();
  const col = req.params.colecao;
  const idx = db[col].findIndex(x => x.id === req.params.id);

  if (idx === -1) {
    return res.status(404).json({ erro: 'Registo não encontrado.' });
  }

  db[col][idx] = { ...db[col][idx], ...req.body, id: req.params.id };
  guardarDB(db);
  res.json(db[col][idx]);
});

// DELETE remover item (ex: DELETE /api/ensaios/abc123)
app.delete('/api/:colecao/:id', validarColecao, (req, res) => {
  const db = lerDB();
  const col = req.params.colecao;
  const lenAntes = db[col].length;

  db[col] = db[col].filter(x => x.id !== req.params.id);

  if (db[col].length === lenAntes) {
    return res.status(404).json({ erro: 'Registo não encontrado.' });
  }

  guardarDB(db);
  res.json({ ok: true });
});

app.listen(PORT, () => {
  console.log(`Servidor a correr em http://localhost:${PORT}`);
});
