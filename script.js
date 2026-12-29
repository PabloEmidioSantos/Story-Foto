// Elementos compartilhados pelo controle de tema e pela navegação do cabeçalho.
const siteHeader = document.querySelector(".sticky-site-header");
const mobileNavigationToggle = document.querySelector(".mobile-navigation-toggle");
const sitePrimaryNavigation = document.querySelector(".site-primary-navigation");
const appearanceThemeToggle = document.querySelector(".appearance-theme-toggle");
const appearanceThemeIcon = appearanceThemeToggle.querySelector(".appearance-theme-toggle-icon");
const appearanceThemeLabel = appearanceThemeToggle.querySelector(".appearance-theme-toggle-label");
const themeColorMeta = document.querySelector('meta[name="theme-color"]');
const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Recupera uma escolha válida feita anteriormente; sem preferência salva, o tema do sistema será usado.
function getSavedThemePreference() {
  try {
    const savedThemePreference = window.localStorage.getItem("story-photo-theme-preference");
    return savedThemePreference === "dark" || savedThemePreference === "light"
      ? savedThemePreference
      : null;
  } catch (storageError) {
    console.error("Não foi possível ler a preferência de tema salva.", storageError);
    return null;
  }
}

// Persiste o tema escolhido para reaplicá-lo nas próximas visitas.
function saveThemePreference(themePreference) {
  try {
    window.localStorage.setItem("story-photo-theme-preference", themePreference);
  } catch (storageError) {
    console.error("Não foi possível salvar a preferência de tema.", storageError);
  }
}

// Atualiza o tema da página, o estado acessível do botão e a cor da barra do navegador.
function applyThemePreference(themePreference) {
  const isDarkTheme = themePreference === "dark";
  const nextThemeAction = isDarkTheme ? "Ativar modo claro" : "Ativar modo escuro";

  document.documentElement.dataset.theme = themePreference;
  appearanceThemeToggle.setAttribute("aria-pressed", String(isDarkTheme));
  appearanceThemeToggle.setAttribute("aria-label", nextThemeAction);
  appearanceThemeToggle.title = nextThemeAction;
  appearanceThemeIcon.textContent = isDarkTheme ? "☀" : "☾";
  appearanceThemeLabel.textContent = isDarkTheme ? "Modo claro" : "Modo escuro";
  themeColorMeta.content = isDarkTheme ? "#11141b" : "#ffffff";
}

// Na primeira visita, respeita a preferência do sistema; uma escolha salva tem prioridade.
const savedThemePreference = getSavedThemePreference();
const systemThemePreference = window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
applyThemePreference(savedThemePreference ?? systemThemePreference);

// Alterna o tema atual e salva a nova escolha.
appearanceThemeToggle.addEventListener("click", () => {
  const nextThemePreference = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  applyThemePreference(nextThemePreference);
  saveThemePreference(nextThemePreference);
});

// Aplica o estilo do cabeçalho conforme a posição da página.
function updateHeaderAppearance() {
  siteHeader.classList.toggle("sticky-site-header--scrolled", window.scrollY > 12);
}

// Fecha o menu móvel e, se solicitado, devolve o foco ao botão que o abriu.
function closeMobileNavigation(restoreFocus = false) {
  mobileNavigationToggle.setAttribute("aria-expanded", "false");
  mobileNavigationToggle.setAttribute("aria-label", "Abrir menu");
  sitePrimaryNavigation.classList.remove("site-primary-navigation--open");

  if (restoreFocus) mobileNavigationToggle.focus();
}

// Mantém o cabeçalho atualizado durante a rolagem.
updateHeaderAppearance();
window.addEventListener("scroll", updateHeaderAppearance, { passive: true });

// Abre ou fecha a navegação móvel e atualiza seus atributos de acessibilidade.
mobileNavigationToggle.addEventListener("click", () => {
  const isExpanded = mobileNavigationToggle.getAttribute("aria-expanded") === "true";
  mobileNavigationToggle.setAttribute("aria-expanded", String(!isExpanded));
  mobileNavigationToggle.setAttribute("aria-label", isExpanded ? "Abrir menu" : "Fechar menu");
  sitePrimaryNavigation.classList.toggle("site-primary-navigation--open", !isExpanded);
});

// Fecha o menu após a escolha de um link de navegação.
sitePrimaryNavigation.addEventListener("click", (navigationClickEvent) => {
  if (navigationClickEvent.target.closest("a")) closeMobileNavigation();
});

