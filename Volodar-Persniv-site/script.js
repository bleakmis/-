"use strict";

document.body.classList.add("js");

const tabList = document.querySelector('[role="tablist"]');
const tabs = tabList ? Array.from(tabList.querySelectorAll('[role="tab"]')) : [];
const menuToggle = document.querySelector(".menu-toggle");
const navigation = document.querySelector(".primary-navigation");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

const getPanelForTab = (tab) => {
  if (!tab) return null;
  return document.getElementById(tab.getAttribute("aria-controls"));
};

const setMenuOpen = (open) => {
  if (!menuToggle || !navigation) return;

  navigation.classList.toggle("is-open", open);
  menuToggle.setAttribute("aria-expanded", String(open));
  menuToggle.setAttribute("aria-label", open ? "Закрити меню" : "Відкрити меню");
};

const activateTab = (tab, options = {}) => {
  if (!tabs.includes(tab)) return;

  const panel = getPanelForTab(tab);
  if (!panel) return;

  tabs.forEach((item) => {
    const selected = item === tab;
    item.setAttribute("aria-selected", String(selected));
    item.tabIndex = selected ? 0 : -1;

    const controlledPanel = getPanelForTab(item);
    if (controlledPanel) controlledPanel.hidden = !selected;
  });

  panel.classList.remove("is-entering");
  void panel.offsetWidth;
  panel.classList.add("is-entering");
  panel.addEventListener("animationend", (event) => {
    if (event.target === panel) panel.classList.remove("is-entering");
  }, { once: true });

  if (options.focus) tab.focus();
  if (options.scroll) {
    panel.scrollIntoView({
      behavior: reducedMotion.matches ? "auto" : "smooth",
      block: "start"
    });
  }
  if (options.updateHash) {
    window.history.replaceState(null, "", `#${panel.id}`);
  }

  setMenuOpen(false);
};

if (tabList && tabs.length > 0) {
  tabList.addEventListener("click", (event) => {
    const tab = event.target.closest('[role="tab"]');
    if (!tab || !tabList.contains(tab)) return;
    activateTab(tab, { updateHash: true });
  });

  tabList.addEventListener("keydown", (event) => {
    const currentIndex = tabs.indexOf(document.activeElement);
    if (currentIndex < 0) return;

    let nextIndex = currentIndex;
    switch (event.key) {
      case "ArrowRight":
      case "ArrowDown":
        nextIndex = (currentIndex + 1) % tabs.length;
        break;
      case "ArrowLeft":
      case "ArrowUp":
        nextIndex = (currentIndex - 1 + tabs.length) % tabs.length;
        break;
      case "Home":
        nextIndex = 0;
        break;
      case "End":
        nextIndex = tabs.length - 1;
        break;
      default:
        return;
    }

    event.preventDefault();
    activateTab(tabs[nextIndex], { focus: true, updateHash: true });
  });

  const hashPanelId = window.location.hash.slice(1);
  const hashTab = tabs.find((tab) => tab.getAttribute("aria-controls") === hashPanelId);
  const initiallySelected = hashTab || tabs.find((tab) => tab.getAttribute("aria-selected") === "true") || tabs[0];
  activateTab(initiallySelected);
}

document.querySelectorAll("[data-open-tab]").forEach((button) => {
  button.addEventListener("click", () => {
    const tab = document.getElementById(button.dataset.openTab);
    activateTab(tab, { updateHash: true, scroll: true });
  });
});

const brandLink = document.querySelector(".brand");
if (brandLink) {
  brandLink.addEventListener("click", (event) => {
    event.preventDefault();
    const homeTab = document.getElementById("tab-home");
    activateTab(homeTab, { updateHash: true, scroll: true });
  });
}

