
// CLICK SOLUTIONS QR PRINT PORTAL
// STEP 8F - PDF PAGE COUNTING

pdfjsLib.GlobalWorkerOptions.workerSrc =
  "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";

const prices = {
  bw: { single: 3, both: 5 },
  color: { single: 10, both: 20 }
};

const documentInput = document.getElementById("document");
const printType = document.getElementById("printType");
const sides = document.getElementById("sides");
const copies = document.getElementById("copies");
const calculateBtn = document.getElementById("calculateBtn");

const fileInfo = document.getElementById("fileInfo");
const totalPrice = document.getElementById("totalPrice");
const priceDetails = document.getElementById("priceDetails");

let uploadedFile = null;
let pageCount = 0;
let fileReady = false;

// FILE SELECTION AND PAGE COUNT
documentInput.addEventListener("change", async function () {
  const file = this.files[0];

  uploadedFile = null;
  pageCount = 0;
  fileReady = false;

  totalPrice.textContent = "₹0.00";

  if (!file) {
    fileInfo.textContent = "No file selected";
    return;
  }

  const allowedTypes = [
    "application/pdf",
    "image/jpeg",
    "image/png"
  ];

  if (!allowedTypes.includes(file.type)) {
    alert("Please upload PDF, JPG or PNG only.");
    this.value = "";
    fileInfo.textContent = "No file selected";
    return;
  }

  if (file.size > 20 * 1024 * 1024) {
    alert("Maximum file size is 20 MB.");
    this.value = "";
    fileInfo.textContent = "No file selected";
    return;
  }

  fileInfo.textContent = "Checking document...";

  try {
    let pages = 1;

    if (file.type === "application/pdf") {
      const buffer = await file.arrayBuffer();

      const pdf = await pdfjsLib.getDocument({
        data: new Uint8Array(buffer)
      }).promise;

      pages = pdf.numPages;

      if (pages < 1 || pages > 500) {
        throw new Error("PDF must contain 1 to 500 pages.");
      }
    }

    uploadedFile = file;
    pageCount = pages;
    fileReady = true;

    fileInfo.textContent =
      "File: " + file.name +
      " | Total Pages: " + pageCount;

  } catch (error) {
    console.error(error);

    alert("Unable to read this document. Please check the file.");

    this.value = "";
    uploadedFile = null;
    pageCount = 0;
    fileReady = false;
    fileInfo.textContent = "Document could not be read.";
  }
});

// PRICE CALCULATION
calculateBtn.addEventListener("click", function () {

  if (!fileReady || !uploadedFile) {
    alert("Please upload a valid document first.");
    return;
  }

  const type = printType.value;
  const side = sides.value;
  const quantity = Number(copies.value);

  if (
    !Number.isInteger(quantity) ||
    quantity < 1 ||
    quantity > 100
  ) {
    alert("Enter copies between 1 and 100.");
    return;
  }

  const rate = prices[type][side];

  const sheets = side === "both"
    ? Math.ceil(pageCount / 2)
    : pageCount;

  const total = rate * sheets * quantity;

  totalPrice.textContent = "₹" + total.toFixed(2);

  priceDetails.textContent =
    "Pages: " + pageCount +
    " | Sheets per copy: " + sheets +
    " | Copies: " + quantity +
    " | Rate per sheet: ₹" + rate;
});
// QR CODE IDENTIFICATION

const urlParams = new URLSearchParams(window.location.search);

const qrCode = urlParams.get("qr") || "QR1";

window.qrCode = qrCode;

const printerInfo = document.getElementById("printerInfo");

if (qrCode === "QR1") {
  printerInfo.textContent =
    "Printer: HP Smart Tank 580 | Colour + B&W";
} else if (qrCode === "QR2") {
  printerInfo.textContent =
    "Printer: B&W Only";
} else {
  printerInfo.textContent =
    "Invalid QR Code";
}
// QR CODE IDENTIFICATION
const urlParams = new URLSearchParams(window.location.search);
const qrCode = urlParams.get("qr") || "QR1";

window.qrCode = qrCode;

const printerInfo = document.getElementById("printerInfo");

if (qrCode === "QR1") {
  printerInfo.textContent = "Printer: HP Smart Tank 580 | Colour + B&W";
} else if (qrCode === "QR2") {
  printerInfo.textContent = "Printer: B&W Only";
} else {
  printerInfo.textContent = "Invalid QR Code";
}
