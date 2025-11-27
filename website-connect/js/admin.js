/* ============================================
   BestBuddies Pet Grooming - Admin Dashboard
   ============================================ */

let currentView = 'overview';
let sortBy = 'date'; // 'date', 'status', 'customer'
const adminState = {
  recentPage: 1,
  recentPageSize: 5,
  recentData: [],
  recentFilter: 'all', // 'all', 'confirmed', 'pending', 'cancelled'
  recentCollapsed: true,
  recentCollapsedCount: 3
};

// Initialize admin dashboard
function initAdminDashboard() {
  // Check if user is admin
  if (!requireAdmin()) {
    return;
  }

  // Setup sidebar navigation
  setupSidebarNavigation();
  setupAdminPasswordForm();

  // Load overview by default
  loadOverview();
}

// Setup sidebar navigation
function setupSidebarNavigation() {
  const menuItems = document.querySelectorAll('.sidebar-menu a');
  menuItems.forEach(item => {
    item.addEventListener('click', function(e) {
      e.preventDefault();
      const view = this.dataset.view;
      if (view) {
        switchView(view);
      }
    });
  });
}

// Switch view
function switchView(view) {
  currentView = view;

  // Hide all views
  document.getElementById('overviewView').style.display = 'none';
  document.getElementById('pendingView').style.display = 'none';
  document.getElementById('confirmedView').style.display = 'none';
  document.getElementById('calendarView').style.display = 'none';
  document.getElementById('customersView').style.display = 'none';
  document.getElementById('groomerAbsencesView').style.display = 'none';
  document.getElementById('walkInView').style.display = 'none';
  document.getElementById('historyView').style.display = 'none';
  const accountView = document.getElementById('accountView');
  if (accountView) {
    accountView.style.display = 'none';
  }

  // Update active menu item
  document.querySelectorAll('.sidebar-menu a').forEach(item => {
    if (item.dataset.view === view) {
      item.classList.add('active');
    } else {
      item.classList.remove('active');
    }
  });

  // Show and load appropriate view
  switch(view) {
    case 'overview':
      document.getElementById('overviewView').style.display = 'block';
      loadOverview();
      break;
    case 'pending':
      document.getElementById('pendingView').style.display = 'block';
      loadPendingBookings();
      break;
    case 'confirmed':
      document.getElementById('confirmedView').style.display = 'block';
      loadConfirmedBookings();
      break;
    case 'calendar':
      document.getElementById('calendarView').style.display = 'block';
      loadCalendarView();
      break;
    case 'customers':
      document.getElementById('customersView').style.display = 'block';
      loadCustomerManagement();
      break;
    case 'groomerAbsences':
      document.getElementById('groomerAbsencesView').style.display = 'block';
      loadGroomerAbsencesView();
      break;
    case 'walkIn':
      document.getElementById('walkInView').style.display = 'block';
      loadWalkInForm();
      break;
    case 'history':
      document.getElementById('historyView').style.display = 'block';
      renderBookingHistory();
      break;
    case 'account':
      if (accountView) {
        accountView.style.display = 'block';
      }
      setupAdminPasswordForm();
      break;
  }
}

// Load overview
function loadOverview() {
  const bookings = getBookings();
  const absences = getStaffAbsences();
  const users = getUsers();
  const customers = users.filter(u => u.role === 'customer');

  const totalBookings = bookings.length;
  const pendingBookings = bookings.filter(b => b.status === 'pending').length;
  const confirmedBookings = bookings.filter(b => ['confirmed','completed'].includes(b.status)).length;
  const cancelledBookings = bookings.filter(b => ['cancelled','cancelledByCustomer','cancelledByAdmin'].includes(b.status)).length;
  const totalCustomers = customers.length;

  // Update stats cards
  updateStatsCards(totalBookings, pendingBookings, confirmedBookings, cancelledBookings, totalCustomers);

  // Load recent bookings
  adminState.recentData = bookings.sort((a, b) => b.createdAt - a.createdAt);
  adminState.recentPage = 1;
  adminState.recentFilter = 'all';
  renderRecentBookings(adminState.recentData);
  setActiveFilterButton('all');

  // Render mega calendar
  const calendarData = buildCalendarDataset(bookings, absences);
  renderMegaCalendar('adminCalendar', calendarData);

  updateStaffAlertPanel(absences);
  renderBlockedCustomersPanel();
  renderLiftBanPanel();
  renderCommunityReviewFeed('adminReviewFeed', 6);
}

// Update stats cards with clickable/sortable functionality
function updateStatsCards(totalBookings, pendingBookings, confirmedBookings, cancelledBookings, totalCustomers) {
  const container = document.getElementById('statsCardsContainer');
  if (!container) return;
  
  container.innerHTML = `
    <div class="stat-card" style="background: linear-gradient(135deg, rgba(18, 18, 18, 0.08), rgba(72, 72, 72, 0.08));">
      <div style="font-size: 2rem; margin-bottom: 0.5rem;">📅</div>
      <div class="stat-value" style="font-size: 2.5rem;">${totalBookings}</div>
      <div class="stat-label">Total Bookings</div>
    </div>
    <div class="stat-card" style="background: linear-gradient(135deg, rgba(255, 255, 255, 0.9), rgba(210, 210, 210, 0.6));">
      <div style="font-size: 2rem; margin-bottom: 0.5rem;">⏳</div>
      <div class="stat-value" style="font-size: 2.5rem; color: var(--gray-700);">${pendingBookings}</div>
      <div class="stat-label">Pending</div>
    </div>
    <div class="stat-card" style="background: linear-gradient(135deg, rgba(18, 18, 18, 0.12), rgba(72, 72, 72, 0.12));">
      <div style="font-size: 2rem; margin-bottom: 0.5rem;">✅</div>
      <div class="stat-value" style="font-size: 2.5rem; color: var(--gray-900);">${confirmedBookings}</div>
      <div class="stat-label">Confirmed</div>
    </div>
    <div class="stat-card" style="background: linear-gradient(135deg, rgba(255, 200, 200, 0.9), rgba(240, 180, 180, 0.6));">
      <div style="font-size: 2rem; margin-bottom: 0.5rem;">❌</div>
      <div class="stat-value" style="font-size: 2.5rem; color: var(--gray-700);">${cancelledBookings}</div>
      <div class="stat-label">Cancelled</div>
    </div>
    <div class="stat-card" style="background: linear-gradient(135deg, rgba(240, 240, 240, 0.9), rgba(210, 210, 210, 0.6));">
      <div style="font-size: 2rem; margin-bottom: 0.5rem;">👥</div>
      <div class="stat-value" style="font-size: 2.5rem; color: var(--gray-700);">${totalCustomers}</div>
      <div class="stat-label">Total Customers</div>
    </div>
  `;
  
  // Add hover effects
  container.querySelectorAll('.stat-card').forEach(card => {
    card.addEventListener('mouseenter', function() {
      this.style.transform = 'translateY(-4px)';
      this.style.boxShadow = 'var(--shadow-lg)';
    });
    card.addEventListener('mouseleave', function() {
      this.style.transform = 'translateY(0)';
      this.style.boxShadow = 'var(--shadow)';
    });
  });
}

// Sort bookings based on stat card click - keep cards visible
function sortBookings(sortType) {
  const bookings = getBookings();
  let filtered = [...bookings];
  
  // Keep stat cards visible - don't hide overview
  const overviewView = document.getElementById('overviewView');
  if (overviewView) {
    overviewView.style.display = 'block';
  }
  
  switch(sortType) {
    case 'pending':
      filtered = bookings.filter(b => b.status === 'pending');
      // Show pending view but keep overview visible
      document.getElementById('pendingView').style.display = 'block';
      document.getElementById('confirmedView').style.display = 'none';
      document.getElementById('customersView').style.display = 'none';
      loadPendingBookings();
      break;
    case 'confirmed':
      filtered = bookings.filter(b => ['confirmed', 'completed'].includes(b.status));
      document.getElementById('pendingView').style.display = 'none';
      document.getElementById('confirmedView').style.display = 'block';
      document.getElementById('customersView').style.display = 'none';
      loadConfirmedBookings();
      break;
    case 'cancelled':
      filtered = bookings.filter(b => ['cancelled','cancelledByCustomer','cancelledByAdmin'].includes(b.status));
      document.getElementById('pendingView').style.display = 'none';
      document.getElementById('confirmedView').style.display = 'none';
      document.getElementById('customersView').style.display = 'none';
      // Show filtered cancelled bookings in recent bookings section
      adminState.recentData = filtered.sort((a, b) => b.createdAt - a.createdAt);
      adminState.recentPage = 1;
      renderRecentBookings(adminState.recentData);
      break;
    case 'customers':
      document.getElementById('pendingView').style.display = 'none';
      document.getElementById('confirmedView').style.display = 'none';
      document.getElementById('customersView').style.display = 'block';
      loadCustomerManagement();
      break;
    case 'all':
    default:
      document.getElementById('pendingView').style.display = 'none';
      document.getElementById('confirmedView').style.display = 'none';
      document.getElementById('customersView').style.display = 'none';
      loadOverview();
      break;
  }
  
  // Update active stat card
  document.querySelectorAll('.stat-card[data-sort]').forEach(card => {
    if (card.dataset.sort === sortType) {
      card.style.border = '2px solid #000';
    } else {
      card.style.border = 'none';
    }
  });
}

// Render recent bookings with pagination/clickable details
function renderRecentBookings(bookings) {
  const container = document.getElementById('recentBookings');
  if (!container) return;

  if (bookings.length === 0) {
    container.innerHTML = `
      <div class="card" style="text-align: center; padding: 3rem;">
        <div style="font-size: 4rem; margin-bottom: 1rem; opacity: 0.5;">📅</div>
        <p style="color: var(--gray-600);">No bookings yet</p>
      </div>
    `;
    const pagination = document.getElementById('recentPagination');
    if (pagination) pagination.innerHTML = '';
    return;
  }

  const totalPages = Math.ceil(bookings.length / adminState.recentPageSize) || 1;
  if (!adminState.recentCollapsed && adminState.recentPage > totalPages) {
    adminState.recentPage = totalPages;
  }
  const start = adminState.recentCollapsed ? 0 : (adminState.recentPage - 1) * adminState.recentPageSize;
  const sliceSize = adminState.recentCollapsed ? adminState.recentCollapsedCount : adminState.recentPageSize;
  const currentSlice = bookings.slice(start, start + sliceSize);

  container.innerHTML = currentSlice.map(booking => {
    const bookingCode = typeof getBookingDisplayCode === 'function'
      ? getBookingDisplayCode(booking)
      : (booking.shortId || booking.id);
    const statusClass = ['confirmed','completed'].includes(booking.status) 
      ? 'badge-confirmed' 
      : ['cancelled','cancelledByCustomer','cancelledByAdmin'].includes(booking.status) 
      ? 'badge-cancelled' 
      : 'badge-pending';
    const statusLabel = formatBookingStatus(booking.status);
    
    const petEmoji = booking.petType === 'dog' ? '🐕' : '🐈';
    
    return `
      <div class="card recent-booking-card" data-booking-id="${booking.id}" style="margin-bottom: 1rem; cursor: pointer;">
        <div style="display: grid; grid-template-columns: auto 1fr auto; gap: 1.5rem; align-items: center;">
          <div style="font-size: 2.5rem;">${petEmoji}</div>
          <div>
            <h4 style="margin-bottom: 0.5rem; color: var(--gray-900);">${escapeHtml(booking.petName)}</h4>
            <p style="color: var(--gray-600); margin-bottom: 0.25rem; font-size: 0.875rem;">
              <strong>Customer:</strong> ${escapeHtml(booking.customerName)}
            </p>
            <p style="color: var(--gray-600); margin-bottom: 0.25rem; font-size: 0.875rem;">
              <strong>Receipt:</strong> ${escapeHtml(bookingCode)}
            </p>
            <p style="color: var(--gray-600); margin-bottom: 0.25rem; font-size: 0.875rem;">
              <strong>Package:</strong> ${escapeHtml(booking.packageName)}
            </p>
            <p style="color: var(--gray-600); margin-bottom: 0.25rem; font-size: 0.875rem;">
              <strong>Total:</strong> ${formatCurrency(booking.totalPrice || booking.cost?.subtotal || 0)}
            </p>
            <p style="color: var(--gray-500); font-size: 0.875rem;">
              📅 ${formatDate(booking.date)} at ${formatTime(booking.time)}
            </p>
          </div>
          <div>
            <span class="badge ${statusClass}">${escapeHtml(statusLabel)}</span>
          </div>
        </div>
      </div>
    `;
  }).join('');

  container.querySelectorAll('.recent-booking-card').forEach(card => {
    card.addEventListener('click', () => {
      const bookingId = card.dataset.bookingId;
      openBookingDetail(bookingId);
    });
  });

  const toggleBtn = document.getElementById('recentToggleBtn');
  if (toggleBtn) {
    if (bookings.length > adminState.recentCollapsedCount) {
      toggleBtn.style.display = 'inline-flex';
      toggleBtn.textContent = adminState.recentCollapsed ? 'Show More' : 'Show Less';
    } else {
      toggleBtn.style.display = 'none';
    }
  }

  updateRecentPagination(bookings);
}

