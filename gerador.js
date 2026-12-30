(() => {
  const inviteUrlInput = document.getElementById("invite-url");
  const guestList = document.getElementById("guest-list");
  const generatedList = document.getElementById("generated-list");
  const statusMessage = document.getElementById("status-message");
  const copyAllButton = document.getElementById("copy-all");
  const storageKey = "roberto-olga-sapphire-invite-url";
  let inviteCount = 0;
  let generatedLinks = [];

  const isFile = window.location.protocol === "file:";
  const defaultInviteUrl = isFile
    ? new URL("./index.html", window.location.href).href
    : new URL("/", window.location.origin).href;

  function normalizeInitialInviteUrl(rawValue) {
    const trimmed = (rawValue || "").trim();
    if (!trimmed) return defaultInviteUrl;
    if (isFile) {
      try {
        const parsed = new URL(trimmed, window.location.href);
        if (parsed.protocol === "file:" && parsed.pathname.endsWith("/")) {
          parsed.pathname = `${parsed.pathname}index.html`;
          return parsed.href;
        }
      } catch {
        return defaultInviteUrl;
      }
    }
    return trimmed;
  }

  const savedUrl = (() => {
    try {
      return localStorage.getItem(storageKey);
    } catch {
      return "";
    }
  })();
  inviteUrlInput.value = normalizeInitialInviteUrl(savedUrl);

  function setStatus(message, isError) {
    statusMessage.textContent = message;
    statusMessage.classList.toggle("error", Boolean(isError));
  }

  function makeField(labelText, placeholder, index, optional) {
    const label = document.createElement("label");
    label.className = "form-field";
    const input = document.createElement("input");
    input.type = "text";
    input.maxLength = 80;
    input.placeholder = placeholder;
    input.autocomplete = "name";
    input.dataset.nameIndex = String(index);
    if (index < 2 && !optional) input.required = true;
    label.append(document.createTextNode(labelText + (optional ? " (opcional)" : "")), input);
    return label;
  }

  function formatGuestsGreeting(names) {
    if (names.length === 1) return names[0];
    if (names.length === 2) return `${names[0]} e ${names[1]}`;
    return `${names.slice(0, -1).join(", ")} e ${names[names.length - 1]}`;
  }

  function getBaseUrl() {
    const raw = inviteUrlInput.value.trim();
    if (!raw) throw new Error("Informe o endereço publicado da página do convite.");
    let url;
    try {
      url = new URL(raw, window.location.href);
    } catch {
      throw new Error("O endereço do convite não é válido.");
    }
    if (url.protocol !== "https:" && url.protocol !== "http:" && url.protocol !== "file:") {
      throw new Error("Use um endereço HTTPS, HTTP ou um arquivo local.");
    }
    if (url.protocol === "file:" && url.pathname.endsWith("/")) {
      url.pathname = `${url.pathname}index.html`;
    }
    url.search = "";
    url.hash = "";
    return url;
  }

  function evaluateCard(card) {
    const nameInputs = [...card.querySelectorAll("[data-name-index]")];
    const names = nameInputs.map((input) => input.value.trim()).filter(Boolean);
    const table = card.querySelector("[data-table]").value.trim();

    if (!names.length) {
      return { ready: false, missingName2: false, names, table, url: "", shareText: "", error: "" };
    }

    const url = getBaseUrl();
    url.searchParams.delete("nome");
    names.forEach((name) => url.searchParams.append("nome", name));
    if (table) url.searchParams.set("mesa", table);

    const missingName2 = names.length < 2;
    const greeting = formatGuestsGreeting(names);
    const shareText = `Olá! ${greeting}, Com muita alegria convidamos para as nossas Bodas de Safira(14 de Fevereiro de 2027). Aqui está o seu convite: ${url.href}`;

    return {
      ready: !missingName2,
      missingName2,
      names,
      table,
      url: url.href,
      shareText,
      error: ""
    };
  }

  function buildCardPreviewBox(card) {
    const box = document.createElement("div");
    box.className = "card-preview-box";
    box.style.marginTop = "16px";
    box.style.padding = "16px";
    box.style.borderRadius = "14px";
    box.style.background = "rgba(20, 40, 75, .06)";

    const note = document.createElement("p");
    note.className = "card-preview-note";
    note.style.margin = "0 0 12px";
    note.style.fontSize = "13px";
    note.style.color = "var(--muted)";
    note.style.overflowWrap = "anywhere";

    const actions = document.createElement("div");
    actions.className = "generated-item-actions";

    const whatsappLink = document.createElement("a");
    whatsappLink.className = "whatsapp-link";
    whatsappLink.target = "_blank";
    whatsappLink.rel = "noopener noreferrer";
    whatsappLink.textContent = "Enviar WhatsApp";

    const copyButton = document.createElement("button");
    copyButton.type = "button";
    copyButton.textContent = "Copiar link";

    copyButton.addEventListener("click", async () => {
      try {
        const state = evaluateCard(card);
        if (!state.url) return;
        await copyText(state.shareText);
        setStatus(state.missingName2 ? "Link parcial copiado." : "Mensagem e link copiados.", false);
      } catch (error) {
        setStatus(error.message, true);
      }
    });

    actions.append(whatsappLink, copyButton);
    box.append(note, actions);
    card.append(box);
    return { box, note, whatsappLink, copyButton };
  }

  function updateCardPreview(card) {
    const ui = card._previewUI;
    if (!ui) return null;

    try {
      const state = evaluateCard(card);
      if (!state.names.length) {
        ui.box.hidden = true;
        return null;
      }

      ui.box.hidden = false;
      if (state.missingName2) {
        ui.note.innerHTML = "";
        const warn = document.createElement("span");
        warn.textContent = "⚠ Falta pelo menos o Nome 2. ";
        const urlSpan = document.createElement("span");
        urlSpan.textContent = state.url;
        ui.note.append(warn, urlSpan);
      } else {
        ui.note.textContent = state.shareText;
      }

      ui.whatsappLink.href = `https://wa.me/?text=${encodeURIComponent(state.shareText)}`;
      ui.copyButton.disabled = !state.url;
      return state;
    } catch (error) {
      ui.box.hidden = false;
      ui.note.textContent = `⚠ ${error.message}`;
      ui.whatsappLink.removeAttribute("href");
      ui.copyButton.disabled = true;
      return { error: error.message };
    }
  }

  function addInviteCard(shouldFocus = true) {
    inviteCount += 1;
    const card = document.createElement("article");
    card.className = "guest-form-card";
    card.dataset.invite = String(inviteCount);

    const header = document.createElement("div");
    header.className = "guest-form-header";
    const title = document.createElement("span");
    title.textContent = `Convite ${inviteCount}`;
    const removeButton = document.createElement("button");
    removeButton.className = "remove-button";
    removeButton.type = "button";
    removeButton.textContent = "Remover";
    removeButton.setAttribute("aria-label", `Remover convite ${inviteCount}`);
    removeButton.addEventListener("click", () => {
      card.remove();
      refreshGeneratedLinks();
      if (!guestList.children.length) addInviteCard();
      setStatus("Convite removido.", false);
    });
    header.append(title, removeButton);

    const names = document.createElement("div");
    names.className = "name-fields";
    names.append(
      makeField("Nome 1", "Ex.: Maria Silva", 0, false),
      makeField("Nome 2", "Ex.: João Silva", 1, false),
      makeField("Nome 3", "Ex.: Ana Silva", 2, true),
      makeField("Nome 4", "Ex.: Pedro Silva", 3, true)
    );
    const tableLabel = document.createElement("label");
    tableLabel.className = "form-field table-field";
    tableLabel.append(document.createTextNode("Mesa"));
    const tableInput = document.createElement("input");
    tableInput.type = "text";
    tableInput.maxLength = 80;
    tableInput.placeholder = "Número ou nome. Ex.: 5 ou Rosas";
    tableInput.dataset.table = "true";
    tableLabel.append(tableInput);

    card.append(header, names, tableLabel);
    card._previewUI = buildCardPreviewBox(card);
    guestList.append(card);

    if (shouldFocus) card.querySelector("input").focus();
    refreshGeneratedLinks();
  }

  function refreshGeneratedLinks() {
    generatedLinks = [];
    let validationError = "";

    for (const card of guestList.querySelectorAll(".guest-form-card")) {
      const state = updateCardPreview(card);
      if (!state) continue;
      if (state.error) {
        generatedLinks = [];
        validationError = state.error;
        break;
      }
      if (state.ready) generatedLinks.push(state);
    }

    copyAllButton.disabled = generatedLinks.length === 0;
    generatedList.replaceChildren();
    for (const link of generatedLinks) generatedList.append(createGeneratedItem(link));
    if (validationError) setStatus(validationError, true);
  }

  function createGeneratedItem(link) {
    const item = document.createElement("article");
    item.className = "generated-item";
    const heading = document.createElement("h3");
    heading.textContent = link.names.join(" · ");
    const urlElement = document.createElement("span");
    urlElement.className = "generated-url";
    urlElement.textContent = link.shareText;
    const actions = document.createElement("div");
    actions.className = "generated-item-actions";

    const copyButton = document.createElement("button");
    copyButton.type = "button";
    copyButton.textContent = "Copiar link";
    copyButton.addEventListener("click", async () => {
      try {
        await copyText(link.shareText);
        setStatus("Mensagem e link copiados.", false);
      } catch (error) {
        setStatus(error.message, true);
      }
    });

    const share = document.createElement("a");
    share.className = "whatsapp-link";
    share.href = `https://wa.me/?text=${encodeURIComponent(link.shareText)}`;
    share.target = "_blank";
    share.rel = "noopener noreferrer";
    share.textContent = "Enviar WhatsApp";
    actions.append(copyButton, share);
    item.append(heading, urlElement, actions);
    return item;
  }

  async function copyText(text) {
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
    if (!copied) throw new Error("Não foi possível copiar o link neste navegador.");
  }

  document.getElementById("add-invite").addEventListener("click", () => {
    addInviteCard();
    setStatus("", false);
  });
  copyAllButton.addEventListener("click", async () => {
    try {
      await copyText(generatedLinks.map((link) => link.shareText).join("\n\n"));
      setStatus("Todas as mensagens e links foram copiados.", false);
    } catch (error) {
      setStatus(error.message, true);
    }
  });

  guestList.addEventListener("input", () => {
    refreshGeneratedLinks();
    setStatus("", false);
  });
  inviteUrlInput.addEventListener("input", () => {
    try {
      localStorage.setItem(storageKey, inviteUrlInput.value.trim());
    } catch {
      setStatus("Não foi possível guardar o endereço neste aparelho.", true);
    }
    refreshGeneratedLinks();
  });

  for (let index = 0; index < 3; index += 1) addInviteCard(false);
  guestList.querySelector("input").focus();
})();
