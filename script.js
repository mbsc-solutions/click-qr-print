
// CLICK SOLUTIONS QR PRINT PORTAL
// PRICE CALCULATION + PDF PAGE COUNT + QR + SUPABASE ORDER SUBMISSION

if (window.pdfjsLib) {
  window.pdfjsLib.GlobalWorkerOptions.workerSrc =
    "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
} else {
  console.error("PDF.js library failed to load.");
}

// SUPABASE CONNECTION
const SUPABASE_URL = "https://bvgixceoyngymosmksvq.supabase.co";
const SUPABASE_PUBLISHABLE_KEY =
  "sb_publishable_blPv8p62ktaiW0XERVWQRg_dPLXJ3XE";

const supabaseClient = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_PUBLISHABLE_KEY
);

// PRICES FOR CUSTOMER DISPLAY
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

const paymentMethod = document.getElementById("paymentMethod");
const paymentInfo = document.getElementById("paymentInfo");
const submitOrderBtn = document.getElementById("submitOrderBtn");

let uploadedFile = null;
let pageCount = null;
let fileReady = false;
let orderSubmitted = false;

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
  paymentMethod.disabled = true;
  submitOrderBtn.disabled = true;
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
    quantity > 100 ||
    !prices[type][side]
  ) {
    totalPrice.textContent = "₹0.00";
    priceDetails.textContent =
      "Please check your print options and copies (1–100).";
    return;
  }

  if (pageCount === null) {
    totalPrice.textContent = "Price After Verification";
    priceDetails.textContent =
      "Admin will verify your document and confirm the page count and final price.";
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
// FILE SELECTION AND PAGE COUNT
documentInput.addEventListener("change", async function () {
  const file = this.files[0];

  uploadedFile = null;
  pageCount = null;
  fileReady = false;

  totalPrice.textContent = "₹0.00";

  if (!file) {
    fileInfo.textContent = "No file selected";
    calculatePrice();
    return;
  }

  const allowedExtensions = [
    "pdf", "doc", "docx",
    "xls", "xlsx", "ppt", "pptx",
    "txt", "rtf", "odt", "ods", "odp", "csv",
    "jpg", "jpeg", "png", "gif", "webp", "bmp", "tif", "tiff"
  ];

  const fileExt = file.name.split(".").pop().toLowerCase();

  if (!allowedExtensions.includes(fileExt)) {
    alert("This file format is not supported.");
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
    let pages = null;

    // PDF: Automatic page count
    if (fileExt === "pdf") {
      if (!window.pdfjsLib) {
        throw new Error("PDF.js library failed to load.");
      }

      const buffer = await file.arrayBuffer();

      const pdf = await window.pdfjsLib.getDocument({
        data: new Uint8Array(buffer)
      }).promise;

      pages = pdf.numPages;
    }

    // Images: One page
    else if (
      ["jpg", "jpeg", "png", "gif", "webp", "bmp", "tif", "tiff"].includes(fileExt)
    ) {
      pages = 1;
    }

    // Office and other documents: Admin verification
    if (
      pages !== null &&
      (!Number.isInteger(pages) || pages < 1 || pages > 500)
    ) {
      throw new Error("Document must contain 1 to 500 pages.");
    }

    uploadedFile = file;
    pageCount = pages;
    fileReady = true;

    if (pageCount === null) {
      fileInfo.textContent =
        "File: " + file.name +
        " | Page Count: Admin Verification Required";
    } else {
      fileInfo.textContent =
        "File: " + file.name +
        " | Total Pages: " + pageCount;
    }

    calculatePrice();

  } catch (error) {
    console.error("File selection error:", error);
    alert(error.message || "Unable to read this document.");

    this.value = "";
    uploadedFile = null;
    pageCount = null;
    fileReady = false;

    fileInfo.textContent = "Document could not be read.";
    calculatePrice();
  }
});
// UPDATE PRICE WHEN OPTIONS CHANGE
printType.addEventListener("change", calculatePrice);
paperSize.addEventListener("change", calculatePrice);
sides.addEventListener("change", calculatePrice);
copies.addEventListener("input", calculatePrice);

// PAYMENT METHOD INFORMATION
paymentMethod.addEventListener("change", function () {
  if (this.value === "cash") {
    paymentInfo.textContent =
      "Please pay the order amount in cash at CLICK SOLUTIONS shop. Payment will be confirmed by Admin.";
  } else if (this.value === "upi") {
    paymentInfo.textContent =
      "Please scan the UPI QR displayed at CLICK SOLUTIONS shop and pay the exact order amount. Admin will verify your payment.";
  } else {
    paymentInfo.textContent = "Select your payment method.";
  }
});

// SUBMIT ORDER TO SUPABASE EDGE FUNCTION
submitOrderBtn.addEventListener("click", async function () {
  if (orderSubmitted) {
    alert("This order has already been submitted.");
    return;
  }

  if (!fileReady || !uploadedFile) {
    alert("Please upload a valid document first.");
    return;
  }

  if (!paperSize.value) {
    alert("Please select paper size.");
    return;
  }

  if (!paymentMethod.value) {
    alert("Please select Cash or UPI.");
    return;
  }

  const quantity = Number(copies.value);

  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 100) {
    alert("Please enter copies between 1 and 100.");
    return;
  }

  if (
    !prices[printType.value] ||
    !prices[printType.value][sides.value]
  ) {
    alert("Please select valid print options.");
    return;
  }

  const formData = new FormData();

  formData.append("qrCode", qrCode);
  formData.append("printType", printType.value);
  formData.append("paperSize", paperSize.value);
  formData.append("sides", sides.value);
  formData.append("copies", String(quantity));
  formData.append("paymentMethod", paymentMethod.value);
  formData.append("file", uploadedFile, uploadedFile.name);

  submitOrderBtn.disabled = true;
  submitOrderBtn.textContent = "Submitting Order...";
  paymentInfo.textContent =
    "Please wait. Your document and order are being submitted.";

  try {
    const { data, error } = await supabaseClient.functions.invoke(
      "create-print-order",
      {
        body: formData
      }
    );

    if (error) {
      let details = error.message || "Function request failed.";

      if (error.context && typeof error.context.json === "function") {
        try {
          const errorData = await error.context.json();
          details = errorData.error || errorData.message || details;
        } catch (_) {
          // Keep the original error message.
        }
      }

      throw new Error(details);
    }

    if (!data || !data.success) {
      throw new Error(
        data?.error || "Order could not be submitted."
      );
    }

    orderSubmitted = true;

    submitOrderBtn.textContent = "Order Submitted";
    submitOrderBtn.disabled = true;

   const hasFinalAmount =
  data.totalAmount !== null &&
  data.totalAmount !== undefined;

if (hasFinalAmount) {
  paymentInfo.textContent =
    "Order #" + data.orderNumber +
    " submitted successfully. Total: ₹" +
    Number(data.totalAmount).toFixed(2) +
    ". Payment Status: Pending Admin Verification.";

  alert(
    "Order submitted successfully!\n\n" +
    "Order Number: " + data.orderNumber + "\n" +
    "Total Amount: ₹" + Number(data.totalAmount).toFixed(2) +
    "\nPayment Status: Pending"
  );

} else {
  paymentInfo.textContent =
    "Order #" + data.orderNumber +
    " submitted successfully. Final page count and price will be confirmed by Admin.";

  alert(
    "Order submitted successfully!\n\n" +
    "Order Number: " + data.orderNumber +
    "\nFinal price will be confirmed after Admin verification."
  );
}
  } catch (error) {
    console.error("Order submission error:", error);

    paymentInfo.textContent =
      "Order submission failed. Please try again.";

    alert(
      "Unable to submit order:\n" +
      error.message
    );

    submitOrderBtn.disabled = false;
    submitOrderBtn.textContent = "Submit Order";
  }
});
