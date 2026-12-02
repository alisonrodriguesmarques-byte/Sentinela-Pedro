const express = require("express");
const fs = require("fs");
const path = require("path");
const cors = require("cors");

const app = express();

app.use(express.json());
app.use(cors());

app.use(express.static(path.join(__dirname, "../frontend")));

// Usa o arquivo que você mostrou: backend/db.json
const DB_FILE = path.join(__dirname, "../backend/db.json");

// =========================
// BANCO DE DADOS
// =========================

function readDB() {
  if (!fs.existsSync(DB_FILE)) {
    return {
      usuarios: [],
      pacientes: [],
      triagens: [],
      consultas: [],
      tv: null,
      historicoTV: []
    };
  }

  const db = JSON.parse(fs.readFileSync(DB_FILE, "utf8"));

  db.usuarios ||= [];
  db.pacientes ||= [];
  db.triagens ||= [];
  db.consultas ||= [];
  db.historicoTV ||= [];
  db.tv ??= null;

  return db;
}

function writeDB(data) {
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), "utf8");
}

// =========================
// USUÁRIOS - LISTAR
// =========================

app.get("/usuarios", (req, res) => {
  try {
    const db = readDB();

    // Nunca enviar senhas na listagem
    const usuarios = db.usuarios.map(u => ({
      id: u.id ?? null,
      usuario: u.usuario,
      tipo: u.tipo
    }));

    res.json(usuarios);
  } catch (erro) {
    console.error("Erro ao listar usuários:", erro);

    res.status(500).json({
      erro: "Erro ao carregar usuários."
    });
  }
});

// =========================
// USUÁRIOS - CADASTRAR
// =========================

app.post("/usuarios", (req, res) => {
  try {
    const { usuario, senha, tipo } = req.body || {};

    if (
      typeof usuario !== "string" ||
      typeof senha !== "string" ||
      typeof tipo !== "string" ||
      !usuario.trim() ||
      !senha.trim() ||
      !["atendimento", "triagem", "medico"].includes(tipo)
    ) {
      return res.status(400).json({
        erro: "Preencha o usuário, a senha e selecione um setor válido."
      });
    }

    const db = readDB();
    const nome = usuario.trim();

    const existe = db.usuarios.some(
      u =>
        typeof u.usuario === "string" &&
        u.usuario.toLowerCase() === nome.toLowerCase()
    );

    if (existe) {
      return res.status(409).json({
        erro: "Esse nome de usuário já está cadastrado."
      });
    }

    const novoUsuario = {
      id: Date.now(),
      usuario: nome,
      senha,
      tipo
    };

    db.usuarios.push(novoUsuario);
    writeDB(db);

    res.status(201).json({
      sucesso: true,
      usuario: {
        id: novoUsuario.id,
        usuario: novoUsuario.usuario,
        tipo: novoUsuario.tipo
      }
    });
  } catch (erro) {
    console.error("Erro ao cadastrar usuário:", erro);

    res.status(500).json({
      erro: "Erro ao salvar usuário. Verifique o banco de dados."
    });
  }
});

// =========================
// LOGIN
// =========================

app.post("/login", (req, res) => {
  try {
    const db = readDB();

    const nome = req.body?.usuario;
    const senha = req.body?.senha;

    const user = db.usuarios.find(u =>
      u.usuario === nome && u.senha === senha
    );

    if (!user) {
      return res.status(401).json({
        erro: "Login inválido"
      });
    }

    res.json({
      id: user.id ?? null,
      usuario: user.usuario,
      tipo: user.tipo
    });
  } catch (erro) {
    console.error("Erro no login:", erro);

    res.status(500).json({
      erro: "Erro interno ao realizar login."
    });
  }
});

// =========================
// ATENDIMENTO
// =========================

app.post("/atendimento", (req, res) => {
  try {
    const db = readDB();

    const paciente = {
      id: Date.now(),
      nome: req.body.nome,
      cpf: req.body.cpf || "",
      tipo: req.body.tipo || "",
      status: "triagem",
      createdAt: new Date().toISOString()
    };

    db.pacientes.push(paciente);
    writeDB(db);

    res.json(paciente);
  } catch (erro) {
    console.error("Erro no atendimento:", erro);
    res.status(500).json({ erro: "Erro ao cadastrar paciente." });
  }
});

// =========================
// TRIAGEM
// =========================

app.post("/triagem", (req, res) => {
  try {
    const db = readDB();

    const temperatura = Number(req.body.temperatura) || 0;

    let risco = req.body.risco;

    if (temperatura >= 39) {
      risco = "vermelho";
    } else if (temperatura >= 38) {
      risco = "amarelo";
    } else if (!risco) {
      risco = "verde";
    }

    const triagem = {
      id: Date.now(),
      nome: req.body.nome,
      sintoma: req.body.sintoma,
      temperatura,
      alergia: req.body.alergia,
      observacao: req.body.observacao,
      risco,
      status: "aguardando_medico",
      createdAt: new Date().toISOString()
    };

    db.triagens.push(triagem);
    writeDB(db);

    res.json(triagem);
  } catch (erro) {
    console.error("Erro na triagem:", erro);
    res.status(500).json({ erro: "Erro ao salvar triagem." });
  }
});

// LISTAR TRIAGENS
app.get("/triagens", (req, res) => {
  try {
    res.json(readDB().triagens);
  } catch (erro) {
    console.error(erro);
    res.status(500).json({ erro: "Erro ao listar triagens." });
  }
});

// =========================
// LISTA DE MEDICAÇÕES
// =========================

app.get("/lista-medicacoes", (req, res) => {
  res.json([
    "Dipirona",
    "Paracetamol",
    "Ibuprofeno",
    "Amoxicilina",
    "Azitromicina",
    "Loratadina",
    "Omeprazol",
    "Buscopan",
    "Dramin",
    "Soro fisiológico"
  ]);
});

// =========================
// CONSULTA
// =========================

app.post("/consulta", (req, res) => {
  try {
    const db = readDB();

    const consulta = {
      id: Date.now(),
      paciente: req.body.paciente,
      diagnostico: req.body.diagnostico,
      medicacao: req.body.medicacao,
      obs: req.body.obs,
      createdAt: new Date().toISOString()
    };

    db.consultas.push(consulta);
    writeDB(db);

    res.json(consulta);
  } catch (erro) {
    console.error("Erro na consulta:", erro);
    res.status(500).json({ erro: "Erro ao salvar consulta." });
  }
});

// MEDICAÇÕES / CONSULTAS REGISTRADAS
app.get("/medicacoes", (req, res) => {
  try {
    res.json(readDB().consultas);
  } catch (erro) {
    console.error(erro);
    res.status(500).json({ erro: "Erro ao listar medicações." });
  }
});

// =========================
// TRATAMENTO DE ERROS
// =========================

app.use((err, req, res, next) => {
  console.error("Erro na API:", err);

  res.status(500).json({
    erro: "Erro interno no servidor."
  });
});

// Vercel utiliza o app exportado
module.exports = app;