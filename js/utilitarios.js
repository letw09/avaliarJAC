function formatarData(iso) {
  const [ano, mes, dia] = iso.split("-");
  return `${dia}/${mes}/${ano}`;
}

function estrelasTexto(nota) {
  const inteira = Math.min(5, Math.max(0, Math.round(notaSegura(nota))));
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
  const numero = Number(nota);
  return Number.isFinite(numero) ? numero : 0;
}

// As quatro notas escolhidas pelo avaliador. A nota geral é sempre derivada delas.
const CRITERIOS_NOTAS = ["poster", "atuacao", "cenario", "trama"];

function calcularNotaGeral(notas) {
  if (!notas) return 0;

  const valores = CRITERIOS_NOTAS.map(chave => notaSegura(notas[chave]));
  return valores.reduce((total, nota) => total + nota, 0) / valores.length;
}

function formatarNota(nota) {
  return notaSegura(nota).toLocaleString("pt-BR", { maximumFractionDigits: 2 });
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

    return dados.map(avaliacao => {
      const notas = avaliacao.notas && typeof avaliacao.notas === "object" ? avaliacao.notas : {};

      // Avaliações de versões anteriores podem ter o id da peça e as notas como texto.
      // Normalizar aqui evita que "1" !== 1 e que uma nota "5" seja lida como 0.
      return {
        ...avaliacao,
        idPeca: Number(avaliacao.idPeca),
        notas
      };
    });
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
