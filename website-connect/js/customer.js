/* ============================================
   BestBuddies Pet Grooming - Customer Dashboard
   ============================================ */

let customerBookingsCache = [];
const customerBookingsState = {
  collapsed: true,
  limit: 3
};

// Load customer dashboard
function loadCustomerDashboard() {
  // Check if user is logged in
  if (!requireLogin()) {
    return;
  }

  const user = getCurrentUser();
  
  // Update welcome message
  const welcomeElement = document.getElementById('welcomeName');
  if (welcomeElement) {
    welcomeElement.textContent = user.name;
  }

  // Setup sidebar navigation
  setupCustomerSidebarNavigation();

  renderWarningPanel();

  // Load quick stats
  loadQuickStats();

  renderTeamCalendarPreview();
  renderCommunityShowcase();

  // Load user bookings
  loadUserBookings();
  
  // Load calendar
  const bookings = getUserBookings();
  renderCustomerCalendar(bookings);

  // Account
  setupCustomerPasswordForm();
}

// Setup sidebar navigation
function setupCustomerSidebarNavigation() {
  const menuItems = document.querySelectorAll('.sidebar-menu a[data-view]');
  menuItems.forEach(item => {
    item.addEventListener('click', function(e) {
      e.preventDefault();
      const view = this.dataset.view;
      if (view) {
        switchCustomerView(view);
      }
    });
  });
}

// Switch customer view
function switchCustomerView(view) {
  // Hide all views
  const views = ['overviewView', 'bookingsView', 'calendarView', 'historyView', 'accountView'];
  views.forEach(v => {
    const el = document.getElementById(v);
    if (el) el.style.display = 'none';
  });

  // Update active menu item
  document.querySelectorAll('.sidebar-menu a[data-view]').forEach(item => {
    if (item.dataset.view === view) {
      item.classList.add('active');
    } else {
      item.classList.remove('active');
    }
  });

  // Show appropriate view
  const targetView = document.getElementById(view + 'View');
  if (targetView) {
    targetView.style.display = 'block';
  }
  
  // Load data if needed
  if (view === 'bookings') {
    loadUserBookings();
  } else if (view === 'calendar') {
    const bookings = getUserBookings();
    renderCustomerCalendar(bookings);
  } else if (view === 'history') {
    renderCustomerBookingHistory();
  }
}

