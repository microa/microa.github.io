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
  const counters = new Map();
  let token = "", widget = null, nextBefore = null, posting = false;
  const fmt = new Intl.NumberFormat();
  const updatePost = () => { post.disabled = !api || !token || posting; };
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
  function appendMessage(message) {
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
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (posting || !token) return;
    const values = new FormData(form);
    posting = true;
    updatePost();
    bookStatus.textContent = "Posting…";
    try {
      await request("/messages", "POST", {name: values.get("name"), message: values.get("message"), website: values.get("website"), token});
      form.reset();
      bookStatus.textContent = "Thank you for signing!";
      await loadMessages();
    } catch (error) {
      bookStatus.textContent = error.message || "Unable to post. Please try again.";
    } finally {
      token = "";
      if (widget !== null) window.turnstile.reset(widget);
      posting = false;
      updatePost();
    }
  });
  if (!api) {
    status.textContent = "Like counts are not connected yet.";
    bookStatus.textContent = "Guestbook is not connected yet.";
    return;
  }
  loadLikes();
  loadMessages();
  window.addEventListener("focus", loadLikes);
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
      callback: (verified) => { token = verified; updatePost(); },
      "expired-callback": () => { token = ""; updatePost(); },
      "error-callback": () => { token = ""; updatePost(); bookStatus.textContent = "Verification unavailable. Please refresh."; }
    });
  };
  script.onerror = () => { bookStatus.textContent = "Verification unavailable. Please refresh."; };
  document.head.append(script);
})();
