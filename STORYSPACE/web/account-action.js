/**
 * Account-action pages (verify-email.html / reset-password.html): the
 * landing pages for the single-use links the backend emails out
 * (POST /api/auth/verify-email/confirm, /api/auth/password-reset/confirm).
 *
 * The raw token arrives in the query string, so the page reads it once,
 * strips it from the address bar/history immediately, and never stores
 * or logs it. Pages carry `referrer: no-referrer` and `robots: noindex`.
 * Confirmation is an explicit button press, so mail scanners that
 * prefetch links cannot burn the single-use token.
 */
(function attach(root, factory) {
  "use strict";
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.StoryspaceAccountAction = api;
})(typeof window !== "undefined" ? window : globalThis, function createAccountAction() {
  "use strict";

  /** Backend tokens are 32 random bytes, base64url without padding. */
  function tokenFromSearch(search) {
    let token = "";
    try { token = new URLSearchParams(String(search || "")).get("token") || ""; } catch { return ""; }
    token = token.trim();
    return /^[A-Za-z0-9_-]{20,200}$/.test(token) ? token : "";
  }

  /** Mirrors the backend 8–72 rule plus the confirm-field match. */
  function passwordProblem(password, confirmation) {
    const pw = String(password || "");
    if (pw.length < 8 || pw.length > 72) return "Password must be 8–72 characters.";
    if (pw !== String(confirmation || "")) return "The two passwords do not match.";
    return "";
  }

  /**
   * Honest confirm-failure copy. Invalid/expired/used links answer 401
   * with a specific server message; only that known wording is shown,
   * anything else stays generic so internals never leak to the page.
   */
  function confirmErrorMessage(status, serverMessage) {
    const msg = String(serverMessage || "");
    if ((status === 400 || status === 401) && /link is invalid|expired or was already used/i.test(msg)) {
      return msg.trim();
    }
    if (status === 429) return "Too many attempts. Wait a few minutes and try again.";
    if (status === 503) return "Accounts are not configured on this server yet, so this link cannot be completed right now.";
    return "Something went wrong. Check your connection and try again — the link stays valid until it is used or expires.";
  }

  /** Password-reset request outcome (enumeration-safe 202, honest 503). */
  function resetRequestMessage(status) {
    if (status === 200 || status === 202) {
      return "If an account exists for this email, a password reset link is on its way. It expires in 60 minutes.";
    }
    if (status === 429) return "Too many reset requests. Wait a while and try again.";
    if (status === 503) return "Password reset email is not connected yet, so no link was sent. Try again once email is set up.";
    return "The reset request could not be sent. Check your connection and try again.";
  }

  /** Verification resend outcome for a signed-in account. */
  function verifyRequestMessage(status) {
    if (status === 200 || status === 202) {
      return "Verification email sent — the link expires in 48 hours.";
    }
    if (status === 429) return "Too many verification requests. Wait a while and try again.";
    if (status === 503) return "Verification email is not connected yet, so nothing was sent.";
    return "The verification request could not be sent. Check your connection and try again.";
  }

  function apiRoot(doc, win) {
    const configured = String(win.STORYSPACE_API_ROOT ||
      doc.querySelector('meta[name="storyspace-api-root"]')?.content || "").trim();
    const resolved = win.StoryspaceApiRuntime?.resolve({
      configured, hostname: win.location.hostname, protocol: win.location.protocol,
      origin: win.location.origin, native: false,
    });
    return resolved?.root || null;
  }

  /**
   * Wire a landing page. `kind` is "verify" or "reset"; the page provides
   * #actionForm, #actionStatus, #actionSubmit and (reset only)
   * #newPassword / #confirmPassword. Returns the captured token state
   * for tests; in the browser the token lives only in this closure.
   */
  function init(kind, doc, win) {
    doc = doc || document; win = win || window;
    const token = tokenFromSearch(win.location.search);
    // Strip the token from the address bar and history before anything
    // else can copy, bookmark or refer it onwards.
    try { win.history.replaceState(null, "", win.location.pathname); } catch {}
    const status = doc.querySelector("#actionStatus");
    const submit = doc.querySelector("#actionSubmit");
    const form = doc.querySelector("#actionForm");
    if (!token) {
      if (status) status.textContent = "This link is missing its code. Open the newest email from StorySpace and use its link, or request a fresh one from the app.";
      if (submit) submit.disabled = true;
      return { hasToken: false };
    }
    if (!form) return { hasToken: true };
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      let body = { token };
      if (kind === "reset") {
        const problem = passwordProblem(doc.querySelector("#newPassword")?.value,
          doc.querySelector("#confirmPassword")?.value);
        if (problem) { status.textContent = problem; return; }
        body = { token, newPassword: doc.querySelector("#newPassword").value };
      }
      const root = apiRoot(doc, win);
      if (!root) { status.textContent = confirmErrorMessage(503, ""); return; }
      submit.disabled = true;
      status.textContent = kind === "reset" ? "Setting your new password…" : "Verifying your email…";
      try {
        const response = await win.fetch(root + "/auth/" +
          (kind === "reset" ? "password-reset/confirm" : "verify-email/confirm"), {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
          referrerPolicy: "no-referrer",
        });
        if (!response.ok) {
          let message = "";
          try { message = (await response.json())?.error || ""; } catch {}
          status.textContent = confirmErrorMessage(response.status, message);
          // A dead link stays dead; only transient failures may retry.
          if (response.status !== 400 && response.status !== 401) submit.disabled = false;
          return;
        }
        status.textContent = kind === "reset"
          ? "Password updated. Every old session was signed out — sign in with your new password."
          : "Email verified. Your StorySpace account is all set.";
        form.querySelectorAll("input").forEach((input) => { input.value = ""; input.disabled = true; });
        const done = doc.querySelector("#actionDone");
        if (done) done.hidden = false;
      } catch {
        status.textContent = confirmErrorMessage(0, "");
        submit.disabled = false;
      }
    });
    return { hasToken: true };
  }

  return Object.freeze({
    tokenFromSearch, passwordProblem, confirmErrorMessage,
    resetRequestMessage, verifyRequestMessage, init,
  });
});
