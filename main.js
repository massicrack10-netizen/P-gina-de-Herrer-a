(function () {
  "use strict";

  /* ── Helpers ── */
  const $ = (sel, scope) => (scope || document).querySelector(sel);
  const $$ = (sel, scope) => Array.from((scope || document).querySelectorAll(sel));
  const fineHover = matchMedia("(hover: hover) and (pointer: fine)").matches;

  function safe(fn, name) {
    try { fn(); } catch (e) { console.warn("[" + name + "]", e); }
  }

  /* ── Nav: scroll + highlight + mobile toggle ── */
  function initNav() {
    const nav = $(".nav");
    const toggle = $(".nav-toggle");
    const mobile = $(".nav-mobile");
    const links = $$(".nav-link");

    /* Scroll state */
    let ticking = false;
    function updateNav() {
      if (scrollY > 40) nav.classList.add("is-scrolled");
      else nav.classList.remove("is-scrolled");
      ticking = false;
    }
    window.addEventListener("scroll", () => {
      if (!ticking) { requestAnimationFrame(updateNav); ticking = true; }
    }, { passive: true });
    updateNav();

    /* Mobile toggle */
    if (toggle && mobile) {
      toggle.addEventListener("click", () => {
        const open = toggle.classList.toggle("is-open");
        toggle.setAttribute("aria-expanded", open);
        mobile.classList.toggle("is-open", open);
        mobile.setAttribute("aria-hidden", !open);
        document.body.style.overflow = open ? "hidden" : "";
      });

      /* Close on mobile link click */
      $$(".nav-mobile-link", mobile).forEach(a => {
        a.addEventListener("click", () => {
          toggle.classList.remove("is-open");
          toggle.setAttribute("aria-expanded", "false");
          mobile.classList.remove("is-open");
          mobile.setAttribute("aria-hidden", "true");
          document.body.style.overflow = "";
        });
      });
    }

    /* Active section highlight */
    const sections = [
      { id: "inicio",    link: null },
      { id: "servicios", link: links.find(l => l.getAttribute("href") === "#servicios") },
      { id: "trabajos",  link: links.find(l => l.getAttribute("href") === "#trabajos") },
      { id: "por-que",   link: links.find(l => l.getAttribute("href") === "#por-que") },
      { id: "contacto",  link: links.find(l => l.getAttribute("href") === "#contacto") },
    ];

    const sectionIO = new IntersectionObserver(entries => {
      entries.forEach(e => {
        const sec = sections.find(s => s.id === e.target.id);
        if (!sec || !sec.link) return;
        if (e.isIntersecting) sec.link.classList.add("is-active");
        else sec.link.classList.remove("is-active");
      });
    }, { rootMargin: "-40% 0px -40% 0px", threshold: 0 });

    sections.forEach(s => {
      const el = document.getElementById(s.id);
      if (el) sectionIO.observe(el);
    });
  }

  /* ── Smooth anchor scroll ── */
  function initSmoothScroll() {
    document.addEventListener("click", e => {
      const a = e.target.closest('a[href^="#"]');
      if (!a) return;
      const id = a.getAttribute("href");
      if (!id || id === "#") return;
      const target = document.querySelector(id);
      if (!target) return;
      e.preventDefault();
      const offset = parseInt(getComputedStyle(document.documentElement).getPropertyValue("--nav-h")) || 72;
      window.scrollTo({
        top: target.getBoundingClientRect().top + scrollY - offset,
        behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
      });
    });
  }

  /* ── Scroll reveals ── */
  function initReveals() {
    const items = $$("[data-reveal]");
    if (!items.length) return;

    const io = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (e.isIntersecting) {
          e.target.classList.add("is-visible");
          io.unobserve(e.target);
        }
      });
    }, {
      threshold: 0.01,
      rootMargin: "0px 0px -4% 0px",
    });

    items.forEach(el => io.observe(el));

    /* Safety timeout: force-reveal anything still hidden after 6s */
    setTimeout(() => {
      $$("[data-reveal]:not(.is-visible)").forEach(el => {
        if (el.getBoundingClientRect().top < window.innerHeight * 1.2) {
          el.classList.add("is-visible");
        }
      });
    }, 6000);
  }

  /* ── GSAP ScrollTrigger reveals (enhanced) ── */
  function initGsapReveals() {
    if (!window.gsap || !window.ScrollTrigger) return;
    gsap.registerPlugin(ScrollTrigger);

    /* Hero parallax */
    const heroImg = $(".hero-bg-img");
    if (heroImg) {
      gsap.to(heroImg, {
        yPercent: 18,
        ease: "none",
        scrollTrigger: {
          trigger: ".hero",
          start: "top top",
          end: "bottom top",
          scrub: true,
        },
      });
    }

    /* Why items counter pulse */
    const whyNums = $$(".why-num");
    whyNums.forEach(num => {
      gsap.fromTo(num,
        { color: "rgba(255,107,0,0.2)" },
        {
          color: "rgba(255,107,0,0.6)",
          duration: 0.8,
          ease: "power2.out",
          scrollTrigger: {
            trigger: num,
            start: "top 85%",
            once: true,
          },
        }
      );
    });
  }

  /* ── Contact form: redirect to WhatsApp ── */
  function initContactForm() {
    const form = $(".contact-form");
    if (!form) return;

    form.addEventListener("submit", e => {
      e.preventDefault();

      const name    = (form.querySelector("#f-name")    || {}).value || "";
      const phone   = (form.querySelector("#f-phone")   || {}).value || "";
      const service = (form.querySelector("#f-service") || {}).value || "Consulta";
      const message = (form.querySelector("#f-message") || {}).value || "";

      /* Validate required */
      const nameEl  = form.querySelector("#f-name");
      const phoneEl = form.querySelector("#f-phone");
      let valid = true;
      [nameEl, phoneEl].forEach(el => {
        if (!el) return;
        if (!el.value.trim()) { el.style.borderColor = "#e55e00"; valid = false; }
        else el.style.borderColor = "";
      });
      if (!valid) return;

      const text = [
        "Hola! Me contacto desde la web.",
        "*Nombre:* " + name,
        "*Teléfono:* " + phone,
        "*Servicio:* " + service,
        message ? "*Mensaje:* " + message : "",
      ].filter(Boolean).join("%0A");

      window.open("https://wa.me/59893988427?text=" + text, "_blank", "noopener,noreferrer");

      /* Show thanks */
      const submitBtn = form.querySelector("#form-submit");
      if (submitBtn) {
        submitBtn.textContent = "¡Consulta enviada! ✓";
        submitBtn.disabled = true;
        submitBtn.style.background = "#25D366";
        setTimeout(() => {
          submitBtn.textContent = "Enviar consulta";
          submitBtn.disabled = false;
          submitBtn.style.background = "";
          form.reset();
        }, 4000);
      }
    });
  }

  /* ── Gallery lightbox hint ── */
  function initGallery() {
    if (!fineHover) return;
    $$(".gallery-item").forEach(item => {
      item.setAttribute("role", "button");
      item.setAttribute("tabindex", "0");
    });
  }

  /* ── WhatsApp float: pulse ring on first view ── */
  function initWaFloat() {
    const wa = $(".wa-float");
    if (!wa) return;

    /* Pulse after 3 seconds to attract attention */
    setTimeout(() => {
      wa.style.transform = "translateY(-4px) scale(1.08)";
      setTimeout(() => { wa.style.transform = ""; }, 400);
    }, 3000);
  }

  /* ── Boot ── */
  function boot() {
    safe(initNav, "initNav");
    safe(initSmoothScroll, "initSmoothScroll");
    safe(initReveals, "initReveals");
    safe(initContactForm, "initContactForm");
    safe(initGallery, "initGallery");
    safe(initWaFloat, "initWaFloat");

    if (window.gsap && window.ScrollTrigger) {
      safe(initGsapReveals, "initGsapReveals");
    }

    document.documentElement.classList.add("is-ready");
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }

})();
