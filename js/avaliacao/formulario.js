const notas = { poster: 0, atuacao: 0, cenario: 0, trama: 0 };
// 0 é uma nota válida. Este mapa diferencia uma nota ainda não escolhida de um 0 escolhido.
const notasDefinidas = { poster: false, atuacao: false, cenario: false, trama: false };
let indiceEmEdicao = null;

let pecaAtual = null;
let idPecaAtual = null;
let formulario = null;
let bloqueio = null;
let botaoSalvar = null;
let botaoCancelar = null;

function atualizarNotaGeral() {
  const geral = calcularNotaGeral(notas);
  const estrelas = document.querySelector('[data-estrelas="geral"]');

  if (estrelas) {
    const inteiras = Math.min(5, Math.max(0, Math.round(geral)));
    estrelas.querySelector(".estrelas__cheias").textContent = "★".repeat(inteiras);
    estrelas.querySelector(".estrelas__vazias").textContent = "☆".repeat(5 - inteiras);
    estrelas.setAttribute("aria-label", `Média das notas: ${formatarNota(geral)} de 5`);
  }

  const valor = document.querySelector('[data-valor="geral"]');
  if (valor) valor.textContent = `${formatarNota(geral)} de 5`;
}

function definirNota(criterio, nota) {
  notas[criterio] = nota;
  notasDefinidas[criterio] = true;

  const grupo = document.querySelector(`.estrelas[data-criterio="${criterio}"]`);
  grupo.querySelectorAll("button").forEach(botao => {
    const valor = Number(botao.dataset.valor);
    // As estrelas 1 a 5 acendem até a nota; o botão 0 só fica marcado em uma nota 0.
    const marcada = valor === 0
      ? nota === 0
      : nota > 0 && valor <= nota;
    botao.setAttribute("aria-pressed", String(marcada));
  });

  document.querySelector(`[data-valor="${criterio}"]`).textContent = `${nota} de 5`;
  atualizarNotaGeral();
}

function montarEstrelas() {
  document.querySelectorAll(".estrelas[data-criterio]").forEach(grupo => {
    const criterio = grupo.dataset.criterio;

    const botaoZero = criar("button", "estrelas__zero", "0");
    botaoZero.type = "button";
    botaoZero.dataset.valor = "0";
    botaoZero.setAttribute("aria-label", "0 estrelas");
    botaoZero.setAttribute("aria-pressed", "false");
    botaoZero.addEventListener("click", () => definirNota(criterio, 0));
    grupo.appendChild(botaoZero);

    for (let nota = 1; nota <= 5; nota++) {
      const botao = criar("button", "", "★");
      botao.type = "button";
      botao.dataset.valor = String(nota);
      botao.setAttribute("aria-label", `${nota} estrela${nota > 1 ? "s" : ""}`);
      botao.setAttribute("aria-pressed", "false");
      botao.addEventListener("click", () => definirNota(criterio, nota));
      grupo.appendChild(botao);
    }
  });
}

function camposEditaveis() {
  return [
    ...document.querySelectorAll(".estrelas button"),
    document.getElementById("autor"),
    document.getElementById("resenha")
  ];
}

function preencherFormulario(avaliacao) {
  Object.keys(notas).forEach(chave => {
    definirNota(chave, notaSegura(avaliacao.notas?.[chave]));
  });
  atualizarNotaGeral();

  const autor = autorDaAvaliacao(avaliacao);
  document.getElementById("autor").value = autor === "Anônimo" ? "" : autor;
  document.getElementById("resenha").value = avaliacao.resenha || "";
}

function indiceDaPeca() {
  return carregarAvaliacoes().findIndex(avaliacao => avaliacao.idPeca === idPecaAtual);
}

function aplicarEstadoFormulario() {
  if (!pecaAtual) {
    formulario.hidden = true;
    bloqueio.hidden = true;
    return;
  }

  const indice = indiceDaPeca();
  const travado = indice !== -1 && indiceEmEdicao === null;
  const editando = indiceEmEdicao !== null;

  // Com avaliação salva, os campos continuam visíveis, mas só leitura até clicar em editar.
  if (travado) preencherFormulario(carregarAvaliacoes()[indice]);

  camposEditaveis().forEach(campo => { campo.disabled = travado; });
  bloqueio.hidden = !travado;
  botaoSalvar.hidden = travado;
  botaoSalvar.textContent = editando ? "Salvar alterações" : "Salvar avaliação";
  botaoCancelar.hidden = !editando;
}

