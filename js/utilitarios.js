function formatarData(iso) {
  const [ano, mes, dia] = iso.split("-");
  return `${dia}/${mes}/${ano}`;
}

function estrelasTexto(nota) {
  const inteira = Math.round(nota);
  return "★".repeat(inteira) + "☆".repeat(5 - inteira);
}

function obterParametro(nome) {
  return new URLSearchParams(window.location.search).get(nome);
}

function criar(tag, classe, texto) {
  const no = document.createElement(tag);
  if (classe) no.className = classe;
  if (texto !== undefined) no.textContent = texto;
  return no;
}

function avisar(texto, erro = false) {
  const mensagem = document.getElementById("mensagem");
  if (!mensagem) return;

  mensagem.textContent = texto;
  mensagem.classList.toggle("mensagem--erro", erro);
  if (texto) mensagem.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

function notaSegura(nota) {
  return Number.isFinite(nota) ? nota : 0;
}

function autorDaAvaliacao(avaliacao) {
  const autor = typeof avaliacao.autor === "string" ? avaliacao.autor.trim() : "";
  return autor === "" ? "Anônimo" : autor;
}

const CHAVE_AVALIACOES = "jac-avaliacoes";

function carregarAvaliacoes() {
  try {
    const dados = JSON.parse(localStorage.getItem(CHAVE_AVALIACOES));
    if (!Array.isArray(dados)) return [];

    // Avaliações de versões anteriores podem ter o id da peça como texto.
    // Normalizar aqui evita que "1" !== 1 e a avaliação pareça inexistente.
    return dados.map(avaliacao => ({
      ...avaliacao,
      idPeca: Number(avaliacao.idPeca)
    }));
  } catch {
    return [];
  }
}

function salvarAvaliacoes(todas) {
  try {
    localStorage.setItem(CHAVE_AVALIACOES, JSON.stringify(todas));
    return true;
  } catch {
    return false;
  }
}

function avaliacoesDaPeca(id) {
  const idNormalizado = Number(id);
  return carregarAvaliacoes().filter(a => a.idPeca === idNormalizado);
}
