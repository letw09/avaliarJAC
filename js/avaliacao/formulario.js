const notas = { poster: 0, atuacao: 0, cenario: 0, trama: 0 };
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

  const grupo = document.querySelector(`.estrelas[data-criterio="${criterio}"]`);
  grupo.querySelectorAll("button").forEach(botao => {
    const marcada = Number(botao.dataset.valor) <= nota;
    botao.setAttribute("aria-pressed", String(marcada));
  });

  document.querySelector(`[data-valor="${criterio}"]`).textContent = `${nota} de 5`;
  atualizarNotaGeral();
}

function montarEstrelas() {
  document.querySelectorAll(".estrelas[data-criterio]").forEach(grupo => {
    const criterio = grupo.dataset.criterio;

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
    const faltamNotas = Object.values(notas).some(nota => nota === 0);

    if (faltamNotas || resenha === "") {
      const pendencias = [];
      if (faltamNotas) pendencias.push("dê as quatro notas");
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
