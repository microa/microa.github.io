/* Global counters: each click is a new vote. No cookies or per-visitor caps. */
(() => {
  "use strict";
  const book = document.getElementById("guestbook");
  if (!book) return;
  const api = book.dataset.api.replace(/\/+$/, "");
  const sitekey = book.dataset.turnstileSitekey;
  const status = document.getElementById("engagement-status");
  const form = document.getElementById("guestbook-form");
  const post = form.querySelector('button[type="submit"]');
  const bookStatus = document.getElementById("guestbook-status");
  const list = document.getElementById("guestbook-messages");
  const more = document.getElementById("guestbook-more");
  const quickStatus = document.getElementById("guestbook-reaction-status");
  const quickButtons = [...book.querySelectorAll("[data-guestbook-reaction]")];
  const reactionLabels = new Map(quickButtons.map(button => [button.dataset.guestbookReaction, button.title]));
  const reactionGroups = new WeakMap();
  const counters = new Map();
  const challenges = new Map();
  const visitor = (() => {
    if (!window.crypto?.randomUUID) return "";
    const key = "homepage-challenge-visitor-v1";
    const valid = value => /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(value || "");
    try {
      const current = window.localStorage.getItem(key);
      if (valid(current)) return current;
      const created = window.crypto.randomUUID();
      window.localStorage.setItem(key, created);
      return created;
    } catch { return window.crypto.randomUUID(); }
  })();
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
  const render = (counter) => {
    counter.label.textContent = counter.loaded ? fmt.format(counter.confirmed + counter.pending) : "–";
  };
  function renderChallenge(id, counter) {
    counter.label.textContent = counter.loaded ? fmt.format(counter.count) : "–";
    counter.button.disabled = !counter.loaded || counter.pending;
    counter.button.setAttribute("aria-pressed", String(counter.active));
    const action = counter.active ? "Click again to cancel" : "Disagree / challenge";
    counter.button.title = action;
    counter.button.setAttribute("aria-label", action + ": " + id.replace(/-/g, " ") + ", " + counter.count + " disagreements");
  }
  function showChallengeHint(counter, text) {
    counter.hint.textContent = text;
    counter.hint.hidden = false;
    window.clearTimeout(counter.hintTimer);
    counter.hintTimer = window.setTimeout(() => { counter.hint.hidden = true; }, 2500);
  }
  async function loadChallenges() {
    if (!visitor || !api) return;
    const versions = new Map([...challenges].map(([id, counter]) => [id, counter.version]));
    try {
      const {counts, active} = await request("/challenges/status", "POST", {visitor});
      if (!counts || !Array.isArray(active)) throw Error("Invalid disagreement response.");
      const selected = new Set(active);
      for (const [id, counter] of challenges) {
        if (counter.pending || counter.version !== versions.get(id)) continue;
        counter.count = counts[id] || 0;
        counter.active = selected.has(id);
        counter.loaded = true;
        renderChallenge(id, counter);
      }
    } catch {
      for (const counter of challenges.values()) {
        if (!counter.loaded) counter.button.title = "Disagreement count temporarily unavailable";
      }
    }
  }
  function addChallenge(host, id) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "engagement-challenge";
    const icon = document.createElement("span");
    icon.textContent = "👎";
    icon.setAttribute("aria-hidden", "true");
    const label = document.createElement("span");
    label.className = "like-count";
    label.textContent = "–";
    const hint = document.createElement("span");
    hint.className = "engagement-challenge-hint";
    hint.hidden = true;
    hint.setAttribute("aria-hidden", "true");
    button.append(icon, label, hint);
    host.append(button);
    const counter = {button, label, hint, hintTimer: null, count: 0, active: false, loaded: false, pending: false, version: 0};
    challenges.set(id, counter);
    renderChallenge(id, counter);
    button.addEventListener("click", async () => {
      if (!counter.loaded || counter.pending || !visitor) return;
      counter.pending = true;
      counter.version += 1;
      renderChallenge(id, counter);
      let refresh = false;
      try {
        const response = await request("/challenges/" + encodeURIComponent(id), "POST", {visitor, active: !counter.active});
        counter.count = response.count;
        counter.active = response.active;
        showChallengeHint(counter, counter.active ? "Click again to cancel" : "Disagreement cancelled");
      } catch {
        showChallengeHint(counter, "Could not confirm. Try again.");
        refresh = true;
      } finally {
        counter.pending = false;
        counter.version += 1;
        renderChallenge(id, counter);
        if (refresh) loadChallenges();
      }
    });
  }
  for (const host of document.querySelectorAll("[data-like-id]")) {
    const id = host.dataset.likeId;
    const button = document.createElement("button");
    button.type = "button";
    button.disabled = true;
    button.title = "Give this item a like";
    button.setAttribute("aria-label", "Like " + id.replace(/-/g, " "));
    const icon = document.createElement("span");
    icon.textContent = "👍";
    icon.setAttribute("aria-hidden", "true");
    const label = document.createElement("span");
    label.className = "like-count";
    label.textContent = "–";
    button.append(icon, label);
    host.append(button);
    addChallenge(host, id);
    const counter = {button, label, confirmed: 0, pending: 0, loaded: false, chain: Promise.resolve()};
    counters.set(id, counter);
    button.addEventListener("click", () => {
      counter.pending += 1;
      render(counter);
      button.classList.add("is-pressed");
      window.setTimeout(() => button.classList.remove("is-pressed"), 120);
      counter.chain = counter.chain.then(async () => {
        try {
          const result = await request("/likes/" + encodeURIComponent(id), "POST", {});
          counter.confirmed = Math.max(counter.confirmed, result.count);
          status.textContent = "";
        } catch {
          status.textContent = "A like could not be confirmed. Refresh the page to see the latest count.";
        } finally {
          counter.pending -= 1;
          render(counter);
        }
      });
    });
  }
  async function loadLikes() {
    try {
      const {counts} = await request("/likes");
      for (const [id, counter] of counters) {
        if (counter.pending === 0) counter.confirmed = counts[id] || 0;
        counter.loaded = true;
        counter.button.disabled = false;
        render(counter);
      }
    } catch { status.textContent = "Like counts are temporarily unavailable."; }
  }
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
    status.textContent = "Like counts are not connected yet.";
    bookStatus.textContent = "Guestbook is not connected yet.";
    return;
  }
  loadLikes();
  loadChallenges();
  loadMessages();
  window.addEventListener("focus", () => { loadLikes(); loadChallenges(); });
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
