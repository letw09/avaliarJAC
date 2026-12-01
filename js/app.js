const app = document.getElementById("app");
const filtroCurso = document.getElementById("filtro-curso");
const filtroPeriodo = document.getElementById("filtro-periodo");

function preencherFiltros() {
  const cursos = [...new Set(pecas.map(p => p.curso))].sort();
  const periodos = [...new Set(pecas.map(p => p.periodo))].sort();

  cursos.forEach(curso => filtroCurso.add(new Option(curso, curso)));
  periodos.forEach(periodo => filtroPeriodo.add(new Option(periodo, periodo)));
}

function criarCard(peca) {
  const card = criar("article", "card");

  const imagem = document.createElement("img");
  imagem.className = "card__poster";
  imagem.src = peca.poster;
  imagem.alt = `Pôster da peça ${peca.nome}`;
  imagem.loading = "lazy";
  imagem.onerror = () => {
    imagem.replaceWith(criar("div", "card__poster card__poster--vazio", "🎭"));
  };
  card.appendChild(imagem);

  const corpo = criar("div", "card__corpo");

  const etiquetas = criar("div", "card__etiquetas");
  etiquetas.appendChild(criar("span", "etiqueta", peca.periodo));
  etiquetas.appendChild(criar("span", "etiqueta", peca.curso));
  corpo.appendChild(etiquetas);

  corpo.appendChild(criar("h2", "card__titulo", peca.nome));
  corpo.appendChild(criar("p", "card__meta", `${formatarData(peca.data)} · ${peca.horario}`));
  
  // Cada peça tem no máximo uma avaliação, então mostramos apenas a nota geral.
  // Ela é a média das quatro notas, calculada a partir delas.
  const avaliacao = avaliacoesDaPeca(peca.id)[0];
  const notaGeral = calcularNotaGeral(avaliacao?.notas);
  // Uma avaliação com nota 0 é uma avaliação válida, então basta ela existir.
  const avaliada = Boolean(avaliacao);

  const resumo = avaliada
    ? `Nota geral: ${estrelasTexto(notaGeral)} ${formatarNota(notaGeral)}/5`
    : `${estrelasTexto(0)} · sem avaliação`;

  if (avaliada) {
    etiquetas.appendChild(criar("span", "etiqueta etiqueta--avaliada", "✓ Avaliada"));
    card.classList.add("card--avaliado");
  }

  corpo.appendChild(criar("p", "card__meta card__resumo", resumo));

  const link = criar("a", "card__link", avaliada ? "Ver/Editar avaliação →" : "Avaliar peça →");
  link.href = `avaliacao.html?peca=${peca.id}`;
  corpo.appendChild(link);

  card.dataset.idPeca = String(peca.id);
  card.appendChild(corpo);
  return card;
}

function renderizar() {
  const curso = filtroCurso.value;
  const periodo = filtroPeriodo.value;

  const filtradas = pecas.filter(p =>
    (curso === "" || p.curso === curso) &&
    (periodo === "" || p.periodo === periodo)
  );

  app.replaceChildren();

  if (filtradas.length === 0) {
    app.appendChild(criar("p", "vazio", "Nenhuma peça encontrada com esses filtros."));
    return;
  }

  filtradas.forEach(peca => app.appendChild(criarCard(peca)));
  destacarUltimaAvaliacao();
}

function destacarUltimaAvaliacao() {
  let id = null;

  try {
    id = sessionStorage.getItem("jac-ultima-avaliacao");
    sessionStorage.removeItem("jac-ultima-avaliacao");
  } catch {
    return;
  }

  if (id === null) return;

  const card = [...app.querySelectorAll(".card")].find(no => no.dataset.idPeca === id);
  if (!card) return;

  card.classList.add("card--destaque");
  card.scrollIntoView({ behavior: "smooth", block: "center" });
}

filtroCurso.addEventListener("change", renderizar);
filtroPeriodo.addEventListener("change", renderizar);
window.addEventListener("storage", renderizar);
window.addEventListener("focus", renderizar);
window.addEventListener("pageshow", evento => {
  if (evento.persisted) renderizar();
});
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) renderizar();
});

preencherFiltros();
renderizar();