// Filter recent bookings
function filterRecentBookings(filterType) {
  adminState.recentFilter = filterType;
  adminState.recentCollapsed = true;
  const bookings = getBookings();
  let filtered = [...bookings];
  
  switch(filterType) {
    case 'confirmed':
      filtered = bookings.filter(b => ['confirmed','completed'].includes(b.status));
      break;
    case 'pending':
      filtered = bookings.filter(b => b.status === 'pending');
      break;
    case 'cancelled':
      filtered = bookings.filter(b => ['cancelled','cancelledByCustomer','cancelledByAdmin'].includes(b.status));
      break;
    case 'all':
    default:
      filtered = bookings;
      break;
  }
  
  adminState.recentData = filtered.sort((a, b) => b.createdAt - a.createdAt);
  adminState.recentPage = 1;
  renderRecentBookings(adminState.recentData);
  setActiveFilterButton(filterType);
}
  
function setActiveFilterButton(filterType) {
  const mapping = {
    all: 'filterAll',
    confirmed: 'filterConfirmed',
    pending: 'filterPending',
    cancelled: 'filterCancelled'
  };
  Object.entries(mapping).forEach(([key, id]) => {
    const btn = document.getElementById(id);
    if (!btn) return;
    if (key === filterType) {
      btn.classList.add('active');
    } else {
      btn.classList.remove('active');
    }
  });
}

function toggleRecentCollapsed() {
  adminState.recentCollapsed = !adminState.recentCollapsed;
  if (!adminState.recentCollapsed) {
    adminState.recentPage = 1;
  }
  renderRecentBookings(adminState.recentData);
  updateRecentPagination(adminState.recentData);
}

function updateRecentPagination(bookings) {
  const container = document.getElementById('recentPagination');
  if (!container) return;

  if (adminState.recentCollapsed) {
    container.innerHTML = '';
    return;
  }

  if (!bookings || bookings.length <= adminState.recentPageSize) {
    container.innerHTML = '';
    return;
  }

  const totalPages = Math.ceil(bookings.length / adminState.recentPageSize);
  const current = adminState.recentPage;
  let pagesHtml = '';

  const renderPageBtn = (page, label = page) => `
    <button ${page === current ? 'class="active"' : ''} data-page="${page}">${label}</button>
  `;

  pagesHtml += `<button data-nav="prev" ${current === 1 ? 'disabled' : ''}>‹</button>`;

  if (totalPages <= 5) {
    for (let i = 1; i <= totalPages; i++) {
      pagesHtml += renderPageBtn(i);
    }
  } else {
    const lastPage = totalPages;
    const displayPages = [1, 2, 3];
    displayPages.forEach(page => {
      if (page <= lastPage) {
        pagesHtml += renderPageBtn(page);
      }
    });
    pagesHtml += `<span style="color: var(--gray-400);">…</span>`;
    pagesHtml += renderPageBtn(lastPage);
  }

  pagesHtml += `<button data-nav="next" ${current === totalPages ? 'disabled' : ''}>Next</button>`;

  container.innerHTML = `<div class="pagination">${pagesHtml}</div>`;

  container.querySelectorAll('button[data-page]').forEach(btn => {
    btn.addEventListener('click', () => {
      adminState.recentPage = Number(btn.dataset.page);
      renderRecentBookings(adminState.recentData);
      updateRecentPagination(adminState.recentData);
    });
  });

  const prevBtn = container.querySelector('button[data-nav="prev"]');
  const nextBtn = container.querySelector('button[data-nav="next"]');

  if (prevBtn) {
    prevBtn.addEventListener('click', () => {
      if (adminState.recentPage > 1) {
        adminState.recentPage -= 1;
        renderRecentBookings(adminState.recentData);
        updateRecentPagination(adminState.recentData);
      }
    });
  }

  if (nextBtn) {
    nextBtn.addEventListener('click', () => {
      if (adminState.recentPage < totalPages) {
        adminState.recentPage += 1;
        renderRecentBookings(adminState.recentData);
        updateRecentPagination(adminState.recentData);
      }
    });
  }
}

// Load pending bookings
function loadPendingBookings() {
  const bookings = getBookings();
  const pendingBookings = bookings.filter(b => b.status === 'pending');

  renderPendingBookingsTable(pendingBookings);

  // Setup search
  const searchInput = document.getElementById('pendingSearch');
  if (searchInput) {
    searchInput.addEventListener('input', function() {
      const query = this.value.toLowerCase();
      const filtered = pendingBookings.filter(booking => 
        booking.customerName.toLowerCase().includes(query) ||
        booking.petName.toLowerCase().includes(query) ||
        booking.packageName.toLowerCase().includes(query)
      );
      renderPendingBookingsTable(filtered);
    });
  }
}

