function mostrarPeca(peca, detalhe, formulario) {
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