if (menuToggle && navigation) {
  menuToggle.addEventListener("click", () => {
    const isOpen = menuToggle.getAttribute("aria-expanded") === "true";
    setMenuOpen(!isOpen);
  });

  document.addEventListener("click", (event) => {
    if (menuToggle.getAttribute("aria-expanded") !== "true") return;
    if (navigation.contains(event.target) || menuToggle.contains(event.target)) return;
    setMenuOpen(false);
  });

  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || menuToggle.getAttribute("aria-expanded") !== "true") return;
    setMenuOpen(false);
    menuToggle.focus();
  });

  const desktopViewport = window.matchMedia("(min-width: 768px)");
  desktopViewport.addEventListener("change", (event) => {
    if (event.matches) setMenuOpen(false);
  });
}

const revealSelector = [
  ".highlight-card",
  ".story-book-card",
  ".timeline-item",
  ".comparison-card",
  ".people-card",
  ".creature-card",
  ".magic-card",
  ".ring-group",
  ".magic-feature"
].join(",");

const revealObserver = !reducedMotion.matches && "IntersectionObserver" in window
  ? new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      });
    }, {
      root: null,
      rootMargin: "0px 0px -8% 0px",
      threshold: 0.12
    })
  : null;

function observeReveals(root = document) {
  root.querySelectorAll(revealSelector).forEach((element) => {
    if (element.dataset.revealReady === "true") return;

    element.dataset.revealReady = "true";
    element.classList.add("reveal");
    if (revealObserver) {
      revealObserver.observe(element);
    } else {
      element.classList.add("is-visible");
    }
  });
}

observeReveals();

function addAmbientParticles() {
  if (reducedMotion.matches) return;

  const canvas = document.createElement("canvas");
  canvas.classList.add("ambient-canvas");
  canvas.setAttribute("aria-hidden", "true");
  document.body.append(canvas);

  const context = canvas.getContext("2d", { alpha: true });
  if (!context) {
    canvas.remove();
    return;
  }

  let width = 0;
  let height = 0;
  let pixelRatio = 1;
  let animationFrame = 0;
  const particles = [];

  const createParticle = (randomHeight = true) => ({
    x: Math.random() * width,
    y: randomHeight ? Math.random() * height : height + Math.random() * 24,
    radius: 0.55 + Math.random() * 1.25,
    speed: 0.12 + Math.random() * 0.3,
    drift: 0.12 + Math.random() * 0.4,
    phase: Math.random() * Math.PI * 2,
    opacity: 0.18 + Math.random() * 0.42
  });

  const resizeCanvas = () => {
    width = window.innerWidth;
    height = window.innerHeight;
    pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

    const targetCount = Math.min(42, Math.max(16, Math.round((width * height) / 36000)));
    while (particles.length < targetCount) particles.push(createParticle());
    particles.length = targetCount;
  };

  const drawFrame = () => {
    if (document.hidden) {
      animationFrame = 0;
      return;
    }

    context.clearRect(0, 0, width, height);
    particles.forEach((particle) => {
      particle.y -= particle.speed;
      particle.x += Math.sin((particle.y + particle.phase * 30) / 75) * particle.drift * 0.08;

      if (particle.y < -4) {
        particle.y = height + 4;
        particle.x = Math.random() * width;
      }
      if (particle.x < -4) particle.x = width + 4;
      if (particle.x > width + 4) particle.x = -4;

      const shimmer = 0.72 + Math.sin(particle.phase + particle.y / 38) * 0.28;
      context.globalAlpha = particle.opacity * shimmer;
      context.fillStyle = "#f0d878";
      context.beginPath();
      context.arc(particle.x, particle.y, particle.radius, 0, Math.PI * 2);
      context.fill();
    });

    context.globalAlpha = 1;
    animationFrame = window.requestAnimationFrame(drawFrame);
  };

  resizeCanvas();
  animationFrame = window.requestAnimationFrame(drawFrame);
  window.addEventListener("resize", resizeCanvas, { passive: true });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      if (animationFrame) window.cancelAnimationFrame(animationFrame);
      animationFrame = 0;
    } else if (!animationFrame) {
      animationFrame = window.requestAnimationFrame(drawFrame);
    }
  });
}

addAmbientParticles();
