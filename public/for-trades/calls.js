/* Telefone (#phone): tres ligacoes de exemplo. O relogio e o audio; sem som, um relogio proprio faz a cena correr muda.
   Navegador so deixa tocar som depois de um toque na pagina: quem ja tocou em algo ouve ao chegar, os outros veem a cena
   muda com o botao "Hear the call". Os tempos (T) saem do mesmo script que monta os mp3: falas em segundos, onda 10x/s. */
(function () {
  const d = document;
  const sec = d.querySelector('.fone');
  const palco = d.getElementById('fone-palco');
  if (!sec || !palco) return;
  const T = {
    booking: { fim: 37.79, total: 39.69, falas: [[3.55, 7.18], [7.48, 12.99], [13.21, 21.1], [21.4, 23.79], [24.01, 26.14], [26.44, 29.04], [29.26, 35.13], [35.43, 37.47]], onda: '000000000000000000000023330023330000795613597652557620000619853018577720000699850004875006376795585996000004155375456153930806748400289975200532873100000535834771554203995574484200000378529737519874007378761472100069872086385585301662541000389300000681787645730000581037825763037447637657621007957455210095975818520005397342974200000185985374705506752000377277746455453452375000000000000000000000' },
    quote: { fim: 29.92, total: 31.82, falas: [[1.65, 4.11], [4.41, 7.44], [7.66, 12.2], [12.5, 17.04], [17.26, 19.19], [19.49, 20.34], [20.56, 26.09], [26.39, 29.6]], onda: '000222200222200019363776221774400017666610006974665300000004761444651641442029706618400793526100576857611763100096265349310007636651000000556366664620000006676475456214522017733453100000647988000337553111019955465000037997415176300000645276495044385500684605742000251516100004974543271000067456420000000000000000000000' },
    late: { fim: 25.53, total: 27.43, falas: [[0.4, 4.06], [7.6, 9.98], [10.2, 18.46], [18.76, 21.77], [21.99, 25.13]], onda: '0000695500066864755623721000065737554453000000000000000000000033330033330000178758764464784200000000006994652169635781519821000000199598771666723950000998867787465352085200000068029838700037867878645763100004636548876400564981820005981986752000049588700000000000000000000000' },
  };
  const ORDEM = Object.keys(T);
  const NOME = { booking: 'New booking', quote: 'Quote', late: 'Running late' };
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const abas = [...sec.querySelectorAll('[role="tab"]')];
  const botao = sec.querySelector('.ouvir');
  const rotulo = botao.querySelector('span');
  const relogio = sec.querySelector('.call-top time');
  const rosto = sec.querySelector('.call-face');
  const onda = sec.querySelector('.call-wave');
  const barras = [...onda.children];
  const som = new Audio();
  som.preload = 'none';

  /* "f2@.6+1" -> segundos na ligacao c */
  const quando = (c, s) => {
    if (s === undefined) return Infinity;
    if (s === 'fim') return T[c].fim;
    const m = /^f(\d)(?:@([\d.]+))?([+-][\d.]+)?$/.exec(s);
    if (!m) return +s;
    const [a, b] = T[c].falas[m[1]];
    return a + (b - a) * (+m[2] || 0) + (+m[3] || 0);
  };
  /* cada palavra acende na hora em que e dita (pelo tamanho do texto ate ali) */
  const palavras = (p, a, b) => {
    const no = p.lastChild, txt = no.textContent, frag = d.createDocumentFragment();
    let n = 0;
    txt.split(/(\s+)/).forEach((w) => {
      if (w.trim()) { const s = d.createElement('span'); s.textContent = w; s.t = a + (b - a) * 0.96 * (n / txt.length); frag.append(s); } else frag.append(w);
      n += w.length;
    });
    no.replaceWith(frag);
    return [...p.querySelectorAll('span')];
  };
  const cenas = {};
  ORDEM.forEach((c) => {
    const nos = [...sec.querySelectorAll(`[data-cena="${c}"]`)];
    const dentro = (q) => nos.flatMap((n) => [...(n.matches(q) ? [n] : []), ...n.querySelectorAll(q)]);
    cenas[c] = {
      nos,
      pecas: dentro('[data-on]').map((el) => ({ el, a: quando(c, el.dataset.on), z: quando(c, el.dataset.off) })),
      falas: dentro('[data-f]').map((el) => { const [a, b] = T[c].falas[el.dataset.f]; return { el, a, b, hv: el.classList.contains('say-hv'), ps: palavras(el, a, b) }; }),
      digita: dentro('[data-digita]').map((el) => ({ el, txt: el.dataset.digita })),
    };
  });

  let cena = 'booking', t = 0, rodando = false, comSom = false, parado = false, visivel = false, vez = 0, base = 0, quadro = 0, espera = 0;

  const desenha = () => {
    const c = cenas[cena], x = T[cena];
    c.pecas.forEach((p) => p.el.classList.toggle('on', t >= p.a && t < p.z));
    c.digita.forEach((g) => { const s = g.txt.slice(0, Math.max(0, Math.round((t - 0.1) / 1.0 * g.txt.length))); if (g.el.textContent !== s) g.el.textContent = s; });
    let fala = null;
    c.falas.forEach((f) => {
      f.el.classList.toggle('on', t >= f.a - 0.12);
      if (t >= f.a && t < f.b) fala = f;
      f.ps.forEach((s) => s.classList.toggle('dita', t >= s.t));
    });
    rosto.classList.toggle('fala', !!fala && fala.hv);
    onda.classList.toggle('cliente', !!fala && !fala.hv);
    const nivel = (s) => +(x.onda[Math.floor(s * 10)] || 0) / 9;
    const meio = (barras.length - 1) / 2;
    if (!calmo) barras.forEach((b, i) => {
      const longe = Math.abs(i - meio) / meio;
      b.style.transform = `scaleY(${Math.min(1, 0.09 + nivel(t - longe * 0.35) * (1 - longe * 0.55) * (0.55 + 0.45 * Math.abs(Math.sin(i * 2.4 + t * 9))) * 1.15).toFixed(3)})`;
    });
    const atendeu = cena === 'late' ? x.falas[1][0] : x.falas[0][0];
    const seg = Math.max(0, Math.floor(Math.min(t, x.fim) - atendeu));
    relogio.textContent = `0:${String(seg).padStart(2, '0')}`;
    abas.forEach((a) => a.style.setProperty('--p', a.dataset.call === cena ? Math.min(1, t / x.total).toFixed(3) : 0));
  };

  const pinta = () => {
    const acabou = t >= T[cena].fim; /* a conversa acabou; falta so o sininho */
    const prox = ORDEM[(ORDEM.indexOf(cena) + 1) % ORDEM.length];
    const tocando = rodando && comSom && !acabou;
    botao.classList.toggle('tocando', tocando);
    botao.classList.toggle('convida', !tocando);
    botao.dataset.faz = tocando ? 'pausa' : comSom && acabou ? 'prox' : comSom && t > 0 ? 'segue' : 'ouve';
    rotulo.textContent = { pausa: 'Pause', prox: `Next: ${NOME[prox]}`, segue: 'Carry on', ouve: 'Hear the call' }[botao.dataset.faz];
  };

  const passo = () => {
    if (!rodando) return;
    t = comSom ? som.currentTime : (performance.now() - base) / 1000;
    desenha();
    if (t >= T[cena].fim && botao.dataset.faz === 'pausa') pinta();
    if (t >= T[cena].total - 0.05 || (comSom && som.ended)) return fim();
    quadro = requestAnimationFrame(passo);
  };
  const para = () => { rodando = false; cancelAnimationFrame(quadro); clearTimeout(espera); som.pause(); };
  const troca = (c) => {
    cena = c; t = 0;
    ORDEM.forEach((k) => cenas[k].nos.forEach((n) => { n.hidden = k !== c; }));
    abas.forEach((a) => { const on = a.dataset.call === c; a.setAttribute('aria-selected', on ? 'true' : 'false'); a.tabIndex = on ? 0 : -1; if (on) palco.setAttribute('aria-labelledby', a.id); });
  };
  const anda = () => { rodando = true; pinta(); cancelAnimationFrame(quadro); quadro = requestAnimationFrame(passo); };

  /* toca a partir de "de" com som; se o navegador barrar, segue mudo */
  const toca = async (de) => {
    para();
    const minha = ++vez;
    const url = `/for-trades/calls/${cena}.mp3?v=2`;
    if (!som.src.endsWith(url)) som.src = url;
    if (Math.abs(som.currentTime - de) > 0.3) som.currentTime = de;
    t = de; comSom = true; desenha(); pinta();
    try { await som.play(); } catch { if (minha === vez) mudo(de); return; }
    if (minha !== vez) return;
    anda();
  };
  const mudo = (de) => { para(); vez++; comSom = false; t = de; base = performance.now() - de * 1000; anda(); };
  const fim = () => {
    t = T[cena].total; desenha(); rodando = false; pinta();
    if (comSom) return;
    espera = setTimeout(() => { if (!visivel || rodando) return; troca(ORDEM[(ORDEM.indexOf(cena) + 1) % ORDEM.length]); mudo(0); }, 1600);
  };

  abas.forEach((a) => a.addEventListener('click', () => { parado = false; troca(a.dataset.call); toca(0); }));
  sec.querySelector('[role="tablist"]').addEventListener('keydown', (e) => {
    const i = abas.indexOf(d.activeElement);
    const n = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: abas.length - 1 }[e.key];
    if (i < 0 || n === undefined) return;
    e.preventDefault();
    abas[(n + abas.length) % abas.length].focus();
  });
  botao.addEventListener('click', () => {
    const faz = botao.dataset.faz;
    parado = faz === 'pausa';
    if (parado) { para(); vez++; pinta(); return; }
    if (faz === 'prox') troca(ORDEM[(ORDEM.indexOf(cena) + 1) % ORDEM.length]);
    toca(faz === 'segue' ? t : 0);
  });

  /* chegou na secao: a ligacao comeca. Saiu (ou trocou de aba do navegador): pausa onde estava */
  const chega = () => {
    if (!visivel || rodando || parado || d.hidden) return;
    if (comSom) { if (t < T[cena].fim) toca(t); return; }
    if (t >= T[cena].total) { troca(ORDEM[(ORDEM.indexOf(cena) + 1) % ORDEM.length]); }
    if (t === 0 && navigator.userActivation && navigator.userActivation.hasBeenActive) toca(0); else mudo(t);
  };
  const some = () => { if (rodando) vez++; para(); pinta(); };
  sec.classList.add('viva');
  troca('booking');
  if (calmo) { t = T[cena].total; desenha(); t = 0; pinta(); return; }
  desenha(); pinta();
  new IntersectionObserver(([e]) => { visivel = e.isIntersecting; if (visivel) chega(); else some(); }, { threshold: 0.45 }).observe(palco);
  d.addEventListener('visibilitychange', () => { if (d.hidden) some(); else chega(); });
})();