// Render pending bookings table
function renderPendingBookingsTable(bookings) {
  const container = document.getElementById('pendingBookingsTable');
  if (!container) return;

  if (bookings.length === 0) {
    container.innerHTML = '<p class="empty-state">No pending bookings</p>';
    return;
  }

  container.innerHTML = `
    <div class="table-container">
      <table>
        <thead>
          <tr>
            <th>Customer</th>
            <th>Code</th>
            <th>Pet</th>
            <th>Package</th>
            <th>Date</th>
            <th>Time</th>
            <th>Total</th>
            <th>Phone</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          ${bookings.map(booking => `
            <tr>
              <td>${escapeHtml(booking.customerName)}</td>
              <td>${escapeHtml(typeof getBookingDisplayCode === 'function' ? getBookingDisplayCode(booking) : (booking.shortId || booking.id))}</td>
              <td>${escapeHtml(booking.petName)} (${escapeHtml(booking.petType)})</td>
              <td>${escapeHtml(booking.packageName)}</td>
              <td>${formatDate(booking.date)}</td>
              <td>${formatTime(booking.time)}</td>
              <td>${formatCurrency(booking.totalPrice || booking.cost?.subtotal || 0)}</td>
              <td>${escapeHtml(booking.phone)}</td>
              <td>
                <button class="btn btn-success btn-sm" onclick="confirmBooking('${booking.id}')">
                  Confirm
                </button>
                <button class="btn btn-outline btn-sm" onclick="openBookingDetail('${booking.id}')">
                  View
                </button>
                <button class="btn btn-danger btn-sm" onclick="openCancelModal('${booking.id}')">
                  Cancel
                </button>
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  `;
}

// Load confirmed bookings
function loadConfirmedBookings() {
  const bookings = getBookings();
  const confirmedBookings = bookings.filter(b => ['confirmed','completed'].includes(b.status));

  renderConfirmedBookingsTable(confirmedBookings);
}

// Render confirmed bookings table
function renderConfirmedBookingsTable(bookings) {
  const container = document.getElementById('confirmedBookingsTable');
  if (!container) return;

  if (bookings.length === 0) {
    container.innerHTML = '<p class="empty-state">No confirmed bookings</p>';
    return;
  }

  container.innerHTML = `
    <div class="table-container">
      <table>
        <thead>
          <tr>
            <th>Customer</th>
            <th>Code</th>
            <th>Pet</th>
            <th>Package</th>
            <th>Date</th>
            <th>Time</th>
            <th>Total</th>
            <th>Phone</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          ${bookings.map(booking => `
            <tr>
              <td>${escapeHtml(booking.customerName)}</td>
              <td>${escapeHtml(typeof getBookingDisplayCode === 'function' ? getBookingDisplayCode(booking) : (booking.shortId || booking.id))}</td>
              <td>${escapeHtml(booking.petName)} (${escapeHtml(booking.petType)})</td>
              <td>${escapeHtml(booking.packageName)}</td>
              <td>${formatDate(booking.date)}</td>
              <td>${formatTime(booking.time)}</td>
              <td>${formatCurrency(booking.totalPrice || booking.cost?.subtotal || 0)}</td>
              <td>${escapeHtml(booking.phone)}</td>
              <td>
                <button class="btn btn-danger btn-sm" onclick="openCancelModal('${booking.id}')">
                  Cancel
                </button>
                <button class="btn btn-outline btn-sm" onclick="openBookingDetail('${booking.id}')">
                  View
                </button>
                <button class="btn btn-secondary btn-sm" onclick="openRescheduleModal('${booking.id}')">
                  Reschedule
                </button>
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  `;
}

// Load calendar view
function loadCalendarView() {
  const dateInput = document.getElementById('calendarDate');
  if (dateInput) {
    dateInput.min = getMinDate();
    dateInput.value = new Date().toISOString().split('T')[0];
    
    dateInput.addEventListener('change', function() {
      loadCalendarAppointments(this.value);
      updateCalendarBlockStatus(this.value);
    });

    // Load today's appointments
    loadCalendarAppointments(dateInput.value);
    updateCalendarBlockStatus(dateInput.value);
  }
  setupCalendarBlockControls();
  renderCalendarBlackoutList();
}

// Load appointments for selected date
function loadCalendarAppointments(date) {
  const bookings = getBookings();
  const blackout = typeof getCalendarBlackout === 'function' ? getCalendarBlackout(date) : null;
  const dayBookings = bookings.filter(b => b.date === date && !['cancelled','cancelledByCustomer','cancelledByAdmin'].includes(b.status));

  const container = document.getElementById('calendarAppointments');
  if (!container) return;

  if (blackout) {
    container.innerHTML = `
      <div class="card" style="text-align:center; padding:2rem;">
        <div style="font-size:2.5rem; margin-bottom:0.5rem;">🚫</div>
        <h3 style="margin-bottom:0.5rem;">Closed for ${formatDate(date)}</h3>
        <p style="color:var(--gray-600);">${escapeHtml(blackout.reason || 'Admin hold')}</p>
      </div>
    `;
    return;
  }

  if (dayBookings.length === 0) {
    container.innerHTML = '<p class="empty-state">No appointments for this date</p>';
    return;
  }

  // Sort by time
  dayBookings.sort((a, b) => {
    const timeA = a.time.replace('am', '').replace('pm', '');
    const timeB = b.time.replace('am', '').replace('pm', '');
    return timeA.localeCompare(timeB);
  });

  container.innerHTML = `
    <div class="grid">
      ${dayBookings.map(booking => {
        const statusClass = booking.status === 'confirmed' 
          ? 'badge-confirmed' 
          : 'badge-pending';
        
        return `
          <div class="card">
            <div class="card-body">
              <h3 class="card-title">${escapeHtml(booking.petName)}</h3>
              <p><strong>Customer:</strong> ${escapeHtml(booking.customerName)}</p>
              <p><strong>Package:</strong> ${escapeHtml(booking.packageName)}</p>
              <p><strong>Time:</strong> ${formatTime(booking.time)}</p>
              <p><strong>Total:</strong> ${formatCurrency(booking.totalPrice || booking.cost?.subtotal || 0)}</p>
              <p><strong>Phone:</strong> ${escapeHtml(booking.phone)}</p>
              <p><span class="badge ${statusClass}">${escapeHtml(booking.status)}</span></p>
            </div>
          </div>
        `;
      }).join('')}
    </div>
  `;
}

function setupCalendarBlockControls() {
  const blockBtn = document.getElementById('calendarBlockBtn');
  if (blockBtn && blockBtn.dataset.bound !== 'true') {
    blockBtn.dataset.bound = 'true';
    blockBtn.addEventListener('click', blockSelectedDay);
  }
  const unblockBtn = document.getElementById('calendarUnblockBtn');
  if (unblockBtn && unblockBtn.dataset.bound !== 'true') {
    unblockBtn.dataset.bound = 'true';
    unblockBtn.addEventListener('click', unblockSelectedDay);
  }
}

function getSelectedCalendarDate() {
  const dateInput = document.getElementById('calendarDate');
  return dateInput?.value || null;
}

function blockSelectedDay() {
  const date = getSelectedCalendarDate();
  if (!date) {
    alert('Select a date first.');
    return;
  }
  const reasonInput = document.getElementById('calendarBlockReason');
  const reason = reasonInput?.value?.trim() || 'Closed by admin';
  if (!confirm(`Block ${formatDate(date)} for "${reason}"? All bookings on this day will be cancelled.`)) {
    return;
  }
  addCalendarBlackout(date, reason);
  cancelBookingsForDate(date, reason);
  loadCalendarAppointments(date);
  renderCalendarBlackoutList();
  updateCalendarBlockStatus(date);
  loadOverview();
  if (reasonInput) {
    reasonInput.value = '';
  }
  alert('Day blocked and affected customers notified via history log.');
}

function unblockSelectedDay() {
  const date = getSelectedCalendarDate();
  if (!date) {
    alert('Select a date first.');
    return;
  }
  if (!isCalendarBlackout(date)) {
    alert('Selected day is already open.');
    return;
  }
  if (!confirm(`Re-open ${formatDate(date)} for bookings?`)) {
    return;
  }
  removeCalendarBlackout(date);
  renderCalendarBlackoutList();
  updateCalendarBlockStatus(date);
  loadOverview();
  alert('Day reopened. Customers can now book again.');
}

function cancelBookingsForDate(date, reason) {
  const bookings = getBookings();
  let changed = false;
  bookings.forEach(booking => {
    if (booking.date === date && !['cancelled','cancelledByCustomer','cancelledByAdmin'].includes(booking.status)) {
      booking.status = 'cancelledByAdmin';
      booking.cancellationNote = `Closed day: ${reason}`;
      changed = true;
      logBookingHistory({
        bookingId: booking.id,
        action: 'cancelled',
        message: booking.cancellationNote,
        actor: 'admin'
      });
    }
  });
  if (changed) {
    saveBookings(bookings);
  }
}

function renderCalendarBlackoutList() {
  const container = document.getElementById('calendarBlackoutList');
  if (!container) return;
  const today = new Date().toISOString().split('T')[0];
  const entries = getCalendarBlackouts()
    .filter(entry => entry.date >= today)
    .sort((a, b) => a.date.localeCompare(b.date));
  if (!entries.length) {
    container.innerHTML = '<p class="empty-state" style="margin:0;">No closed days yet.</p>';
    return;
  }
  container.innerHTML = entries.map(entry => `
    <div class="sidebar-panel-item" style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.5rem;">
      <div>
        <strong>${formatDate(entry.date)}</strong>
        <p style="margin:0; font-size:0.85rem; color:var(--gray-600);">${escapeHtml(entry.reason)}</p>
      </div>
      <button class="btn btn-outline btn-sm" data-reopen-date="${entry.date}">Re-open</button>
    </div>
  `).join('');
  container.querySelectorAll('[data-reopen-date]').forEach(btn => {
    btn.addEventListener('click', () => {
      document.getElementById('calendarDate').value = btn.dataset.reopenDate;
      unblockSelectedDay();
    });
  });
}

function updateCalendarBlockStatus(date) {
  const statusEl = document.getElementById('calendarBlockStatus');
  if (!statusEl || !date) return;
  const blackout = getCalendarBlackout(date);
  if (blackout) {
    statusEl.textContent = `${formatDate(date)} is closed (${blackout.reason}).`;
  } else {
    statusEl.textContent = `${formatDate(date)} is open for bookings.`;
  }
}

// Load customer management
function loadCustomerManagement() {
  const users = getUsers();
  const customers = users.filter(u => u.role === 'customer' && !u.id.includes('walk-in'));
  const bookings = getBookings();

  // Add booking count to each customer
  const customersWithBookings = customers.map(customer => {
    const customerBookings = bookings.filter(b => b.userId === customer.id);
    return {
      ...customer,
      bookingCount: customerBookings.length
    };
  });

  renderCustomerTable(customersWithBookings);
}

// Render customer table
function renderCustomerTable(customers) {
  const container = document.getElementById('customersTable');
  if (!container) return;

  if (customers.length === 0) {
    container.innerHTML = '<p class="empty-state">No customers yet</p>';
    return;
  }

  container.innerHTML = `
    <div class="table-container">
      <table>
        <thead>
          <tr>
            <th>Name</th>
            <th>Email</th>
            <th>Joined Date</th>
            <th>Total Bookings</th>
          </tr>
        </thead>
        <tbody>
          ${customers.map(customer => `
            <tr>
              <td>${escapeHtml(customer.name)}</td>
              <td>${escapeHtml(customer.email)}</td>
              <td>${formatDate(new Date(customer.createdAt).toISOString().split('T')[0])}</td>
              <td>${customer.bookingCount}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  `;
}

// Booking detail modal
function openBookingDetail(bookingId) {
  const bookings = getBookings();
  const booking = bookings.find(b => b.id === bookingId);
  if (!booking) return;

  const packages = getPackages();
  const pkg = packages.find(p => p.id === booking.packageId);
  const history = getBookingHistory()
    .filter(entry => entry.bookingId === bookingId)
    .sort((a, b) => b.timestamp - a.timestamp);
  const bookingCode = typeof getBookingDisplayCode === 'function'
    ? getBookingDisplayCode(booking)
    : booking.id;
  const totalAmount = booking.totalPrice || booking.cost?.subtotal || 0;

  const statusClass = booking.status === 'confirmed'
    ? 'badge-confirmed'
    : ['cancelled','cancelledByCustomer','cancelledByAdmin'].includes(booking.status)
    ? 'badge-cancelled'
    : 'badge-pending';

  const historyHtml = history.length
    ? `<div class="history-list">${history.map(item => `
        <div style="padding:0.5rem 0; border-bottom:1px dashed var(--gray-200);">
          <strong>${new Date(item.timestamp).toLocaleString()}</strong><br>
          <span style="color:var(--gray-600); text-transform:capitalize;">${escapeHtml(item.action)}</span> – ${escapeHtml(item.message || '')}
        </div>
      `).join('')}</div>`
    : '<p class="empty-state" style="padding:1rem;">No history yet.</p>';

  showModal(`
    <h3 style="margin-top:0;">${escapeHtml(booking.customerName)} · ${escapeHtml(booking.petName)}</h3>
    <p><strong>Booking code:</strong> ${escapeHtml(bookingCode)}</p>
    <p><strong>Service:</strong> ${escapeHtml(booking.packageName)}${pkg ? ` (${pkg.duration} min)` : ''}</p>
    <p><strong>Schedule:</strong> ${formatDate(booking.date)} at ${formatTime(booking.time)}</p>
    <p><strong>Phone:</strong> ${escapeHtml(booking.phone)}</p>
    <p><strong>Groomer:</strong> ${escapeHtml(booking.groomerName || 'Auto-assign')}</p>
    <p><strong>Add-ons:</strong> ${booking.addOns?.length ? escapeHtml(booking.addOns.join(', ')) : 'None'}</p>
    ${totalAmount ? `<p><strong>Total:</strong> ${formatCurrency(totalAmount)}</p>` : ''}
    ${booking.cost ? `
      <div class="summary-card" style="margin:1rem 0;">
        <div class="summary-item">
          <span class="summary-label">Subtotal</span>
          <span class="summary-value">${formatCurrency(booking.cost.subtotal)}</span>
        </div>
        <div class="summary-item">
          <span class="summary-label">Booking fee</span>
          <span class="summary-value">-${formatCurrency(booking.cost.totalDueToday)}</span>
        </div>
        <div class="summary-item">
          <span class="summary-label">Balance on visit</span>
          <span class="summary-value">${formatCurrency(booking.cost.balanceOnVisit)}</span>
        </div>
      </div>
    ` : ''}
    <p>
      <strong>Status:</strong>
      <span class="badge ${statusClass}">${escapeHtml(booking.status)}</span>
    </p>
    ${booking.cancellationNote ? `<p><strong>Latest note:</strong> ${escapeHtml(booking.cancellationNote)}</p>` : ''}
    ${(booking.beforeImage || booking.afterImage) ? `
      <div class="before-after" style="margin:1rem 0;">
        ${booking.beforeImage ? `<figure><figcaption>Before</figcaption><img src="${booking.beforeImage}" alt="Before photo" /></figure>` : ''}
        ${booking.afterImage ? `<figure><figcaption>After</figcaption><img src="${booking.afterImage}" alt="After photo" /></figure>` : ''}
      </div>
    ` : ''}
    <h4>Activity</h4>
    ${historyHtml}
    <div class="modal-actions">
      ${booking.status === 'pending' ? `<button class="btn btn-success btn-sm" onclick="confirmBooking('${booking.id}')">Confirm</button>` : ''}
      ${['confirmed'].includes(booking.status) ? `<button class="btn btn-secondary btn-sm" onclick="openMediaModal('${booking.id}')">Add Photos</button>` : ''}
      ${booking.status !== 'cancelledByAdmin' && booking.status !== 'cancelledByCustomer' ? `<button class="btn btn-secondary btn-sm" onclick="openRescheduleModal('${booking.id}')">Reschedule</button>` : ''}
      ${booking.status !== 'cancelledByAdmin' && booking.status !== 'cancelledByCustomer' ? `<button class="btn btn-secondary btn-sm" onclick="openNoShowModal('${booking.id}')">Mark No-show</button>` : ''}
      ${booking.status !== 'cancelledByAdmin' && booking.status !== 'cancelledByCustomer' ? `<button class="btn btn-danger btn-sm" onclick="openCancelModal('${booking.id}')">Cancel</button>` : ''}
      <button class="btn btn-outline btn-sm" onclick="closeModal()">Close</button>
    </div>
  `);
}

function openRescheduleModal(bookingId) {
  const bookings = getBookings();
  const booking = bookings.find(b => b.id === bookingId);
  if (!booking) return;

  const packages = getPackages();
  const groomers = getGroomers();
  const timeSlots = ['9am-12pm', '12pm-3pm', '3pm-6pm']; // 3-hour intervals

  // Filter packages - show all except addons, or filter by pet type if needed
  const availablePackages = packages.filter(pkg => {
    if (pkg.type === 'addon') return false;
    if (pkg.type === 'any') return true;
    return !booking.petType || pkg.type === booking.petType;
  });

  const timeOptions = timeSlots.map(time => `
    <option value="${time}" ${booking.time === time ? 'selected' : ''}>${time}</option>
  `).join('');

  const packageOptions = availablePackages.map(pkg => {
    const minPrice = pkg.tiers && pkg.tiers.length > 0 ? pkg.tiers[0].price : (pkg.price || 0);
    return `
      <option value="${pkg.id}" ${booking.packageId === pkg.id ? 'selected' : ''}>
        ${escapeHtml(pkg.name)} • ₱${minPrice}
      </option>
    `;
  }).join('');

  const groomerOptions = groomers.map(g => `
    <option value="${g.id}" ${booking.groomerId === g.id ? 'selected' : ''}>${escapeHtml(g.name)}</option>
  `).join('');

  showModal(`
    <h3>Reschedule ${escapeHtml(booking.petName)}</h3>
    <form id="rescheduleForm" onsubmit="handleRescheduleSubmit(event, '${booking.id}')">
      <div class="form-group">
        <label class="form-label" for="rescheduleGroomer">Groomer</label>
        <select id="rescheduleGroomer" class="form-select" required>
          ${groomerOptions}
        </select>
      </div>
      <div class="form-group">
        <label class="form-label" for="rescheduleDate">New Date</label>
        <input type="date" id="rescheduleDate" class="calendar-input" value="${booking.date}" min="${getMinDate()}" required>
      </div>
      <div class="form-group">
        <label class="form-label" for="rescheduleTime">Time Slot</label>
        <select id="rescheduleTime" class="form-select" required>${timeOptions}</select>
      </div>
      <div class="form-group">
        <label class="form-label" for="reschedulePackage">Service</label>
        <select id="reschedulePackage" class="form-select" required>${packageOptions}</select>
      </div>
      <div class="form-group">
        <label class="form-label" for="rescheduleNote">Note to customer</label>
        <textarea id="rescheduleNote" class="form-input" rows="3" placeholder="Optional instructions or reason"></textarea>
      </div>
      <div class="modal-actions">
        <button class="btn btn-primary" type="submit">Save Changes</button>
        <button class="btn btn-outline" type="button" onclick="closeModal()">Cancel</button>
      </div>
    </form>
  `);
}

function handleRescheduleSubmit(event, bookingId) {
  event.preventDefault();
  const groomerInput = document.getElementById('rescheduleGroomer');
  const dateInput = document.getElementById('rescheduleDate');
  const timeInput = document.getElementById('rescheduleTime');
  const packageInput = document.getElementById('reschedulePackage');
  const noteInput = document.getElementById('rescheduleNote');

  const newGroomerId = groomerInput?.value;
  const newDate = dateInput?.value;
  const newTime = timeInput?.value;
  const newPackageId = packageInput?.value;
  if (!newGroomerId || !newDate || !newTime || !newPackageId) {
    alert('Please complete all fields.');
    return;
  }

  const bookings = getBookings();
  const booking = bookings.find(b => b.id === bookingId);
  if (!booking) return;

  // Check if the new time slot is available (only if groomer or date/time changed)
  if ((newGroomerId !== booking.groomerId || newDate !== booking.date || newTime !== booking.time)) {
    // Check availability excluding current booking
    const conflictingBooking = bookings.find(b => 
      b.id !== bookingId &&
      b.groomerId === newGroomerId &&
      b.date === newDate &&
      b.time === newTime &&
      !['cancelled', 'cancelledByCustomer', 'cancelledByAdmin'].includes(b.status)
    );
    if (conflictingBooking) {
      // Cancel the conflicting booking automatically
      if (confirm(`This time slot is already booked by ${conflictingBooking.customerName}. Cancel that booking and reschedule this one?`)) {
        conflictingBooking.status = 'cancelledByAdmin';
        conflictingBooking.cancellationNote = `Cancelled due to reschedule conflict with booking ${getBookingDisplayCode(booking)}`;
        logBookingHistory({
          bookingId: conflictingBooking.id,
          action: 'cancelled',
          message: `Cancelled due to reschedule conflict`,
          actor: 'admin'
        });
        saveBookings(bookings);
      } else {
        return;
      }
    }
  }

  const packages = getPackages();
  const groomers = getGroomers();
  const selectedPackage = packages.find(pkg => pkg.id === newPackageId);
  const selectedGroomer = groomers.find(g => g.id === newGroomerId);

  booking.groomerId = newGroomerId;
  booking.groomerName = selectedGroomer ? selectedGroomer.name : booking.groomerName;
  booking.date = newDate;
  booking.time = newTime;
  booking.packageId = newPackageId;
  booking.packageName = selectedPackage ? selectedPackage.name : booking.packageName;
  booking.status = 'pending';

  saveBookings(bookings);
  logBookingHistory({
    bookingId,
    action: 'rescheduled',
    message: `Moved to ${formatDate(newDate)} at ${formatTime(newTime)}. ${selectedPackage ? selectedPackage.name : ''} with ${selectedGroomer ? selectedGroomer.name : 'groomer'}`,
    actor: 'admin',
    note: noteInput?.value?.trim() || ''
  });

  closeModal();
  switchView(currentView);
  alert('Booking rescheduled and set to pending for confirmation.');
}

function openCancelModal(bookingId) {
  showModal(`
    <h3>Cancel Appointment</h3>
    <p style="color:var(--gray-600);">Share the reason so the customer sees it on their dashboard.</p>
    <div class="form-group">
      <label class="form-label" for="adminCancelNote">Reason</label>
      <textarea id="adminCancelNote" class="form-input" rows="3" placeholder="e.g. Groomer is on emergency leave"></textarea>
    </div>
    <div class="modal-actions">
      <button class="btn btn-danger" onclick="handleAdminCancel('${bookingId}')">Cancel Booking</button>
      <button class="btn btn-outline" onclick="closeModal()">Keep Booking</button>
    </div>
  `);
}

function handleAdminCancel(bookingId) {
  const note = document.getElementById('adminCancelNote')?.value?.trim() || 'Cancelled by admin';
  cancelBooking(bookingId, note, true);
  switchView(currentView);
  alert('Booking cancelled and customer notified.');
}

function openMediaModal(bookingId) {
  const bookings = getBookings();
  const booking = bookings.find(b => b.id === bookingId);
  if (!booking) return;
  showModal(`
    <h3>Attach Before & After · ${escapeHtml(booking.petName)}</h3>
    <div class="media-fieldset">
      <div class="form-group">
        <label class="form-label" for="beforeImageFile">Before Image</label>
        <input type="file" id="beforeImageFile" class="form-input" accept="image/*">
        <input type="text" id="beforeImageInput" class="form-input" style="margin-top:0.5rem;" value="${booking.beforeImage || ''}" placeholder="Or paste hosted image URL">
        <div class="media-preview" id="beforePreview">
          ${booking.beforeImage ? `<img src="${booking.beforeImage}" alt="Before photo">` : '<p>No photo yet.</p>'}
        </div>
      </div>
      <div class="form-group">
        <label class="form-label" for="afterImageFile">After Image</label>
        <input type="file" id="afterImageFile" class="form-input" accept="image/*">
        <input type="text" id="afterImageInput" class="form-input" style="margin-top:0.5rem;" value="${booking.afterImage || ''}" placeholder="Or paste hosted image URL">
        <div class="media-preview" id="afterPreview">
          ${booking.afterImage ? `<img src="${booking.afterImage}" alt="After photo">` : '<p>No photo yet.</p>'}
        </div>
      </div>
    </div>
    <div class="modal-actions">
      <button class="btn btn-primary" onclick="handleMediaSubmit('${booking.id}')">Save Gallery</button>
      <button class="btn btn-outline" onclick="closeModal()">Close</button>
    </div>
  `);

  document.getElementById('beforeImageFile')?.addEventListener('change', (event) => {
    handleMediaFileChange(event, 'beforeImageInput', 'beforePreview');
  });
  document.getElementById('afterImageFile')?.addEventListener('change', (event) => {
    handleMediaFileChange(event, 'afterImageInput', 'afterPreview');
  });
}

function handleMediaSubmit(bookingId) {
  const beforeInput = document.getElementById('beforeImageInput');
  const afterInput = document.getElementById('afterImageInput');
  const bookings = getBookings();
  const booking = bookings.find(b => b.id === bookingId);
  if (!booking) return;
  booking.beforeImage = beforeInput?.value?.trim() || '';
  booking.afterImage = afterInput?.value?.trim() || '';
  saveBookings(bookings);
  logBookingHistory({
    bookingId,
    action: 'media_updated',
    message: 'Updated grooming gallery',
    actor: 'admin'
  });
  closeModal();
  alert('Gallery updated for the customer.');
  renderCommunityReviewFeed('adminReviewFeed', 6);
}

function handleMediaFileChange(event, inputId, previewId) {
  const file = event.target.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    const input = document.getElementById(inputId);
    if (input) {
      input.value = reader.result;
    }
    updateMediaPreview(previewId, reader.result);
  };
  reader.readAsDataURL(file);
}

function updateMediaPreview(previewId, src) {
  const preview = document.getElementById(previewId);
  if (!preview) return;
  if (src) {
    preview.innerHTML = `<img src="${src}" alt="Uploaded preview">`;
  } else {
    preview.innerHTML = '<p>No photo yet.</p>';
  }
}

function openNoShowModal(bookingId) {
  showModal(`
    <h3>Mark as No-show</h3>
    <p style="color:var(--gray-600);">This will cancel the booking, log a warning, and notify the customer.</p>
    <div class="modal-actions">
      <button class="btn btn-danger" onclick="handleNoShowSubmit('${bookingId}')">Mark No-show</button>
      <button class="btn btn-outline" onclick="closeModal()">Close</button>
    </div>
  `);
}

function handleNoShowSubmit(bookingId) {
  const bookings = getBookings();
  const booking = bookings.find(b => b.id === bookingId);
  if (!booking) return;
  booking.status = 'cancelledByAdmin';
  booking.cancellationNote = 'Marked as no-show by admin';
  saveBookings(bookings);
  const warningInfo = incrementCustomerWarning(booking.userId, `No-show on ${formatDate(booking.date)} at ${formatTime(booking.time)}`);
  logBookingHistory({
    bookingId,
    action: 'no_show',
    message: 'Marked as no-show, warning issued',
    actor: 'admin'
  });
  closeModal();
  switchView(currentView);
  alert(`No-show recorded. Customer warnings: ${warningInfo?.warnings || 0}/5`);
  renderBlockedCustomersPanel();
}

// Groomer absences
function loadGroomerAbsencesView() {
  const absences = getStaffAbsences().sort((a, b) => b.createdAt - a.createdAt);
  renderGroomerAbsenceTable(absences);
}

function renderGroomerAbsenceTable(absences) {
  const container = document.getElementById('groomerAbsenceTable');
  if (!container) return;

  if (!absences.length) {
    container.innerHTML = '<p class="empty-state">No groomer absence requests yet.</p>';
    return;
  }

  container.innerHTML = `
    <div class="table-container">
      <table>
        <thead>
          <tr>
            <th>Groomer</th>
            <th>Date</th>
            <th>Reason</th>
            <th>Status</th>
            <th>Proof</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          ${absences.map(absence => {
            const badgeClass = absence.status === 'approved'
              ? 'badge-confirmed'
              : absence.status === 'pending'
              ? 'badge-pending'
              : 'badge-cancelled';
            return `
              <tr>
                <td>${escapeHtml(absence.staffName)}</td>
                <td>${formatDate(absence.date)}</td>
                <td>${escapeHtml(absence.reason)}</td>
                <td><span class="badge ${badgeClass}">${escapeHtml(absence.status)}</span></td>
                <td>${absence.proofData ? `<button class="btn btn-outline btn-sm" onclick="previewAbsenceProof('${absence.id}')">View</button>` : '—'}</td>
                <td>
                  <button class="btn btn-secondary btn-sm" onclick="openAbsenceDetail('${absence.id}')">Review</button>
                </td>
              </tr>
            `;
          }).join('')}
        </tbody>
      </table>
    </div>
  `;
}

function previewAbsenceProof(absenceId) {
  const absence = getStaffAbsences().find(a => a.id === absenceId);
  if (!absence || !absence.proofData) return;

  showModal(`
    <h3>Proof from ${escapeHtml(absence.staffName)}</h3>
    ${absence.proofData.includes('pdf')
      ? `<iframe src="${absence.proofData}" style="width:100%;height:400px;"></iframe>`
      : `<img src="${absence.proofData}" alt="Proof" style="width:100%;border-radius:var(--radius);">`}
    <div class="modal-actions">
      <button class="btn btn-outline" onclick="closeModal()">Close</button>
    </div>
  `);
}

function openAbsenceDetail(absenceId) {
  const absence = getStaffAbsences().find(a => a.id === absenceId);
  if (!absence) return;

  const canReview = absence.status === 'pending';
  showModal(`
    <h3>Review ${escapeHtml(absence.staffName)}</h3>
    <p><strong>Date:</strong> ${formatDate(absence.date)}</p>
    <p><strong>Reason:</strong> ${escapeHtml(absence.reason)}</p>
    ${absence.proofData ? `<div style="margin:1rem 0;">
      ${absence.proofData.includes('pdf')
        ? `<iframe src="${absence.proofData}" style="width:100%;height:320px;"></iframe>`
        : `<img src="${absence.proofData}" style="width:100%;border-radius:var(--radius);">`}
    </div>` : '<p>No proof submitted.</p>'}
    <div class="form-group">
      <label class="form-label" for="absenceNote">Admin Note</label>
      <textarea id="absenceNote" class="form-input" rows="3" placeholder="Add a note for the groomer">${absence.adminNote || ''}</textarea>
    </div>
    <div class="modal-actions">
      ${canReview ? `
        <button class="btn btn-success btn-sm" onclick="processAbsence('${absence.id}', 'approved')">Approve</button>
        <button class="btn btn-danger btn-sm" onclick="processAbsence('${absence.id}', 'rejected')">Reject</button>
      ` : ''}
      <button class="btn btn-outline btn-sm" onclick="closeModal()">Close</button>
    </div>
  `);
}

function processAbsence(absenceId, status) {
  const absences = getStaffAbsences();
  const absence = absences.find(a => a.id === absenceId);
  if (!absence) return;

  const noteInput = document.getElementById('absenceNote');
  absence.status = status;
  absence.adminNote = noteInput ? noteInput.value.trim() : '';
  absence.reviewedAt = Date.now();

  saveStaffAbsences(absences);
  closeModal();
  loadGroomerAbsencesView();
  updateGroomerAlertPanel(absences);
  alert(`Marked as ${status}.`);
}

function updateGroomerAlertPanel(absences = getStaffAbsences()) {
  const container = document.getElementById('staffAlertPanel');
  if (!container) return;

  const pending = absences.filter(a => a.status === 'pending');
  if (pending.length === 0) {
    container.innerHTML = '<p class="empty-state" style="margin:0;">All caught up!</p>';
    return;
  }

  container.innerHTML = pending.slice(0, 3).map(absence => `
    <div class="sidebar-panel-item">
      <strong>${escapeHtml(absence.staffName || 'Groomer')}</strong>
      <p style="margin:0.25rem 0;">${formatDate(absence.date)}</p>
      <button class="btn btn-outline btn-sm" data-absence-id="${absence.id}">Review</button>
    </div>
  `).join('') + (pending.length > 3 ? `<p style="font-size:0.875rem;color:var(--gray-500);">+${pending.length - 3} more</p>` : '');

  container.querySelectorAll('[data-absence-id]').forEach(btn => {
    btn.addEventListener('click', () => openAbsenceDetail(btn.dataset.absenceId));
  });
}

function renderCommunityReviewFeed(targetId = 'adminReviewFeed', limit = 6) {
  const container = document.getElementById(targetId);
  if (!container || typeof getPublicReviewEntries !== 'function') return;
  const entries = getPublicReviewEntries(limit);
  if (!entries.length) {
    container.innerHTML = '<p class="empty-state" style="margin:0;">No shared galleries yet.</p>';
    return;
  }
  container.innerHTML = entries.map(entry => `
    <article class="review-card">
      <div class="review-card-gallery">
        <img src="${entry.beforeImage}" alt="Before ${escapeHtml(entry.petName)}">
        <img src="${entry.afterImage}" alt="After ${escapeHtml(entry.petName)}">
      </div>
      <div class="review-card-content">
        <h4 style="margin-bottom:0.35rem;">${escapeHtml(entry.petName)}</h4>
        <p style="font-size:0.85rem; color:var(--gray-600); margin-bottom:0.5rem;">
          ${formatDate(entry.date)} · ${escapeHtml(entry.packageName)}
        </p>
        <p style="font-size:0.9rem; color:var(--gray-700);">
          ${entry.review ? `"${escapeHtml(entry.review)}"` : 'No review yet.'}
        </p>
        <div class="review-card-meta">
          Code ${escapeHtml(entry.shortId)} · ${escapeHtml(entry.customerName)}
        </div>
      </div>
    </article>
  `).join('');
}

function renderBlockedCustomersPanel() {
  const container = document.getElementById('blockedCustomersPanel');
  if (!container) return;
  const blocked = getUsers().filter(user => user.role === 'customer' && user.isBanned);
  const bookings = getBookings();
  
  if (!blocked.length) {
    container.innerHTML = '<p class="empty-state" style="margin:0; font-size:0.85rem;">No blocked customers</p>';
    return;
  }
  
  container.innerHTML = blocked.map(user => {
    // Find no-show bookings for this user
    const noShowBookings = bookings.filter(b => 
      b.userId === user.id && 
      ['cancelledByAdmin'].includes(b.status) &&
      b.cancellationNote?.toLowerCase().includes('no-show')
    );
    
    return `
      <div class="sidebar-panel-item" style="margin-bottom:0.75rem; padding:0.75rem; background:var(--gray-50); border-radius:var(--radius-sm);">
        <strong>${escapeHtml(user.name)}</strong>
        <p style="margin:0.25rem 0; font-size:0.85rem; color:var(--gray-600);">${user.warningCount || 0}/5 warnings</p>
        ${noShowBookings.length ? `<p style="margin:0.25rem 0; font-size:0.85rem; color:var(--warning-600);">${noShowBookings.length} no-show(s)</p>` : ''}
        <div style="display:flex; gap:0.5rem; margin-top:0.5rem; flex-wrap:wrap;">
          <button class="btn btn-outline btn-sm" data-lift-ban="${user.id}">Confirm Lift</button>
          ${noShowBookings.length ? `<button class="btn btn-outline btn-sm" onclick="viewNoShowBookings('${user.id}')">View Details</button>` : ''}
        </div>
      </div>
    `;
  }).join('');
  
  container.querySelectorAll('[data-lift-ban]').forEach(btn => {
    btn.addEventListener('click', () => openLiftBanModal(btn.dataset.liftBan));
  });
}

function openLiftBanModal(userId) {
  const users = getUsers();
  const user = users.find(u => u.id === userId);
  if (!user) return;
  showModal(`
    <h3>Lift ban for ${escapeHtml(user.name)}</h3>
    <p style="color: var(--gray-600); margin-bottom: 1rem;">
      ${user.warningCount || 0}/5 warnings · ${user.isBanned ? 'Currently banned' : 'Active'}
    </p>
    <p style="color: var(--gray-600);">Confirm that the customer paid the ₱100 booking fee and is cleared to book again.</p>
    <div class="modal-actions">
      <button class="btn btn-primary" onclick="handleLiftBan('${userId}', true)">Confirm Lift Ban</button>
      <button class="btn btn-outline" onclick="closeModal()">Cancel</button>
    </div>
  `);
}

function viewNoShowBookings(userId) {
  const bookings = getBookings();
  const user = getUsers().find(u => u.id === userId);
  const noShowBookings = bookings.filter(b => 
    b.userId === userId && 
    ['cancelledByAdmin'].includes(b.status) &&
    b.cancellationNote?.toLowerCase().includes('no-show')
  );
  
  if (!noShowBookings.length) {
    alert('No no-show bookings found for this customer.');
    return;
  }
  
  const bookingsList = noShowBookings.map(b => `
    <div style="padding:0.75rem; margin-bottom:0.5rem; background:var(--gray-50); border-radius:var(--radius-sm);">
      <strong>${escapeHtml(b.petName)}</strong><br>
      <span style="font-size:0.85rem; color:var(--gray-600);">
        ${formatDate(b.date)} at ${formatTime(b.time)}<br>
        ${b.groomerName ? `Groomer: ${escapeHtml(b.groomerName)}` : ''}
      </span>
      <div style="margin-top:0.5rem;">
        <button class="btn btn-danger btn-sm" onclick="cancelBookingForDate('${b.date}', '${b.groomerId || ''}')">Cancel Date/Groomer</button>
      </div>
    </div>
  `).join('');
  
  showModal(`
    <h3>No-Show Bookings for ${escapeHtml(user?.name || 'Customer')}</h3>
    <div style="max-height:400px; overflow-y:auto;">
      ${bookingsList}
    </div>
    <div class="modal-actions" style="margin-top:1rem;">
      <button class="btn btn-outline" onclick="closeModal()">Close</button>
    </div>
  `);
}

function cancelBookingForDate(date, groomerId) {
  const bookings = getBookings();
  let cancelled = 0;
  
  bookings.forEach(booking => {
    if (booking.date === date && 
        (!groomerId || booking.groomerId === groomerId) &&
        !['cancelled', 'cancelledByCustomer', 'cancelledByAdmin'].includes(booking.status)) {
      booking.status = 'cancelledByAdmin';
      booking.cancellationNote = `Cancelled due to no-show on ${formatDate(date)}`;
      cancelled++;
      logBookingHistory({
        bookingId: booking.id,
        action: 'cancelled',
        message: booking.cancellationNote,
        actor: 'admin'
      });
    }
  });
  
  if (cancelled > 0) {
    saveBookings(bookings);
    alert(`${cancelled} booking(s) cancelled for ${formatDate(date)}${groomerId ? ' with selected groomer' : ''}.`);
    closeModal();
    loadOverview();
  } else {
    alert('No bookings found to cancel.');
  }
}

function handleLiftBan(userId, skipPrompt = false) {
  const users = getUsers();
  const user = users.find(u => u.id === userId);
  if (!user) return;
  if (!skipPrompt && !confirm(`Lift the ban for ${user.name}?`)) {
    return;
  }
  liftCustomerBan(userId);
  renderBlockedCustomersPanel();
  renderLiftBanPanel();
  closeModal();
  alert(`${user.name}'s ban has been lifted.`);
}

// Booking history log view
let adminHistoryState = {
  page: 1,
  pageSize: 5
};

function renderBookingHistory() {
  const container = document.getElementById('bookingHistoryTable');
  if (!container) return;

  const history = getBookingHistory().sort((a, b) => b.timestamp - a.timestamp);
  const bookings = getBookings();
  if (!history.length) {
    container.innerHTML = '<p class="empty-state">No booking activity yet.</p>';
    const controls = document.getElementById('historyControls');
    if (controls) controls.innerHTML = '';
    return;
  }

  // Pagination controls
  const totalPages = Math.ceil(history.length / adminHistoryState.pageSize);
  const start = (adminHistoryState.page - 1) * adminHistoryState.pageSize;
  const end = start + adminHistoryState.pageSize;
  const currentHistory = history.slice(start, end);

  const controls = document.getElementById('historyControls');
  if (controls) {
    controls.innerHTML = `
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem; flex-wrap: wrap; gap: 1rem;">
        <div style="display: flex; align-items: center; gap: 0.5rem;">
          <label for="historyPageSize" style="font-size: 0.9rem; color: var(--gray-600);">Show:</label>
          <select id="historyPageSize" class="form-select" style="width: auto; padding: 0.5rem;" onchange="changeHistoryPageSize(this.value)">
            <option value="3" ${adminHistoryState.pageSize === 3 ? 'selected' : ''}>3</option>
            <option value="5" ${adminHistoryState.pageSize === 5 ? 'selected' : ''}>5</option>
            <option value="10" ${adminHistoryState.pageSize === 10 ? 'selected' : ''}>10</option>
            <option value="20" ${adminHistoryState.pageSize === 20 ? 'selected' : ''}>20</option>
          </select>
          <span style="font-size: 0.9rem; color: var(--gray-600);">entries</span>
        </div>
        <div style="display: flex; align-items: center; gap: 0.5rem;">
          <span style="font-size: 0.9rem; color: var(--gray-600);">
            Showing ${start + 1} to ${Math.min(end, history.length)} of ${history.length}
          </span>
          ${totalPages > 1 ? `
            <button class="btn btn-outline btn-sm" onclick="changeHistoryPage(${adminHistoryState.page - 1})" ${adminHistoryState.page === 1 ? 'disabled' : ''}>Previous</button>
            <span style="font-size: 0.9rem; color: var(--gray-600);">Page ${adminHistoryState.page} of ${totalPages}</span>
            <button class="btn btn-outline btn-sm" onclick="changeHistoryPage(${adminHistoryState.page + 1})" ${adminHistoryState.page === totalPages ? 'disabled' : ''}>Next</button>
          ` : ''}
        </div>
      </div>
    `;
  }

  container.innerHTML = `
    <div class="table-container">
      <table>
        <thead>
          <tr>
            <th>Date</th>
            <th>Booking ID</th>
            <th>Action</th>
            <th>Details</th>
            <th>Total</th>
            <th>Manage</th>
          </tr>
        </thead>
        <tbody>
          ${currentHistory.map(entry => `
            <tr>
              <td>${new Date(entry.timestamp).toLocaleString()}</td>
              <td>${escapeHtml(entry.bookingId)}</td>
              <td>${escapeHtml(entry.action)}${entry.actor ? ` (${escapeHtml(entry.actor)})` : ''}</td>
              <td>
                ${formatHistoryDetails(entry, bookings)}
              </td>
              <td>${formatHistoryAmount(entry.bookingId, bookings)}</td>
              <td>${renderHistoryActions(entry.bookingId, bookings)}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  `;

  container.querySelectorAll('[data-history-cancel]').forEach(btn => {
    btn.addEventListener('click', () => {
      const bookingId = btn.dataset.historyCancel;
      cancelBooking(bookingId);
    });
  });
}

function changeHistoryPageSize(newSize) {
  adminHistoryState.pageSize = parseInt(newSize);
  adminHistoryState.page = 1;
  renderBookingHistory();
}

function changeHistoryPage(newPage) {
  const history = getBookingHistory();
  const totalPages = Math.ceil(history.length / adminHistoryState.pageSize);
  if (newPage >= 1 && newPage <= totalPages) {
    adminHistoryState.page = newPage;
    renderBookingHistory();
  }
}

function getBookingForHistory(bookingId, bookings = []) {
  return bookings.find(b => b.id === bookingId);
}

function formatHistoryDetails(entry, bookings = []) {
  const booking = getBookingForHistory(entry.bookingId, bookings);
  let detailText = escapeHtml(entry.message || entry.note || '');
  if (booking) {
    const status = formatBookingStatus(booking.status);
    const cost = booking.cost;
    const total = booking.totalPrice || cost?.subtotal || 0;
    const balance = booking.balanceOnVisit ?? cost?.balanceOnVisit ?? 0;
    const bookingFee = cost?.bookingFee || 100;
    const services = Array.isArray(booking.singleServices) && booking.singleServices.length
      ? booking.singleServices.map(getSingleServiceLabel).join(', ')
      : '';
    const addOns = cost?.addOns?.length
      ? cost.addOns.map(addon => `${escapeHtml(addon.label)} (${formatCurrency(addon.price)})`).join(', ')
      : (booking.addOns?.length ? escapeHtml(booking.addOns.join(', ')) : '');
    
    detailText += `
      <div style="font-size:0.85rem; color:var(--gray-600); margin-top:0.35rem;">
        <strong>Status:</strong> ${escapeHtml(status)}<br>
        ${booking.petName ? `<strong>Pet:</strong> ${escapeHtml(booking.petName)}<br>` : ''}
        ${booking.packageName ? `<strong>Package:</strong> ${escapeHtml(booking.packageName)}<br>` : ''}
        ${cost?.weightLabel ? `<strong>Weight:</strong> ${escapeHtml(cost.weightLabel)}<br>` : ''}
        ${services ? `<strong>Services:</strong> ${escapeHtml(services)}<br>` : ''}
        ${addOns ? `<strong>Add-ons:</strong> ${addOns}<br>` : ''}
        ${total ? `<strong>Subtotal:</strong> ${formatCurrency(total)}<br>` : ''}
        <strong>Booking Fee:</strong> ${formatCurrency(bookingFee)}<br>
        ${balance ? `<strong>Balance on Visit:</strong> ${formatCurrency(balance)}<br>` : ''}
        ${cost?.totalAmount ? `<strong>Total Amount:</strong> ${formatCurrency(cost.totalAmount)}` : total ? `<strong>Total Amount:</strong> ${formatCurrency(total + bookingFee)}` : ''}
      </div>
    `;
  }
  return detailText || '—';
}

function formatHistoryAmount(bookingId, bookings = []) {
  const booking = getBookingForHistory(bookingId, bookings);
  if (!booking) return '—';
  const cost = booking.cost;
  const total = booking.totalPrice || cost?.subtotal || 0;
  const bookingFee = cost?.bookingFee || 100;
  const totalAmount = cost?.totalAmount || (total + bookingFee);
  return totalAmount ? formatCurrency(totalAmount) : '—';
}

function renderHistoryActions(bookingId, bookings = []) {
  const booking = getBookingForHistory(bookingId, bookings);
  if (!booking) return '—';
  
  const actions = [];
  
  if (booking.status === 'pending') {
    actions.push(`<button class="btn btn-success btn-sm" onclick="confirmBooking('${bookingId}')">Approve</button>`);
  }
  
  if (['pending', 'confirmed'].includes(booking.status)) {
    actions.push(`<button class="btn btn-secondary btn-sm" onclick="openRescheduleModal('${bookingId}')">Resched</button>`);
  }
  
  if (['pending', 'confirmed'].includes(booking.status)) {
    actions.push(`<button class="btn btn-danger btn-sm" onclick="openCancelModal('${bookingId}')">Cancel</button>`);
  }
  
  if (booking.status === 'confirmed') {
    actions.push(`<button class="btn btn-warning btn-sm" onclick="openNoShowModal('${bookingId}')">No Show</button>`);
  }
  
  if (actions.length === 0) {
    return '<span style="color:var(--gray-500); font-size:0.85rem;">No actions</span>';
  }
  
  return actions.join(' ');
}

function getSingleServiceLabel(serviceId) {
  const pricing = window.SINGLE_SERVICE_PRICING || {};
  return pricing[serviceId]?.label || serviceId;
}

function showModal(content) {
  const modalRoot = document.getElementById('modalRoot');
  if (!modalRoot) return;
  modalRoot.innerHTML = `
    <div class="modal-overlay">
      <div class="modal">
        <button class="modal-close" onclick="closeModal()">×</button>
        ${content}
      </div>
    </div>
  `;
}

function closeModal() {
  const modalRoot = document.getElementById('modalRoot');
  if (modalRoot) {
    modalRoot.innerHTML = '';
  }
}

// Confirm booking
function confirmBooking(bookingId) {
  if (!confirm('Are you sure you want to confirm this booking?')) {
    return;
  }

  const bookings = getBookings();
  const booking = bookings.find(b => b.id === bookingId);
  
  if (booking) {
    booking.status = 'confirmed';
    saveBookings(bookings);
    logBookingHistory({
      bookingId,
      action: 'confirmed',
      message: `Confirmed for ${formatDate(booking.date)} at ${formatTime(booking.time)}`,
      actor: 'admin'
    });
    closeModal();
    
    // Reload current view
    switchView(currentView);
    alert('Booking confirmed successfully!');
  }
}

// Cancel booking
function cancelBooking(bookingId, note = '', skipPrompt = false) {
  if (!skipPrompt && !confirm('Are you sure you want to cancel this booking?')) {
    return;
  }

  const bookings = getBookings();
  const booking = bookings.find(b => b.id === bookingId);
  
  if (booking) {
    booking.status = 'cancelledByAdmin';
    booking.cancellationNote = note || 'Cancelled by admin';
    saveBookings(bookings);
    logBookingHistory({
      bookingId,
      action: 'cancelled',
      message: booking.cancellationNote,
      actor: 'admin'
    });
    closeModal();
    
    // Reload current view
    switchView(currentView);
    alert('Booking cancelled successfully!');
  }
}

// Make functions globally available
window.confirmBooking = confirmBooking;
window.cancelBooking = cancelBooking;
window.openBookingDetail = openBookingDetail;
window.sortBookings = sortBookings;
window.openRescheduleModal = openRescheduleModal;
window.handleRescheduleSubmit = handleRescheduleSubmit;
window.openCancelModal = openCancelModal;
window.handleAdminCancel = handleAdminCancel;
window.openMediaModal = openMediaModal;
window.liftCustomerBan = liftCustomerBan;
window.handleMediaSubmit = handleMediaSubmit;
window.openNoShowModal = openNoShowModal;
window.handleNoShowSubmit = handleNoShowSubmit;
window.previewAbsenceProof = previewAbsenceProof;
window.openAbsenceDetail = openAbsenceDetail;
window.processAbsence = processAbsence;
window.closeModal = closeModal;
window.filterRecentBookings = filterRecentBookings;
window.toggleRecentCollapsed = toggleRecentCollapsed;
window.openLiftBanModal = openLiftBanModal;
window.viewNoShowBookings = viewNoShowBookings;
window.cancelBookingForDate = cancelBookingForDate;

function renderLiftBanPanel() {
  const container = document.getElementById('liftBanPanel');
  if (!container) return;
  
  // This would typically come from a lift ban requests system
  // For now, show approved lift bans from blocked customers who have been unblocked
  const users = getUsers();
  const recentlyLifted = users.filter(user => 
    user.role === 'customer' && 
    !user.isBanned && 
    (user.warningCount || 0) >= 5
  );
  
  if (!recentlyLifted.length) {
    container.innerHTML = '<p class="empty-state" style="margin:0; font-size:0.85rem;">No lift ban requests</p>';
    return;
  }
  
  container.innerHTML = recentlyLifted.slice(0, 3).map(user => `
    <div class="sidebar-panel-item" style="margin-bottom:0.5rem; padding:0.5rem; background:var(--success-50); border-radius:var(--radius-sm);">
      <strong>${escapeHtml(user.name)}</strong>
      <p style="margin:0.25rem 0; font-size:0.85rem; color:var(--gray-600);">Ban lifted</p>
    </div>
  `).join('') + (recentlyLifted.length > 3 ? `<p style="font-size:0.85rem;color:var(--gray-500);">+${recentlyLifted.length - 3} more</p>` : '');
}

// Escape HTML
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function formatBookingStatus(status) {
  switch(status) {
    case 'pending':
      return 'pending';
    case 'confirmed':
      return 'confirmed';
    case 'completed':
      return 'completed';
    case 'cancelledByCustomer':
      return 'cancelled by customer';
    case 'cancelledByAdmin':
      return 'cancelled by admin';
    default:
      return status;
  }
}

// Walk-in booking state
let walkInBookingData = {
  step: 1,
  petType: null,
  packageId: null,
  groomerId: null,
  date: null,
  time: null,
  customerName: '',
  phone: '',
  petName: '',
  vaccination: '',
  weight: '',
  singleServices: [],
  addOns: []
};

// Load walk-in appointment form
function loadWalkInForm() {
  walkInBookingData = {
    step: 1,
    petType: null,
    packageId: null,
    groomerId: null,
    date: null,
    time: null,
    customerName: '',
    phone: '',
    petName: '',
    vaccination: '',
    weight: ''
  };
  
  // Setup pet type selection
  document.querySelectorAll('.pet-type-card').forEach(card => {
    card.addEventListener('click', function() {
      const petType = this.dataset.petType;
      walkInBookingData.petType = petType;
      document.querySelectorAll('.pet-type-card').forEach(c => c.classList.remove('selected'));
      this.classList.add('selected');
      setTimeout(() => walkInNextStep(), 300);
    });
  });
  
  // Setup navigation buttons
  const prevBtn = document.getElementById('walkInPrevBtn');
  const nextBtn = document.getElementById('walkInNextBtn');
  const submitBtn = document.getElementById('walkInSubmitBtn');
  
  if (prevBtn) prevBtn.addEventListener('click', walkInPrevStep);
  if (nextBtn) nextBtn.addEventListener('click', walkInNextStep);
  if (submitBtn) submitBtn.addEventListener('click', handleWalkInSubmit);
  
  // Setup form submission
  const form = document.getElementById('walkInForm');
  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      walkInNextStep();
    });
  }
  
  updateWalkInStep(1);
  updateWalkInSummary();
}

function updateWalkInStep(step) {
  walkInBookingData.step = step;
  
  // Update step indicators
  document.querySelectorAll('.booking-steps .step').forEach((s, i) => {
    const stepNum = parseInt(s.dataset.step);
    s.classList.toggle('active', stepNum === step);
    s.classList.toggle('completed', stepNum < step);
  });
  
  // Show/hide step content
  for (let i = 1; i <= 5; i++) {
    const stepContent = document.getElementById(`walkInStep${i}`);
    if (stepContent) {
      stepContent.style.display = i === step ? 'block' : 'none';
    }
  }
  
  // Show/hide navigation buttons
  const prevBtn = document.getElementById('walkInPrevBtn');
  const nextBtn = document.getElementById('walkInNextBtn');
  const submitBtn = document.getElementById('walkInSubmitBtn');
  
  if (prevBtn) prevBtn.style.display = step > 1 ? 'block' : 'none';
  if (nextBtn) nextBtn.style.display = step < 5 ? 'block' : 'none';
  if (submitBtn) submitBtn.style.display = step === 5 ? 'block' : 'none';
  
  // Load step-specific content
  if (step === 2) loadWalkInPackages();
  if (step === 3) loadWalkInGroomers();
  if (step === 4) loadWalkInCustomerForm();
  if (step === 5) loadWalkInReview();
  
  updateWalkInSummary();
}

function walkInNextStep() {
  if (walkInBookingData.step === 1 && !walkInBookingData.petType) {
    alert('Please select a pet type');
    return;
  }
  if (walkInBookingData.step === 2 && !walkInBookingData.packageId) {
    alert('Please select a package');
    return;
  }
  if (walkInBookingData.step === 3) {
    if (!walkInBookingData.groomerId || !walkInBookingData.date || !walkInBookingData.time) {
      alert('Please select a groomer, date, and time');
      return;
    }
    if (typeof isCalendarBlackout === 'function' && isCalendarBlackout(walkInBookingData.date)) {
      alert('Selected date is closed. Please choose another date.');
      return;
    }
  }
  if (walkInBookingData.step === 4) {
    const name = document.getElementById('walkInName')?.value.trim();
    const phone = document.getElementById('walkInPhone')?.value.trim();
    const petName = document.getElementById('walkInPetName')?.value.trim();
    const vaccination = document.querySelector('input[name="walkInVaccination"]:checked')?.value;
    const weight = document.getElementById('walkInWeight')?.value;
    
    if (!name || !phone || !petName || !vaccination || !weight) {
      alert('Please complete all customer information fields');
      return;
    }
    
    if (!validatePhoneNumber(phone)) {
      alert('Please enter a valid 11-digit phone number (starting with 0 or +63)');
      return;
    }
    
    walkInBookingData.customerName = name;
    walkInBookingData.phone = phone;
    walkInBookingData.petName = petName;
    walkInBookingData.vaccination = vaccination;
    walkInBookingData.weight = weight;
  }
  
  if (walkInBookingData.step < 5) {
    updateWalkInStep(walkInBookingData.step + 1);
  }
}

function walkInPrevStep() {
  if (walkInBookingData.step > 1) {
    updateWalkInStep(walkInBookingData.step - 1);
  }
}

function loadWalkInPackages() {
  const container = document.getElementById('walkInPackagesContainer');
  if (!container) return;
  
  const packages = getPackages().filter(pkg => {
    if (pkg.type === 'addon') return false;
    if (pkg.type === 'any') return true;
    return pkg.type === walkInBookingData.petType;
  });
  
  container.innerHTML = packages.map(pkg => {
    const minPrice = pkg.tiers && pkg.tiers.length > 0 ? pkg.tiers[0].price : 0;
    const isSelected = walkInBookingData.packageId === pkg.id;
    return `
      <div class="package-card card card-selectable ${isSelected ? 'selected' : ''}" 
           data-package-id="${pkg.id}" 
           style="cursor: pointer; padding: 1.5rem;">
        <h3 style="margin-bottom: 0.5rem;">${escapeHtml(pkg.name)}</h3>
        <p style="color: var(--gray-600); margin-bottom: 1rem;">${escapeHtml(pkg.description || '')}</p>
        <div style="font-size: 1.5rem; font-weight: 700; color: var(--purple);">₱${minPrice}</div>
      </div>
    `;
  }).join('');
  
  container.querySelectorAll('.package-card').forEach(card => {
    card.addEventListener('click', function() {
      walkInBookingData.packageId = this.dataset.packageId;
      document.querySelectorAll('.package-card').forEach(c => c.classList.remove('selected'));
      this.classList.add('selected');
      updateWalkInSummary();
    });
  });
}

function loadWalkInGroomers() {
  const container = document.getElementById('walkInGroomersContainer');
  if (!container) return;
  
  const groomers = getGroomers();
  container.innerHTML = `
    <div class="groomer-grid" style="display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 1rem; margin-bottom: 2rem;">
      ${groomers.map(g => {
        const isSelected = walkInBookingData.groomerId === g.id;
        return `
          <div class="groomer-card card card-selectable ${isSelected ? 'selected' : ''}" 
               data-groomer-id="${g.id}" 
               style="cursor: pointer; padding: 1.5rem; text-align: center;">
            <div style="font-size: 3rem; margin-bottom: 0.5rem;">${g.avatar || '👨‍⚕️'}</div>
            <h4>${escapeHtml(g.name)}</h4>
          </div>
        `;
      }).join('')}
    </div>
  `;
  
  container.querySelectorAll('.groomer-card').forEach(card => {
    card.addEventListener('click', function() {
      walkInBookingData.groomerId = this.dataset.groomerId;
      document.querySelectorAll('.groomer-card').forEach(c => c.classList.remove('selected'));
      this.classList.add('selected');
      setupWalkInCalendarTimePicker(walkInBookingData.groomerId);
      updateWalkInSummary();
    });
  });
  
  if (walkInBookingData.groomerId) {
    setupWalkInCalendarTimePicker(walkInBookingData.groomerId);
  }
}

function loadWalkInCustomerForm() {
  // Form is already in HTML, just populate if needed
  if (walkInBookingData.customerName) {
    const nameInput = document.getElementById('walkInName');
    if (nameInput) nameInput.value = walkInBookingData.customerName;
  }
  if (walkInBookingData.phone) {
    const phoneInput = document.getElementById('walkInPhone');
    if (phoneInput) phoneInput.value = walkInBookingData.phone;
  }
  if (walkInBookingData.petName) {
    const petNameInput = document.getElementById('walkInPetName');
    if (petNameInput) petNameInput.value = walkInBookingData.petName;
  }
  if (walkInBookingData.vaccination) {
    const vaccinationInput = document.querySelector(`input[name="walkInVaccination"][value="${walkInBookingData.vaccination}"]`);
    if (vaccinationInput) vaccinationInput.checked = true;
  }
  if (walkInBookingData.weight) {
    const weightInput = document.getElementById('walkInWeight');
    if (weightInput) weightInput.value = walkInBookingData.weight;
  }
  
  // Setup weight change listener
  const weightInput = document.getElementById('walkInWeight');
  if (weightInput) {
    weightInput.addEventListener('change', function() {
      walkInBookingData.weight = this.value;
      updateWalkInSummary();
    });
  }
  
  // Setup single service checkboxes
  const nailCheckbox = document.getElementById('walkInNail');
  if (nailCheckbox) {
    nailCheckbox.checked = walkInBookingData.singleServices.includes('nail');
    nailCheckbox.addEventListener('change', function() {
      if (this.checked) {
        if (!walkInBookingData.singleServices.includes('nail')) {
          walkInBookingData.singleServices.push('nail');
        }
      } else {
        walkInBookingData.singleServices = walkInBookingData.singleServices.filter(id => id !== 'nail');
      }
      updateWalkInSummary();
    });
  }
  
  const earCheckbox = document.getElementById('walkInEar');
  if (earCheckbox) {
    earCheckbox.checked = walkInBookingData.singleServices.includes('ear');
    earCheckbox.addEventListener('change', function() {
      if (this.checked) {
        if (!walkInBookingData.singleServices.includes('ear')) {
          walkInBookingData.singleServices.push('ear');
        }
      } else {
        walkInBookingData.singleServices = walkInBookingData.singleServices.filter(id => id !== 'ear');
      }
      updateWalkInSummary();
    });
  }
  
  // Setup add-on checkboxes
  const toothbrushCheckbox = document.getElementById('walkInToothbrush');
  if (toothbrushCheckbox) {
    toothbrushCheckbox.checked = walkInBookingData.addOns.includes('toothbrush');
    toothbrushCheckbox.addEventListener('change', function() {
      if (this.checked) {
        if (!walkInBookingData.addOns.includes('toothbrush')) {
          walkInBookingData.addOns.push('toothbrush');
        }
      } else {
        walkInBookingData.addOns = walkInBookingData.addOns.filter(key => key !== 'toothbrush');
      }
      updateWalkInSummary();
    });
  }
  
  const demattingCheckbox = document.getElementById('walkInDematting');
  if (demattingCheckbox) {
    demattingCheckbox.checked = walkInBookingData.addOns.includes('dematting');
    demattingCheckbox.addEventListener('change', function() {
      if (this.checked) {
        if (!walkInBookingData.addOns.includes('dematting')) {
          walkInBookingData.addOns.push('dematting');
        }
      } else {
        walkInBookingData.addOns = walkInBookingData.addOns.filter(key => key !== 'dematting');
      }
      updateWalkInSummary();
    });
  }
}

function loadWalkInReview() {
  const container = document.getElementById('walkInReviewContainer');
  if (!container) return;
  
  const packages = getPackages();
  const groomers = getGroomers();
  const selectedPackage = packages.find(p => p.id === walkInBookingData.packageId);
  const selectedGroomer = groomers.find(g => g.id === walkInBookingData.groomerId);
  
  container.innerHTML = `
    <div class="card">
      <div class="card-body">
        <h4 style="margin-bottom: 1rem;">Customer Information</h4>
        <p><strong>Name:</strong> ${escapeHtml(walkInBookingData.customerName)}</p>
        <p><strong>Phone:</strong> ${escapeHtml(walkInBookingData.phone)}</p>
        <p><strong>Pet Name:</strong> ${escapeHtml(walkInBookingData.petName)}</p>
        <p><strong>Pet Type:</strong> ${walkInBookingData.petType === 'dog' ? 'Dog' : 'Cat'}</p>
        <p><strong>Weight:</strong> ${escapeHtml(walkInBookingData.weight)}</p>
        <p><strong>Vaccination:</strong> ${walkInBookingData.vaccination === 'up-to-date' ? 'Up to date' : 'Not up to date'}</p>
        
        <h4 style="margin-top: 2rem; margin-bottom: 1rem;">Appointment Details</h4>
        <p><strong>Package:</strong> ${selectedPackage ? escapeHtml(selectedPackage.name) : ''}</p>
        <p><strong>Groomer:</strong> ${selectedGroomer ? escapeHtml(selectedGroomer.name) : ''}</p>
        <p><strong>Date:</strong> ${formatDate(walkInBookingData.date)}</p>
        <p><strong>Time:</strong> ${walkInBookingData.time}</p>
      </div>
    </div>
  `;
}

function updateWalkInSummary() {
  const container = document.getElementById('walkInSummaryContainer');
  if (!container) return;
  
  const packages = getPackages();
  const groomers = getGroomers();
  const selectedPackage = packages.find(p => p.id === walkInBookingData.packageId);
  const selectedGroomer = groomers.find(g => g.id === walkInBookingData.groomerId);
  
  let summaryHTML = '<h3 style="margin-bottom: 1rem;">Booking Summary</h3>';
  
  if (walkInBookingData.customerName) {
    summaryHTML += `
      <div style="margin-bottom: 1rem;">
        <strong>Owner:</strong> ${escapeHtml(walkInBookingData.customerName)}<br>
        <strong>Contact:</strong> ${escapeHtml(walkInBookingData.phone)}<br>
        <strong>Pet:</strong> ${escapeHtml(walkInBookingData.petName || 'Not set')}
      </div>
    `;
  } else {
    summaryHTML += '<p style="color: var(--gray-600);">Complete the steps to see booking summary</p>';
  }
  
  if (selectedPackage) {
    summaryHTML += `<div style="margin-bottom: 1rem;"><strong>Package:</strong> ${escapeHtml(selectedPackage.name)}</div>`;
  }
  
  if (selectedGroomer) {
    summaryHTML += `<div style="margin-bottom: 1rem;"><strong>Groomer:</strong> ${escapeHtml(selectedGroomer.name)}</div>`;
  }
  
  if (walkInBookingData.date) {
    summaryHTML += `<div style="margin-bottom: 1rem;"><strong>Date:</strong> ${formatDate(walkInBookingData.date)}</div>`;
  }
  
  if (walkInBookingData.time) {
    summaryHTML += `<div style="margin-bottom: 1rem;"><strong>Time:</strong> ${walkInBookingData.time}</div>`;
  }
  
  // Calculate prices if weight is selected
  if (walkInBookingData.weight && walkInBookingData.packageId) {
    const costEstimate = computeBookingCost(
      walkInBookingData.packageId,
      walkInBookingData.weight,
      walkInBookingData.addOns,
      walkInBookingData.singleServices
    );
    
    if (costEstimate) {
      summaryHTML += `<div style="margin-top: 1rem; padding-top: 1rem; border-top: 1px solid var(--gray-200);">`;
      
      if (walkInBookingData.packageId === 'single-service' && costEstimate.services?.length) {
        summaryHTML += `
          <div style="margin-bottom: 0.5rem;">
            <strong>Single Services:</strong><br>
            ${costEstimate.services.map(service => `${escapeHtml(service.label)} (${formatCurrency(service.price || 0)})`).join('<br>')}
          </div>
        `;
      }
      
      summaryHTML += `
        <div style="margin-bottom: 0.5rem;"><strong>Package (${escapeHtml(costEstimate.weightLabel)}):</strong> ${formatCurrency(costEstimate.packagePrice)}</div>
        <div style="margin-bottom: 0.5rem;"><strong>Add-ons:</strong> ${costEstimate.addOns.length ? costEstimate.addOns.map(addon => `${escapeHtml(addon.label)} (${formatCurrency(addon.price)})`).join(', ') : 'None'}</div>
        <div style="margin-bottom: 0.5rem;"><strong>Subtotal:</strong> ${formatCurrency(costEstimate.subtotal)}</div>
        <div style="margin-bottom: 0.5rem;"><strong>Booking Fee (must pay to approve):</strong> ${formatCurrency(costEstimate.bookingFee)}</div>
        <div style="margin-bottom: 0.5rem;"><strong>Balance on Visit:</strong> ${formatCurrency(costEstimate.balanceOnVisit)}</div>
        <div style="margin-top: 0.5rem; padding-top: 0.5rem; border-top: 1px solid var(--gray-200); font-weight: 600;">
          <strong>Total Amount:</strong> ${formatCurrency(costEstimate.totalAmount || (costEstimate.subtotal + costEstimate.bookingFee))}
        </div>
      `;
      summaryHTML += `</div>`;
    } else {
      summaryHTML += `<div style="margin-top: 1rem; padding-top: 1rem; border-top: 1px solid var(--gray-200);"><strong>Booking Fee:</strong> ₱100 · Must pay to approve</div>`;
    }
  } else if (walkInBookingData.packageId) {
    summaryHTML += `<div style="margin-top: 1rem; padding-top: 1rem; border-top: 1px solid var(--gray-200);"><strong>Booking Fee:</strong> ₱100 · Must pay to approve</div>`;
  }
  
  container.innerHTML = summaryHTML;
}

function setupWalkInCalendarTimePicker(groomerId) {
  const container = document.getElementById('walkInCalendarTimePicker');
  if (!container) return;
  
  walkInBookingData.groomerId = groomerId;
  const state = { monthOffset: 0, selectedDate: walkInBookingData.date, selectedTime: walkInBookingData.time, groomerId };
  container.__pickerState = state;
  
  renderWalkInCalendarTimePicker();
}

function renderWalkInCalendarTimePicker() {
  const container = document.getElementById('walkInCalendarTimePicker');
  if (!container) return;
  
  const state = container.__pickerState || { monthOffset: 0, selectedDate: null, selectedTime: null, groomerId: null };
  if (!state.groomerId) {
    container.innerHTML = '<p style="color: var(--gray-600); text-align: center; padding: 2rem;">Please select a groomer first</p>';
    return;
  }
  
  const baseDate = new Date();
  const displayDate = new Date(baseDate.getFullYear(), baseDate.getMonth() + state.monthOffset, 1);
  const monthName = displayDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  
  const firstDayOfMonth = new Date(displayDate.getFullYear(), displayDate.getMonth(), 1);
  const lastDayOfMonth = new Date(displayDate.getFullYear(), displayDate.getMonth() + 1, 0);
  const startWeekday = firstDayOfMonth.getDay();
  
  const days = [];
  for (let i = 0; i < startWeekday; i++) {
    days.push(null);
  }
  for (let day = 1; day <= lastDayOfMonth.getDate(); day++) {
    const date = new Date(displayDate.getFullYear(), displayDate.getMonth(), day);
    const iso = date.toISOString().split('T')[0];
    days.push({ day, iso });
  }
  
  while (days.length % 7 !== 0) {
    days.push(null);
  }
  
  const weeks = [];
  for (let i = 0; i < days.length; i += 7) {
    weeks.push(days.slice(i, i + 7));
  }
  
  const timeSlots = ['9am-12pm', '12pm-3pm', '3pm-6pm'];
  const selectedDate = state.selectedDate;
  const selectedTime = state.selectedTime;
  
  container.innerHTML = `
    <div class="mega-calendar" style="margin-bottom: 1.5rem;">
      <div class="calendar-header">
        <button class="calendar-nav" data-cal-action="prev">←</button>
        <h3>${monthName}</h3>
        <button class="calendar-nav" data-cal-action="next">→</button>
      </div>
      <div class="calendar-grid calendar-grid-head">
        ${['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(d => `<div class="calendar-cell head">${d}</div>`).join('')}
      </div>
      <div class="calendar-grid calendar-grid-body">
        ${weeks.map(week => week.map(day => {
          if (!day) {
            return '<div class="calendar-cell empty"></div>';
          }
          const blackout = typeof getCalendarBlackout === 'function' ? getCalendarBlackout(day.iso) : null;
          const isPast = isPastDate(day.iso);
          const isClosed = !!blackout;
          const isSelected = selectedDate === day.iso;
          return `
            <div class="calendar-cell day ${isSelected ? 'selected' : ''} ${isPast ? 'past' : ''} ${isClosed ? 'blackout' : ''}" 
                 data-date="${day.iso}" 
                 style="cursor: ${(isPast || isClosed) ? 'not-allowed' : 'pointer'}; ${isClosed ? 'background-color: var(--gray-300); color: var(--gray-500);' : ''} opacity: ${(isPast || isClosed) ? '0.5' : '1'};">
              <span class="day-number">${day.day}</span>
            </div>
          `;
        }).join('')).join('')}
      </div>
    </div>
    ${selectedDate ? (() => {
      const blackout = typeof getCalendarBlackout === 'function' ? getCalendarBlackout(selectedDate) : null;
      if (blackout) {
        return `<p style="color: var(--gray-600); text-align: center; padding: 1.5rem;">${escapeHtml(blackout.reason || 'Closed')} · choose another day.</p>`;
      }
      return `
        <div class="time-slots-picker">
          <h4 style="margin-bottom: 1rem;">Select Time</h4>
          <div class="time-slots">
            ${timeSlots.map(time => {
              const isBooked = !groomerSlotAvailable(state.groomerId, selectedDate, time);
              const isSelected = selectedTime === time;
              return `
                <button type="button" 
                        class="time-slot ${isSelected ? 'selected' : ''}" 
                        data-time="${time}"
                        ${isBooked ? 'disabled' : ''}
                        style="cursor: ${isBooked ? 'not-allowed' : 'pointer'}">
                  ${time}
                </button>
              `;
            }).join('')}
          </div>
        </div>
      `;
    })() : '<p style="color: var(--gray-600); text-align: center; padding: 2rem;">Select a date to choose time</p>'}
  `;
  
  // Attach event listeners
  container.querySelectorAll('.calendar-cell.day:not(.past):not(.blackout)').forEach(cell => {
    cell.addEventListener('click', function() {
      const date = this.dataset.date;
      state.selectedDate = date;
      walkInBookingData.date = date;
      renderWalkInCalendarTimePicker();
      updateWalkInSummary();
    });
  });
  
  container.querySelectorAll('.time-slot:not(:disabled)').forEach(slot => {
    slot.addEventListener('click', function() {
      const time = this.dataset.time;
      state.selectedTime = time;
      walkInBookingData.time = time;
      renderWalkInCalendarTimePicker();
      updateWalkInSummary();
    });
  });
  
  const prevBtn = container.querySelector('[data-cal-action="prev"]');
  const nextBtn = container.querySelector('[data-cal-action="next"]');
  if (prevBtn) {
    prevBtn.addEventListener('click', () => {
      state.monthOffset -= 1;
      renderWalkInCalendarTimePicker();
    });
  }
  if (nextBtn) {
    nextBtn.addEventListener('click', () => {
      state.monthOffset += 1;
      renderWalkInCalendarTimePicker();
    });
  }
}

// Handle walk-in booking submission
function handleWalkInSubmit() {
  // Validate all fields
  const name = document.getElementById('walkInName')?.value.trim();
  const phone = document.getElementById('walkInPhone')?.value.trim();
  const petName = document.getElementById('walkInPetName')?.value.trim();
  const vaccination = document.querySelector('input[name="walkInVaccination"]:checked')?.value;
  const weight = document.getElementById('walkInWeight')?.value;
  
  if (!name || !phone || !petName || !vaccination || !weight) {
    alert('Please complete all customer information fields');
    return;
  }
  
  if (!validatePhoneNumber(phone)) {
    alert('Please enter a valid 11-digit phone number (starting with 0 or +63)');
    return;
  }
  
  if (!walkInBookingData.petType || !walkInBookingData.packageId || !walkInBookingData.groomerId || !walkInBookingData.date || !walkInBookingData.time) {
    alert('Please complete all booking steps');
    return;
  }
  if (typeof isCalendarBlackout === 'function' && isCalendarBlackout(walkInBookingData.date)) {
    alert('This date is closed for bookings. Please pick another day.');
    return;
  }
  
  const packages = getPackages();
  const groomers = getGroomers();
  const selectedPackage = packages.find(p => p.id === walkInBookingData.packageId);
  const selectedGroomer = groomers.find(g => g.id === walkInBookingData.groomerId);
  
  if (!selectedPackage || !selectedGroomer) {
    alert('Invalid package or groomer selection');
    return;
  }
  
  // Create walk-in customer user ID
  const walkInUserId = 'walk-in-' + Date.now();
  
  // Create booking object
  const booking = {
    id: generateId(),
    shortId: typeof generateBookingCode === 'function' ? generateBookingCode() : undefined,
    userId: walkInUserId,
    petName: petName,
    petType: walkInBookingData.petType,
    packageName: selectedPackage.name,
    packageId: walkInBookingData.packageId,
    date: walkInBookingData.date,
    time: walkInBookingData.time,
    phone: phone,
    customerName: name,
    groomerId: walkInBookingData.groomerId,
    groomerName: selectedGroomer.name,
    addOns: [],
    bookingNotes: '',
    profile: {
      ownerName: name,
      contactNumber: phone,
      address: '',
      petName: petName,
      breed: '',
      age: '',
      weight: weight,
      medical: '',
      vaccinations: '',
      vaccinationStatus: vaccination
    },
    beforeImage: '',
    afterImage: '',
    cancellationNote: '',
    status: 'pending',
    createdAt: Date.now(),
    isWalkIn: true
  };
  
  // Save booking
  const bookings = getBookings();
  bookings.push(booking);
  saveBookings(bookings);
  
  logBookingHistory({
    bookingId: booking.id,
    action: 'created',
    message: `Walk-in booking: ${name} booked ${selectedPackage.name} with ${selectedGroomer.name} on ${formatDate(booking.date)} at ${formatTime(booking.time)}`,
    actor: 'admin'
  });
  
  alert('Walk-in booking created successfully! It will appear in Pending Bookings.');
  
  // Reset form
  walkInBookingData = {
    step: 1,
    petType: null,
    packageId: null,
    groomerId: null,
    date: null,
    time: null,
    customerName: '',
    phone: '',
    petName: '',
    vaccination: '',
    weight: ''
  };
  
  // Clear form fields
  document.getElementById('walkInName').value = '';
  document.getElementById('walkInPhone').value = '';
  document.getElementById('walkInPetName').value = '';
  document.querySelectorAll('input[name="walkInVaccination"]').forEach(r => r.checked = false);
  document.getElementById('walkInWeight').value = '';
  
  // Reload pending bookings view
  switchView('pending');
  loadPendingBookings();
  
  // Reset to step 1
  updateWalkInStep(1);
}

function setupAdminPasswordForm() {
  const form = document.getElementById('adminPasswordForm');
  if (!form || form.dataset.bound === 'true') return;
  form.dataset.bound = 'true';

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const current = document.getElementById('adminCurrentPassword')?.value.trim();
    const next = document.getElementById('adminNewPassword')?.value.trim();
    const confirm = document.getElementById('adminConfirmPassword')?.value.trim();

    if (!current || !next || !confirm) {
      alert('Please complete all fields.');
      return;
    }

    if (next !== confirm) {
      alert('New password and confirmation do not match.');
      return;
    }

    const result = changePasswordForCurrentUser(current, next);
    if (!result?.success) {
      alert(result?.message || 'Unable to update password.');
      return;
    }

    form.reset();
    alert('Password updated successfully!');
  });
}

// Make function globally available
window.handleWalkInSubmit = handleWalkInSubmit;


// Initialize on page load
document.addEventListener('DOMContentLoaded', function() {
  if (document.getElementById('adminDashboard')) {
    initAdminDashboard();
  }
});