function encerrarEdicao() {
  indiceEmEdicao = null;
  aplicarEstadoFormulario();
}

function cancelarEdicao() {
  encerrarEdicao();
  avisar("Edição cancelada. Sua avaliação salva continua a mesma.");
}

function editarAvaliacao(indice) {
  const avaliacao = carregarAvaliacoes()[indice];
  if (!avaliacao || avaliacao.idPeca !== idPecaAtual) return;

  preencherFormulario(avaliacao);
  indiceEmEdicao = indice;
  aplicarEstadoFormulario();
  avisar("Editando sua avaliação. Altere os campos e salve.");
  formulario.scrollIntoView({ behavior: "smooth", block: "start" });
}

function garantirAvaliacaoUnica() {
  const todas = carregarAvaliacoes();
  const vistas = new Set();
  const limpas = todas.filter(avaliacao => {
    if (vistas.has(avaliacao.idPeca)) return false;
    vistas.add(avaliacao.idPeca);
    return true;
  });

  if (limpas.length !== todas.length) salvarAvaliacoes(limpas);
}

function iniciarFormulario(peca, idPeca) {
  pecaAtual = peca;
  idPecaAtual = idPeca;

  formulario = document.getElementById("formulario-avaliacao");
  bloqueio = document.getElementById("bloqueio-avaliacao");
  const botaoEditar = document.getElementById("editar-avaliacao");
  const botaoExportar = document.getElementById("exportar-avaliacao");
  botaoSalvar = formulario.querySelector('button[type="submit"]');
  botaoCancelar = document.getElementById("cancelar-edicao");

  formulario.addEventListener("submit", evento => {
    evento.preventDefault();

    const resenha = document.getElementById("resenha").value.trim();
    const autor = document.getElementById("autor").value.trim() || "Anônimo";
    // Nota 0 é permitida; só falta nota o critério que ainda não foi escolhido.
    const faltamNotas = CRITERIOS_NOTAS.some(chave => !notasDefinidas[chave]);

    if (faltamNotas || resenha === "") {
      const pendencias = [];
      if (faltamNotas) pendencias.push("dê as quatro notas (0 também vale)");
      if (resenha === "") pendencias.push("escreva uma resenha");
      avisar(`Avaliação não salva: ${pendencias.join(" e ")}.`, true);
      return;
    }

    const todas = carregarAvaliacoes();
    const anterior = todas.find(avaliacao => avaliacao.idPeca === pecaAtual.id);
    const agora = new Date().toISOString();

    const registro = {
      idPeca: pecaAtual.id,
      criadoEm: anterior?.criadoEm || agora,
      autor,
      notas: { ...notas },
      resenha
    };

    const salvou = salvarAvaliacoes([
      ...todas.filter(avaliacao => avaliacao.idPeca !== pecaAtual.id),
      registro
    ]);

    if (!salvou) {
      avisar(
        "Não foi possível salvar neste navegador. Habilite o armazenamento local " +
        "do site ou abra a página pelo Live Server.",
        true
      );
      return;
    }

    try {
      sessionStorage.setItem("jac-ultima-avaliacao", String(pecaAtual.id));
    } catch {
      // Sem sessionStorage, a vitrine ainda atualiza ao recarregar.
    }

    const eraEdicao = indiceEmEdicao !== null;
    encerrarEdicao();
    avisar(eraEdicao
      ? "Alterações salvas. Sua avaliação continua disponível para edição."
      : "Avaliação salva neste navegador. Você pode alterá-la quando quiser.");
  });

  botaoCancelar.addEventListener("click", cancelarEdicao);
  botaoEditar.addEventListener("click", () => {
    const indice = indiceDaPeca();
    if (indice !== -1) editarAvaliacao(indice);
  });
  botaoExportar.addEventListener("click", () => {
    const indice = indiceDaPeca();
    if (indice !== -1) exportarAvaliacao(indice, pecaAtual);
  });

  montarEstrelas();
  aplicarEstadoFormulario();
}
