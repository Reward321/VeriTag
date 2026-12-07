
const SHEETDB_API = "https://sheetdb.io/api/v1/0h1eo0rbdc8iu";

const title = document.getElementById("verifyTitle");
const message = document.getElementById("verifyMessage");
const loader = document.getElementById("loader");

const detailsList = document.getElementById("detailsList");
const symbol = document.getElementById("verifySymbol");
const footnote = document.getElementById("verifyFootnote");

document.getElementById("year").textContent =
  new Date().getFullYear();

// Display error
function showError(heading, description) {

  loader.hidden = true;

  symbol.textContent = "!";

  symbol.classList.add("error-symbol");

  title.textContent = heading;

  message.textContent = description;
}

// Create detail row
function addDetail(label, value) {

  const row = document.createElement("div");

  row.className = "detail-row";

  const name = document.createElement("span");

  name.className = "detail-label";

  name.textContent = label;

  const content = document.createElement("strong");

  content.className = "detail-value";

  content.textContent = value || "Not provided";

  row.append(name, content);

  detailsList.appendChild(row);
}

// Verify record
async function verifyRecord() {

  // Get ID from URL
  const params = new URLSearchParams(
    window.location.search
  );

  const recordId = params.get("id");

  if (!recordId) {

    showError(
      "No record ID found",
      "This verification link is incomplete."
    );

    return;
  }

  if (!SHEETDB_API.startsWith("https://sheetdb.io/api/v1/")) {

    showError(
      "Setup required",
      "The SheetDB API URL has not been configured."
    );

    return;
  }

  try {

    // Search by record ID
    const searchParams = new URLSearchParams({
      record_id: recordId
    });

    const response = await fetch(
      `${SHEETDB_API}/search?${searchParams}`
    );

    if (!response.ok) {
      throw new Error("Database request failed.");
    }

    const records = await response.json();

    // Check record existence
    if (!Array.isArray(records) || records.length === 0) {

      showError(
        "Record not found",
        "No matching record exists in the database."
      );

      return;
    }

    const record = records[0];

    // Successful verification lookup
    loader.hidden = true;

    symbol.textContent = "✓";

    symbol.classList.add("success-symbol");

    title.textContent = "Record found";

    message.textContent =
      "The following information was returned by the database.";

    // Display details
    addDetail("Full name", record.full_name);

    addDetail("Record type", record.record_type);

    addDetail("Email", record.email);

    addDetail("Phone", record.phone);

    addDetail("Additional details", record.notes);

    addDetail("Record ID", record.record_id);

    if (record.created_at) {

      const date = new Date(record.created_at);

      addDetail(
        "Created",
        Number.isNaN(date.getTime())
          ? record.created_at
          : date.toLocaleString()
      );

    }

    detailsList.hidden = false;

    footnote.hidden = false;

  } catch (error) {

    console.error(error);

    showError(
      "Unable to verify",
      "Could not connect to SheetDB. Please try again later."
    );

  }

}

verifyRecord();
