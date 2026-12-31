(() => {
  const eventDate = "14 de fevereiro de 2027";
  const eventTitle = "Bodas de Safira";
  const whatsapp = "https://wa.me/258843322840";
  const photos = [
    "https://convite-safira.pages.dev/1.jpg",
    "https://convite-safira.pages.dev/2.jpg"
  ];
  const params = new URLSearchParams(window.location.search);
  const names = params.getAll("nome").map((name) => name.trim().slice(0, 60)).filter(Boolean).slice(0, 4);
  const table = (params.get("mesa") || "").trim().slice(0, 40);
  const guestCard = document.getElementById("guest-card");
  const guestNames = document.getElementById("guest-names");
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const toast = document.getElementById("toast");
  let toastTimer;
  const showToast = (message) => {
    toast.textContent = message;
    toast.classList.add("visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove("visible"), 2200);
  };

  const revealTargets = document.querySelectorAll("main > .section > .content-width");
  if (!prefersReducedMotion && "IntersectionObserver" in window) {
    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    revealTargets.forEach((target) => {
      target.classList.add("fade-up");
      revealObserver.observe(target);
    });
  } else {
    revealTargets.forEach((target) => target.classList.add("is-visible"));
  }

  if (names.length || table) {
    guestCard.classList.add("is-visible");
    guestNames.textContent = names.join(" · ");
    if (table) {
      const tableElement = document.getElementById("guest-table");
      tableElement.textContent = `Mesa · ${table}`;
      tableElement.hidden = false;
    }
    if (names.length) {
      const envelopeTo = document.getElementById("envelope-to");
      if (envelopeTo) {
        envelopeTo.textContent = `Para ${names.map((name) => name.split(/\s+/)[0]).join(" e ")}`;
      }
    }
  }

  const hero = document.querySelector(".invite-hero");
  const particlesCanvas = document.getElementById("hero-particles");
  if (hero && particlesCanvas && !prefersReducedMotion) {
    const ctx = particlesCanvas.getContext("2d");
    const starCount = window.innerWidth < 600 ? 28 : 52;
    let width = 0;
    let height = 0;
    let stars = [];

    const resizeStars = () => {
      const rect = hero.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      particlesCanvas.width = Math.max(1, Math.floor(width * dpr));
      particlesCanvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      if (!stars.length) {
        stars = Array.from({ length: starCount }, () => ({
          x: Math.random() * width,
          y: Math.random() * height,
          r: 0.7 + Math.random() * 2.1,
          vx: (Math.random() - 0.5) * 0.22,
          vy: -0.12 - Math.random() * 0.32,
          phase: Math.random() * Math.PI * 2,
          speed: 0.012 + Math.random() * 0.022
        }));
      }
    };

    const drawStars = () => {
      ctx.clearRect(0, 0, width, height);
      for (const s of stars) {
        s.x += s.vx;
        s.y += s.vy;
        s.phase += s.speed;

        if (s.y < -10) { s.y = height + 10; s.x = Math.random() * width; }
        if (s.x < -10) s.x = width + 10;
        if (s.x > width + 10) s.x = -10;

        const alpha = 0.2 + 0.65 * (0.5 + 0.5 * Math.sin(s.phase));
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(184, 214, 255, ${alpha.toFixed(3)})`;
        ctx.shadowColor = "rgba(130, 177, 255, 0.85)";
        ctx.shadowBlur = s.r * 4;
        ctx.fill();
      }
      window.requestAnimationFrame(drawStars);
    };

    resizeStars();
    window.addEventListener("resize", resizeStars, { passive: true });
    window.requestAnimationFrame(drawStars);
  }

  const audio = document.getElementById("bg-music") || document.querySelector("audio");
  const musicToggle = document.getElementById("music-toggle");
  let fadeTimer = null;

  const setMusicUI = (playing) => {
    if (!musicToggle) return;
    musicToggle.classList.toggle("is-playing", playing);
    musicToggle.setAttribute("aria-pressed", String(playing));
    musicToggle.setAttribute(
      "aria-label",
      playing ? "Pausar música Nothing New — Brandon Lake" : "Tocar música Nothing New — Brandon Lake"
    );
  };

  const fadeVolume = (targetVolume, durationMs, onDone) => {
    if (!audio) return;
    window.clearInterval(fadeTimer);
    const steps = 20;
    const stepMs = durationMs / steps;
    const startVol = audio.volume;
    const delta = (targetVolume - startVol) / steps;
    let i = 0;
    fadeTimer = window.setInterval(() => {
      i += 1;
      audio.volume = Math.max(0, Math.min(1, startVol + delta * i));
      if (i >= steps) {
        window.clearInterval(fadeTimer);
        if (onDone) onDone();
      }
    }, stepMs);
  };

  const playMusic = async () => {
    if (!audio) return;
    try {
      audio.volume = 0.08;
      await audio.play();
      setMusicUI(true);
      fadeVolume(0.75, 1400);
    } catch {
      setMusicUI(false);
      showToast("Não foi possível iniciar o áudio");
    }
  };

  const pauseMusic = () => {
    if (!audio) return;
    fadeVolume(0, 400, () => {
      audio.pause();
      setMusicUI(false);
    });
  };

  audio?.addEventListener("error", () => {
    setMusicUI(false);
    showToast("Verifique o ficheiro MP3 em assets/");
  });

  musicToggle?.addEventListener("click", () => {
    if (!audio) return;
    if (audio.paused) playMusic();
    else pauseMusic();
  });

  const scrollButton = document.getElementById("scroll-toggle");
  let scrolling = false;
  let scrollPosition = 0;
  let lastFrame = 0;
  let scrollRafId = null;

  function stopScrolling() {
    scrolling = false;
    if (scrollRafId !== null) {
      window.cancelAnimationFrame(scrollRafId);
      scrollRafId = null;
    }
    scrollButton.textContent = "↓";
    scrollButton.setAttribute("aria-label", "Iniciar rolagem automática");
    scrollButton.setAttribute("aria-pressed", "false");
  }

  function scrollFrame(time) {
    if (!scrolling) return;
    const dt = Math.min(time - lastFrame, 50);
    lastFrame = time;
    scrollPosition += dt * 0.045;
    const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    if (scrollPosition >= maxScroll) {
      window.scrollTo({ top: maxScroll, behavior: "instant" });
      stopScrolling();
      return;
    }
    window.scrollTo({ top: scrollPosition, behavior: "instant" });
    scrollRafId = window.requestAnimationFrame(scrollFrame);
  }

  function startScrolling() {
    if (scrolling) return;
    scrolling = true;
    scrollPosition = window.scrollY;
    lastFrame = window.performance.now();
    scrollButton.textContent = "❚❚";
    scrollButton.setAttribute("aria-label", "Parar rolagem automática");
    scrollButton.setAttribute("aria-pressed", "true");
    scrollRafId = window.requestAnimationFrame(scrollFrame);
  }

  scrollButton.addEventListener("click", () => {
    if (scrolling) stopScrolling();
    else startScrolling();
  });

  let envelopeOpenedAt = 0;
  ["wheel", "touchstart", "keydown", "mousedown", "focusin"].forEach((eventName) => {
    window.addEventListener(eventName, (event) => {
      if (Date.now() - envelopeOpenedAt < 1200) return;
      const targetElement = event.target instanceof Element ? event.target : null;
      if (scrolling && !targetElement?.closest(".floating-controls")) stopScrolling();
    }, { passive: true });
  });

  const envelope = document.getElementById("envelope");
  document.body.style.overflow = "hidden";
  envelope.addEventListener("click", () => {
    if (envelope.classList.contains("open")) return;
    envelopeOpenedAt = Date.now();
    envelope.classList.add("open");
    playMusic();
    window.setTimeout(() => {
      envelope.remove();
      document.body.style.overflow = "";
      window.scrollTo({ top: 0, behavior: "instant" });
      startScrolling();
    }, 1100);
  }, { once: true });

  const countdown = document.getElementById("countdown");
  const countdownUnits = [...countdown.querySelectorAll("strong")];
  const target = new Date("2027-02-14T09:45:00+02:00").getTime();
  const updateCountdown = () => {
    const remaining = Math.max(0, target - Date.now());
    const values = [
      Math.floor(remaining / 86400000),
      Math.floor((remaining % 86400000) / 3600000),
      Math.floor((remaining % 3600000) / 60000),
      Math.floor((remaining % 60000) / 1000)
    ];
    countdownUnits.forEach((unit, index) => {
      unit.textContent = String(values[index]).padStart(2, "0");
    });
    if (remaining === 0) countdown.setAttribute("aria-label", "Hoje é o dia da celebração");
  };
  updateCountdown();
  window.setInterval(updateCountdown, 1000);

  const rsvpForm = document.getElementById("rsvp-form");
  const nameInput = document.getElementById("guest-name");
  const nameHint = document.getElementById("guest-name-hint");
  const attendeeFieldset = document.getElementById("attendee-fieldset");
  const attendeeOptions = document.getElementById("attendee-options");
  let attendance = "Sim, estaremos lá";
  if (names.length) {
    nameInput.value = names[0];
    nameHint.textContent = " (quem responde)";
  }
  if (names.length > 1) {
    names.forEach((name) => {
      const label = document.createElement("label");
      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.value = name;
      checkbox.checked = true;
      label.append(checkbox, document.createTextNode(name));
      attendeeOptions.append(label);
    });
  }
  document.querySelectorAll("[data-response]").forEach((button) => {
    button.setAttribute("aria-pressed", String(button.classList.contains("selected")));
    button.addEventListener("click", () => {
      document.querySelectorAll("[data-response]").forEach((option) => option.classList.remove("selected"));
      button.classList.add("selected");
      document.querySelectorAll("[data-response]").forEach((option) => {
        option.setAttribute("aria-pressed", String(option === button));
      });
      attendance = button.dataset.response;
      attendeeFieldset.hidden = !(names.length > 1 && attendance.startsWith("Sim"));
    });
  });
  attendeeFieldset.hidden = names.length < 2;
  rsvpForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const attendingNames = [...attendeeOptions.querySelectorAll("input:checked")].map((checkbox) => checkbox.value);
    const message = [
      `Olá! Confirmação de presença: ${eventTitle} de Roberto e Olga`,
      attendance,
      names.length > 1 && attendance.startsWith("Sim")
        ? `Vão comparecer: ${attendingNames.length ? attendingNames.join(", ") : "ninguém"} (${attendingNames.length} de ${names.length})`
        : "",
      `Responde: ${nameInput.value.trim()}`,
      table ? `Mesa: ${table}` : "",
      `Telefone: ${document.getElementById("guest-phone").value.trim()}`,
      document.getElementById("guest-message").value.trim()
        ? `Mensagem: ${document.getElementById("guest-message").value.trim()}`
        : "",
      `Data: ${eventDate}`
    ].filter(Boolean).join("\n");
    window.open(`${whatsapp}?text=${encodeURIComponent(message)}`, "_blank", "noopener,noreferrer");
  });

  const giftToggle = document.getElementById("gift-toggle");
  const giftDetails = document.getElementById("gift-details");
  giftToggle.addEventListener("click", () => {
    const isOpen = giftDetails.hidden;
    giftDetails.hidden = !isOpen;
    giftToggle.setAttribute("aria-expanded", String(isOpen));
    giftToggle.textContent = isOpen ? "Ocultar formas de contribuir" : "Ver formas de contribuir";
  });

  const copyText = async (text) => {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return;
    }
    const helper = document.createElement("textarea");
    helper.value = text;
    helper.setAttribute("readonly", "");
    helper.style.position = "fixed";
    helper.style.opacity = "0";
    document.body.append(helper);
    helper.select();
    const copied = document.execCommand("copy");
    helper.remove();
    if (!copied) throw new Error("Não foi possível copiar neste navegador.");
  };
  document.querySelectorAll("[data-copy]").forEach((button) => {
    button.addEventListener("click", async () => {
      try {
        await copyText(button.dataset.copy);
        showToast("Copiado");
      } catch {
        showToast("Não foi possível copiar");
      }
    });
  });

  const gallery = document.getElementById("photo-gallery");
  const galleryDots = document.getElementById("gallery-dots");
  const photoCount = document.getElementById("photo-count");
  const lightbox = document.getElementById("lightbox");
  const lightboxImage = lightbox.querySelector("img");
  const galleryImages = photos.map((source, index) => {
    const image = new Image();
    image.src = source;
    image.alt = `Momento ${index + 1} de Roberto e Olga`;
    if (index === 0) image.classList.add("active");
    gallery.insertBefore(image, gallery.firstChild);
    return image;
  });
  let activePhoto = 0;
  const dots = photos.map((_, index) => {
    const dot = document.createElement("button");
    dot.type = "button";
    dot.setAttribute("aria-label", `Ver foto ${index + 1}`);
    dot.addEventListener("click", () => showPhoto(index));
    galleryDots.append(dot);
    return dot;
  });
  function showPhoto(index) {
    activePhoto = (index + photos.length) % photos.length;
    galleryImages.forEach((image, imageIndex) => image.classList.toggle("active", imageIndex === activePhoto));
    dots.forEach((dot, dotIndex) => dot.classList.toggle("active", dotIndex === activePhoto));
    photoCount.textContent = `${activePhoto + 1} / ${photos.length}`;
  }
  gallery.querySelector(".previous").addEventListener("click", (event) => {
    event.stopPropagation();
    showPhoto(activePhoto - 1);
  });
  gallery.querySelector(".next").addEventListener("click", (event) => {
    event.stopPropagation();
    showPhoto(activePhoto + 1);
  });
  gallery.addEventListener("click", (event) => {
    if (event.target.closest("button")) return;
    lightboxImage.src = photos[activePhoto];
    lightbox.hidden = false;
    lightbox.querySelector("button").focus();
  });
  const closeLightbox = () => { lightbox.hidden = true; };
  lightbox.querySelector("button").addEventListener("click", closeLightbox);
  lightbox.addEventListener("click", (event) => {
    if (event.target === lightbox) closeLightbox();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !lightbox.hidden) closeLightbox();
  });
  let touchStartX = null;
  gallery.addEventListener("touchstart", (event) => { touchStartX = event.touches[0].clientX; }, { passive: true });
  gallery.addEventListener("touchend", (event) => {
    if (touchStartX === null) return;
    const delta = event.changedTouches[0].clientX - touchStartX;
    touchStartX = null;
    if (Math.abs(delta) > 40) showPhoto(activePhoto + (delta < 0 ? 1 : -1));
  }, { passive: true });
  showPhoto(0);
  let carouselTimer = window.setInterval(() => showPhoto(activePhoto + 1), 5500);
  gallery.addEventListener("mouseenter", () => window.clearInterval(carouselTimer));
  gallery.addEventListener("mouseleave", () => {
    window.clearInterval(carouselTimer);
    carouselTimer = window.setInterval(() => showPhoto(activePhoto + 1), 5500);
  });
})();
