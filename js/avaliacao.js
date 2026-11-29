// Orquestrador da página de avaliação.
// dados.js, utilitarios.js e os módulos em js/avaliacao/ são carregados antes em avaliacao.html.
const idPeca = Number(obterParametro("peca"));
const peca = pecas.find(p => p.id === idPeca);

const detalhe = document.getElementById("detalhe");

garantirAvaliacaoUnica();
mostrarPeca(peca, detalhe, document.getElementById("formulario-avaliacao"));
iniciarFormulario(peca, idPeca);
