
const idPeca = Number(obterParametro("peca"));
const peca = pecas.find(p => p.id === idPeca);

const detalhe = document.getElementById("detalhe");
const formulario = document.getElementById("formulario-avaliacao");
const mensagem = document.getElementById("mensagem");
const bloqueio = document.getElementById("bloqueio-avaliacao");
const botaoEditar = document.getElementById("editar-avaliacao");
const botaoExportar = document.getElementById("exportar-avaliacao");

const notas = { geral: 0, poster: 0, atuacao: 0, cenario: 0, trama: 0 };
let indiceEmEdicao = null;

const botaoSalvar = formulario.querySelector('button[type="submit"]');
const botaoCancelar = document.getElementById("cancelar-edicao");

function notaSegura(nota) {
  return Number.isFinite(nota) ? nota : 0;
}

function autorDaAvaliacao(avaliacao) {
  const autor = typeof avaliacao.autor === "string" ? avaliacao.autor.trim() : "";
  return autor === "" ? "Anônimo" : autor;
}

function avisar(texto, erro = false) {
  mensagem.textContent = texto;
  mensagem.classList.toggle("mensagem--erro", erro);
  if (texto) mensagem.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

const CRITERIOS_EXPORTADOS = [
  ["geral", "Nota geral"],
  ["poster", "Poster"],
  ["atuacao", "Atuação"],
  ["cenario", "Concepção cênica"],
  ["trama", "Adequação à trama"]
];

function mostrarPeca() {
  if (!peca) {
    detalhe.appendChild(criar("p", "vazio", "Peça não encontrada. Volte à vitrine."));
    formulario.hidden = true;
    return;
  }

  document.title = `JAC XIII | ${peca.nome}`;

  const imagem = document.createElement("img");
  imagem.className = "detalhe__poster";
  imagem.src = peca.poster;
  imagem.alt = `Pôster da peça ${peca.nome}`;
  imagem.onerror = () => {
    imagem.replaceWith(criar("div", "detalhe__poster detalhe__poster--vazio", "🎭"));
  };

  const corpo = criar("div", "detalhe__corpo");
  const etiquetas = criar("div", "card__etiquetas");
  etiquetas.appendChild(criar("span", "etiqueta", peca.periodo));
  etiquetas.appendChild(criar("span", "etiqueta", peca.curso));
  corpo.appendChild(etiquetas);
  corpo.appendChild(criar("h2", "detalhe__titulo", peca.nome));
  corpo.appendChild(criar("p", "card__meta", `${formatarData(peca.data)} · ${peca.horario}`));

  detalhe.appendChild(imagem);
  detalhe.appendChild(corpo);
}

function definirNota(criterio, nota) {
  notas[criterio] = nota;

  const grupo = document.querySelector(`.estrelas[data-criterio="${criterio}"]`);
  grupo.querySelectorAll("button").forEach(botao => {
    const marcada = Number(botao.dataset.valor) <= nota;
    botao.setAttribute("aria-pressed", String(marcada));
  });

  document.querySelector(`[data-valor="${criterio}"]`).textContent = `${nota} de 5`;
}

function montarEstrelas() {
  document.querySelectorAll(".estrelas").forEach(grupo => {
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

  const autor = autorDaAvaliacao(avaliacao);
  document.getElementById("autor").value = autor === "Anônimo" ? "" : autor;
  document.getElementById("resenha").value = avaliacao.resenha || "";
}

function indiceDaPeca() {
  return carregarAvaliacoes().findIndex(avaliacao => avaliacao.idPeca === idPeca);
}

function aplicarEstadoFormulario() {
  if (!peca) {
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
  if (!avaliacao || avaliacao.idPeca !== idPeca) return;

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

formulario.addEventListener("submit", evento => {
  evento.preventDefault();

  const resenha = document.getElementById("resenha").value.trim();
  const autor = document.getElementById("autor").value.trim() || "Anônimo";
  const faltamNotas = Object.values(notas).some(nota => nota === 0);

  if (faltamNotas || resenha === "") {
    const pendencias = [];
    if (faltamNotas) pendencias.push("dê as cinco notas");
    if (resenha === "") pendencias.push("escreva uma resenha");
    avisar(`Avaliação não salva: ${pendencias.join(" e ")}.`, true);
    return;
  }

  const todas = carregarAvaliacoes();
  const anterior = todas.find(avaliacao => avaliacao.idPeca === peca.id);
  const agora = new Date().toISOString();

  const registro = {
    idPeca: peca.id,
    criadoEm: anterior?.criadoEm || agora,
    atualizadoEm: agora,
    autor,
    notas: { ...notas },
    resenha
  };

  const salvou = salvarAvaliacoes([
    ...todas.filter(avaliacao => avaliacao.idPeca !== peca.id),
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
    sessionStorage.setItem("jac-ultima-avaliacao", String(peca.id));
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
  if (indice !== -1) exportarAvaliacao(indice);
});

garantirAvaliacaoUnica();
mostrarPeca();
montarEstrelas();
aplicarEstadoFormulario();

function quebrarTexto(ctx, texto, larguraMaxima) {
  const linhas = [];

  String(texto || "").split(/\r?\n/).forEach(paragrafo => {
    const palavras = paragrafo.split(/\s+/).filter(Boolean);
    if (palavras.length === 0) {
      linhas.push("");
      return;
    }

    let linha = "";

    palavras.forEach(palavra => {
      const candidata = linha === "" ? palavra : `${linha} ${palavra}`;

      if (ctx.measureText(candidata).width <= larguraMaxima) {
        linha = candidata;
        return;
      }

      if (linha !== "") {
        linhas.push(linha);
        linha = "";
      }

      if (ctx.measureText(palavra).width <= larguraMaxima) {
        linha = palavra;
        return;
      }

      let parte = "";
      for (const caractere of palavra) {
        if (parte !== "" && ctx.measureText(parte + caractere).width > larguraMaxima) {
          linhas.push(parte);
          parte = "";
        }
        parte += caractere;
      }
      linha = parte;
    });

    if (linha !== "") linhas.push(linha);
  });

  return linhas;
}

function caminhoArredondado(ctx, x, y, largura, altura, raio) {
  ctx.beginPath();
  ctx.moveTo(x + raio, y);
  ctx.arcTo(x + largura, y, x + largura, y + altura, raio);
  ctx.arcTo(x + largura, y + altura, x, y + altura, raio);
  ctx.arcTo(x, y + altura, x, y, raio);
  ctx.arcTo(x, y, x + largura, y, raio);
  ctx.closePath();
}

function carregarImagem(src) {
  return new Promise(resolve => {
    const imagem = new Image();
    imagem.onload = () => resolve(imagem);
    imagem.onerror = () => resolve(null);
    imagem.src = src;
  });
}

async function carregarImagemSegura(src) {
  try {
    const resposta = await fetch(src);
    if (resposta.ok) {
      const url = URL.createObjectURL(await resposta.blob());
      try {
        return await new Promise(resolve => {
          const imagem = new Image();
          imagem.onload = () => resolve(imagem);
          imagem.onerror = () => resolve(null);
          imagem.src = url;
        });
      } finally {
        URL.revokeObjectURL(url);
      }
    }
  } catch {
    // Sem fetch, tenta carregar diretamente.
  }
  return carregarImagem(src);
}

function desenharPoster(ctx, imagem, x, y, largura, altura) {
  ctx.fillStyle = "#efe9e0";
  caminhoArredondado(ctx, x, y, largura, altura, 12);
  ctx.fill();

  if (imagem) {
    const escala = Math.min(largura / imagem.naturalWidth, altura / imagem.naturalHeight);
    const larguraDesenhada = imagem.naturalWidth * escala;
    const alturaDesenhada = imagem.naturalHeight * escala;
    ctx.drawImage(
      imagem,
      x + (largura - larguraDesenhada) / 2,
      y + (altura - alturaDesenhada) / 2,
      larguraDesenhada,
      alturaDesenhada
    );
  } else {
    ctx.fillStyle = "#6b6560";
    ctx.font = '64px "Segoe UI", Arial, sans-serif';
    ctx.textAlign = "center";
    ctx.fillText("🎭", x + largura / 2, y + altura / 2 + 22);
    ctx.textAlign = "left";
  }

  ctx.strokeStyle = "#e3ded6";
  ctx.lineWidth = 1;
  caminhoArredondado(ctx, x, y, largura, altura, 12);
  ctx.stroke();
}

function nomeArquivo(avaliacao) {
  const limpar = texto => texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/gi, "-")
    .replace(/^-|-$/g, "")
    .toLowerCase() || "anonimo";

  return `avaliacao-${peca.id}-${limpar(peca.nome)}-${limpar(autorDaAvaliacao(avaliacao))}.png`;
}

async function exportarAvaliacao(indiceGlobal) {
  const avaliacao = carregarAvaliacoes()[indiceGlobal];
  if (!avaliacao || !peca) return;

  avisar("Gerando imagem...");

  const largura = 900;
  const margem = 48;
  const posterLargura = 240;
  const posterAltura = 360;
  const posterX = margem;
  const posterY = 152;
  const colunaX = posterX + posterLargura + 32;
  const colunaLargura = largura - colunaX - margem;

  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");

  ctx.font = '16px "Segoe UI", Arial, sans-serif';
  const linhasResenha = quebrarTexto(ctx, avaliacao.resenha, largura - margem * 2);
  const resenhaY = posterY + posterAltura + 56;
  const altura = Math.max(620, resenhaY + 40 + linhasResenha.length * 26 + 70);

  canvas.width = largura;
  canvas.height = altura;

  const poster = await carregarImagemSegura(peca.poster);

  ctx.fillStyle = "#fdf0cd";
  ctx.fillRect(0, 0, largura, altura);

  ctx.fillStyle = "#ffffff";
  caminhoArredondado(ctx, 24, 24, largura - 48, altura - 48, 18);
  ctx.fill();

  ctx.save();
  ctx.beginPath();
  ctx.rect(24, 24, largura - 48, 96);
  ctx.clip();
  ctx.fillStyle = "#7c2d3a";
  ctx.fillRect(24, 24, largura - 48, 96);
  ctx.restore();

  ctx.fillStyle = "#ffffff";
  ctx.font = 'bold 14px "Segoe UI", Arial, sans-serif';
  ctx.fillText("JAC XIII · AVALIAÇÃO DE PEÇA", margem, 60);
  ctx.font = 'bold 30px Georgia, "Times New Roman", serif';
  ctx.fillText(peca.nome, margem, 100);

  desenharPoster(ctx, poster, posterX, posterY, posterLargura, posterAltura);

  ctx.fillStyle = "#6b6560";
  ctx.font = '14px "Segoe UI", Arial, sans-serif';
  ctx.fillText("AVALIAÇÃO POR", colunaX, posterY + 28);
  ctx.fillStyle = "#1d1b1a";
  ctx.font = 'bold 24px "Segoe UI", Arial, sans-serif';
  ctx.fillText(autorDaAvaliacao(avaliacao), colunaX, posterY + 62);

  if (avaliacao.criadoEm) {
    const data = new Date(avaliacao.criadoEm);
    if (!Number.isNaN(data.getTime())) {
      ctx.fillStyle = "#6b6560";
      ctx.font = '14px "Segoe UI", Arial, sans-serif';
      ctx.fillText(data.toLocaleDateString("pt-BR"), colunaX, posterY + 88);
    }
  }

  CRITERIOS_EXPORTADOS.forEach(([chave, rotulo], indice) => {
    const y = posterY + 124 + indice * 44;

    ctx.textAlign = "left";
    ctx.fillStyle = "#1d1b1a";
    ctx.font = '16px "Segoe UI", Arial, sans-serif';
    ctx.fillText(rotulo, colunaX, y);

    ctx.textAlign = "right";
    ctx.fillStyle = "#d99a2b";
    ctx.font = 'bold 19px "Segoe UI", Arial, sans-serif';
    ctx.fillText(`★ ${notaSegura(avaliacao.notas[chave])}/5`, colunaX + colunaLargura, y);

    ctx.strokeStyle = "#e3ded6";
    ctx.beginPath();
    ctx.moveTo(colunaX, y + 12);
    ctx.lineTo(colunaX + colunaLargura, y + 12);
    ctx.stroke();
  });

  ctx.textAlign = "left";
  ctx.fillStyle = "#7c2d3a";
  ctx.font = 'bold 19px Georgia, "Times New Roman", serif';
  ctx.fillText("Resenha", margem, resenhaY);
  ctx.fillStyle = "#1d1b1a";
  ctx.font = '16px "Segoe UI", Arial, sans-serif';
  linhasResenha.forEach((linha, indice) => {
    ctx.fillText(linha, margem, resenhaY + 34 + indice * 26);
  });

  ctx.fillStyle = "#6b6560";
  ctx.font = '13px "Segoe UI", Arial, sans-serif';
  ctx.fillText("JAC · XIII Mostra Interdisciplinar de Juventude Arte e Ciências", margem, altura - 44);
  ctx.textAlign = "right";
  ctx.fillText(peca.curso || "", largura - margem, altura - 44);
  ctx.textAlign = "left";

  try {
    const link = document.createElement("a");
    link.download = nomeArquivo(avaliacao);
    link.href = canvas.toDataURL("image/png");
    link.click();
    avisar("Imagem da avaliação exportada.");
  } catch {
    avisar("Não foi possível exportar. Abra a página pelo Live Server.", true);
  }
}

function criar(tag, classe, texto) {
  const no = document.createElement(tag);
  if (classe) no.className = classe;
  if (texto !== undefined) no.textContent = texto;
  return no;
}