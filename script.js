
// CLICK SOLUTIONS QR PRINT PORTAL
// STEP 8D - CUSTOMER PRICE CALCULATOR

const prices = {
  bw: {
    single: 3,
    both: 5
  },
  color: {
    single: 10,
    both: 20
  }
};

const documentInput = document.getElementById("document");
const printType = document.getElementById("printType");
const sides = document.getElementById("sides");
const copies = document.getElementById("copies");
const paperSize = document.getElementById("paperSize");
const calculateBtn = document.getElementById("calculateBtn");

const fileInfo = document.getElementById("fileInfo");
const totalPrice = document.getElementById("totalPrice");
const priceDetails = document.getElementById("priceDetails");

let uploadedFile = null;
let pageCount = 0;

// FILE SELECTION
documentInput.addEventListener("change", function () {

  const file = this.files[0];

  uploadedFile = null;
  pageCount = 0;

  if (!file) return;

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

  uploadedFile = file;

  if (file.type === "application/pdf") {
    fileInfo.textContent =
      "PDF selected: " + file.name +
      ". Page count will be checked in the next integration step.";
  } else {
    pageCount = 1;

    fileInfo.textContent =
      "Image selected: " + file.name +
      " (1 page)";
  }

});

// PRICE CALCULATION
calculateBtn.addEventListener("click", function () {

  if (!uploadedFile) {
    alert("Please upload a document first.");
    return;
  }

  const selectedType = printType.value;
  const selectedSides = sides.value;
  const numberOfCopies = Number(copies.value);

  if (
    !Number.isInteger(numberOfCopies) ||
    numberOfCopies < 1 ||
    numberOfCopies > 100
  ) {
    alert("Please enter copies between 1 and 100.");
    return;
  }

  if (selectedType === "color" && window.qrCode === "QR2") {
    alert("QR2 supports B&W printing only.");
    return;
  }

  if (pageCount === 0) {
    alert("PDF page counting is not connected yet.");
    return;
  }

  const rate = prices[selectedType][selectedSides];

  const sheetCount = selectedSides === "both"
    ? Math.ceil(pageCount / 2)
    : pageCount;

  const amount = rate * sheetCount * numberOfCopies;

  totalPrice.textContent = "₹" + amount.toFixed(2);

  priceDetails.textContent =
    "Pages: " + pageCount +
    " | Sheets: " + sheetCount +
    " | Copies: " + numberOfCopies +
    " | Rate: ₹" + rate +
    " per sheet";

});
