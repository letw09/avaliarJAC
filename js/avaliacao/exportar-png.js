const CRITERIOS_EXPORTADOS = [
  ["poster", "Poster"],
  ["atuacao", "Atuação"],
  ["cenario", "Concepção cênica"],
  ["trama", "Adequação à trama"]
];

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

function desenharEtiqueta(ctx, texto, x, y, cor, corTexto = "#ffffff") {
  ctx.font = 'bold 13px "Trebuchet MS", Arial, sans-serif';
  const largura = ctx.measureText(texto).width + 22;
  const altura = 26;

  ctx.fillStyle = cor;
  caminhoArredondado(ctx, x, y, largura, altura, 8);
  ctx.fill();
  ctx.strokeStyle = "#171412";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = corTexto;
  ctx.textAlign = "left";
  ctx.fillText(texto, x + 11, y + 18);
  return largura;
}

function desenharPoster(ctx, imagem, x, y, largura, altura) {
  ctx.fillStyle = "#ffc53d";
  caminhoArredondado(ctx, x, y, largura, altura, 10);
  ctx.fill();

  if (imagem) {
    const larguraUtil = largura - 20;
    const alturaUtil = altura - 20;
    const escala = Math.min(larguraUtil / imagem.naturalWidth, alturaUtil / imagem.naturalHeight);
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
    ctx.fillStyle = "#171412";
    ctx.font = '72px "Segoe UI", Arial, sans-serif';
    ctx.textAlign = "center";
    ctx.fillText("🎭", x + largura / 2, y + altura / 2 + 24);
    ctx.textAlign = "left";
  }

  ctx.strokeStyle = "#171412";
  ctx.lineWidth = 3;
  caminhoArredondado(ctx, x, y, largura, altura, 10);
  ctx.stroke();
}

function nomeArquivo(avaliacao, peca) {
  const limpar = texto => texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/gi, "-")
    .replace(/^-|-$/g, "")
    .toLowerCase() || "anonimo";

  return `avaliacao-${peca.id}-${limpar(peca.nome)}-${limpar(autorDaAvaliacao(avaliacao))}.png`;
}

