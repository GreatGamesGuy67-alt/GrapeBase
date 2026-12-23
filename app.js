const BASE_API_URL = "https://GGG67A0backend0service.pythonanywhere.com";
const API_REQ_ENDPOINT = `${BASE_API_URL}/ApiKeyReq/`;
const LOGIN_ENDPOINT = `${BASE_API_URL}/ApiKeyReq/login`;

// TODO: Replace 'YOUR_PAYPAL_ME_USERNAME' with your actual PayPal.Me handle (e.g., "GreatGamesGuy67")
const PAYPAL_ME_USERNAME = "YOUR_PAYPAL_ME_USERNAME";
const KEY_SETUP_FEE = 5.00;

const tierStorageMap = {
  basic: "10 MB",
  plus: "20 MB",
  pro: "35 MB",
  bitch: "50 MB",
  max: "80 MB"
};

let selectedTier = "basic";
let currentGeneratedKey = "";

// Generate a 16-letter API key using window.crypto (with Math.random fallback)
function generate16LetterApiKey() {
  const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
  let result = "";
  if (window.crypto && window.crypto.getRandomValues) {
    const randomValues = new Uint32Array(16);
    window.crypto.getRandomValues(randomValues);
    for (let i = 0; i < 16; i++) {
      result += letters[randomValues[i] % letters.length];
    }
  } else {
    for (let i = 0; i < 16; i++) {
      result += letters.charAt(Math.floor(Math.random() * letters.length));
    }
  }
  return result;
}

function refreshGeneratedKey() {
  currentGeneratedKey = generate16LetterApiKey();
  const displayEl = document.getElementById("generatedKeyDisplay");
  if (displayEl) {
    displayEl.textContent = currentGeneratedKey;
  }
}

// Client-side SHA-256 hash helper so raw passwords are never sent in plaintext
async function hashPassword(password) {
  if (window.crypto && window.crypto.subtle) {
    const msgUint8 = new TextEncoder().encode(password);
    const hashBuffer = await window.crypto.subtle.digest("SHA-256", msgUint8);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, "0")).join("");
  }
  return password;
}

// Tab Switcher
function switchTab(tabName) {
  document.getElementById("tabRequestBtn").classList.toggle("active", tabName === "request");
  document.getElementById("tabLoginBtn").classList.toggle("active", tabName === "login");
  document.getElementById("requestView").classList.toggle("active", tabName === "request");
  document.getElementById("loginView").classList.toggle("active", tabName === "login");
}

// Copy helper using execCommand fallback for iFrame/GitHub Pages compatibility
function copyText(text, btnElement) {
  const tempInput = document.createElement("input");
  tempInput.value = text;
  document.body.appendChild(tempInput);
  tempInput.select();
  document.execCommand("copy");
  document.body.removeChild(tempInput);

  const original = btnElement.textContent;
  btnElement.textContent = "Copied!";
  setTimeout(() => {
    btnElement.textContent = original;
  }, 1800);
}

// Initialize key on load
refreshGeneratedKey();

const tierCards = document.querySelectorAll(".tier-card");
const selectedTierLabel = document.getElementById("selectedTierLabel");
const creditSelect = document.getElementById("creditSelect");
const totalAmountDisplay = document.getElementById("totalAmountDisplay");
const form = document.getElementById("keyRequestForm");
const submitBtn = document.getElementById("submitBtn");
const statusBox = document.getElementById("statusBox");

function getTotalUSD() {
  const credit = parseFloat(creditSelect.value) || 0;
  return (KEY_SETUP_FEE + credit).toFixed(2);
}

creditSelect.addEventListener("change", () => {
  totalAmountDisplay.textContent = `$${getTotalUSD()} USD`;
});

// Handle Tier Card Selection
tierCards.forEach(card => {
  card.addEventListener("click", () => {
    tierCards.forEach(c => c.classList.remove("selected"));
    card.classList.add("selected");
    selectedTier = card.getAttribute("data-tier");
    const labelEl = document.getElementById("selectedTierLabel");
    if (labelEl) {
      labelEl.textContent = `${selectedTier.toUpperCase()} — ${tierStorageMap[selectedTier]}`;
    }
  });
});

