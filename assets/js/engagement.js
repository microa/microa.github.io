/* Public guestbook: verified text messages and compact emoji reactions. */
(() => {
  "use strict";
  const book = document.getElementById("guestbook");
  if (!book) return;
  const api = book.dataset.api.replace(/\/+$/, "");
  const sitekey = book.dataset.turnstileSitekey;
  const form = document.getElementById("guestbook-form");
  const post = form.querySelector('button[type="submit"]');
  const bookStatus = document.getElementById("guestbook-status");
  const list = document.getElementById("guestbook-messages");
  const more = document.getElementById("guestbook-more");
  const quickStatus = document.getElementById("guestbook-reaction-status");
  const quickButtons = [...book.querySelectorAll("[data-guestbook-reaction]")];
  const reactionLabels = new Map(quickButtons.map(button => [button.dataset.guestbookReaction, button.title]));
  const reactionGroups = new WeakMap();
  let token = "", widget = null, nextBefore = null, posting = false;
  const fmt = new Intl.NumberFormat();
  const updatePost = () => {
    const disabled = !api || !token || posting;
    post.disabled = disabled;
    for (const button of quickButtons) button.disabled = disabled;
  };
  const request = async (path, method = "GET", data) => {
    const response = await fetch(api + path, {
      method, cache: "no-store",
      ...(data === undefined ? {} : {headers: {"Content-Type": "application/json"}, body: JSON.stringify(data)})
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Request failed.");
    return result;
  };
  function appendReaction(emoji) {
    let row = list.lastElementChild;
    if (!row || !reactionGroups.has(row)) {
      row = document.createElement("div");
      row.className = "guestbook-reaction-row";
      row.setAttribute("role", "group");
      row.setAttribute("aria-label", "Visitor emoji reactions");
      reactionGroups.set(row, new Map());
      list.append(row);
    }
    const group = reactionGroups.get(row);
    let reaction = group.get(emoji);
    if (!reaction) {
      const chip = document.createElement("span");
      chip.className = "guestbook-reaction-chip";
      chip.setAttribute("role", "img");
      const icon = document.createElement("span");
      icon.textContent = emoji;
      icon.setAttribute("aria-hidden", "true");
      const count = document.createElement("span");
      count.className = "guestbook-reaction-count";
      count.setAttribute("aria-hidden", "true");
      chip.append(icon, count);
      row.append(chip);
      reaction = {chip, count, total: 0};
      group.set(emoji, reaction);
    }
    reaction.total += 1;
    reaction.count.textContent = fmt.format(reaction.total);
    reaction.count.hidden = reaction.total === 1;
    reaction.chip.setAttribute("aria-label", reactionLabels.get(emoji) + ": " + reaction.total + " reaction" + (reaction.total === 1 ? "" : "s"));
  }
  function appendMessage(message) {
    if ((!message.name || message.name === "Anonymous") && reactionLabels.has(message.message)) {
      appendReaction(message.message);
      return;
    }
    const entry = document.createElement("article");
    entry.className = "guestbook-entry";
    const header = document.createElement("header");
    const name = document.createElement("strong");
    name.textContent = message.name || "Anonymous";
    const time = document.createElement("time");
    time.dateTime = message.created_at;
    time.textContent = new Date(message.created_at).toLocaleDateString(undefined, {year:"numeric", month:"short", day:"numeric"});
    const body = document.createElement("p");
    body.textContent = message.message; // Never inject guest HTML.
    header.append(name, time);
    entry.append(header, body);
    list.append(entry);
  }
  async function loadMessages(older = false) {
    more.disabled = true;
    try {
      const params = older && nextBefore ? "?before=" + encodeURIComponent(nextBefore) : "";
      const result = await request("/messages" + params);
      if (!older) list.replaceChildren();
      for (const message of result.messages) appendMessage(message);
      if (!older && result.messages.length === 0) {
        const empty = document.createElement("p");
        empty.className = "engagement-empty";
        empty.textContent = "No messages yet. Be the first to sign!";
        list.append(empty);
      }
      nextBefore = result.next_before;
      more.hidden = !nextBefore;
    } catch { bookStatus.textContent = "Guestbook messages are temporarily unavailable."; }
    finally { more.disabled = false; }
  }
  more.addEventListener("click", () => loadMessages(true));
  async function submitGuestbook(data, feedback, successText, resetForm = false) {
    if (posting || !token) return;
    posting = true;
    updatePost();
    feedback.textContent = "Posting…";
    try {
      await request("/messages", "POST", {...data, token});
      if (resetForm) form.reset();
      feedback.textContent = successText;
      await loadMessages();
    } catch (error) {
      feedback.textContent = error.message || "Unable to post. Please try again.";
    } finally {
      token = "";
      if (widget !== null) window.turnstile.reset(widget);
      posting = false;
      updatePost();
    }
  }
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const values = new FormData(form);
    submitGuestbook({name: values.get("name"), message: values.get("message"), website: values.get("website")}, bookStatus, "Thank you for signing!", true);
  });
  for (const button of quickButtons) {
    button.addEventListener("click", () => {
      const values = new FormData(form);
      submitGuestbook({name: "", message: button.dataset.guestbookReaction, website: values.get("website")}, quickStatus, "Reaction added!");
    });
  }
  if (!api) {
    bookStatus.textContent = "Guestbook is not connected yet.";
    return;
  }
  loadMessages();
  if (!sitekey) { bookStatus.textContent = "Posting is temporarily unavailable."; return; }
  const script = document.createElement("script");
  script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
  script.async = true;
  script.onload = () => {
    widget = window.turnstile.render("#guestbook-challenge", {
      sitekey,
      appearance: "interaction-only",
      size: form.clientWidth < 300 ? "compact" : "normal",
      theme: "auto",
      callback: (verified) => { token = verified; updatePost(); if (quickStatus.textContent === "Complete verification below to react.") quickStatus.textContent = ""; },
      "before-interactive-callback": () => { quickStatus.textContent = "Complete verification below to react."; },
      "expired-callback": () => { token = ""; updatePost(); },
      "error-callback": () => { token = ""; updatePost(); bookStatus.textContent = "Verification unavailable. Please refresh."; quickStatus.textContent = bookStatus.textContent; }
    });
  };
  script.onerror = () => { bookStatus.textContent = "Verification unavailable. Please refresh."; };
  document.head.append(script);
})();
