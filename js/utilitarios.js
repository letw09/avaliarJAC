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

function mediaDasNotas(lista, criterios) {
  const chaves = Array.isArray(criterios) ? criterios : [criterios];
  const notas = [];

  lista.forEach(avaliacao => {
    chaves.forEach(chave => {
      const nota = avaliacao.notas?.[chave];
      if (Number.isFinite(nota)) notas.push(nota);
    });
  });

  if (notas.length === 0) return 0;
  return notas.reduce((total, nota) => total + nota, 0) / notas.length;
}
