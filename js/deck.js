/* TourES · Selo — motor da apresentação.
   → avança: mostra o próximo passo do slide; sem passos, vai ao próximo slide.
   ← volta: desfaz o último passo; sem passos, volta ao slide anterior, já completo.
   (Page Down / Page Up fazem o mesmo, porque é o que os passadores de slide enviam. F abre a tela cheia.
   No celular: deslizar, ou tocar à direita para avançar e à esquerda para voltar.)

   No HTML:
   <section class="slide" data-tema="creme|nevoa|branco|foto|turquesa" data-transicao="passagem|janela|esmaecer|rotas|video">
   data-video="images/x.mp4"                                           com data-transicao="video": roda inteiro antes do slide; → espera, ← cancela
   data-anima="linhas|subir|surgir|contar|tracar|enquadrar|mergulho|amanhecer|nascer|digitar|rolar|trilhar|recolher|revelar"   como o elemento entra
   data-passo="1"                                                      espera a 1ª seta para entrar
   data-escala="1.04"                                                  até onde "mergulho" e "amanhecer" aproximam (padrão 1.1)
   data-atraso="700"                                                   espera, em ms, dentro do próprio passo
   data-acende                                                         o destaque passa de grafite a coral
   data-ritmo="45" data-pausa="600"                                    em cada .linha de "digitar": ms por letra e espera antes da linha
   data-respiro="700"                                                  em um trecho: espera depois dele
   data-marca="logo-principal"                                         insere um vetor de js/marca.js        */
