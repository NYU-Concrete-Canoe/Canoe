const app = document.querySelector(".app");
const main = document.querySelector("#main");
const menuButton = document.querySelector(".menu-button");
const mobileMenu = document.querySelector(".mobile-menu");
const brandImage = document.querySelector(".brand img");
const navButtons = Array.from(document.querySelectorAll(".nav-links button"));
const sections = navButtons.map((button) => button.dataset.action);
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
let currentSection;
let transitionTimer;
let revealObserver;

function sectionFromUrl() {
  const section = new URLSearchParams(location.hash.slice(1)).get("page");
  return sections.includes(section) ? section : "about";
}

function setMenu(open) {
  mobileMenu.classList.toggle("open", open);
  menuButton.setAttribute("aria-expanded", open);
  menuButton.querySelector("span").textContent = open ? "Close" : "Menu";
  menuButton.querySelector("i").classList.toggle("open", open);
}

function observeReveals() {
  revealObserver?.disconnect();
  if ("IntersectionObserver" in window) {
    revealObserver = new IntersectionObserver((entries, observer) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      }
    }, { threshold: 0.08, rootMargin: "0px 0px -8% 0px" });
  }

  for (const element of main.querySelectorAll(".reveal")) {
    if (revealObserver) revealObserver.observe(element);
    else element.classList.add("is-visible");
  }
}

function renderSection(section) {
  currentSection = section;
  main.replaceChildren(document.getElementById(section + "-page").content.cloneNode(true));
  const inverted = ["about", "engineering", "sponsors", "contact"].includes(section);
  brandImage.src = inverted ? "./nyu-concrete-canoe-logo-inverted.png" : "./nyu-concrete-canoe-logo.png";

  for (const button of navButtons) {
    const active = button.dataset.action === section;
    button.classList.toggle("active", active);
    if (active) button.setAttribute("aria-current", "page");
    else button.removeAttribute("aria-current");
  }

  observeReveals();
}

function navigate(section) {
  setMenu(false);
  clearTimeout(transitionTimer);

  if (section === currentSection) {
    app.classList.remove("page-out");
    window.scrollTo({ top: 0, behavior: "smooth" });
    return;
  }

  function showSection() {
    const url = new URL(location.href);
    url.hash = section === "about" ? "" : "page=" + section;
    history.pushState(null, "", url);
    renderSection(section);
    window.scrollTo({ top: 0, behavior: "instant" });
    app.classList.remove("page-out");
  }

  if (reduceMotion.matches) {
    showSection();
  } else {
    app.classList.add("page-out");
    transitionTimer = setTimeout(showSection, 380);
  }
}

function selectBoat(button) {
  const tabs = button.closest(".boat-tabs");
  if (button.getAttribute("aria-pressed") === "true") return;
  for (const tab of tabs.querySelectorAll("button")) {
    tab.classList.toggle("active", tab === button);
    tab.setAttribute("aria-pressed", tab === button);
  }

  const display = document.getElementById(button.dataset.boat);
  main.querySelector(".boat-display").replaceWith(display.content.cloneNode(true));
}

app.addEventListener("click", (event) => {
  const boat = event.target.closest("button[data-boat]");
  if (boat) {
    selectBoat(boat);
    return;
  }

  const control = event.target.closest("[data-action]");
  if (!control) return;

  const action = control.dataset.action;
  if (sections.includes(action)) navigate(action);
  else if (action === "menu") setMenu(menuButton.getAttribute("aria-expanded") !== "true");
  else if (action === "mission") document.querySelector("#mission")?.scrollIntoView({ behavior: "smooth" });
  else if (action === "skip") {
    event.preventDefault();
    main.focus();
  } else if (action === "send-another") {
    const form = document.getElementById("contact-page").content.querySelector("form");
    control.closest(".success-card").replaceWith(form.cloneNode(true));
  }
});

app.addEventListener("error", (event) => {
  const image = event.target;
  if (!image.matches?.("img[data-sponsor-logo]")) return;

  const fallback = document.getElementById("sponsor-fallback").content.cloneNode(true);
  const name = image.alt.replace(/ logo$/, "");
  fallback.querySelector("[role=img]").setAttribute("aria-label", name + " logo unavailable");
  fallback.querySelector("span").textContent = name;
  image.replaceWith(fallback);
}, true);

main.addEventListener("submit", async (event) => {
  const form = event.target;
  if (!form.matches(".contact-page form")) return;
  event.preventDefault();

  const button = form.querySelector('button[type="submit"]');
  const label = button.firstChild;
  if (button.disabled) return;

  const data = new FormData(form);
  data.set("subject", "Website inquiry: " + (data.get("interest") || "NYU Concrete Canoe"));
  button.disabled = true;
  label.textContent = "Sending… ";
  form.querySelector("[role=alert]")?.remove();

  try {
    const response = await fetch(form.action, {
      method: "POST",
      headers: { Accept: "application/json" },
      body: data,
    });
    const result = await response.json();
    if (!response.ok || !result.success) throw new Error("Submission failed");

    const success = document.getElementById("contact-success");
    form.replaceWith(success.content.cloneNode(true));
  } catch {
    const message = document.createElement("p");
    message.setAttribute("role", "alert");
    message.textContent = "Your message could not be sent. Try again or email the team directly.";
    button.before(message);
  } finally {
    button.disabled = false;
    label.textContent = "Send message ";
  }
});

window.addEventListener("keydown", (event) => {
  if (event.key === "Escape") setMenu(false);
});

function restoreSection() {
  clearTimeout(transitionTimer);
  setMenu(false);
  app.classList.remove("page-out");
  const section = sectionFromUrl();
  if (section !== currentSection) renderSection(section);
}

window.addEventListener("popstate", restoreSection);
window.addEventListener("hashchange", restoreSection);
renderSection(sectionFromUrl());
