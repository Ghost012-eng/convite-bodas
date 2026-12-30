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
    ? new URL("../convite/index.html", window.location.href).href
    : new URL("/convite/", window.location.origin).href;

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
    guestList.append(card);
    if (shouldFocus) card.querySelector("input").focus();
    refreshGeneratedLinks();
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

  function buildLink(card) {
    const nameInputs = [...card.querySelectorAll("[data-name-index]")];
    if (!nameInputs[0].value.trim() || !nameInputs[1].value.trim()) return null;
    const names = nameInputs
      .map((input) => input.value.trim())
      .filter(Boolean);
    if (names.length < 2) return null;
    const url = getBaseUrl();
    const table = card.querySelector("[data-table]").value.trim();
    url.searchParams.delete("nome");
    names.forEach((name) => url.searchParams.append("nome", name));
    if (table) url.searchParams.set("mesa", table);
    return { names, table, url: url.href };
  }

  function refreshGeneratedLinks() {
    generatedLinks = [];
    let validationError = "";
    for (const card of guestList.querySelectorAll(".guest-form-card")) {
      try {
        const link = buildLink(card);
        if (link) generatedLinks.push(link);
      } catch (error) {
        generatedLinks = [];
        validationError = error.message;
        break;
      }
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
    urlElement.textContent = link.url;
    const actions = document.createElement("div");
    actions.className = "generated-item-actions";

    const copyButton = document.createElement("button");
    copyButton.type = "button";
    copyButton.textContent = "Copiar link";
    copyButton.addEventListener("click", async () => {
      try {
        await copyText(link.url);
        setStatus("Link copiado.", false);
      } catch (error) {
        setStatus(error.message, true);
      }
    });

    const share = document.createElement("a");
    share.className = "whatsapp-link";
    share.href = `https://wa.me/?text=${encodeURIComponent(`Olá! Este é o convite para as Bodas de Safira de Roberto e Olga, em 14 de fevereiro de 2027: ${link.url}`)}`;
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
      await copyText(generatedLinks.map((link) => link.url).join("\n"));
      setStatus("Todos os links foram copiados.", false);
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