(() => {
  const css = getComputedStyle(document.documentElement);
  const ms = n => { const v = css.getPropertyValue(n).trim(); return parseFloat(v) * (v.endsWith('ms') ? 1 : 1000); };
  const ev = n => css.getPropertyValue(n).trim();
  const T = { curto: ms('--t-curto'), medio: ms('--t-medio'), longo: ms('--t-longo'), rota: ms('--t-rota'), cascata: ms('--cascata') };
  const E = { chegar: ev('--chegar'), partir: ev('--partir'), viajar: ev('--viajar') };
  // Efeitos sempre ligados (o Windows sem animações pedia modo reduzido). Para o modo calmo, abra com ?calmo no endereço.
  const calmo = { matches: new URLSearchParams(location.search).has('calmo') };
  if (calmo.matches) document.documentElement.classList.add('calmo');
  const vivas = new Set();

  function mover(el, quadros, op) {
    const a = el.animate(quadros, { fill: 'backwards', easing: E.chegar, ...op });
    vivas.add(a);
    const fim = a.finished.catch(() => {}).then(() => vivas.delete(a));
    return { a, fim };
  }

  /* ---------- Preparo ---------- */
  function preparar(raiz) {
    raiz.querySelectorAll('[data-marca]').forEach(el => {
      const svg = (window.MARCA || {})[el.dataset.marca];
      if (svg && !el.firstElementChild) { el.innerHTML = svg; el.classList.add('vetor'); }
    });
    raiz.querySelectorAll('[data-anima=linhas]').forEach(el => {
      if (el.querySelector('.mascara')) return;
      const linhas = el.querySelectorAll('.linha');
      (linhas.length ? [...linhas] : [el]).forEach(l => {
        const d = document.createElement('span'); d.append(...l.childNodes);
        const m = document.createElement('span'); m.className = 'mascara'; m.append(d); l.append(m);
      });
    });
  }

  /* ---------- Efeitos de elemento ---------- */
  const efeitos = {
    linhas(el, at) {
      return [...el.querySelectorAll('.mascara>span')].map((s, i) =>
        mover(s, [{ transform: 'translateY(125%)' }, { transform: 'none' }], { duration: T.longo, delay: at + i * T.cascata }).fim);
    },
    subir: (el, at) => [mover(el, [{ opacity: 0, transform: 'translateY(40px)' }, { opacity: 1, transform: 'none' }], { duration: T.longo, delay: at }).fim],
    surgir: (el, at) => [mover(el, [{ opacity: 0 }, { opacity: 1 }], { duration: T.longo, delay: at, easing: 'ease' }).fim],
    contar(el, at) {
      const fim = +(el.dataset.valor ||= el.textContent.trim());
      el.style.minWidth = el.offsetWidth + 'px'; el.style.display = 'inline-block';
      const no = { progresso: 0 };
      const r = mover(el, [{ opacity: 0, transform: 'translateY(40px)' }, { opacity: 1, transform: 'none' }], { duration: T.rota, delay: at });
      const passo = () => {
        const t = r.a.currentTime, p = r.a.playState === 'running' ? Math.max(0, Math.min(1, (t - at) / T.rota)) : 1;
        el.textContent = Math.round(fim * (1 - Math.pow(1 - p, 4)));
        if (p < 1) requestAnimationFrame(passo);
      };
      passo();
      return [r.fim.then(() => { el.textContent = fim; })];
    },
    tracar(el, at) {
      const ps = [...el.querySelectorAll('path')], gap = Math.min(60, 900 / ps.length);
      return ps.map((p, i) => {
        if (p.classList.contains('cheio')) return mover(p, [{ opacity: 0 }, { opacity: 1 }], { duration: T.medio, delay: at + i * gap }).fim;
        p.style.strokeDasharray = '1 2';
        return mover(p, [{ strokeDashoffset: 1.02, opacity: 0 }, { opacity: 1, offset: .02 }, { strokeDashoffset: 0, opacity: 1 }], { duration: T.rota * 1.4, delay: at + i * gap, easing: E.viajar })
          .fim.then(() => { p.style.strokeDasharray = ''; });
      });
    },
    enquadrar(el, at) {
      const r = getComputedStyle(el).borderRadius || '0px', dentro = el.querySelector('img,video');
      const l = [mover(el, [{ clipPath: `inset(100% 0 0 0 round ${r})` }, { clipPath: `inset(0 0 0 0 round ${r})` }], { duration: T.rota, delay: at, easing: E.viajar }).fim];
      if (dentro) l.push(mover(dentro, [{ transform: 'scale(1.2)' }, { transform: 'none' }], { duration: T.rota * 1.3, delay: at }).fim);
      return l;
    },
    revelar: (el, at) => [mover(el, [{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: T.rota * 1.3, delay: at, easing: E.viajar }).fim],
    mergulho(el) { // aproximação contínua; não bloqueia as setas
      el.getAnimations().forEach(a => a.cancel());
      el.animate([{ transform: 'scale(1)' }, { transform: `scale(${el.dataset.escala || 1.1})` }], { duration: 18000, easing: 'ease-out', fill: 'forwards' });
      return [];
    },
    rolar(el, at) { // cada algarismo roda como em um contador até parar no valor; no fim volta a ser texto comum
      const valor = el.dataset.valor ||= el.textContent.trim();
      el.textContent = valor; el.setAttribute('aria-label', valor);
      const k = el.getBoundingClientRect().width / el.offsetWidth, r = document.createRange(), no = el.firstChild;
      const larg = [...valor].map((_, i) => { r.setStart(no, i); r.setEnd(no, i + 1); return r.getBoundingClientRect().width / k; });
      el.textContent = '';
      const fins = [...valor].map((d, i) => {
        const voltas = +valor.slice(0, i + 1), seq = ['', ...Array.from({ length: Math.min(voltas, 12) + 1 }, (_, j) => (voltas - Math.min(voltas, 12) + j) % 10)];
        if (i < valor.length - 1) seq.splice(1, 1);      // dezena não passa pelo zero
        const col = document.createElement('span'), fita = document.createElement('span');
        col.className = 'rolo'; col.ariaHidden = 'true'; col.style.width = larg[i] + 'px';
        seq.forEach(n => { const b = document.createElement('b'); b.textContent = n; fita.append(b); });
        col.append(fita); el.append(col);
        const fim = `translateY(${-(seq.length - 1) * 100 / seq.length}%)`;
        fita.style.transform = fim;
        return mover(fita, [{ transform: 'none' }, { transform: fim }], { duration: T.rota * 1.2 + i * 250, delay: at, easing: 'cubic-bezier(.2,.75,.15,1)' }).fim;
      });
      return [Promise.all(fins).then(() => { el.textContent = valor; })];
    },
    digitar(el, at) { // escreve as .linha em sequência; as palavras já nascem na posição final
      const base = el.getBoundingClientRect(), k = base.width / el.offsetWidth, r = document.createRange();
      const linhas = [...el.querySelectorAll('.linha')], cursor = el.querySelector('.cursor') || el.appendChild(document.createElement('i'));
      cursor.className = 'cursor';
      const pos = []; let t = 500, n = 0;            // o cursor pisca por meio segundo antes da primeira letra
      const marcar = (ms, x, l, o = 1) => pos.push({ ms, x, l, o });
      const quadros = linhas.map((linha, i) => {
        const L = linha.getBoundingClientRect(), corpo = parseFloat(getComputedStyle(linha).fontSize), ritmo = +(linha.dataset.ritmo || 45);
        const l = { y: (L.top - base.top) / k + (L.height / k - corpo) / 2, h: corpo }, q = [];
        t += +(linha.dataset.pausa || 0);
        const nos = document.createTreeWalker(linha, NodeFilter.SHOW_TEXT);
        for (let no; (no = nos.nextNode());) {
          [...no.data].forEach((c, j) => {
            r.setStart(no, j); r.setEnd(no, j + 1);
            const b = r.getBoundingClientRect();
            if (!i && !n) marcar(0, (b.left - base.left) / k, l);
            t += ritmo * (.75 + .5 * ((n++ * 7) % 5) / 4);   // leve irregularidade, como uma mão escrevendo
            const folga = /\S/.test(no.data[j + 1] || ' ') ? 0 : corpo * k * .12;   // fim de palavra: o desenho da letra passa da sua caixa
            q.push({ ms: t, dir: (L.right - b.right - folga) / L.width * 100 });
            marcar(t, (b.right - base.left) / k, l);
            if (c === ',') t += ritmo * 4;
          });
          const pausa = +(no.parentNode.dataset.respiro || 0);
          if (pausa) { const u = pos[pos.length - 1]; marcar(t + pausa * .4, u.x, l, 0); marcar(t + pausa * .75, u.x, l); t += pausa; }
        }
        return q;
      });
      const u = pos[pos.length - 1], escrito = t;
      [0, 1, 0, 1, 0].forEach((o, i) => marcar(escrito + 350 * (i + 1), u.x, u.l, o));   // pisca e some
      const total = escrito + 1750, passo = { easing: 'steps(1,end)' }, op = { duration: total, delay: at, easing: 'linear' };
      const corte = d => `inset(-.3em ${d}% -.3em -.2em)`;
      const fins = linhas.map((linha, i) => mover(linha, [
        { clipPath: corte(120), offset: 0, ...passo },
        ...quadros[i].map(q => ({ clipPath: corte(q.dir), offset: q.ms / total, ...passo })),
        { clipPath: corte(-20), offset: 1 }], op).fim);
      mover(cursor, [...pos.map(p => ({ transform: `translate(${p.x}px,${p.l.y}px)`, height: p.l.h + 'px', width: Math.max(2, p.l.h * .05) + 'px', opacity: p.o, offset: p.ms / total, ...passo }))], op);
      return fins;
    },
    amanhecer(el, at) { // abertura: a foto clareia do preto enquanto se aproxima
      mover(el, [{ opacity: 0 }, { opacity: 1 }], { duration: 2600, delay: at, easing: 'ease-in-out' });
      return efeitos.mergulho(el);
    },
    recolher(el, at) { // a foto de tela cheia que está por baixo (.sangrada) encolhe até a moldura, sem salto
      const m = el.querySelector('.moldura'), img = m.querySelector('img'), cheia = el.parentNode.querySelector('.sangrada>img');
      const s = cheia ? new DOMMatrix(getComputedStyle(cheia).transform).a : 1, op = { duration: T.rota, delay: at, easing: E.viajar };
      const x = 960 - 960 * s - img.offsetLeft, y = 540 - 540 * s - img.offsetTop;
      return [
        mover(m, [{ clipPath: 'inset(0px 0px 0px 0px round 0px)' }, { clipPath: getComputedStyle(m).clipPath }], op).fim,
        mover(img, [{ transform: `translate(${x}px,${y}px) scale(${1920 * s / img.offsetWidth},${1080 * s / img.offsetHeight})` }, { transform: 'translate(0px,0px) scale(1,1)' }], op).fim];
    },
    trilhar(el, at) { // a linha percorre a trilha; cada passo acende quando ela chega; os prazos pulsam no fim
      const D = 2100, itens = [...el.children], n = itens.length - 1, l = [];
      l.push(mover(el, [{ transform: 'scaleX(0)' }, { transform: 'none' }], { duration: D, delay: at, easing: 'linear', pseudoElement: '::before' }).fim);
      itens.forEach((li, i) => {
        const t = at + D * i / n;
        l.push(mover(li, [{ transform: 'scale(0)' }, { transform: 'scale(1.35)', offset: .45 }, { transform: 'none' }], { duration: T.medio, delay: t, easing: 'ease-out', pseudoElement: '::before' }).fim);
        [...li.children].filter(x => !x.matches('em')).forEach((x, k) => l.push(efeitos.subir(x, t + 60 + k * T.cascata)[0]));
      });
      el.querySelectorAll('.prazo').forEach((li, i) => {
        const t = at + D + 500 + i * 250;
        l.push(mover(li, [{ transform: 'none' }, { transform: 'scale(1.6)', offset: .35 }, { transform: 'none' }], { fill: 'none', duration: T.longo, delay: t, easing: 'ease-in-out', pseudoElement: '::before' }).fim);
        l.push(...efeitos.subir(li.querySelector('em'), t));
      });
      return l;
    },
    nascer(el, at) { // letra por letra, por trás da linha de base
      separarLetras(el);
      return [...el.querySelectorAll('.letra')].map((l, i) =>
        mover(l, [{ transform: 'translateY(105%)' }, { transform: 'none' }], { duration: T.rota * 1.25, delay: at + i * 55 }).fim);
    }
  };
  /* Divide o texto em letras sem perder os ajustes entre pares (o "To" de TourES, por exemplo). */
  function separarLetras(el) {
    if (el.querySelector('.letra')) return;
    const no = el.firstChild, txt = no.data, corpo = parseFloat(getComputedStyle(el).fontSize);
    const k = el.getBoundingClientRect().width / el.offsetWidth, r = document.createRange();
    const ini = [...txt].map((_, i) => { r.setStart(no, i); r.setEnd(no, i + 1); return r.getBoundingClientRect().left; });
    el.setAttribute('aria-label', txt); el.textContent = '';
    const ls = [...txt].map(c => { const s = document.createElement('span'); s.className = 'letra'; s.ariaHidden = 'true'; s.textContent = c; el.append(s); return s; });
    ls.forEach((s, i) => { if (!i) return;
      const quer = ini[i] - ini[i - 1], tem = s.getBoundingClientRect().left - ls[i - 1].getBoundingClientRect().left;
      s.style.marginLeft = (quer - tem) / k / corpo + 'em'; });
  }
  const continuos = ['mergulho', 'amanhecer'];
  function acender(el, at) {
    const alvos = el.matches('[data-acende]') ? [el] : [...el.querySelectorAll('[data-acende]')];
    return alvos.map(a => mover(a, [{ color: css.getPropertyValue('--grafite') }, { color: css.getPropertyValue('--coral') }], { duration: T.longo, delay: at + T.longo * .7, easing: 'ease' }).fim);
  }
  function entrar(el, at = 0) {
    el.classList.remove('oculto');
    tocar(el);
    if (calmo.matches) return [mover(el, [{ opacity: 0 }, { opacity: 1 }], { duration: T.curto, delay: 0, easing: 'ease' }).fim];
    return [...(efeitos[el.dataset.anima] || efeitos.subir)(el, at), ...acender(el, at)];
  }
  const videos = el => el.matches('video') ? [el] : [...el.querySelectorAll('video')];
  const tocar = el => videos(el).forEach(v => { v.currentTime = 0; v.play().catch(() => {}); });
  const parar = el => videos(el).forEach(v => v.pause());

  /* ---------- Transições de tela ---------- */
  let filme = null;   // vídeo de passagem em cartaz
  const transicoes = {
    async passagem(sai, entra, dir, trocar) {
      await mover(sai, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translateX(${-64 * dir}px)` }], { duration: T.curto, easing: E.partir, fill: 'both' }).fim;
      trocar();
      mover(entra, [{ opacity: 0 }, { opacity: 1 }], { duration: T.medio, easing: 'ease' });
    },
    async janela(sai, entra, dir, trocar) {
      const aberta = 'inset(0% 0% 0% 0% round 0px)', fechada = 'inset(22% 27% 22% 27% round 32px)';
      if (dir > 0) {
        entra.style.zIndex = 2; entra.classList.add('ativo');
        mover(entra, [{ opacity: 0 }, { opacity: 1 }], { duration: T.curto, easing: 'ease' });
        trocar(true);
        await mover(entra, [{ clipPath: fechada }, { clipPath: aberta }], { duration: T.longo, easing: E.viajar }).fim;
      } else {
        sai.style.zIndex = 2; trocar(true);
        mover(sai, [{ opacity: 1, offset: .75 }, { opacity: 0 }], { duration: T.longo, easing: 'linear', fill: 'both' });
        await mover(sai, [{ clipPath: aberta }, { clipPath: fechada }], { duration: T.longo, easing: E.viajar, fill: 'both' }).fim;
      }
    },
    async esmaecer(sai, entra, dir, trocar) { // fusão: um slide se dissolve no outro
      const cima = dir > 0 ? entra : sai, q = [{ opacity: 0 }, { opacity: 1 }];
      cima.style.zIndex = 2;
      const f = mover(cima, dir > 0 ? q : q.reverse(), { duration: T.rota, easing: 'ease-in-out', fill: 'both' }).fim;
      trocar(true);
      await f;
      cima.style.zIndex = '';
      if (dir > 0) cima.getAnimations().forEach(a => a.cancel());
    },
    async rotas(sai, entra, dir, trocar) {
      const c = document.createElement('div'); c.className = 'rotas';
      c.innerHTML = '<i></i><i></i><i></i><i></i><b class="vetor">' + ((window.MARCA || {})['simbolo-branca'] || '') + '</b>';
      sai.parentNode.append(c);
      const b = [...c.querySelectorAll('i')], s = c.querySelector('b');
      const de = ['translateX(-101%)', 'translateY(-101%)', 'translateX(101%)', 'translateY(101%)'];   // oeste, norte, leste, sul
      const para = dir > 0 ? ['translateY(-101%)', 'translateX(101%)', 'translateY(101%)', 'translateX(-101%)'] : de;
      const m = T.rota / 2;
      mover(s, [{ opacity: 0, transform: 'scale(.8)' }, { opacity: 1, transform: 'none' }], { duration: m * .8, delay: m * .7, fill: 'both' });
      await Promise.all(b.map((x, i) => mover(x, [{ transform: de[i] }, { transform: 'none' }], { duration: m, delay: i * 50, easing: E.viajar, fill: 'both' }).fim));
      await mover(s, [{ rotate: '0deg' }, { rotate: '0deg' }], { duration: m * .7 }).fim;   // pausa para ler o símbolo
      trocar();
      mover(s, [{ opacity: 1 }, { opacity: 0 }], { duration: T.curto, fill: 'both', easing: 'ease' });
      Promise.all(b.map((x, i) => mover(x, [{ transform: 'none' }, { transform: para[i] }], { duration: m, delay: i * 50, easing: E.viajar, fill: 'both' }).fim)).then(() => c.remove());
    }
  };

  /* Vídeo entre dois slides: surge sobre o que sai, roda até o último quadro e esmaece revelando o que entra.
     Devolve false se a seta ← cancelar; se o vídeo falhar ou travar, segue para o slide. */
  transicoes.video = async (sai, entra, dir, trocar) => {
    const v = entra.filme;
    if (dir < 0 || !v) return transicoes.passagem(sai, entra, dir, trocar);
    const sumir = (d, easing) => mover(v, [{ opacity: getComputedStyle(v).opacity }, { opacity: 0 }], { duration: d, easing, fill: 'both' })
      .fim.then(() => { v.classList.remove('em-cartaz'); v.pause(); v.getAnimations().forEach(a => a.cancel()); });
    let vigia;
    const foi = await new Promise(fim => {
      let ultimo = -1, parado = 0;
      filme = { cancelar: () => fim(false) };
      v.onended = v.onerror = () => fim(true);
      v.onplaying = () => { v.onplaying = null; v.classList.add('em-cartaz'); mover(v, [{ opacity: 0 }, { opacity: 1 }], { duration: T.longo, easing: 'ease-in-out' }); };
      vigia = setInterval(() => {
        parado = document.hidden || v.currentTime !== ultimo ? 0 : parado + 500; ultimo = v.currentTime;
        if (parado >= (v.currentTime > 0 ? 4000 : 8000)) fim(true);   // pela internet, o início pode demorar mais
      }, 500);
      if (v.error) fim(true);
      else { v.currentTime = 0; v.play().catch(() => fim(true)); }
    });
    clearInterval(vigia); v.onended = v.onerror = v.onplaying = null; filme = null;
    if (!foi) { await sumir(T.medio, 'ease'); return false; }
    trocar(false, 700);
    sumir(1400, 'ease-in-out');
  };

  /* ---------- Deck ---------- */
  function iniciar(deck) {
    const slides = [...deck.querySelectorAll('.slide')];
    preparar(deck);
    slides.filter(s => s.dataset.video).forEach(s => {           // já carregado quando a vez dele chegar
      const v = s.filme = document.createElement('video');
      Object.assign(v, { className: 'filme', muted: true, playsInline: true, preload: 'auto', src: s.dataset.video });
      deck.append(v);
    });
    const passosDe = s => Math.max(0, ...[...s.querySelectorAll('[data-passo]')].map(e => +e.dataset.passo));
    const doPasso = (s, n) => [...s.querySelectorAll(`[data-passo="${n}"]`)];
    let atual = 0, passo = 0, ocupado = false, fila = null;

    const ajustar = () => { const t = document.documentElement, k = Math.min(t.clientWidth / 1920, t.clientHeight / 1080); deck.style.transform = `scale(${k}) translate(-50%,-50%)`; };
    addEventListener('resize', ajustar); ajustar();
    const cor = s => { deck.style.backgroundColor = getComputedStyle(s).backgroundColor; };

    function mostrar(s, completo, atraso = 0) {
      const els = [...s.querySelectorAll('[data-anima],[data-passo]')];
      passo = completo ? passosDe(s) : 0;
      els.forEach(e => e.classList.toggle('oculto', !completo && !!e.dataset.passo));
      const livres = els.filter(e => !e.dataset.passo);
      if (completo) { tocar(s); livres.filter(e => continuos.includes(e.dataset.anima)).forEach(e => efeitos.mergulho(e)); return []; }
      livres.forEach(e => e.matches('video') || tocar(e));
      let i = 0;
      return livres.flatMap(e => entrar(e, atraso + +(e.dataset.atraso || 0) + (continuos.includes(e.dataset.anima) ? 0 : i++ * T.cascata * 1.5)));
    }
    async function ir(n, dir) {
      if (n < 0 || n >= slides.length) return;
      const sai = slides[atual], entra = slides[n];
      const nome = (dir > 0 ? entra : sai).dataset.transicao || 'passagem';
      let entradas = [];
      const trocar = (juntos, espera) => {
        entra.classList.add('ativo'); cor(entra);
        if (!juntos) { sai.classList.remove('ativo'); sai.getAnimations().forEach(a => a.cancel()); }
        entradas = mostrar(entra, dir < 0, espera ?? (juntos ? T.medio : T.curto));
      };
      const antes = atual;
      atual = n; history.replaceState(null, '', '#' + (n + 1));
      if (calmo.matches) trocar(); else {
        if (nome === 'passagem') cor(entra);
        if (await transicoes[nome](sai, entra, dir, trocar) === false) { atual = antes; history.replaceState(null, '', '#' + (antes + 1)); return; }
      }
      sai.classList.remove('ativo'); sai.style.zIndex = entra.style.zIndex = '';
      sai.getAnimations().forEach(a => a.cancel()); parar(sai);
      await Promise.all(entradas);
    }
    async function avancar() {
      const s = slides[atual];
      if (passo < passosDe(s)) { passo++; await Promise.all(doPasso(s, passo).flatMap((e, i) => entrar(e, e.dataset.atraso ? +e.dataset.atraso : i * T.cascata))); }
      else await ir(atual + 1, 1);
    }
    async function voltar() {
      const s = slides[atual];
      if (passo > 0) {
        const els = doPasso(s, passo); passo--;
        await Promise.all(els.map(e => mover(e, [{ opacity: 1 }, { opacity: 0 }], { duration: T.curto, easing: 'ease' }).fim.then(() => { e.classList.add('oculto'); parar(e); })));
      } else await ir(atual - 1, -1);
    }
    /* Seta durante uma animação: conclui o que está em curso e já executa o novo comando. */
    async function comando(f) {
      if (filme) { if (f === voltar) filme.cancelar(); return; }   // o vídeo de passagem roda inteiro
      if (ocupado) { fila = f; concluir(); return; }
      ocupado = true;
      try { await f(); } finally { ocupado = false; }
      if (fila) { const g = fila; fila = null; comando(g); }
    }
    function concluir() { if (!fila) return; vivas.forEach(a => { try { a.finish(); } catch {} }); if (ocupado) setTimeout(concluir, 16); }

    addEventListener('keydown', e => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (['ArrowRight', 'PageDown', 'ArrowLeft', 'PageUp'].includes(e.key)) {
        e.preventDefault(); if (e.repeat) return;
        comando(e.key === 'ArrowRight' || e.key === 'PageDown' ? avancar : voltar);
      } else if (e.key.toLowerCase() === 'f' && !e.repeat) {
        document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.();
      }
    });

    /* Celular e tablet: deslizar ou tocar. O lado direito avança; o terço esquerdo volta. O mouse não aciona nada. */
    let toque = null;
    addEventListener('pointerdown', e => { if (e.pointerType === 'touch') toque = e.isPrimary ? { x: e.clientX, y: e.clientY } : null; });
    addEventListener('pointercancel', () => { toque = null; });
    addEventListener('pointerup', e => {
      if (!toque || e.pointerType !== 'touch') return;
      const dx = e.clientX - toque.x, dy = e.clientY - toque.y; toque = null;
      if (Math.hypot(dx, dy) < 12) comando(e.clientX > innerWidth / 3 ? avancar : voltar);
      else if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) comando(dx < 0 ? avancar : voltar);
    });

    atual = Math.max(0, Math.min(slides.length - 1, (parseInt(location.hash.slice(1)) || 1) - 1));
    slides.forEach(s => s.querySelectorAll('[data-passo]').forEach(e => e.classList.add('oculto')));
    document.fonts.ready.then(() => { const s = slides[atual]; s.classList.add('ativo'); cor(s); comando(() => Promise.all(mostrar(s, false, T.curto))); });
    return { get estado() { return { slide: atual + 1, passo, ocupado }; } };
  }

  window.TourES = { iniciar, preparar, entrar, efeitos };
  const d = document.querySelector('.deck');
  if (d) window.deck = iniciar(d);
})();