// Permite fechar o menu móvel com Escape e restaura o foco ao botão.
document.addEventListener("keydown", (keyboardEvent) => {
  if (keyboardEvent.key === "Escape" && sitePrimaryNavigation.classList.contains("site-primary-navigation--open")) {
    closeMobileNavigation(true);
  }
});

// Revela elementos conforme entram na tela; sem suporte ou com movimento reduzido, mostra tudo imediatamente.
const scrollRevealElements = document.querySelectorAll(".scroll-reveal");
if ("IntersectionObserver" in window && !prefersReducedMotion) {
  const scrollRevealObserver = new IntersectionObserver((intersectionEntries, observerInstance) => {
    intersectionEntries.forEach((intersectionEntry) => {
      if (intersectionEntry.isIntersecting) {
        intersectionEntry.target.classList.add("scroll-reveal--visible");
        observerInstance.unobserve(intersectionEntry.target);
      }
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -24px 0px" });

  scrollRevealElements.forEach((element) => scrollRevealObserver.observe(element));
} else {
  scrollRevealElements.forEach((element) => element.classList.add("scroll-reveal--visible"));
}

// Aplica um deslocamento sutil à imagem principal apenas em telas maiores e sem preferência por movimento reduzido.
const homeHeroImageFrame = document.querySelector(".home-hero-image-frame");
if (!prefersReducedMotion && window.matchMedia("(min-width: 761px)").matches) {
  let isHeroFrameUpdateQueued = false;
  window.addEventListener("scroll", () => {
    if (isHeroFrameUpdateQueued) return;
    isHeroFrameUpdateQueued = true;
    window.requestAnimationFrame(() => {
      const verticalOffset = Math.min(window.scrollY * 0.045, 30);
      homeHeroImageFrame.style.transform = `translateY(${verticalOffset}px)`;
      isHeroFrameUpdateQueued = false;
    });
  }, { passive: true });
}

// Referências e estado usados pela visualização ampliada da galeria.
const galleryLightboxDialog = document.querySelector(".gallery-lightbox-dialog");
const galleryLightboxImage = galleryLightboxDialog.querySelector("img");
const galleryLightboxCaption = galleryLightboxDialog.querySelector(".gallery-lightbox-caption");
const galleryLightboxCloseButton = galleryLightboxDialog.querySelector(".gallery-lightbox-close-button");
const galleryImageButtons = [...document.querySelectorAll(".event-gallery-image-button")];
let lastFocusedGalleryImageButton = null;

// Abre a foto selecionada, atualiza legenda e texto alternativo e transfere o foco para fechar.
galleryImageButtons.forEach((galleryImageButton) => {
  galleryImageButton.addEventListener("click", () => {
    const galleryImage = galleryImageButton.querySelector("img");
    const galleryImageCaption = galleryImageButton.querySelector(".event-gallery-image-caption");
    lastFocusedGalleryImageButton = galleryImageButton;
    galleryLightboxImage.src = galleryImage.currentSrc || galleryImage.src;
    galleryLightboxImage.alt = galleryImage.alt;
    galleryLightboxCaption.textContent = galleryImageCaption.firstChild.textContent.trim();
    galleryLightboxDialog.showModal();
    galleryLightboxCloseButton.focus();
  });
});

// Fecha a visualização pelo botão ou ao clicar no fundo do diálogo.
galleryLightboxCloseButton.addEventListener("click", () => galleryLightboxDialog.close());
galleryLightboxDialog.addEventListener("click", (dialogClickEvent) => {
  if (dialogClickEvent.target === galleryLightboxDialog) galleryLightboxDialog.close();
});
// Devolve o foco à foto que abriu a visualização quando ela é fechada.
galleryLightboxDialog.addEventListener("close", () => {
  lastFocusedGalleryImageButton?.focus();
});

// Informa no texto alternativo quando uma imagem não pode ser carregada.
document.querySelectorAll("img").forEach((imageElement) => {
  imageElement.addEventListener("error", () => {
    imageElement.alt = imageElement.alt ? `${imageElement.alt} (imagem ilustrativa indisponível)` : "";
  }, { once: true });
});

// Mantém o ano dos direitos autorais atualizado automaticamente.
document.querySelector("#copyright-year-display").textContent = String(new Date().getFullYear());
