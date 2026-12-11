/* Comportamentos compartilhados pelas três páginas. Sem dependências. */
(function () {
  "use strict";

  /* ── Horário de funcionamento ───────────────────────────────
     Seg a Sáb 06:00–21:30 · Domingo 06:30–14:20 (dados das peças oficiais).
     Goiás não tem horário de verão: o fuso do negócio é fixo em -03. */
  var GRADE = [
    { abre: 390, fecha: 860 },  // domingo 6:30 → 14:20
    { abre: 360, fecha: 1290 }, // segunda 6:00 → 21:30
    { abre: 360, fecha: 1290 },
    { abre: 360, fecha: 1290 },
    { abre: 360, fecha: 1290 },
    { abre: 360, fecha: 1290 },
    { abre: 360, fecha: 1290 }, // sábado
  ];
  var DIAS = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];

  function agoraGoiania() {
    // desloca o relógio do visitante para o fuso da loja, dê onde ele estiver
    var d = new Date();
    return new Date(d.getTime() + (d.getTimezoneOffset() - 180) * 60000);
  }
  function hhmm(min) {
    var h = Math.floor(min / 60), m = min % 60;
    return h + "h" + (m ? (m < 10 ? "0" + m : m) : "");
  }

  function situacao() {
    var d = agoraGoiania();
    var dia = d.getDay(), min = d.getHours() * 60 + d.getMinutes();
    var g = GRADE[dia];
    if (min >= g.abre && min < g.fecha) {
      var falta = g.fecha - min;
      return {
        aberto: true,
        rotulo: "Aberto agora",
        detalhe: falta <= 60 ? "fecha em " + falta + " min" : "fecha às " + hhmm(g.fecha),
      };
    }
    if (min < g.abre) {
      return { aberto: false, rotulo: "Fechado agora", detalhe: "abre hoje às " + hhmm(g.abre) };
    }
    var prox = (dia + 1) % 7;
    return {
      aberto: false,
      rotulo: "Fechado agora",
      detalhe: "abre " + (prox === (new Date().getDay() + 1) % 7 ? "amanhã" : DIAS[prox]) + " às " + hhmm(GRADE[prox].abre),
    };
  }

  function pintarStatus() {
    var s = situacao();
    document.querySelectorAll("[data-status]").forEach(function (el) {
      el.innerHTML =
        '<span class="ponto"></span>' + s.rotulo +
        ' <span style="font-weight:500;opacity:.85">· ' + s.detalhe + "</span>";
      el.style.background = s.aberto ? "rgba(28,180,110,.16)" : "rgba(231,30,26,.16)";
      el.style.color = s.aberto ? "#6BF0B0" : "#FFB4B2";
    });
    document.querySelectorAll("[data-hoje]").forEach(function (el) {
      el.textContent = s.aberto ? "Aberto · " + s.detalhe : "Fechado · " + s.detalhe;
    });
  }

  /* ── Revelar ao rolar ───────────────────────────────────── */
  function revelar() {
    var alvos = document.querySelectorAll(".rev");
    // aba carregada em segundo plano: o Chrome congela as transições e o
    // conteúdo ficaria invisível. Nesse caso mostra tudo, sem animação.
    if (document.hidden) document.documentElement.classList.add("sem-anim");
    if (!("IntersectionObserver" in window)) {
      alvos.forEach(function (e) { e.classList.add("vis"); });
      return;
    }
    var obs = new IntersectionObserver(function (ent) {
      ent.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("vis"); obs.unobserve(e.target); }
      });
    }, { threshold: 0.12 });
    alvos.forEach(function (e) { obs.observe(e); });
  }

  /* ── Toast + copiar ─────────────────────────────────────── */
  function toast(msg) {
    var t = document.getElementById("toast");
    if (!t) { t = document.createElement("div"); t.id = "toast"; document.body.appendChild(t); }
    t.textContent = msg;
    t.classList.add("on");
    clearTimeout(t._t);
    t._t = setTimeout(function () { t.classList.remove("on"); }, 2200);
  }
  window.trevizoToast = toast;

  function ligarCopiar() {
    document.querySelectorAll("[data-copiar]").forEach(function (el) {
      el.addEventListener("click", function (ev) {
        ev.preventDefault();
        var txt = el.getAttribute("data-copiar");
        var ok = function () { toast((el.getAttribute("data-copiar-msg") || "Copiado") + " ✓"); };
        if (navigator.clipboard) navigator.clipboard.writeText(txt).then(ok, ok);
        else {
          var i = document.createElement("textarea");
          i.value = txt; document.body.appendChild(i); i.select();
          try { document.execCommand("copy"); } catch (e) {}
          document.body.removeChild(i); ok();
        }
      });
    });
  }

  /* ── Compartilhar ───────────────────────────────────────── */
  function ligarCompartilhar() {
    document.querySelectorAll("[data-compartilhar]").forEach(function (el) {
      el.addEventListener("click", function (ev) {
        ev.preventDefault();
        var dados = {
          title: "Supermercado Trevizo",
          text: el.getAttribute("data-compartilhar") || "Supermercado Trevizo — Goiânia/GO",
          url: location.href,
        };
        if (navigator.share) navigator.share(dados).catch(function () {});
        else if (navigator.clipboard) navigator.clipboard.writeText(location.href).then(function () { toast("Link copiado ✓"); });
      });
    });
  }

  /* ── Contador animado ───────────────────────────────────── */
  function contadores() {
    document.querySelectorAll("[data-conta]").forEach(function (el) {
      var alvo = parseFloat(el.getAttribute("data-conta"));
      var suf = el.getAttribute("data-sufixo") || "";
      var feito = false;
      var roda = function () {
        if (feito) return; feito = true;
        // aba em segundo plano não anima quadro a quadro: entrega o valor final
        if (document.hidden) { el.textContent = alvo + suf; return; }
        var ini = performance.now(), dur = 1100;
        var passo = function (t) {
          var p = Math.min(1, (t - ini) / dur);
          var e = 1 - Math.pow(1 - p, 3);
          el.textContent = Math.round(alvo * e) + suf;
          if (p < 1) requestAnimationFrame(passo);
        };
        requestAnimationFrame(passo);
      };
      if (!("IntersectionObserver" in window)) return roda();
      var o = new IntersectionObserver(function (en) {
        en.forEach(function (e) { if (e.isIntersecting) { roda(); o.disconnect(); } });
      }, { threshold: 0.5 });
      o.observe(el);
    });
  }

  /* ── Galeria em tela cheia ──────────────────────────────── */
  function ligarGaleria() {
    var itens = [].slice.call(document.querySelectorAll("[data-foto]"));
    if (!itens.length) return;
    var cx = document.createElement("div");
    cx.id = "lightbox";
    cx.setAttribute("role", "dialog");
    cx.setAttribute("aria-modal", "true");
    cx.setAttribute("aria-label", "Foto ampliada");
    cx.innerHTML =
      '<button class="lb-fechar" aria-label="Fechar">&times;</button>' +
      '<button class="lb-nav lb-ant" aria-label="Anterior">&#8249;</button>' +
      '<figure><img alt=""><figcaption></figcaption></figure>' +
      '<button class="lb-nav lb-prox" aria-label="Próxima">&#8250;</button>';
    document.body.appendChild(cx);
    var img = cx.querySelector("img"), cap = cx.querySelector("figcaption"), i = 0;

    function mostrar(n) {
      i = (n + itens.length) % itens.length;
      var f = itens[i];
      img.src = f.getAttribute("data-foto");
      img.alt = f.getAttribute("data-legenda") || "";
      cap.textContent = f.getAttribute("data-legenda") || "";
    }
    function abrir(n) { mostrar(n); cx.classList.add("on"); document.body.style.overflow = "hidden"; }
    function fechar() { cx.classList.remove("on"); document.body.style.overflow = ""; }

    itens.forEach(function (f, n) {
      f.style.cursor = "zoom-in";
      f.setAttribute("tabindex", "0");
      f.setAttribute("role", "button");
      f.addEventListener("click", function () { abrir(n); });
      f.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); abrir(n); }
      });
    });
    cx.querySelector(".lb-fechar").addEventListener("click", fechar);
    cx.querySelector(".lb-ant").addEventListener("click", function () { mostrar(i - 1); });
    cx.querySelector(".lb-prox").addEventListener("click", function () { mostrar(i + 1); });
    cx.addEventListener("click", function (e) { if (e.target === cx) fechar(); });
    document.addEventListener("keydown", function (e) {
      if (!cx.classList.contains("on")) return;
      if (e.key === "Escape") fechar();
      if (e.key === "ArrowRight") mostrar(i + 1);
      if (e.key === "ArrowLeft") mostrar(i - 1);
    });
  }

  function iniciar() {
    pintarStatus();
    setInterval(pintarStatus, 60000);
    revelar(); ligarCopiar(); ligarCompartilhar(); contadores(); ligarGaleria();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar);
  else iniciar();
})();
