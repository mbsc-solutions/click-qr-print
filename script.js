
// CLICK SOLUTIONS QR PRINT PORTAL
// AUTOMATIC PRICE CALCULATION + PDF PAGE COUNT + QR IDENTIFICATION

pdfjsLib.GlobalWorkerOptions.workerSrc =
  "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";

const prices = {
  bw: { single: 3, both: 5 },
  color: { single: 10, both: 20 }
};

// HTML ELEMENTS
const documentInput = document.getElementById("document");
const printType = document.getElementById("printType");
const paperSize = document.getElementById("paperSize");
const sides = document.getElementById("sides");
const copies = document.getElementById("copies");

const fileInfo = document.getElementById("fileInfo");
const totalPrice = document.getElementById("totalPrice");
const priceDetails = document.getElementById("priceDetails");
const printerInfo = document.getElementById("printerInfo");

let uploadedFile = null;
let pageCount = 0;
let fileReady = false;

// QR CODE IDENTIFICATION
const urlParams = new URLSearchParams(window.location.search);
const qrCode = urlParams.get("qr") || "QR1";

window.qrCode = qrCode;

if (qrCode === "QR1") {
  printerInfo.textContent =
    "Printer: HP Smart Tank 580 | Colour + B&W";
} else if (qrCode === "QR2") {
  printerInfo.textContent = "Printer: B&W Only";
  printType.value = "bw";
  printType.disabled = true;
} else {
  printerInfo.textContent = "Invalid QR Code";
  documentInput.disabled = true;
  printType.disabled = true;
  paperSize.disabled = true;
  sides.disabled = true;
  copies.disabled = true;
}

// AUTOMATIC PRICE CALCULATION
function calculatePrice() {
  if (!fileReady || !uploadedFile || !prices[printType.value]) {
    totalPrice.textContent = "₹0.00";
    priceDetails.textContent =
      "Upload your document and select print options.";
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
    totalPrice.textContent = "₹0.00";
    priceDetails.textContent =
      "Please enter copies between 1 and 100.";
    return;
  }

  const rate = prices[type][side];

  const sheets = side === "both"
    ? Math.ceil(pageCount / 2)
    : pageCount;

  const total = rate * sheets * quantity;

  totalPrice.textContent = "₹" + total.toFixed(2);

  priceDetails.textContent =
    pageCount + " pages × " +
    quantity + " copy/copies | " +
    sheets + " sheets per copy | " +
    "₹" + rate + " per sheet";
}

// FILE SELECTION AND PAGE COUNT
documentInput.addEventListener("change", async function () {
  const file = this.files[0];

  uploadedFile = null;
  pageCount = 0;
  fileReady = false;

  totalPrice.textContent = "₹0.00";

  if (!file) {
    fileInfo.textContent = "No file selected";
    calculatePrice();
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
    calculatePrice();
    return;
  }

  if (file.size > 20 * 1024 * 1024) {
    alert("Maximum file size is 20 MB.");
    this.value = "";
    fileInfo.textContent = "No file selected";
    calculatePrice();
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

    calculatePrice();

  } catch (error) {
    console.error(error);

    alert("Unable to read this document. Please check the file.");

    this.value = "";
    uploadedFile = null;
    pageCount = 0;
    fileReady = false;

    fileInfo.textContent = "Document could not be read.";
    calculatePrice();
  }
});

// UPDATE PRICE WHEN CUSTOMER CHANGES OPTIONS
printType.addEventListener("change", calculatePrice);
paperSize.addEventListener("change", calculatePrice);
sides.addEventListener("change", calculatePrice);
copies.addEventListener("input", calculatePrice);

// PAYMENT METHOD INFORMATION

const paymentMethod = document.getElementById("paymentMethod");
const paymentInfo = document.getElementById("paymentInfo");

paymentMethod.addEventListener("change", function () {

  if (this.value === "cash") {
    paymentInfo.textContent =
      "Please pay the order amount in cash at CLICK SOLUTIONS shop. Payment will be confirmed by Admin.";
  } 
  else if (this.value === "upi") {
    paymentInfo.textContent =
      "Please scan the UPI QR displayed at CLICK SOLUTIONS shop and pay the exact order amount. Admin will verify your payment.";
  } 
  else {
    paymentInfo.textContent =
      "Select your payment method.";
  }

});
