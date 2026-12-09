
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
forgotButton.style.background = "#34445c";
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

// FORGOT PASSWORD
forgotButton.addEventListener("click", async () => {
  const email = document.getElementById("email").value.trim();

  if (!email) {
    loginMessage.textContent = "Please enter your Admin Email first.";
    return;
  }

  forgotButton.disabled = true;
  loginMessage.textContent = "Sending password reset email...";

  const { error } = await db.auth.resetPasswordForEmail(email, {
    redirectTo:
      "https://mbsc-solutions.github.io/click-qr-print/reset-password.html"
  });

  forgotButton.disabled = false;

  if (error) {
    loginMessage.textContent = error.message;
    return;
  }

  loginMessage.textContent =
    "Reset email sent. Check your inbox.";
});

// ADMIN LOGIN
loginForm.addEventListener("submit", async (event) => {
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

  if (userError || !userData.user) {
    return false;
  }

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

// LOAD ORDERS
async function loadOrders() {
  ordersList.textContent = "Loading orders...";

  const { data: orders, error } = await db
    .from("print_orders")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    ordersList.textContent =
      "Unable to load orders: " + error.message;
    return;
  }

  const pendingPayments = orders.filter(
    order => order.payment_status === "pending"
  ).length;

  const approvedOrders = orders.filter(
    order => order.order_status === "approved"
  ).length;

  const completedOrders = orders.filter(
    order => order.order_status === "completed"
  ).length;

  stats.innerHTML = `
    <div class="stat-card">
      <h3>Total Orders</h3>
      <p>${orders.length}</p>
    </div>

    <div class="stat-card">
      <h3>Pending Payments</h3>
      <p>${pendingPayments}</p>
    </div>

    <div class="stat-card">
      <h3>Approved Orders</h3>
      <p>${approvedOrders}</p>
    </div>

    <div class="stat-card">
      <h3>Completed Orders</h3>
      <p>${completedOrders}</p>
    </div>
  `;

  if (!orders.length) {
    ordersList.textContent = "No orders found.";
    return;
  }

  ordersList.innerHTML = orders.map(order => `
    <div class="stat-card" style="margin-bottom:15px">
      <h3>Order #${escapeHTML(order.order_number)}</h3>
      <p>Print Type: ${escapeHTML(order.print_type)}</p>
      <p>Paper Size: ${escapeHTML(order.paper_size)}</p>
      <p>Sides: ${escapeHTML(order.sides)}</p>
      <p>Copies: ${escapeHTML(order.copies)}</p>
      <p>Total Pages: ${escapeHTML(order.total_pages)}</p>
      <p>Amount: ₹${escapeHTML(order.total_amount)}</p>
      <p>Payment Method: ${escapeHTML(order.payment_method)}</p>
      <p>Payment Status: ${escapeHTML(order.payment_status)}</p>
      <p>Order Status: ${escapeHTML(order.order_status)}</p>
      <p>Date: ${escapeHTML(
        new Date(order.created_at).toLocaleString("en-IN")
      )}</p>
    </div>
  `).join("");
}

// LOGOUT
document.getElementById("logoutBtn").addEventListener("click", async () => {
  await db.auth.signOut();

  dashboardSection.hidden = true;
  loginSection.hidden = false;
  loginForm.reset();
  loginMessage.textContent = "Logged out successfully.";
});

// START
checkLogin();