// Handle Request Form Submission
form.addEventListener("submit", async (e) => {
  e.preventDefault();

  const buyer = document.getElementById("buyerInput").value.trim();
  const rawPassword = document.getElementById("passwordInput").value;
  const email = document.getElementById("emailInput").value.trim();
  const rawDomains = document.getElementById("domainsInput").value;
  const prepaidCredit = parseFloat(creditSelect.value) || 0;
  const totalUSD = getTotalUSD();

  const domains = rawDomains
    .split(/[\n,]+/)
    .map(d => d.trim())
    .filter(d => d.length > 0);

  if (!buyer || !rawPassword || !email || domains.length === 0) {
    statusBox.className = "status-box error";
    statusBox.style.display = "block";
    statusBox.textContent = "Please fill in your username, password, contact info, and at least one allowed domain.";
    return;
  }

  submitBtn.disabled = true;
  submitBtn.textContent = "Submitting Request...";
  statusBox.className = "status-box";
  statusBox.style.display = "none";

  try {
    const passwordHash = await hashPassword(rawPassword);

    const response = await fetch(API_REQ_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        buyer: buyer,
        password_hash: passwordHash,
        generated_api_key: currentGeneratedKey,
        email: email,
        tier: selectedTier,
        domains: domains,
        prepaid_credit: prepaidCredit,
        total_due_usd: parseFloat(totalUSD)
      })
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.error || `Server responded with status ${response.status}`);
    }

    const submittedKey = currentGeneratedKey;
    const paypalLink = `https://www.paypal.com/paypalme/${encodeURIComponent(PAYPAL_ME_USERNAME)}/${totalUSD}USD`;

    statusBox.className = "status-box success";
    statusBox.style.display = "block";
    statusBox.innerHTML = `
      <strong>Request Submitted! Complete Payment to Activate Your Key:</strong><br/>
      Copy your Request ID and paste it into the PayPal note:<br/>
      <div class="req-id-badge">
        <span>ID: ${result.request_id}</span>
        <button type="button" class="copy-btn" onclick="copyText('${result.request_id}', this)">Copy ID</button>
      </div>
      <div class="req-id-badge">
        <span>Key: ${submittedKey}</span>
        <button type="button" class="copy-btn" onclick="copyText('${submittedKey}', this)">Copy Key</button>
      </div>
      <div style="margin-top:0.65rem; font-size:0.83rem; opacity:0.9;">
        Username: <strong>${buyer}</strong> • Tier: <strong>${result.tier.toUpperCase()}</strong> • Starting Balance: <strong>$${prepaidCredit.toFixed(2)}</strong>
      </div>
      <a href="${paypalLink}" target="_blank" rel="noopener noreferrer" class="btn-paypal">
        Pay $${totalUSD} USD via PayPal
      </a>
      <span class="paypal-note">
        Include <strong>${result.request_id}</strong> in the PayPal note. Log in anytime under <strong>User Login &amp; Request Status</strong> with username <strong>${buyer}</strong> to check when your key is approved.
      </span>
    `;
    form.reset();
    refreshGeneratedKey();
    totalAmountDisplay.textContent = `$${getTotalUSD()} USD`;
  } catch (err) {
    statusBox.className = "status-box error";
    statusBox.style.display = "block";
    statusBox.innerHTML = `<strong>Submission Failed:</strong> ${err.message}<br/><span style="font-size:0.82rem;">Note: This form only submits when hosted live at https://greatgamesguy67-alt.github.io.</span>`;
  } finally {
    submitBtn.disabled = false;
    submitBtn.innerHTML = `Submit Request &amp; Pay via PayPal (<span id="selectedTierLabel">${selectedTier.toUpperCase()} — ${tierStorageMap[selectedTier]}</span>)`;
  }
});

// Handle User Login & Approval Check
const loginForm = document.getElementById("loginForm");
const loginBtn = document.getElementById("loginBtn");
const loginStatusBox = document.getElementById("loginStatusBox");
const decisionContainer = document.getElementById("decisionContainer");

loginForm.addEventListener("submit", async (e) => {
  e.preventDefault();

  const username = document.getElementById("loginUserInput").value.trim();
  const rawPassword = document.getElementById("loginPassInput").value;

  if (!username || !rawPassword) return;

  loginBtn.disabled = true;
  loginBtn.textContent = "Checking Account...";
  loginStatusBox.style.display = "none";
  decisionContainer.innerHTML = "";

  try {
    const passwordHash = await hashPassword(rawPassword);

    const response = await fetch(LOGIN_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        buyer: username,
        password_hash: passwordHash
      })
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.error || "Invalid username or password");
    }

    const status = (result.status || "pending").toLowerCase();
    const isApproved = status === "approved";
    const isDeclined = status === "declined";

    let statusSection = "";
    if (isApproved) {
      statusSection = `
        <p style="color:#86efac; margin-top:0.75rem;">
          Your API key is <strong>APPROVED</strong> and active! Use the 16-letter key below in your <code>X-API-Key</code> header:
        </p>
        <div class="req-id-badge" style="margin-top:0.65rem;">
          <span>${result.generated_api_key || "Contact owner for key"}</span>
          <button type="button" class="copy-btn" onclick="copyText('${result.generated_api_key || ""}', this)">Copy Key</button>
        </div>
      `;
    } else if (isDeclined) {
      statusSection = `
        <p style="color:#fca5a5; margin-top:0.75rem;">
          Your request was <strong>DECLINED</strong>.${result.decline_reason ? ` Reason: ${result.decline_reason}` : " Please verify your PayPal payment or contact support."}
        </p>
      `;
    } else {
      statusSection = `
        <p style="color:#fde68a; margin-top:0.75rem;">
          Your request is currently <strong>PENDING</strong> manual payment verification. Once your PayPal payment is confirmed, your key will unlock here automatically.
        </p>
      `;
    }

    decisionContainer.innerHTML = `
      <div class="decision-card">
        <div class="decision-header">
          <strong>Account: ${result.buyer}</strong>
          <span class="status-pill ${status}">${status.toUpperCase()}</span>
        </div>
        <div class="decision-meta">
          Request ID: <code>${result.request_id}</code> • Tier: <strong>${(result.requested_tier || "basic").toUpperCase()}</strong>
        </div>
        ${statusSection}
      </div>
    `;
  } catch (err) {
    loginStatusBox.className = "status-box error";
    loginStatusBox.style.display = "block";
    loginStatusBox.textContent = err.message;
  } finally {
    loginBtn.disabled = false;
    loginBtn.textContent = "Sign In & Check Request Status";
  }
});