// Load quick stats with clickable cards
function loadQuickStats() {
  const bookings = getUserBookings();
  const totalBookings = bookings.length;
  const cancelledStatuses = ['cancelled', 'cancelledByCustomer', 'cancelledByAdmin'];
  const pendingBookings = bookings.filter(b => b.status === 'pending').length;
  const confirmedBookings = bookings.filter(b => ['confirmed','completed'].includes(b.status)).length;
  const upcomingBookings = bookings.filter(b => {
    if (cancelledStatuses.includes(b.status)) return false;
    const bookingDate = new Date(b.date + ' ' + b.time);
    return bookingDate >= new Date();
  }).length;

  const statsContainer = document.getElementById('quickStats');
  if (statsContainer) {
    statsContainer.innerHTML = `
      <div class="stat-card" style="background: linear-gradient(135deg, rgba(18, 18, 18, 0.08), rgba(72, 72, 72, 0.08)); cursor: pointer;" onclick="sortCustomerBookings('all')" data-sort="all">
        <div style="font-size: 2rem; margin-bottom: 0.5rem;">📅</div>
        <div class="stat-value" style="font-size: 2rem;">${totalBookings}</div>
        <div class="stat-label">Total Bookings</div>
      </div>
      <div class="stat-card" style="background: linear-gradient(135deg, rgba(255, 255, 255, 0.92), rgba(222, 222, 222, 0.7)); cursor: pointer;" onclick="sortCustomerBookings('pending')" data-sort="pending">
        <div style="font-size: 2rem; margin-bottom: 0.5rem;">⏳</div>
        <div class="stat-value" style="font-size: 2rem; color: var(--gray-700);">${pendingBookings}</div>
        <div class="stat-label">Pending</div>
      </div>
      <div class="stat-card" style="background: linear-gradient(135deg, rgba(18, 18, 18, 0.12), rgba(72, 72, 72, 0.12)); cursor: pointer;" onclick="sortCustomerBookings('confirmed')" data-sort="confirmed">
        <div style="font-size: 2rem; margin-bottom: 0.5rem;">✅</div>
        <div class="stat-value" style="font-size: 2rem; color: var(--gray-900);">${confirmedBookings}</div>
        <div class="stat-label">Confirmed</div>
      </div>
      <div class="stat-card" style="background: linear-gradient(135deg, rgba(240, 240, 240, 0.9), rgba(210, 210, 210, 0.6)); cursor: pointer;" onclick="sortCustomerBookings('upcoming')" data-sort="upcoming">
        <div style="font-size: 2rem; margin-bottom: 0.5rem;">🔜</div>
        <div class="stat-value" style="font-size: 2rem; color: var(--gray-700);">${upcomingBookings}</div>
        <div class="stat-label">Upcoming</div>
      </div>
    `;
    
    // Add hover effects
    statsContainer.querySelectorAll('.stat-card').forEach(card => {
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
}

// Sort customer bookings based on stat card click
function sortCustomerBookings(sortType) {
  const bookings = getUserBookings();
  let filtered = [...bookings];
  
  switch(sortType) {
    case 'pending':
      filtered = bookings.filter(b => b.status === 'pending');
      break;
    case 'confirmed':
      filtered = bookings.filter(b => ['confirmed', 'completed'].includes(b.status));
      break;
    case 'upcoming':
      const cancelledStatuses = ['cancelled', 'cancelledByCustomer', 'cancelledByAdmin'];
      filtered = bookings.filter(b => {
        if (cancelledStatuses.includes(b.status)) return false;
        const bookingDate = new Date(b.date + ' ' + b.time);
        return bookingDate >= new Date();
      });
      break;
    case 'all':
    default:
      // Show all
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
  
  // Render filtered bookings in bookings view
  customerBookingsState.collapsed = true;
  renderFilteredBookings(filtered);
  // Switch to bookings view
  switchCustomerView('bookings');
}

function renderFilteredBookings(bookings) {
  const container = document.getElementById('bookingsContainer');
  if (!container) return;
  customerBookingsCache = bookings.slice();
  
  if (bookings.length === 0) {
    container.innerHTML = `
      <div class="card" style="text-align: center; padding: 4rem 2rem;">
        <div style="font-size: 5rem; margin-bottom: 1rem; opacity: 0.5;">🐾</div>
        <h3 style="margin-bottom: 1rem; color: var(--gray-700);">No Bookings Found</h3>
        <p style="color: var(--gray-600); margin-bottom: 2rem;">
          No bookings match the selected filter.
        </p>
        <a href="booking.html" class="btn btn-primary btn-lg">Book Your First Appointment</a>
      </div>
    `;
    const toggleBtn = document.getElementById('customerBookingsToggle');
    if (toggleBtn) toggleBtn.style.display = 'none';
    return;
  }
  
  const visibleBookings = customerBookingsState.collapsed
    ? bookings.slice(0, customerBookingsState.limit)
    : bookings;
  
  container.innerHTML = visibleBookings.map(booking => {
    const statusClass = getCustomerStatusClass(booking.status);
    const statusLabel = formatBookingStatus(booking.status);
    const petEmoji = booking.petType === 'dog' ? '🐕' : '🐈';
    const appointmentDate = new Date(booking.date + ' ' + booking.time);
    const cancelledStatuses = ['cancelled', 'cancelledByCustomer', 'cancelledByAdmin'];
    const isUpcoming = !cancelledStatuses.includes(booking.status) && appointmentDate >= new Date();
    const canEdit = isUpcoming && booking.status === 'pending';
    const canCancel = isUpcoming;
    const hasGallery = booking.beforeImage || booking.afterImage;
    const profile = booking.profile || {};
    const cost = booking.cost;
    const weightLabel = booking.petWeight || profile.weight || '';
    const bookingCode = typeof getBookingDisplayCode === 'function'
      ? getBookingDisplayCode(booking)
      : (booking.shortId || booking.id);
    const addOnDisplay = cost?.addOns?.length
      ? cost.addOns.map(addon => `${escapeHtml(addon.label)} (${formatCurrency(addon.price)})`).join(', ')
      : (booking.addOns?.length ? escapeHtml(booking.addOns.join(', ')) : 'None');
    const bookingCode = typeof getBookingDisplayCode === 'function'
      ? getBookingDisplayCode(booking)
      : (booking.shortId || booking.id);
    const estimateLine = cost
      ? `<p><strong>Estimate:</strong> ${formatCurrency(cost.subtotal)} (Balance ${formatCurrency(cost.balanceOnVisit)})</p>`
      : '';

    return `
      <div class="card booking-card" style="cursor: pointer;" onclick="openBookingDetailModal('${booking.id}')">
        <div class="booking-main">
          <div class="booking-avatar">${petEmoji}</div>
          <div class="booking-copy">
            <h3>${escapeHtml(booking.petName)}</h3>
            <p><strong>Receipt:</strong> ${escapeHtml(bookingCode)}</p>
            <p><strong>Package:</strong> ${escapeHtml(booking.packageName)}</p>
            ${weightLabel ? `<p><strong>Weight:</strong> ${escapeHtml(weightLabel)}</p>` : ''}
            <p><strong>Add-ons:</strong> ${addOnDisplay}</p>
            <p><strong>Groomer:</strong> ${escapeHtml(booking.groomerName || 'Assigned on site')}</p>
            <p><strong>Schedule:</strong> ${formatDate(booking.date)} · ${formatTime(booking.time)}</p>
            ${estimateLine}
            ${booking.cancellationNote ? `<p class="booking-note"><strong>Note:</strong> ${escapeHtml(booking.cancellationNote)}</p>` : ''}
          </div>
          <div class="booking-status">
            <span class="badge ${statusClass}">${escapeHtml(statusLabel)}</span>
            ${canEdit ? `<button class="btn btn-outline btn-sm" onclick="event.stopPropagation(); openBookingEditModal('${booking.id}')">Edit</button>` : ''}
            ${canCancel ? `<button class="btn btn-danger btn-sm" onclick="event.stopPropagation(); openBookingCancelModal('${booking.id}')">Cancel</button>` : ''}
          </div>
        </div>
        ${hasGallery ? `
          <div class="before-after">
            ${booking.beforeImage ? `<figure><figcaption>Before</figcaption><img src="${booking.beforeImage}" alt="Before grooming ${escapeHtml(booking.petName)}"></figure>` : ''}
            ${booking.afterImage ? `<figure><figcaption>After</figcaption><img src="${booking.afterImage}" alt="After grooming ${escapeHtml(booking.petName)}"></figure>` : ''}
          </div>
        ` : ''}
      </div>
    `;
  }).join('');
}

function renderTeamCalendarPreview() {
  const calendarWrapper = document.getElementById('customerTeamCalendar');
  if (!calendarWrapper || typeof buildCalendarDataset !== 'function') return;
  const bookings = getBookings();
  const absences = getStaffAbsences();
  const dataset = buildCalendarDataset(bookings, absences);
  renderMegaCalendar('customerTeamCalendar', dataset);
  renderCalendarSlotSummary(dataset);
}

function renderCalendarSlotSummary(dataset = {}) {
  const summary = document.getElementById('calendarSlotSummary');
  if (!summary) return;
  const entries = Object.entries(dataset || {})
    .filter(([, stats]) => stats && stats.capacityStatus !== 'blackout' && stats.remaining > 0)
    .sort((a, b) => a[0].localeCompare(b[0]));
  if (!entries.length) {
    summary.innerHTML = '<p class="empty-state" style="margin:0;">No open slots in the next weeks. Check back soon!</p>';
    return;
  }
  summary.innerHTML = entries.slice(0, 3).map(([date, stats]) => `
    <p style="margin:0; font-size:0.9rem; color:var(--gray-700);">
      ${formatDate(date)} · ${stats.remaining} slots left
    </p>
  `).join('');
}

function renderCommunityShowcase(limit = 8) {
  const container = document.getElementById('communityReviewFeed');
  if (!container || typeof getPublicReviewEntries !== 'function') return;
  const entries = getPublicReviewEntries(limit);
  if (!entries.length) {
    container.innerHTML = '<p class="empty-state" style="margin:0;">Once admins upload before & after photos, they will appear here.</p>';
    return;
  }
  container.innerHTML = entries.map(entry => `
    <article class="review-card">
      <div class="review-card-gallery">
        <img src="${entry.beforeImage}" alt="Before ${escapeHtml(entry.petName)}">
        <img src="${entry.afterImage}" alt="After ${escapeHtml(entry.petName)}">
      </div>
      <div class="review-card-content">
        <h4 style="margin-bottom:0.25rem;">${escapeHtml(entry.petName)}</h4>
        <p style="font-size:0.85rem; color:var(--gray-600); margin-bottom:0.5rem;">
          ${formatDate(entry.date)} · ${escapeHtml(entry.packageName)}
        </p>
        <p style="font-size:0.9rem; color:var(--gray-700);">
          ${entry.review ? `"${escapeHtml(entry.review)}"` : 'No caption added yet.'}
        </p>
        <div class="review-card-meta">
          Code ${escapeHtml(entry.shortId)} · ${escapeHtml(entry.customerName)}
        </div>
      </div>
    </article>
  `).join('');
}

function renderWarningPanel() {
  const panel = document.getElementById('warningPanel');
  if (!panel) return;
  const user = getCurrentUser();
  const info = user ? getCustomerWarningInfo(user.id) : { warnings: 0 };
  const warnings = info.warnings || 0;
  const progressPercent = Math.min((warnings / WARNING_HARD_LIMIT) * 100, 100);
  panel.innerHTML = `
    <h3 style="margin-bottom:0.5rem;">⚠️ Safety Record</h3>
    <p style="color:var(--gray-600); font-size:0.9rem;">Three warnings trigger close monitoring. Five warnings = automatic ban.</p>
    <div class="progress-bar">
      <div class="progress-fill" style="width:${progressPercent}%;"></div>
    </div>
    <p style="font-size:0.85rem; color:${warnings >= WARNING_THRESHOLD ? '#b45309' : 'var(--gray-600)'};">
      ${warnings}/5 warnings${info.isBanned ? ' · Currently banned' : ''}
    </p>
    <div class="lift-ban-note">
      <strong>How to lift a ban:</strong>
      <ol>
        <li>Pay the ₱100 booking fee in-store.</li>
        <li>Share proof via admin chat or email hello@bestbuddies.pet.</li>
        <li>Wait for confirmation (1-2 hours).</li>
      </ol>
    </div>
  `;
}

function renderGroomingJournal(bookings = []) {
  const panel = document.getElementById('groomingGalleryPanel');
  if (!panel) return;
  const entries = bookings.filter(booking => ['confirmed', 'completed'].includes(booking.status));
  if (!entries.length) {
    panel.innerHTML = '<p style="color:var(--gray-500); font-size:0.9rem; text-align: center; padding: 2rem;">Your before/after albums will appear here once the admin uploads them.</p>';
    return;
  }
  panel.innerHTML = entries.map(entry => {
    const rating = entry.rating || 0;
    const review = entry.review || '';
    return `
      <div class="card" style="margin-bottom: 1.5rem;">
        <div class="card-body">
          <h4 style="margin-bottom: 0.5rem;">${escapeHtml(entry.petName)}</h4>
          <p style="font-size:0.85rem; color:var(--gray-600); margin-bottom: 1rem;">${formatDate(entry.date)} · ${escapeHtml(entry.packageName)}</p>
          <div class="journal-photos" style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.5rem; margin-bottom: 1rem;">
            ${entry.beforeImage ? `<figure style="margin: 0;"><figcaption style="font-size: 0.75rem; color: var(--gray-600); margin-bottom: 0.25rem;">Before</figcaption><img src="${entry.beforeImage}" alt="Before grooming" style="width: 100%; border-radius: var(--radius-sm);"></figure>` : '<div></div>'}
            ${entry.afterImage ? `<figure style="margin: 0;"><figcaption style="font-size: 0.75rem; color: var(--gray-600); margin-bottom: 0.25rem;">After</figcaption><img src="${entry.afterImage}" alt="After grooming" style="width: 100%; border-radius: var(--radius-sm);"></figure>` : '<div></div>'}
          </div>
          <div class="review-section">
            <label class="form-label" style="font-size: 0.875rem;">Rate Your Experience</label>
            <div class="rating-stars" data-booking-id="${entry.id}" style="display: flex; gap: 0.25rem; margin-bottom: 0.5rem;">
              ${[1,2,3,4,5].map(star => `
                <span class="star" data-rating="${star}" style="font-size: 1.5rem; cursor: pointer; color: ${star <= rating ? '#FFD700' : '#ddd'};" onclick="setRating('${entry.id}', ${star})">★</span>
              `).join('')}
            </div>
            <textarea class="form-textarea" id="review-${entry.id}" placeholder="Write a review about your experience (optional)" rows="2" style="font-size: 0.875rem; min-height: 60px;">${escapeHtml(review)}</textarea>
            ${entry.groomerName ? `
            <div style="margin-top: 1rem; padding-top: 1rem; border-top: 1px solid var(--gray-200);">
              <label class="form-label" style="font-size: 0.875rem;">Rate ${escapeHtml(entry.groomerName)}'s Performance</label>
              <div class="rating-stars" data-booking-id="${entry.id}" data-type="staff" style="display: flex; gap: 0.25rem; margin-bottom: 0.5rem;">
                ${[1,2,3,4,5].map(star => `
                  <span class="star" data-rating="${star}" style="font-size: 1.5rem; cursor: pointer; color: ${star <= (entry.staffRating || 0) ? '#FFD700' : '#ddd'};" onclick="setStaffRating('${entry.id}', ${star})">★</span>
                `).join('')}
              </div>
              <textarea class="form-textarea" id="staff-review-${entry.id}" placeholder="Review ${escapeHtml(entry.groomerName)}'s service (optional)" rows="2" style="font-size: 0.875rem; min-height: 60px;">${escapeHtml(entry.staffReview || '')}</textarea>
            </div>
            ` : ''}
            <button class="btn btn-primary btn-sm" onclick="saveReview('${entry.id}')" style="margin-top: 0.5rem; width: 100%;">Save Review</button>
          </div>
        </div>
      </div>
    `;
  }).join('');
}

function setRating(bookingId, rating) {
  const bookings = getBookings();
  const booking = bookings.find(b => b.id === bookingId);
  if (!booking) return;
  booking.rating = rating;
  saveBookings(bookings);
  // Update star display (only general rating, not staff)
  document.querySelectorAll(`.rating-stars[data-booking-id="${bookingId}"]:not([data-type="staff"]) .star`).forEach((star, index) => {
    if (index < rating) {
      star.style.color = '#FFD700';
    } else {
      star.style.color = '#ddd';
    }
  });
}

function setStaffRating(bookingId, rating) {
  const bookings = getBookings();
  const booking = bookings.find(b => b.id === bookingId);
  if (!booking) return;
  booking.staffRating = rating;
  saveBookings(bookings);
  // Update star display (only staff rating)
  document.querySelectorAll(`.rating-stars[data-booking-id="${bookingId}"][data-type="staff"] .star`).forEach((star, index) => {
    if (index < rating) {
      star.style.color = '#FFD700';
    } else {
      star.style.color = '#ddd';
    }
  });
}

function saveReview(bookingId) {
  const bookings = getBookings();
  const booking = bookings.find(b => b.id === bookingId);
  if (!booking) return;
  const reviewText = document.getElementById(`review-${bookingId}`)?.value.trim() || '';
  const staffReviewText = document.getElementById(`staff-review-${bookingId}`)?.value.trim() || '';
  booking.review = reviewText;
  booking.staffReview = staffReviewText;
  saveBookings(bookings);
  alert('Review saved!');
  loadUserBookings();
}

// Make functions globally available
window.setRating = setRating;
window.setStaffRating = setStaffRating;
window.saveReview = saveReview;

// Get bookings for current user
function getUserBookings() {
  const user = getCurrentUser();
  if (!user) return [];

  const allBookings = getBookings();
  return allBookings
    .filter(booking => booking.userId === user.id)
    .sort((a, b) => {
      // Sort by date and time, newest first
      const dateA = new Date(a.date + ' ' + a.time);
      const dateB = new Date(b.date + ' ' + b.time);
      return dateB - dateA;
    });
}

// Load and render user bookings
function loadUserBookings() {
  const bookings = getUserBookings();
  const container = document.getElementById('bookingsContainer');
  
  if (!container) return;

  if (bookings.length === 0) {
    container.innerHTML = `
      <div class="card" style="text-align: center; padding: 4rem 2rem;">
        <div style="font-size: 5rem; margin-bottom: 1rem; opacity: 0.5;">🐾</div>
        <h3 style="margin-bottom: 1rem; color: var(--gray-700);">No Bookings Yet</h3>
        <p style="color: var(--gray-600); margin-bottom: 2rem;">
          Start booking your pet's grooming appointment today!
        </p>
        <a href="booking.html" class="btn btn-primary btn-lg">Book Your First Appointment</a>
      </div>
    `;
    return;
  }

  // Update calendar (only if calendar view is active)
  if (document.getElementById('calendarView') && document.getElementById('calendarView').style.display !== 'none') {
    renderCustomerCalendar(bookings);
  }
  renderGroomingJournal(bookings);
  renderCommunityShowcase();
  renderTeamCalendarPreview();

  customerBookingsState.collapsed = true;
  renderFilteredBookings(bookings);
}

function toggleCustomerBookingsView() {
  if (!customerBookingsCache.length) return;
  customerBookingsState.collapsed = !customerBookingsState.collapsed;
  renderFilteredBookings(customerBookingsCache);
}

function getCustomerStatusClass(status) {
  switch(status) {
    case 'confirmed':
    case 'completed':
      return 'badge-confirmed';
    case 'cancelled':
    case 'cancelledByCustomer':
    case 'cancelledByAdmin':
      return 'badge-cancelled';
    default:
      return 'badge-pending';
  }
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
      return 'cancelled by you';
    case 'cancelledByAdmin':
      return 'cancelled by admin';
    default:
      return status;
  }
}

function renderCustomerCalendar(bookings) {
  const calendarContainer = document.getElementById('customerCalendar');
  if (!calendarContainer) return;
  const dataset = buildCalendarDataset(bookings, []);
  renderMegaCalendar('customerCalendar', dataset);
}

function openBookingEditModal(bookingId) {
  const bookings = getBookings();
  const booking = bookings.find(b => b.id === bookingId);
  if (!booking) return;

  const appointmentDate = new Date(booking.date + ' ' + booking.time);
  if (appointmentDate < new Date() || booking.status === 'cancelled') {
    alert('Only upcoming bookings can be edited.');
    return;
  }

  const packages = getPackages().filter(pkg => {
    if (pkg.type === 'addon') return false;
    if (pkg.type === 'any') return true;
    return pkg.type === booking.petType;
  });
  const groomers = getGroomers();
  const timeSlots = Array.isArray(STANDARD_TIME_SLOTS) ? STANDARD_TIME_SLOTS : ['9am-12pm', '12pm-3pm', '3pm-6pm'];

  const packageOptions = packages.map(pkg => {
    const minPrice = pkg.tiers && pkg.tiers.length > 0 ? pkg.tiers[0].price : 0;
    return `<option value="${pkg.id}" ${booking.packageId === pkg.id ? 'selected' : ''}>${escapeHtml(pkg.name)} • ₱${minPrice}</option>`;
  }).join('');

  const timeOptions = timeSlots.map(slot => `
    <option value="${slot}" ${booking.time === slot ? 'selected' : ''}>${slot}</option>
  `).join('');

  const groomerOptions = groomers.map(g => `
    <option value="${g.id}" ${booking.groomerId === g.id ? 'selected' : ''}>${escapeHtml(g.name)}</option>
  `).join('');

  showModal(`
    <h3>Update Booking</h3>
    <form id="customerEditForm" onsubmit="handleCustomerEditSubmit(event, '${booking.id}')">
      <div class="form-group">
        <label class="form-label">Pet Name</label>
        <input class="form-input" value="${escapeHtml(booking.petName)}" readonly>
      </div>
      <div class="form-group">
        <label class="form-label">Owner</label>
        <input class="form-input" value="${escapeHtml(booking.customerName)}" readonly>
      </div>
      <div class="form-group">
        <label class="form-label">Phone</label>
        <input class="form-input" value="${escapeHtml(booking.phone)}" readonly>
      </div>
      <div class="form-group">
        <label class="form-label" for="customerEditDate">New Date</label>
        <input type="date" id="customerEditDate" class="calendar-input" value="${booking.date}" min="${getMinDate()}" required>
      </div>
      <div class="form-group">
        <label class="form-label" for="customerEditTime">New Time</label>
        <select id="customerEditTime" class="form-select" required>${timeOptions}</select>
      </div>
      <div class="form-group">
        <label class="form-label" for="customerEditPackage">Service</label>
        <select id="customerEditPackage" class="form-select" required>${packageOptions}</select>
      </div>
      <div class="form-group">
        <label class="form-label" for="customerEditGroomer">Groomer</label>
        <select id="customerEditGroomer" class="form-select" required>${groomerOptions}</select>
      </div>
      <div class="form-group">
        <label class="form-label" for="customerEditNote">Message to admin</label>
        <textarea id="customerEditNote" class="form-input" rows="3" placeholder="Optional note for the admin team"></textarea>
      </div>
      <div class="modal-actions">
        <button class="btn btn-primary" type="submit">Submit Changes</button>
        <button class="btn btn-outline" type="button" onclick="closeModal()">Cancel</button>
      </div>
    </form>
  `);
}

function handleCustomerEditSubmit(event, bookingId) {
  event.preventDefault();
  const dateInput = document.getElementById('customerEditDate');
  const timeInput = document.getElementById('customerEditTime');
  const packageInput = document.getElementById('customerEditPackage');
  const groomerInput = document.getElementById('customerEditGroomer');
  const noteInput = document.getElementById('customerEditNote');

  const newDate = dateInput?.value;
  const newTime = timeInput?.value;
  const newPackageId = packageInput?.value;
  const newGroomerId = groomerInput?.value;
  if (!newDate || !newTime || !newPackageId || !newGroomerId) {
    alert('Please complete the editable fields.');
    return;
  }

  const bookings = getBookings();
  const booking = bookings.find(b => b.id === bookingId);
  if (!booking) return;

  const packages = getPackages();
  const selectedPackage = packages.find(pkg => pkg.id === newPackageId);
  const groomers = getGroomers();
  const selectedGroomer = groomers.find(g => g.id === newGroomerId);

  booking.date = newDate;
  booking.time = newTime;
  booking.packageId = newPackageId;
  booking.packageName = selectedPackage ? selectedPackage.name : booking.packageName;
  booking.groomerId = newGroomerId;
  booking.groomerName = selectedGroomer ? selectedGroomer.name : booking.groomerName;
  booking.status = 'pending';

  saveBookings(bookings);
  logBookingHistory({
    bookingId,
    action: 'customer_edit',
    message: `Customer requested ${formatDate(newDate)} at ${formatTime(newTime)} (${selectedPackage ? selectedPackage.name : 'same service'})`,
    actor: 'customer',
    note: noteInput?.value?.trim() || ''
  });

  closeModal();
  loadUserBookings();
  alert('Update submitted! We will review and confirm shortly.');
}

function openBookingCancelModal(bookingId) {
  const bookings = getBookings();
  const booking = bookings.find(b => b.id === bookingId);
  if (!booking) return;
  showModal(`
    <h3>Cancel ${escapeHtml(booking.petName)}'s booking?</h3>
    <p style="color:var(--gray-600);">The ₱100 booking fee will be forfeited and a warning may be added for repeated no-shows.</p>
    <div class="form-group">
      <label class="form-label" for="customerCancelReason">Reason (optional)</label>
      <textarea id="customerCancelReason" class="form-input" rows="3" placeholder="Tell us what happened"></textarea>
    </div>
    <div class="modal-actions">
      <button class="btn btn-danger" onclick="handleCustomerCancelSubmit('${booking.id}')">Confirm Cancellation</button>
      <button class="btn btn-outline" onclick="closeModal()">Keep Booking</button>
    </div>
  `);
}

function handleCustomerCancelSubmit(bookingId) {
  const bookings = getBookings();
  const booking = bookings.find(b => b.id === bookingId);
  if (!booking) return;
  const reasonInput = document.getElementById('customerCancelReason');
  const reason = reasonInput?.value?.trim() || 'Customer cancelled via dashboard';
  booking.status = 'cancelledByCustomer';
  booking.cancellationNote = reason;
  saveBookings(bookings);
  logBookingHistory({
    bookingId,
    action: 'customer_cancelled',
    message: reason,
    actor: 'customer'
  });
  closeModal();
  loadUserBookings();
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

function setupCustomerPasswordForm() {
  const form = document.getElementById('customerPasswordForm');
  if (!form || form.dataset.bound === 'true') return;
  form.dataset.bound = 'true';

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const current = document.getElementById('customerCurrentPassword')?.value.trim();
    const next = document.getElementById('customerNewPassword')?.value.trim();
    const confirm = document.getElementById('customerConfirmPassword')?.value.trim();

    if (!current || !next || !confirm) {
      alert('Please complete all password fields.');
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

// Escape HTML to prevent XSS
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// Initialize on page load
document.addEventListener('DOMContentLoaded', function() {
  if (document.getElementById('customerDashboard')) {
    loadCustomerDashboard();
  }
});

function openBookingDetailModal(bookingId) {
  const bookings = getBookings();
  const booking = bookings.find(b => b.id === bookingId);
  if (!booking) return;
  
  const profile = booking.profile || {};
  const statusClass = getCustomerStatusClass(booking.status);
  const statusLabel = formatBookingStatus(booking.status);
  const cost = booking.cost;
  const weightLabel = booking.petWeight || profile.weight || '';
  const addOnDisplay = cost?.addOns?.length
    ? cost.addOns.map(addon => `${escapeHtml(addon.label)} (${formatCurrency(addon.price)})`).join(', ')
    : (booking.addOns?.length ? escapeHtml(booking.addOns.join(', ')) : 'None');
  
  showModal(`
    <h3>Booking Details</h3>
    <div class="summary-item">
      <span class="summary-label">Pet Name:</span>
      <span class="summary-value">${escapeHtml(booking.petName)}</span>
    </div>
    <div class="summary-item">
      <span class="summary-label">Owner:</span>
      <span class="summary-value">${escapeHtml(profile.ownerName || booking.customerName)}</span>
    </div>
    <div class="summary-item">
      <span class="summary-label">Pet Type:</span>
      <span class="summary-value">${escapeHtml(booking.petType.charAt(0).toUpperCase() + booking.petType.slice(1))}</span>
    </div>
    <div class="summary-item">
      <span class="summary-label">Package:</span>
      <span class="summary-value">${escapeHtml(booking.packageName)}</span>
    </div>
    <div class="summary-item">
      <span class="summary-label">Weight:</span>
      <span class="summary-value">${weightLabel ? escapeHtml(weightLabel) : 'Not specified'}</span>
    </div>
    <div class="summary-item">
      <span class="summary-label">Groomer:</span>
      <span class="summary-value">${escapeHtml(booking.groomerName || 'Assigned on site')}</span>
    </div>
    <div class="summary-item">
      <span class="summary-label">Date:</span>
      <span class="summary-value">${formatDate(booking.date)}</span>
    </div>
    <div class="summary-item">
      <span class="summary-label">Time:</span>
      <span class="summary-value">${formatTime(booking.time)}</span>
    </div>
    <div class="summary-item">
      <span class="summary-label">Phone:</span>
      <span class="summary-value">${escapeHtml(booking.phone)}</span>
    </div>
    <div class="summary-item">
      <span class="summary-label">Status:</span>
      <span class="summary-value"><span class="badge ${statusClass}">${escapeHtml(statusLabel)}</span></span>
    </div>
    <div class="summary-item">
      <span class="summary-label">Add-ons:</span>
      <span class="summary-value">${addOnDisplay}</span>
    </div>
    ${cost ? `
      <div class="summary-item">
        <span class="summary-label">Subtotal:</span>
        <span class="summary-value">${formatCurrency(cost.subtotal)}</span>
      </div>
      <div class="summary-item">
        <span class="summary-label">Booking Fee Paid:</span>
        <span class="summary-value">-${formatCurrency(cost.totalDueToday)}</span>
      </div>
      <div class="summary-item">
        <span class="summary-label">Balance on Visit:</span>
        <span class="summary-value">${formatCurrency(cost.balanceOnVisit)}</span>
      </div>
    ` : ''}
    ${booking.bookingNotes ? `
      <div class="summary-item">
        <span class="summary-label">Notes:</span>
        <span class="summary-value">${escapeHtml(booking.bookingNotes)}</span>
      </div>
    ` : ''}
    <div class="modal-actions">
      ${booking.status === 'pending' ? `
        <button class="btn btn-outline" onclick="closeModal(); openBookingEditModal('${booking.id}')">Edit</button>
        <button class="btn btn-danger" onclick="closeModal(); openBookingCancelModal('${booking.id}')">Cancel</button>
      ` : ''}
      <button class="btn btn-primary" onclick="closeModal()">Close</button>
    </div>
  `);
}

window.openBookingEditModal = openBookingEditModal;
window.handleCustomerEditSubmit = handleCustomerEditSubmit;
window.openBookingCancelModal = openBookingCancelModal;
window.handleCustomerCancelSubmit = handleCustomerCancelSubmit;
window.closeModal = closeModal;
window.openBookingDetailModal = openBookingDetailModal;
window.sortCustomerBookings = sortCustomerBookings;
window.toggleCustomerBookingsView = toggleCustomerBookingsView;
window.setRating = setRating;
window.saveReview = saveReview;

let customerHistoryState = {
  page: 1,
  pageSize: 5
};

function renderCustomerBookingHistory() {
  const container = document.getElementById('customerHistoryTable');
  if (!container) return;

  const user = getCurrentUser();
  if (!user) return;

  const bookings = getBookings();
  const history = getBookingHistory().filter(h => {
    const booking = bookings.find(b => b.id === h.bookingId);
    return booking && booking.userId === user.id;
  }).sort((a, b) => b.timestamp - a.timestamp);

  if (!history.length) {
    container.innerHTML = '<p class="empty-state">No booking history yet.</p>';
    const controls = document.getElementById('customerHistoryControls');
    if (controls) controls.innerHTML = '';
    return;
  }

  const totalPages = Math.ceil(history.length / customerHistoryState.pageSize);
  const start = (customerHistoryState.page - 1) * customerHistoryState.pageSize;
  const end = start + customerHistoryState.pageSize;
  const currentHistory = history.slice(start, end);

  const controls = document.getElementById('customerHistoryControls');
  if (controls) {
    controls.innerHTML = `
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem; flex-wrap: wrap; gap: 1rem;">
        <div style="display: flex; align-items: center; gap: 0.5rem;">
          <label for="customerHistoryPageSize" style="font-size: 0.9rem; color: var(--gray-600);">Show:</label>
          <select id="customerHistoryPageSize" class="form-select" style="width: auto; padding: 0.5rem;" onchange="changeCustomerHistoryPageSize(this.value)">
            <option value="3" ${customerHistoryState.pageSize === 3 ? 'selected' : ''}>3</option>
            <option value="5" ${customerHistoryState.pageSize === 5 ? 'selected' : ''}>5</option>
            <option value="10" ${customerHistoryState.pageSize === 10 ? 'selected' : ''}>10</option>
            <option value="20" ${customerHistoryState.pageSize === 20 ? 'selected' : ''}>20</option>
          </select>
          <span style="font-size: 0.9rem; color: var(--gray-600);">entries</span>
        </div>
        <div style="display: flex; align-items: center; gap: 0.5rem;">
          <span style="font-size: 0.9rem; color: var(--gray-600);">
            Showing ${start + 1} to ${Math.min(end, history.length)} of ${history.length}
          </span>
          ${totalPages > 1 ? `
            <button class="btn btn-outline btn-sm" onclick="changeCustomerHistoryPage(${customerHistoryState.page - 1})" ${customerHistoryState.page === 1 ? 'disabled' : ''}>Previous</button>
            <span style="font-size: 0.9rem; color: var(--gray-600);">Page ${customerHistoryState.page} of ${totalPages}</span>
            <button class="btn btn-outline btn-sm" onclick="changeCustomerHistoryPage(${customerHistoryState.page + 1})" ${customerHistoryState.page === totalPages ? 'disabled' : ''}>Next</button>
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
          </tr>
        </thead>
        <tbody>
          ${currentHistory.map(entry => `
            ${(() => {
              const booking = bookings.find(b => b.id === entry.bookingId);
              const displayId = booking ? (typeof getBookingDisplayCode === 'function' ? getBookingDisplayCode(booking) : booking.id) : entry.bookingId;
              const actionLabel = formatCustomerHistoryAction(entry.action);
              return `
            <tr>
              <td>${new Date(entry.timestamp).toLocaleString()}</td>
              <td>${escapeHtml(displayId)}</td>
              <td>${escapeHtml(actionLabel)}</td>
              <td>${escapeHtml(entry.message || entry.note || '')}</td>
            </tr>
              `;
            })()}
          `).join('')}
        </tbody>
      </table>
    </div>
  `;
}

function changeCustomerHistoryPageSize(newSize) {
  customerHistoryState.pageSize = parseInt(newSize);
  customerHistoryState.page = 1;
  renderCustomerBookingHistory();
}

function changeCustomerHistoryPage(newPage) {
  const user = getCurrentUser();
  if (!user) return;
  const history = getBookingHistory().filter(h => {
    const bookings = getBookings();
    const booking = bookings.find(b => b.id === h.bookingId);
    return booking && booking.userId === user.id;
  });
  const totalPages = Math.ceil(history.length / customerHistoryState.pageSize);
  if (newPage >= 1 && newPage <= totalPages) {
    customerHistoryState.page = newPage;
    renderCustomerBookingHistory();
  }
}

window.changeCustomerHistoryPageSize = changeCustomerHistoryPageSize;
window.changeCustomerHistoryPage = changeCustomerHistoryPage;

function formatCustomerHistoryAction(action = '') {
  const normalized = action.toLowerCase();
  if (normalized.includes('cancel')) {
    return 'Cancel';
  }
  if (normalized.includes('resched') || normalized.includes('edit')) {
    return 'Rescheduling';
  }
  return 'Accept';
}
