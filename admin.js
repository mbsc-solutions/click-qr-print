
const SUPABASE_URL =
  "https://bvgixceoyngymosmksvq.supabase.co";

const SUPABASE_PUBLISHABLE_KEY =
  "sb_publishable_blPv8p62ktaiW0XERVWQRg_dPLXJ3XE";
const db = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_PUBLISHABLE_KEY
);

const loginSection = document.getElementById("loginSection");
const dashboardSection = document.getElementById("dashboardSection");
const loginForm = document.getElementById("loginForm");
const loginMessage = document.getElementById("loginMessage");
const ordersList = document.getElementById("ordersList");
const stats = document.getElementById("stats");

// FORGOT PASSWORD BUTTON
const forgotButton = document.createElement("button");
forgotButton.type = "button";
forgotButton.textContent = "Forgot Password?";
forgotButton.style.width = "100%";
forgotButton.style.marginTop = "12px";
loginForm.after(forgotButton);

// SAFE HTML
function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

// DATE FORMAT
function formatDate(value) {
  if (!value) return "Not available";

  return new Date(value).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });
}

// FORGOT PASSWORD
forgotButton.addEventListener("click", async () => {
  const email = document.getElementById("email").value.trim();

  if (!email) {
    loginMessage.textContent =
      "Please enter your Admin Email first.";
    return;
  }

  forgotButton.disabled = true;
  loginMessage.textContent = "Sending password reset email...";

  try {
    const { error } = await db.auth.resetPasswordForEmail(email, {
      redirectTo:
        "https://mbsc-solutions.github.io/click-qr-print/reset-password.html"
    });

    loginMessage.textContent = error
      ? error.message
      : "Reset email sent. Check your inbox.";

  } catch (error) {
    loginMessage.textContent = error.message;
  }

  forgotButton.disabled = false;
});

// ADMIN LOGIN
loginForm.addEventListener("submit", async event => {
  event.preventDefault();

  loginMessage.textContent = "Checking login...";
  const email = document.getElementById("email").value.trim();
  const password = document.getElementById("password").value;

  const { error } = await db.auth.signInWithPassword({
    email,
    password
  });

  if (error) {
    loginMessage.textContent = error.message;
    return;
  }

  await showDashboard();
});

// VERIFY ADMIN
async function verifyAdmin() {
  const { data: userData, error: userError } =
    await db.auth.getUser();

  if (userError || !userData.user) return false;

  const { data, error } = await db
    .from("admin_users")
    .select("user_id")
    .eq("user_id", userData.user.id)
    .maybeSingle();

  if (error || !data) {
    await db.auth.signOut();
    return false;
  }

  return true;
}

// CHECK EXISTING SESSION
async function checkLogin() {
  const { data } = await db.auth.getSession();

  if (data.session) {
    await showDashboard();
  }
}

// SHOW DASHBOARD
async function showDashboard() {
  const isAdmin = await verifyAdmin();

  if (!isAdmin) {
    loginSection.hidden = false;
    dashboardSection.hidden = true;

    loginMessage.textContent =
      "Access denied. This account is not an Admin.";

    return;
  }

  loginSection.hidden = true;
  dashboardSection.hidden = false;

  await loadOrders();
}

// STATISTICS CARD
function statCard(title, value, description) {
  return `
    <div class="stat-card">
      <h3>${escapeHTML(title)}</h3>
      <p>${escapeHTML(value)}</p>
      <small>${escapeHTML(description)}</small>
    </div>
  `;
}

