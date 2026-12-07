
const SHEETDB_API = "https://sheetdb.io/api/v1/0h1eo0rbdc8iu";

const form = document.getElementById("recordForm");
const submitBtn = document.getElementById("submitBtn");
const formStatus = document.getElementById("formStatus");

const qrPlaceholder = document.getElementById("qrPlaceholder");
const qrContainer = document.getElementById("qrcode");
const recordResult = document.getElementById("recordResult");

document.getElementById("year").textContent =
  new Date().getFullYear();

function setStatus(message, type = "") {
  formStatus.textContent = message;
  formStatus.className = `form-status ${type}`;
}

function createRecordId() {
  return crypto.randomUUID();
}

// Check whether email already exists
async function findByEmail(email) {

  const params = new URLSearchParams({
    email: email
  });

  const response = await fetch(
    `${SHEETDB_API}/search?${params}`
  );

  if (!response.ok) {
    throw new Error("Could not check existing records.");
  }

  return await response.json();
}

// Save record to Google Sheets
async function saveRecord(record) {

  const response = await fetch(SHEETDB_API, {
    method: "POST",

    headers: {
      "Content-Type": "application/json"
    },

    body: JSON.stringify({
      data: [record]
    })
  });

  if (!response.ok) {
    throw new Error("Failed to save record.");
  }

  return await response.json();
}

// Create verification URL
function buildVerifyUrl(recordId) {

  const url = new URL(
    "verify.html",
    window.location.href
  );

  url.searchParams.set("id", recordId);

  return url.href;
}

// Generate QR code
function showQr(record) {

  const verifyUrl = buildVerifyUrl(record.record_id);

  qrContainer.innerHTML = "";

  new QRCode(qrContainer, {
    text: verifyUrl,
    width: 220,
    height: 220,
    colorDark: "#101827",
    colorLight: "#ffffff",
    correctLevel: QRCode.CorrectLevel.H
  });

  qrPlaceholder.hidden = true;
  recordResult.hidden = false;

  document.getElementById("resultName").textContent =
    record.full_name;

  document.getElementById("resultId").textContent =
    "Record ID: " + record.record_id;

  document.getElementById("verifyLink").href = verifyUrl;

  // Download QR code
  document.getElementById("downloadQr").onclick = () => {

    const canvas = qrContainer.querySelector("canvas");
    const image = qrContainer.querySelector("img");

    const dataUrl = canvas
      ? canvas.toDataURL("image/png")
      : image?.src;

    if (!dataUrl) return;

    const link = document.createElement("a");

    link.href = dataUrl;
    link.download = `veritag-${record.record_id}.png`;

    link.click();
  };
}

// Form submission
form.addEventListener("submit", async (event) => {

  event.preventDefault();

  if (!SHEETDB_API.startsWith("https://sheetdb.io/api/v1/")) {
    setStatus("Please configure your SheetDB API URL.", "error");
    return;
  }

  const formData = new FormData(form);

  const email = String(
    formData.get("email")
  ).trim().toLowerCase();

  const record = {

    record_id: createRecordId(),

    full_name: String(
      formData.get("full_name")
    ).trim(),

    email: email,

    phone: String(
      formData.get("phone")
    ).trim(),

    record_type: String(
      formData.get("record_type")
    ),

    notes: String(
      formData.get("notes")
    ).trim(),

    created_at: new Date().toISOString()

  };

  if (!record.full_name || !email) {
    setStatus("Complete the required fields.", "error");
    return;
  }

  submitBtn.disabled = true;

  submitBtn.querySelector("span").textContent =
    "Checking and saving...";

  setStatus("Checking existing records...");

  try {

    // Step 1: Check duplicate email
    const existingRecords = await findByEmail(email);

    if (!Array.isArray(existingRecords)) {
      throw new Error("Unexpected API response.");
    }

    if (existingRecords.length > 0) {

      setStatus(
        "This email is already registered.",
        "error"
      );

      return;
    }

    // Step 2: Save new record
    await saveRecord(record);

    // Step 3: Generate QR
    showQr(record);

    form.reset();

    setStatus(
      "Record saved successfully!",
      "success"
    );

  } catch (error) {

    console.error(error);

    setStatus(
      error.message || "Something went wrong.",
      "error"
    );

  } finally {

    submitBtn.disabled = false;

    submitBtn.querySelector("span").textContent =
      "Save record & generate QR";

  }

});
