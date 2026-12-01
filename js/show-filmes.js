// Show Beaterista · tema FILMES (7 e 8 de dezembro de 2026, Alice's Rock Pub, Araçatuba/SP).
// Os 6 Pauls de fantasia se revezam POR HORA (hora do aparelho % 6) num aviso do show: popup 1x por hora + botão redondo no Início e na aba Jogos.
// Script comum (sem módulo), igual ao sazonal-boot.js: serve ao app da Bea (index.html), à área dos alunos (aluno.html) e aos testes (module.exports).
// Sai sozinho depois de 8/dez (ATE). Pra desligar antes: ?show=off. Artes: assets/show-filmes/<id>.webp (fundo transparente).
(function (raiz) {
  var ATE = new Date(2026, 11, 9, 0, 0, 0); // 9/dez 00:00 (local): depois do show
  var LOCAL = "Alice's Rock Pub · Av. Mário Covas, 3.975 (ao lado da Oeste Baterias) · Araçatuba/SP";
  var DIAS = [
    { dia: new Date(2026, 11, 7), nome: 'segunda-feira', num: '07', turnos: [['Bateria Kids', '19:30']] },
    { dia: new Date(2026, 11, 8), nome: 'terça-feira', num: '08', turnos: [['Cordas e teclas', '19h às 20h'], ['Adolescentes · jovens · adultos', '20h às 21h30']] },
  ];
  // ordem = hora absoluta % quantidade de Pauls (16 hoje: 6 do 1º conjunto + 10 da arte nova). `fala` é o Paul convidando, no jeito do personagem.
  var PAULS = [
    { id: 'jedi', nome: 'Paul Jedi', fala: 'que a força do ritmo esteja com você! vai ter show de filmes e você tem que estar lá' },
    { id: 'bruxo', nome: 'Paul Bruxo', fala: 'abracadabra! mágica boa: show de filmes dia 7 e 8, a escola toda no palco' },
    { id: 'xerife', nome: 'Paul Xerife', fala: 'tem um amigo em você! chama a família: show Beaterista de filmes tá chegando' },
    { id: 'chapeleiro', nome: 'Paul Chapeleiro', fala: 'é hora do chá… e do show! vem ver a festa maluca de filmes da Beaterista' },
    { id: 'morcego', nome: 'Paul Morcego', fala: 'a noite chama: show Beaterista dia 7 e 8. eu já estou lá, e você?' },
    { id: 'aventureiro', nome: 'Paul Aventureiro', fala: 'a maior aventura da semana: show de filmes da Beaterista. bora chegar cedo!' },
    { id: 'jedi-bateria', nome: 'Paul Jedi na bateria', fala: 'sabres no ar e baquetas no tempo! show Beaterista de filmes, dia 7 e 8' },
    { id: 'diretor-amp', nome: 'Paul Diretor', fala: 'silêncio no set… e som no amplificador! o show de filmes vem aí' },
    { id: 'bruxo-teclado', nome: 'Paul Bruxo no teclado', fala: 'cada tecla é um feitiço! vem ver a mágica do show de filmes' },
    { id: 'diretor-cadeira', nome: 'Paul Diretor de cinema', fala: 'luz, câmera, música! reservei a melhor poltrona pra você no show' },
    { id: 'xerife-violao', nome: 'Paul Xerife no violão', fala: 'hoje o violão canta e o xerife convida: show Beaterista de filmes, dia 7 e 8' },
    { id: 'astro-rock', nome: 'Paul Astro do rock', fala: 'tapete vermelho e guitarra no talo (de leve, tá?): vem pro show de filmes' },
    { id: 'chapeleiro-baixo', nome: 'Paul Chapeleiro no baixo', fala: 'o baixo marca o tempo do chá! vem pra festa maluca de filmes' },
    { id: 'baterista-cinema', nome: 'Paul Baterista de cinema', fala: 'a trilha sonora do show tem bateria! dia 7 e 8, não perde' },
    { id: 'morcego-guitarra', nome: 'Paul Morcego na guitarra', fala: 'a noite pede guitarra: show Beaterista dia 7 e 8. te espero lá!' },
    { id: 'cinefilo-teclado', nome: 'Paul Cinéfilo', fala: 'óculos 3D no rosto e teclado nas mãos: vem viver o show de filmes' },
  ];
  /** Qual Paul fala numa data: um por hora, em roda (contando as horas desde 1970 no relógio do aparelho, pra a roda não reiniciar à meia-noite). */
  function paulDe(d) { return PAULS[Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 3600000) % PAULS.length]; }
  /** Ainda vale mostrar? (até o fim do dia 8/dez) */
  function ativo(d) { return d.getTime() < ATE.getTime(); }
  function meiaNoite(d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
  /** Quanto falta pro 1º dia do show, em palavras curtas. */
  function faltam(d) {
    var n = Math.round((DIAS[0].dia.getTime() - meiaNoite(d).getTime()) / 86400000);
    if (n > 1) return 'faltam ' + n + ' dias';
    if (n === 1) return 'é amanhã!';
    if (n === 0) return 'é hoje!';
    return n === -1 ? 'rola hoje também!' : 'últimas horas!';
  }
  /** Chave da hora (o popup abre de novo a cada hora, quando o Paul muda). */
  function chaveHora(d) { return d.getFullYear() * 1000000 + (d.getMonth() + 1) * 10000 + d.getDate() * 100 + d.getHours(); }
  var api = { PAULS: PAULS, DIAS: DIAS, LOCAL: LOCAL, ATE: ATE, paulDe: paulDe, ativo: ativo, faltam: faltam, chaveHora: chaveHora };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (!raiz || !raiz.document) return;
  raiz.BtShowFilmes = api;

  var doc = raiz.document, KEY = 'bt-show-filmes-visto', KEY_DIA = 'bt-show-filmes-dia', KEY_PRONTO = 'bt-show-filmes-pronto', URL_CONVITE = 'https://jogos.beaterista.com.br/ingresso/';
  function hojeStr() { var d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function el(tag, cls, txt) { var e = doc.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function ls(f) { try { return f(raiz.localStorage); } catch (e) { return null; } }
  var q = /[?&]show=(\w+)/.exec(raiz.location.search || ''); if (q && q[1] === 'off') return;
  if (!ativo(new Date())) return;
  var rota = /^#?\/?(inicio|jogos|home)?\/?$/; // só nas telas de entrada (nunca por cima de jogo ou instrumento)
  var botao = null, aberto = null;

  function fechar() {
    if (!aberto) return;
    ls(function (s) { s.setItem(KEY, String(chaveHora(new Date()))); });
    aberto.remove(); aberto = null; atualizaBotao();
  }
  function abrir() {
    if (aberto) return;
    var d = new Date(), p = paulDe(d);
    var fundo = el('div', 'sf-fundo'); fundo.setAttribute('role', 'dialog'); fundo.setAttribute('aria-modal', 'true'); fundo.setAttribute('aria-label', 'Show Beaterista, tema filmes');
    var card = el('div', 'sf-card');
    var x = el('button', 'sf-x', '✕'); x.type = 'button'; x.setAttribute('aria-label', 'fechar'); x.onclick = fechar;
    var img = el('img', 'sf-paul'); img.src = 'assets/show-filmes/' + p.id + '.webp'; img.alt = p.nome; img.width = 220; img.height = 240;
    var fala = el('p', 'sf-fala'); fala.append(el('small', '', p.nome + ' diz:'), el('b', '', p.fala));
    var tit = el('h2', 'sf-tit'); var ing = el('img', 'sf-ingresso'); ing.src = 'assets/show-filmes/ingresso.webp'; ing.alt = 'Show Beaterista, tema: filmes'; ing.width = 300; ing.height = 149; tit.append(ing);
    var cont = el('p', 'sf-faltam', '🎬 ' + faltam(d));
    var dias = el('div', 'sf-dias');
    DIAS.forEach(function (dd) {
      var c = el('div', 'sf-dia'); c.append(el('small', '', dd.nome), el('b', '', dd.num + ' de dezembro'));
      dd.turnos.forEach(function (t) { var l = el('p', 'sf-turno'); l.append(el('span', '', t[0]), el('i', '', t[1])); c.append(l); });
      dias.append(c);
    });
    var lanc = el('p', 'sf-lanc', '★ lançamento oficial do Beaterista Play');
    var loc = el('p', 'sf-loc', '📍 ' + LOCAL);
    // o aluno escolhe e o app respeita: "já anotei" = não abre mais hoje · "tô preparado" = não abre mais sozinho · "compartilhar" = manda o convite (e não abre mais hoje)
    var acoes = el('div', 'sf-acoes');
    var anotei = el('button', 'sf-op', 'já anotei'); anotei.type = 'button'; anotei.append(el('small', '', 'não ver novamente hoje'));
    anotei.onclick = function () { ls(function (st) { st.setItem(KEY_DIA, hojeStr()); }); fechar(); };
    var pronto = el('button', 'sf-op', 'tô preparado'); pronto.type = 'button'; pronto.append(el('small', '', 'não ver mais'));
    pronto.onclick = function () { ls(function (st) { st.setItem(KEY_PRONTO, '1'); }); fechar(); };
    var comp = el('button', 'sf-ok', 'compartilhar'); comp.type = 'button';
    comp.onclick = function () {
      ls(function (st) { st.setItem(KEY_DIA, hojeStr()); });
      var txt = 'Eu já garanti meu ingresso do Show Beaterista 2026! Garanta o seu também:';
      if (raiz.navigator && raiz.navigator.share) { raiz.navigator.share({ title: 'Show Beaterista 2026', text: txt, url: URL_CONVITE }).catch(function () {}); fechar(); return; }
      if (raiz.navigator && raiz.navigator.clipboard) raiz.navigator.clipboard.writeText(txt + '\n' + URL_CONVITE).then(function () { comp.textContent = 'link copiado!'; raiz.setTimeout(fechar, 1400); }, function () { raiz.open(URL_CONVITE, '_blank', 'noopener'); fechar(); });
      else { raiz.open(URL_CONVITE, '_blank', 'noopener'); fechar(); }
    };
    acoes.append(anotei, pronto, comp);
    card.append(x, img, fala, tit, cont, dias, lanc, loc, acoes); fundo.append(card);
    fundo.addEventListener('click', function (e) { if (e.target === fundo) fechar(); });
    doc.body.append(fundo); aberto = fundo; atualizaBotao(); comp.focus({ preventScroll: true });
  }
  function atualizaBotao() {
    var d = new Date(), p = paulDe(d), vis = rota.test(raiz.location.hash || '') && !aberto && ativo(d) && temPasse(); // sem passe: sem botão do show por cima da entrada
    if (!vis) { if (botao) botao.hidden = true; return; }
    if (!botao) {
      botao = el('button', 'sf-bt'); botao.type = 'button'; botao.onclick = abrir;
      botao.append(el('img'), el('span', '', 'show 7 e 8/dez'));
      doc.body.append(botao);
    }
    var im = botao.firstChild; if (im.getAttribute('data-id') !== p.id) { im.src = 'assets/show-filmes/' + p.id + '.webp'; im.alt = ''; im.setAttribute('data-id', p.id); }
    botao.setAttribute('aria-label', 'Show Beaterista de filmes: ' + p.nome + ' convida'); botao.hidden = false;
  }
  raiz.addEventListener('hashchange', atualizaBotao);
  raiz.setInterval(function () { if (!ativo(new Date())) { fechar(); if (botao) botao.remove(); botao = null; return; } atualizaBotao(); }, 60000); // troca o Paul na virada da hora
  // Pedido da Bea (dez/2026): o aviso GRANDE do show só abre sozinho pra quem já tem o passe. Quem não tem vai direto pro Paul falando (entrada) / Início, sem popup por cima.
  var passe = null; // null = ainda não sei · true/false = o app avisou (evento 'aluno-acesso')
  function temPasse() { if (passe !== null) return passe; return !!ls(function (s) { return s.getItem('beaterista-aluno-codigo'); }); }
  doc.addEventListener('aluno-acesso', function (e) { passe = !!(e && e.detail); atualizaBotao(); });
  function inicia() {
    atualizaBotao();
    var visto = ls(function (s) { return s.getItem(KEY); });
    var calado = ls(function (s) { return s.getItem(KEY_PRONTO) === '1' || s.getItem(KEY_DIA) === hojeStr(); });   // escolha do aluno: respeitada
    if (!calado && String(chaveHora(new Date())) !== visto) raiz.setTimeout(function () { if (!temPasse()) return; if (!aberto && rota.test(raiz.location.hash || '')) abrir(); else if (!aberto) atualizaBotao(); }, 1500);
  }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', inicia); else inicia();
})(typeof window !== 'undefined' ? window : null);