async function exportarAvaliacao(indiceGlobal, peca) {
  const avaliacao = carregarAvaliacoes()[indiceGlobal];
  if (!avaliacao || !peca) return;

  avisar("Gerando imagem...");

  const largura = 900;
  const cartaoX = 32;
  const cartaoY = 32;
  const cartaoLargura = largura - cartaoX * 2;
  const margem = 56;
  const cores = ["#d92d3a", "#ffc53d", "#1c9e73", "#2454c7"];

  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");

  ctx.font = 'bold 32px "Arial Black", "Segoe UI", sans-serif';
  const linhasTitulo = quebrarTexto(ctx, peca.nome, cartaoLargura - margem * 2 + 8);
  const inicioCabecalho = cartaoY + 18;
  const tituloY = inicioCabecalho + 90;
  const alturaCabecalho = 116 + (linhasTitulo.length - 1) * 38;

  const posterLargura = 240;
  const posterAltura = 360;
  const posterX = margem;
  const posterY = inicioCabecalho + alturaCabecalho + 36;
  const colunaX = posterX + posterLargura + 36;
  const colunaLargura = cartaoX + cartaoLargura - margem - colunaX;

  ctx.font = '16px "Trebuchet MS", Arial, sans-serif';
  const linhasResenha = quebrarTexto(ctx, avaliacao.resenha || "", cartaoLargura - margem * 2);
  const resenhaY = posterY + posterAltura + 32;
  const altura = Math.max(720, resenhaY + linhasResenha.length * 26 + 150);
  const cartaoAltura = altura - cartaoY * 2;

  canvas.width = largura;
  canvas.height = altura;

  const poster = await carregarImagemSegura(peca.poster);

  // Papel pontilhado
  ctx.fillStyle = "#fff7e6";
  ctx.fillRect(0, 0, largura, altura);
  ctx.fillStyle = "rgba(36, 84, 199, 0.13)";
  for (let y = 10; y < altura; y += 22) {
    for (let x = 10; x < largura; x += 22) {
      ctx.beginPath();
      ctx.arc(x, y, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Cartão com sombra dura e borda grossa
  ctx.fillStyle = "#171412";
  caminhoArredondado(ctx, cartaoX + 10, cartaoY + 10, cartaoLargura, cartaoAltura, 20);
  ctx.fill();
  ctx.fillStyle = "#fffdf7";
  caminhoArredondado(ctx, cartaoX, cartaoY, cartaoLargura, cartaoAltura, 20);
  ctx.fill();
  ctx.strokeStyle = "#171412";
  ctx.lineWidth = 5;
  ctx.stroke();

  // Faixa das quatro cores e cabeçalho azul
  ctx.save();
  ctx.beginPath();
  caminhoArredondado(ctx, cartaoX, cartaoY, cartaoLargura, cartaoAltura, 20);
  ctx.clip();
  cores.forEach((cor, indice) => {
    ctx.fillStyle = cor;
    ctx.fillRect(cartaoX + (cartaoLargura / 4) * indice, cartaoY, cartaoLargura / 4 + 1, 14);
  });
  ctx.fillStyle = "#2454c7";
  ctx.fillRect(cartaoX, inicioCabecalho, cartaoLargura, alturaCabecalho);
  ctx.fillStyle = "#171412";
  ctx.fillRect(cartaoX, inicioCabecalho + alturaCabecalho - 4, cartaoLargura, 4);
  ctx.restore();

  desenharEtiqueta(ctx, "JAC XIII · AVALIAÇÃO DE PEÇA", margem, inicioCabecalho + 20, "#ffc53d", "#171412");

  ctx.textAlign = "left";
  ctx.font = 'bold 32px "Arial Black", "Segoe UI", sans-serif';
  linhasTitulo.forEach((linha, indice) => {
    const y = tituloY + indice * 38;
    ctx.fillStyle = "#171412";
    ctx.fillText(linha, margem + 3, y + 3);
    ctx.fillStyle = "#ffffff";
    ctx.fillText(linha, margem, y);
  });

  desenharPoster(ctx, poster, posterX, posterY, posterLargura, posterAltura);

  const infoY = posterY + 12;
  desenharEtiqueta(ctx, "AVALIAÇÃO POR", colunaX, infoY, "#1c9e73");
  ctx.fillStyle = "#171412";
  ctx.font = 'bold 26px "Arial Black", "Segoe UI", sans-serif';
  ctx.fillText(autorDaAvaliacao(avaliacao), colunaX, infoY + 62);

  if (avaliacao.criadoEm) {
    const data = new Date(avaliacao.criadoEm);
    if (!Number.isNaN(data.getTime())) {
      ctx.fillStyle = "#6b6257";
      ctx.font = '14px "Trebuchet MS", Arial, sans-serif';
      ctx.fillText(data.toLocaleDateString("pt-BR"), colunaX, infoY + 88);
    }
  }

  const notaGeral = calcularNotaGeral(avaliacao.notas);
  const seloY = infoY + 106;
  ctx.fillStyle = "#171412";
  caminhoArredondado(ctx, colunaX, seloY, colunaLargura, 44, 10);
  ctx.fill();
  ctx.fillStyle = "#ffc53d";
  ctx.font = 'bold 17px "Trebuchet MS", Arial, sans-serif';
  ctx.fillText(`NOTA GERAL (MÉDIA)  ${estrelasTexto(notaGeral)}  ${formatarNota(notaGeral)}/5`, colunaX + 14, seloY + 29);

  CRITERIOS_EXPORTADOS.forEach(([chave, rotulo], indice) => {
    const y = seloY + 60 + indice * 42;
    const cor = cores[indice % cores.length];
    desenharEtiqueta(
      ctx,
      rotulo,
      colunaX,
      y - 18,
      cor,
      cor === "#ffc53d" ? "#171412" : "#ffffff"
    );

    ctx.textAlign = "right";
    ctx.fillStyle = "#171412";
    ctx.font = 'bold 17px "Trebuchet MS", Arial, sans-serif';
    ctx.fillText(`${notaSegura(avaliacao.notas[chave])}/5`, colunaX + colunaLargura, y + 3);
    ctx.textAlign = "left";

    ctx.strokeStyle = "#1c9e73";
    ctx.globalAlpha = 0.25;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(colunaX, y + 14);
    ctx.lineTo(colunaX + colunaLargura, y + 14);
    ctx.stroke();
    ctx.globalAlpha = 1;
  });

  desenharEtiqueta(ctx, "RESENHA", margem, resenhaY - 26, "#2454c7");
  ctx.fillStyle = "#171412";
  ctx.font = '16px "Trebuchet MS", Arial, sans-serif';
  linhasResenha.forEach((linha, indice) => {
    ctx.fillText(linha, margem, resenhaY + 20 + indice * 26);
  });

  const rodapeY = altura - 96;
  ctx.save();
  ctx.beginPath();
  caminhoArredondado(ctx, cartaoX, cartaoY, cartaoLargura, cartaoAltura, 20);
  ctx.clip();
  ctx.fillStyle = "#171412";
  ctx.fillRect(cartaoX, rodapeY, cartaoLargura, 64);
  cores.forEach((cor, indice) => {
    ctx.fillStyle = cor;
    ctx.fillRect(cartaoX + (cartaoLargura / 4) * indice, rodapeY, cartaoLargura / 4 + 1, 6);
  });
  ctx.restore();

  ctx.fillStyle = "#fff7e6";
  ctx.font = '13px "Trebuchet MS", Arial, sans-serif';
  ctx.textAlign = "left";
  ctx.fillText("JAC · XIII Mostra Interdisciplinar de Juventude Arte e Ciências", margem, rodapeY + 40);
  ctx.textAlign = "right";
  ctx.fillText(peca.curso || "", largura - margem, rodapeY + 40);
  ctx.textAlign = "left";

  try {
    const link = document.createElement("a");
    link.download = nomeArquivo(avaliacao, peca);
    link.href = canvas.toDataURL("image/png");
    link.click();
    avisar("Imagem da avaliação exportada.");
  } catch {
    avisar("Não foi possível exportar. Abra a página pelo Live Server.", true);
  }
}