// LOAD ORDERS
async function loadOrders() {
  ordersList.textContent = "Loading orders...";
  stats.innerHTML = "";

  const { data: orders, error } = await db
    .from("print_orders")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    ordersList.textContent =
      "Unable to load orders: " + error.message;
    return;
  }

  // LOAD PRINTER DETAILS
  const { data: printers, error: printerError } = await db
    .from("printers")
    .select("id, printer_name, qr_code");

  const printerMap = new Map();

  if (!printerError) {
    (printers || []).forEach(printer => {
      printerMap.set(printer.id, printer);
    });
  }

  // ORDER STATISTICS
  const pendingPayments = orders.filter(
    order => order.payment_status === "pending"
  ).length;

  const approvedOrders = orders.filter(
    order => order.order_status === "approved"
  ).length;

  const completedOrders = orders.filter(
    order => order.order_status === "completed"
  ).length;

  // QR-WISE COMPLETED PRINTED PAGES
  let qr1Pages = 0;
  let qr2Pages = 0;

  orders.forEach(order => {
    if (order.order_status !== "completed") return;

    const printer = printerMap.get(order.printer_id);
    const pages = Number(order.total_pages) || 0;

    if (printer?.qr_code === "QR1") {
      qr1Pages += pages;
    }

    if (printer?.qr_code === "QR2") {
      qr2Pages += pages;
    }
  });

  stats.innerHTML = `
    ${statCard("Total Orders", orders.length, "All customer orders")}
    ${statCard("Pending Payments", pendingPayments, "Awaiting verification")}
    ${statCard("Approved Orders", approvedOrders, "Ready for printing")}
    ${statCard("Completed Orders", completedOrders, "Printing completed")}
    ${statCard("QR1 Printed Pages", qr1Pages, "Completed pages - QR1")}
    ${statCard("QR2 Printed Pages", qr2Pages, "Completed pages - QR2")}
  `;

  if (!orders.length) {
    ordersList.textContent = "No customer orders found.";
    return;
  }

  // CREATE ORDER CARDS
  const orderCards = await Promise.all(
    orders.map(async order => {

      const printer = printerMap.get(order.printer_id);

      const printerName =
        printer?.printer_name || "Printer unavailable";

      const qrCode =
        printer?.qr_code || "Unknown QR";
      const needsPageVerification =
  order.total_pages === null ||
  order.total_amount === null;

      // FILE STATUS
      let fileSection = "";

      if (order.file_deleted) {
        fileSection = `
          <div class="file-status file-deleted">
            File Deleted
          </div>
        `;
      } else if (!order.file_path) {
        fileSection = `
          <div class="file-status">
            No file attached
          </div>
        `;
      } else {
        const { data: fileData, error: fileError } =
          await db.storage
            .from("print-files")
            .createSignedUrl(order.file_path, 600);

        if (!fileError && fileData?.signedUrl) {
          fileSection = `
            <a class="file-link"
               href="${escapeHTML(fileData.signedUrl)}"
               target="_blank"
               rel="noopener noreferrer">
              View / Download File
            </a>
          `;
        } else {
          fileSection = `
            <div class="file-status">
              File access unavailable
            </div>
          `;
        }
      }
// OFFICE DOCUMENT PAGE VERIFICATION
let verificationSection = "";

if (needsPageVerification) {
  verificationSection = `
    <div class="verification-box">
      <p>
        Page count and final price require Admin verification.
      </p>

      <label>Verified Pages Per Copy</label>

      <input
        type="number"
        min="1"
        max="500"
        step="1"
        placeholder="Enter total pages"
        data-page-count
      >

      <button
        type="button"
        class="approve-btn"
        data-action="verify-pages"
        data-id="${escapeHTML(order.id)}"
      >
        Save Pages & Calculate Price
      </button>
    </div>
  `;
}
      // ACTION BUTTONS
      let actionButtons = "";

      if (
  order.payment_status === "pending" &&
  !needsPageVerification
) {
        actionButtons += `
          <button class="approve-btn"
                  data-action="approve"
                  data-id="${escapeHTML(order.id)}">
            Verify Payment
          </button>
        `;
      }

      if (
        order.payment_status === "paid" &&
        order.order_status === "approved"
      ) {
        actionButtons += `
          <button class="complete-btn"
                  data-action="complete"
                  data-id="${escapeHTML(order.id)}">
            Mark as Completed
          </button>
        `;
      }

      const paymentClass =
        order.payment_status === "paid"
          ? "status-paid"
          : "status-pending";

      const orderClass =
        order.order_status === "completed"
          ? "status-completed"
          : order.order_status === "approved"
            ? "status-approved"
            : "status-pending";

      return `
        <article class="stat-card order-card">

          <div class="order-card-header">
            <div>
              <span class="order-number">
                ORDER #${escapeHTML(order.order_number)}
              </span>
              <div class="order-date">
                ${escapeHTML(formatDate(order.created_at))}
              </div>
            </div>

            <span class="qr-badge">
              ${escapeHTML(qrCode)}
            </span>
          </div>

          <div class="order-info-grid">

            <div class="info-item">
              <span>Printer</span>
              <strong>${escapeHTML(printerName)}</strong>
            </div>

            <div class="info-item">
              <span>Print Type</span>
              <strong>${escapeHTML(order.print_type)}</strong>
            </div>

            <div class="info-item">
              <span>Paper Size</span>
              <strong>${escapeHTML(order.paper_size)}</strong>
            </div>

            <div class="info-item">
              <span>Sides</span>
              <strong>${escapeHTML(order.sides)}</strong>
            </div>

            <div class="info-item">
              <span>Copies</span>
              <strong>${escapeHTML(order.copies)}</strong>
            </div>

            <div class="info-item">
              <span>Total Pages</span>
              <strong>${
  needsPageVerification
    ? "Awaiting verification"
    : escapeHTML(order.total_pages)
}</strong>
            </div>

            <div class="info-item">
              <span>Payment Method</span>
              <strong>${escapeHTML(order.payment_method || "Not specified")}</strong>
            </div>

            <div class="info-item amount-item">
              <span>Total Amount</span>
              <strong>${
  needsPageVerification
    ? "Awaiting verification"
    : "₹" + Number(order.total_amount).toFixed(2)
}</strong>  
            </div>

          </div>

          <div class="order-status-row">
            <div>
              <span class="status-label">Payment</span>
              <span class="status-badge ${paymentClass}">
                ${escapeHTML(order.payment_status)}
              </span>
            </div>

            <div>
              <span class="status-label">Order</span>
              <span class="status-badge ${orderClass}">
                ${escapeHTML(order.order_status)}
              </span>
            </div>
          </div>

          <div class="order-file">
            ${fileSection}
          </div>
          <div class="order-verification">
  ${verificationSection}
</div>

          <div class="order-actions">
            ${actionButtons || `
              <span class="no-action">
                No pending action
              </span>
            `}
          </div>

        </article>
      `;
    })
  );

  ordersList.innerHTML = orderCards.join("");
}

// ORDER ACTIONS
ordersList.addEventListener("click", async event => {
  const button = event.target.closest("button[data-action]");

  if (!button) return;

  const orderId = button.dataset.id;
  const action = button.dataset.action;
  // VERIFY DOCUMENT PAGES AND CALCULATE FINAL PRICE
  if (action === "verify-pages") {
    const card = button.closest(".order-card");
    const pageInput = card?.querySelector("[data-page-count]");
    const pagesPerCopy = Number(pageInput?.value);

    if (
      !Number.isInteger(pagesPerCopy) ||
      pagesPerCopy < 1 ||
      pagesPerCopy > 500
    ) {
      alert("Please enter valid pages per copy (1–500).");
      return;
    }

    button.disabled = true;
    button.textContent = "Calculating Price...";

    try {
      // Get order details
      const { data: order, error: orderError } = await db
        .from("print_orders")
        .select("print_type, sides, copies")
        .eq("id", orderId)
        .single();

      if (orderError || !order) {
        throw new Error(orderError?.message || "Order not found.");
      }

      // Get active price
      const { data: priceRow, error: priceError } = await db
        .from("print_prices")
        .select("price")
        .eq("print_type", order.print_type)
        .eq("sides", order.sides)
        .eq("is_active", true)
        .single();

      if (priceError || !priceRow) {
        throw new Error("Active printing price not found.");
      }

      const quantity = Number(order.copies);

      const sheetsPerCopy = order.sides === "both"
        ? Math.ceil(pagesPerCopy / 2)
        : pagesPerCopy;

      const totalPages = pagesPerCopy * quantity;

      const finalAmount =
        Number(priceRow.price) * sheetsPerCopy * quantity;

      // Save verified pages and final price
      const { error: updateError } = await db
        .from("print_orders")
        .update({
          total_pages: totalPages,
          total_amount: finalAmount
        })
        .eq("id", orderId);

      if (updateError) {
        throw new Error(updateError.message);
      }

      alert(
        "Document verified successfully!\n\n" +
        "Total Pages: " + totalPages +
        "\nFinal Amount: ₹" + finalAmount.toFixed(2)
      );

      await loadOrders();

    } catch (error) {
      alert("Verification failed: " + error.message);
      button.disabled = false;
      button.textContent = "Save Pages & Calculate Price";
    }

    return;
  }
  // APPROVE PAYMENT
  if (action === "approve") {
    const confirmed = confirm(
      "Have you received and verified this payment?"
    );

    if (!confirmed) return;

    button.disabled = true;
    button.textContent = "Approving...";

    const { error } = await db
      .from("print_orders")
      .update({
        payment_status: "paid",
        order_status: "approved"
      })
      .eq("id", orderId);

    if (error) {
      alert("Approval failed: " + error.message);
      await loadOrders();
      return;
    }

    alert("Payment approved successfully!");
    await loadOrders();
  }

  // COMPLETE ORDER
  if (action === "complete") {
    const confirmed = confirm(
      "Confirm printing is completed? The uploaded file will be deleted."
    );

    if (!confirmed) return;

    button.disabled = true;
    button.textContent = "Completing...";

    const { data: order, error: fetchError } = await db
      .from("print_orders")
      .select("file_path")
      .eq("id", orderId)
      .single();

    if (fetchError) {
      alert("Unable to find order: " + fetchError.message);
      await loadOrders();
      return;
    }

    // MARK ORDER COMPLETED
    const { error: updateError } = await db
      .from("print_orders")
      .update({ order_status: "completed" })
      .eq("id", orderId);

    if (updateError) {
      alert("Completion failed: " + updateError.message);
      await loadOrders();
      return;
    }

    // DELETE FILE AND UPDATE FILE STATUS
    if (order.file_path) {
      const { error: deleteError } = await db.storage
        .from("print-files")
        .remove([order.file_path]);

      if (deleteError) {
        alert(
          "Order completed, but file deletion failed. Automatic cleanup will retry: " +
          deleteError.message
        );

        await loadOrders();
        return;
      }
    }

    const { error: fileStatusError } = await db
      .from("print_orders")
      .update({ file_deleted: true })
      .eq("id", orderId);

    if (fileStatusError) {
      alert(
        "Order completed and file deleted. File status update will be retried by automatic cleanup."
      );
    } else {
      alert("Order completed successfully!");
    }

    await loadOrders();
  }
});

// LOGOUT
document.getElementById("logoutBtn").addEventListener(
  "click",
  async () => {
    await db.auth.signOut();

    dashboardSection.hidden = true;
    loginSection.hidden = false;
    loginForm.reset();

    loginMessage.textContent = "Logged out successfully.";
  }
);

// START
checkLogin();
