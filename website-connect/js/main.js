/* ============================================
   BestBuddies Pet Grooming - Main Utilities
   ============================================ */

const STANDARD_TIME_SLOTS = ['9am-12pm', '12pm-3pm', '3pm-6pm']; // 3-hour intervals
const GROOMER_DAILY_LIMIT = 3; // Each groomer handles 3 bookings per day
const GROOMING_DURATION_HOURS = 3; // Duration is 3 hours
const WARNING_THRESHOLD = 3;
const WARNING_HARD_LIMIT = 5;
const CALENDAR_BLACKOUTS_KEY = 'calendarBlackouts';
const CUSTOMER_PROFILE_KEY = 'customerProfiles';
const BOOKING_FEE = 100;

const ADDON_PRICE_MAP = {
  toothbrush: {
    key: 'toothbrush',
    label: 'Toothbrush Add-on',
    price: 25
  },
  dematting: {
    key: 'dematting',
    label: 'De-matting Add-on',
    price: 80 // Starting rate; actual depends on coat condition
  }
};

const SINGLE_SERVICE_PRICING = {
  nail: {
    id: 'nail',
    label: 'Nail Trim',
    tiers: {
      small: 'Nail Trim 5kg & below',
      large: 'Nail Trim 30kg & above'
    }
  },
  ear: {
    id: 'ear',
    label: 'Ear Clean',
    tiers: {
      small: 'Ear Clean 5kg & below',
      large: 'Ear Clean 30kg & above'
    }
  }
};

const PREMIUM_PACKAGES = [
  {
    id: 'full-basic',
    name: '✂️ Full Package · Basic',
    type: 'any',
    duration: 75,
    includes: [
      'Bath & Dry',
      'Brush / De-Shedding',
      'Hair Cut (Basic)',
      'Nail Trim',
      'Ear Clean',
      'Foot Pad Clean',
      'Cologne'
    ],
    tiers: [
      { label: '5kg & below', price: 530 },
      { label: '5.1 – 8kg', price: 630 },
      { label: '8.1 – 15kg', price: 750 },
      { label: '15.1 – 30kg', price: 800 },
      { label: '30kg & above', price: 920 }
    ]
  },
  {
    id: 'full-styled',
    name: '✂️ Full Package · Trimming & Styling',
    type: 'any',
    duration: 90,
    includes: [
      'Bath & Dry',
      'Brush / De-Shedding',
      'Hair Cut (Styled)',
      'Nail Trim',
      'Ear Clean',
      'Foot Pad Clean',
      'Cologne'
    ],
    tiers: [
      { label: '5kg & below', price: 630 },
      { label: '5.1 – 8kg', price: 730 },
      { label: '8.1 – 15kg', price: 880 },
      { label: '15.1 – 30kg', price: 930 },
      { label: '30kg & above', price: 1050 }
    ]
  },
  {
    id: 'bubble-bath',
    name: '🧴 Shampoo Bath ’n Bubble',
    type: 'any',
    duration: 60,
    includes: [
      'Bath & Dry',
      'Brush / De-Shedding',
      'Hygiene Trim',
      'Nail Trim',
      'Ear Clean',
      'Foot Pad Clean',
      'Cologne'
    ],
    tiers: [
      { label: '5kg & below', price: 350 },
      { label: '5.1 – 8kg', price: 450 },
      { label: '8.1 – 15kg', price: 550 },
      { label: '15.1 – 30kg', price: 600 },
      { label: '30kg & above', price: 700 }
    ]
  },
  {
    id: 'single-service',
    name: '🚿 Single Service · Mix & Match',
    type: 'any',
    duration: 45,
    includes: [
      'Choose from Nail Trim, Ear Clean, or Hygiene Focus',
      'Add to any package as needed'
    ],
    tiers: [
      { label: 'Nail Trim 5kg & below', price: 50 },
      { label: 'Nail Trim 30kg & above', price: 80 },
      { label: 'Ear Clean 5kg & below', price: 70 },
      { label: 'Ear Clean 30kg & above', price: 90 }
    ]
  },
  {
    id: 'addon-toothbrush',
    name: '🛁 Add-on · Toothbrush',
    type: 'addon',
    duration: 5,
    includes: ['Individual toothbrush to bring home'],
    tiers: [{ label: 'Per item', price: 25 }]
  },
  {
    id: 'addon-dematting',
    name: '🛁 Add-on · De-matting',
    type: 'addon',
    duration: 25,
    includes: ['Targeted de-matting service'],
    tiers: [
      { label: 'Light tangles', price: 80 },
      { label: 'Heavy tangles', price: 250 }
    ]
  }
];

const NAMED_GROOMERS = [
  { id: 'groomer-sam', name: 'Sam', specialty: 'Small breed specialist', email: 'sam@gmail.com' },
  { id: 'groomer-jom', name: 'Jom', specialty: 'Double-coat care', email: 'jom@gmail.com' },
  { id: 'groomer-botchoy', name: 'Botchoy', specialty: 'Creative trims & styling', email: 'botchoy@gmail.com' },
  { id: 'groomer-jinold', name: 'Jinold', specialty: 'Senior pet handler', email: 'jinold@gmail.com' },
  { id: 'groomer-ejay', name: 'Ejay', specialty: 'Cat whisperer', email: 'ejay@gmail.com' }
];

const DEFAULT_GROOMERS = NAMED_GROOMERS.map(({ id, name, specialty }) => ({
  id,
  name,
  specialty,
  maxDailyBookings: GROOMER_DAILY_LIMIT,
  reserve: false
}));

const DEFAULT_GROOMER_ACCOUNTS = NAMED_GROOMERS.map(({ id, name, email }) => ({
  name,
  email,
  groomerId: id
}));

window.STANDARD_TIME_SLOTS = STANDARD_TIME_SLOTS;

// Initialize default data on first load
function initializeData() {
  ensureCollection('users', []);
  ensureCollection('bookings', []);
  ensureCollection('staffAbsences', []);
  ensureCollection('bookingHistory', []);
  ensureCollection(CALENDAR_BLACKOUTS_KEY, []);
  ensureCollection(CUSTOMER_PROFILE_KEY, {});
  ensurePackages();
  ensureDefaultAdmin();
  ensureGroomerAccounts();
  ensureGroomerDirectory();
  migrateLegacyBookings();
  ensureBookingShortCodes();
}

function ensureCollection(key, fallback) {
  if (!localStorage.getItem(key)) {
    localStorage.setItem(key, JSON.stringify(fallback));
  }
}

function ensurePackages() {
  const existing = getPackages();
  if (!existing.length || existing.some(pkg => !pkg.tiers)) {
    localStorage.setItem('packages', JSON.stringify(PREMIUM_PACKAGES));
  }
}

function ensureDefaultAdmin() {
  const users = getUsers();
  if (!users.some(user => user.email === 'admin@gmail.com')) {
    users.push({
      id: 'admin-001',
      name: 'Admin User',
      email: 'admin@gmail.com',
      password: 'admin12345',
      role: 'admin',
      createdAt: Date.now(),
      warnings: 0
    });
  }
  // Create permanent customer account
  if (!users.some(user => user.email === 'qwert@gmail.com')) {
    users.push({
      id: 'customer-perm-001',
      name: 'Customer Account',
      email: 'qwert@gmail.com',
      password: 'qwerty',
      role: 'customer',
      createdAt: Date.now(),
      warnings: 0
    });
  }
  saveUsers(users);
}

function ensureGroomerAccounts() {
  const users = getUsers();
  let updated = false;
  DEFAULT_GROOMER_ACCOUNTS.forEach(account => {
    const legacyEmail = account.email.replace('@gmail.com', '@gmai.com');
    let existing = users.find(user => user.groomerId === account.groomerId);
    if (!existing) {
      existing = users.find(user => user.email === account.email);
    }
    if (!existing && legacyEmail !== account.email) {
      existing = users.find(user => user.email === legacyEmail);
    }

    if (existing) {
      if (existing.email !== account.email) {
        existing.email = account.email;
        updated = true;
      }
      if (existing.groomerId !== account.groomerId) {
        existing.groomerId = account.groomerId;
        updated = true;
      }
      if (existing.role !== 'groomer') {
        existing.role = 'groomer';
        updated = true;
      }
      return;
    }

    users.push({
      id: `${account.groomerId}-user`,
      name: account.name,
      email: account.email,
      password: 'qwerty',
      role: 'groomer',
      groomerId: account.groomerId,
      createdAt: Date.now(),
      warnings: 0
    });
    updated = true;
  });
  if (updated) {
    saveUsers(users);
  }
}

function ensureGroomerDirectory() {
  const stored = JSON.parse(localStorage.getItem('groomers') || 'null');
  if (!stored || !stored.length) {
    localStorage.setItem('groomers', JSON.stringify(DEFAULT_GROOMERS));
    return;
  }
  const merged = [...stored];
  DEFAULT_GROOMERS.forEach(defaultGroomer => {
    if (!merged.some(g => g.id === defaultGroomer.id)) {
      merged.push({ ...defaultGroomer });
    }
  });
  const normalized = merged.map(groomer => ({
    id: groomer.id || `groomer-${generateId()}`,
    name: groomer.name || 'On-duty Groomer',
    specialty: groomer.specialty || 'All-around stylist',
    reserve: !!groomer.reserve,
    maxDailyBookings: groomer.maxDailyBookings || GROOMER_DAILY_LIMIT,
    staffId: groomer.staffId || null
  }));
  localStorage.setItem('groomers', JSON.stringify(normalized));
}

function migrateLegacyBookings() {
  const bookings = getBookings();
  const groomers = getGroomers();
  let shouldSave = false;
  bookings.forEach(booking => {
    if (!booking.groomerId) {
      const fallback = groomers[0] || DEFAULT_GROOMERS[0];
      booking.groomerId = fallback?.id;
      booking.groomerName = fallback?.name;
      shouldSave = true;
    }
    if (!booking.profile) {
      booking.profile = {
        ownerName: booking.customerName || '',
        contactNumber: booking.phone || '',
        address: '',
        breed: '',
        age: '',
        weight: '',
        medical: '',
        vaccinations: '',
        addOns: []
      };
      shouldSave = true;
    }
    if (typeof booking.beforeImage === 'undefined') {
      booking.beforeImage = '';
      booking.afterImage = '';
      shouldSave = true;
    }
    if (typeof booking.cancellationNote === 'undefined') {
      booking.cancellationNote = '';
      shouldSave = true;
    }
    if (typeof booking.customerNotes === 'undefined') {
      booking.customerNotes = '';
      shouldSave = true;
    }
  });

  if (shouldSave) {
    saveBookings(bookings);
  }
}

function ensureBookingShortCodes() {
  const bookings = getBookings();
  let changed = false;
  bookings.forEach(booking => {
    if (!booking.shortId) {
      booking.shortId = generateBookingCode();
      changed = true;
    }
  });
  if (changed) {
    saveBookings(bookings);
  }
}

// Get current user from localStorage
function getCurrentUser() {
  const userStr = localStorage.getItem('currentUser');
  return userStr ? JSON.parse(userStr) : null;
}

// Set current user in localStorage
function setCurrentUser(user) {
  localStorage.setItem('currentUser', JSON.stringify(user));
}

// Clear current user
function clearCurrentUser() {
  localStorage.removeItem('currentUser');
}

// Get all users
function getUsers() {
  return JSON.parse(localStorage.getItem('users') || '[]');
}

function saveUsers(users) {
  localStorage.setItem('users', JSON.stringify(users));
}

// Get all bookings
function getBookings() {
  return JSON.parse(localStorage.getItem('bookings') || '[]');
}

// Save bookings
function saveBookings(bookings) {
  localStorage.setItem('bookings', JSON.stringify(bookings));
}

// Get packages
function getPackages() {
  return JSON.parse(localStorage.getItem('packages') || '[]');
}

function getGroomers() {
  return JSON.parse(localStorage.getItem('groomers') || '[]');
}

function saveGroomers(groomers) {
  localStorage.setItem('groomers', JSON.stringify(groomers));
}

function getGroomerById(groomerId) {
  return getGroomers().find(g => g.id === groomerId);
}

function getCustomerProfiles() {
  return JSON.parse(localStorage.getItem(CUSTOMER_PROFILE_KEY) || '{}');
}

function saveCustomerProfiles(profiles) {
  localStorage.setItem(CUSTOMER_PROFILE_KEY, JSON.stringify(profiles));
}

function getCustomerProfile(userId) {
  const profiles = getCustomerProfiles();
  return profiles[userId] || null;
}

function saveCustomerProfile(userId, profile) {
  const profiles = getCustomerProfiles();
  profiles[userId] = {
    ...profile,
    updatedAt: Date.now()
  };
  saveCustomerProfiles(profiles);
}

function getCustomerWarningInfo(userId) {
  const user = getUsers().find(u => u.id === userId);
  if (!user) {
    return { warnings: 0, isBanned: false, banReason: '', warningHistory: [] };
  }
  return {
    warnings: user.warningCount || 0,
    isBanned: !!user.isBanned,
    banReason: user.banReason || '',
    warningHistory: user.warningHistory || []
  };
}

function incrementCustomerWarning(userId, reason = 'No-show recorded') {
  const users = getUsers();
  const user = users.find(u => u.id === userId);
  if (!user) return null;
  user.warningCount = (user.warningCount || 0) + 1;
  if (!Array.isArray(user.warningHistory)) {
    user.warningHistory = [];
  }
  user.warningHistory.push({
    timestamp: Date.now(),
    reason
  });
  if (user.warningCount >= WARNING_HARD_LIMIT) {
    user.isBanned = true;
    user.banReason = reason;
    user.banInfoUpdatedAt = Date.now();
  }
  saveUsers(users);
  syncCurrentUser(userId);
  return getCustomerWarningInfo(userId);
}

function liftCustomerBan(userId) {
  const users = getUsers();
  const user = users.find(u => u.id === userId);
  if (!user) return null;
  user.isBanned = false;
  user.banReason = '';
  user.warningCount = Math.min(user.warningCount || 0, WARNING_THRESHOLD);
  saveUsers(users);
  syncCurrentUser(userId);
  return getCustomerWarningInfo(userId);
}

function syncCurrentUser(userId) {
  const current = getCurrentUser();
  if (current && current.id === userId) {
    const refreshed = getUsers().find(u => u.id === userId);
    if (refreshed) {
      setCurrentUser(refreshed);
    }
  }
}

function changePasswordForCurrentUser(currentPassword, newPassword) {
  const user = getCurrentUser();
  if (!user) {
    return { success: false, message: 'Please log in again.' };
  }
  if (!currentPassword || !newPassword) {
    return { success: false, message: 'Fill in all password fields.' };
  }
  if (newPassword.length < 6) {
    return { success: false, message: 'New password must be at least 6 characters.' };
  }
  if (user.password !== currentPassword) {
    return { success: false, message: 'Current password is incorrect.' };
  }

  const users = getUsers();
  const index = users.findIndex(u => u.id === user.id);
  if (index === -1) {
    return { success: false, message: 'Account not found.' };
  }

  users[index] = {
    ...users[index],
    password: newPassword
  };
  saveUsers(users);
  setCurrentUser(users[index]);

  return { success: true, message: 'Password updated successfully.' };
}

// Staff absences helpers
function getStaffAbsences() {
  return JSON.parse(localStorage.getItem('staffAbsences') || '[]');
}

function saveStaffAbsences(absences) {
  localStorage.setItem('staffAbsences', JSON.stringify(absences));
}

// Booking history helpers
function getBookingHistory() {
  return JSON.parse(localStorage.getItem('bookingHistory') || '[]');
}

function saveBookingHistory(history) {
  localStorage.setItem('bookingHistory', JSON.stringify(history));
}

function logBookingHistory(entry) {
  const history = getBookingHistory();
  history.push({
    id: 'hist-' + Date.now(),
    timestamp: Date.now(),
    ...entry
  });
  saveBookingHistory(history);
}

function getCalendarBlackouts() {
  return JSON.parse(localStorage.getItem(CALENDAR_BLACKOUTS_KEY) || '[]');
}

function saveCalendarBlackouts(blackouts) {
  localStorage.setItem(CALENDAR_BLACKOUTS_KEY, JSON.stringify(blackouts));
}

function getCalendarBlackout(date) {
  if (!date) return null;
  return getCalendarBlackouts().find(entry => entry.date === date) || null;
}

function isCalendarBlackout(date) {
  return !!getCalendarBlackout(date);
}

function addCalendarBlackout(date, reason = 'Closed') {
  if (!date) return;
  const blackouts = getCalendarBlackouts().filter(entry => entry.date !== date);
  blackouts.push({
    id: 'blackout-' + Date.now(),
    date,
    reason: reason || 'Closed',
    createdAt: Date.now()
  });
  saveCalendarBlackouts(blackouts);
}

function removeCalendarBlackout(date) {
  if (!date) return;
  const filtered = getCalendarBlackouts().filter(entry => entry.date !== date);
  saveCalendarBlackouts(filtered);
}

// Simple routing helper
function redirect(path) {
  window.location.href = path;
}

// Format date for display
function formatDate(dateString) {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', { 
    year: 'numeric', 
    month: 'long', 
    day: 'numeric' 
  });
}

// Format time for display
function formatTime(timeString) {
  return timeString;
}

function formatCurrency(amount = 0) {
  const numericValue = Number(amount) || 0;
  return `₱${numericValue.toLocaleString('en-PH', { minimumFractionDigits: 0 })}`;
}

function normalizeWeightLabel(value = '') {
  return value
    .toString()
    .toLowerCase()
    .replace(/\s+/g, '')
    .replace(/[–—-]/g, '-')
    .replace(/kg/g, 'kg');
}

function getWeightCategory(weightLabel = '') {
  if (!weightLabel) return 'small';
  const normalized = normalizeWeightLabel(weightLabel);
  // Check for "5kg & below" or similar small weight indicators
  if (normalized.includes('5kg') && (normalized.includes('below') || normalized.includes('&'))) {
    return 'small';
  }
  // Check for "30kg & above" or similar large weight indicators
  if (normalized.includes('30kg') && (normalized.includes('above') || normalized.includes('&'))) {
    return 'large';
  }
  const numeric = parseFloat(weightLabel);
  if (Number.isNaN(numeric)) {
    return 'small';
  }
  return numeric >= 15 ? 'large' : 'small';
}

function getSingleServicePrice(serviceId, weightLabel) {
  const service = SINGLE_SERVICE_PRICING[serviceId];
  if (!service) {
    return {
      serviceId,
      label: 'Unknown service',
      price: 0,
      tierLabel: '',
      requiresWeight: true
    };
  }
  const hasWeight = !!weightLabel;
  const category = hasWeight ? getWeightCategory(weightLabel) : 'small';
  const tierLabel = service.tiers[category] || service.tiers.small;
  const packageData = getPackages().find(pkg => pkg.id === 'single-service');
  const tier = packageData?.tiers?.find(t => t.label === tierLabel);
  return {
    serviceId,
    label: service.label,
    price: hasWeight ? (tier?.price || 0) : 0,
    tierLabel,
    category,
    requiresWeight: !hasWeight
  };
}

function computeBookingCost(packageId, weightLabel, addOns = [], singleServices = []) {
  if (!packageId) return null;
  const packages = getPackages();
  const selectedPackage = packages.find(pkg => pkg.id === packageId);
  if (!selectedPackage) return null;

  const tiers = selectedPackage.tiers || [];
  const normalizedWeight = normalizeWeightLabel(weightLabel);

  if (packageId === 'single-service') {
    const services = (Array.isArray(singleServices) ? singleServices : []).map(serviceId => getSingleServicePrice(serviceId, weightLabel));
    const packagePrice = services.reduce((sum, service) => sum + (service.price || 0), 0);
    const weightLabelDisplay = weightLabel || 'Select weight';
    const addonDetails = addOns
      .map(key => ADDON_PRICE_MAP[key])
      .filter(Boolean);
    const addOnTotal = addonDetails.reduce((sum, addon) => sum + addon.price, 0);
    const subtotal = packagePrice + addOnTotal;
    // Booking fee is a separate must-pay fee, NOT deducted from subtotal
    const totalAmount = subtotal + BOOKING_FEE;

    return {
      packageId,
      packageName: selectedPackage.name,
      weightLabel: weightLabelDisplay,
      packagePrice,
      services,
      addOns: addonDetails,
      addOnTotal,
      bookingFee: BOOKING_FEE,
      subtotal,
      totalDueToday: BOOKING_FEE, // Must pay booking fee to approve
      balanceOnVisit: subtotal, // Full subtotal due on visit (booking fee already paid)
      totalAmount, // Total including booking fee
      currency: 'PHP'
    };
  }

  const matchedTier = tiers.find(tier => normalizeWeightLabel(tier.label) === normalizedWeight) || tiers[0] || null;
  const packagePrice = matchedTier?.price || 0;
  const weightLabelDisplay = matchedTier?.label || weightLabel || 'Any size';

  const addonDetails = addOns
    .map(key => ADDON_PRICE_MAP[key])
    .filter(Boolean);
  const addOnTotal = addonDetails.reduce((sum, addon) => sum + addon.price, 0);
  const subtotal = packagePrice + addOnTotal;
  // Booking fee is a separate must-pay fee, NOT deducted from subtotal
  const totalAmount = subtotal + BOOKING_FEE;

  return {
    packageId,
    packageName: selectedPackage.name,
    weightLabel: weightLabelDisplay,
    packagePrice,
    addOns: addonDetails,
    addOnTotal,
    bookingFee: BOOKING_FEE,
    subtotal,
    totalDueToday: BOOKING_FEE, // Must pay booking fee to approve
    balanceOnVisit: subtotal, // Full subtotal due on visit (booking fee already paid)
    totalAmount, // Total including booking fee
    currency: 'PHP'
  };
}

// Escape HTML to prevent XSS
function escapeHtml(text) {
  if (!text) return '';
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// Generate unique ID
function generateId() {
  const now = new Date();
  const dateStr = now.toISOString().split('T')[0];
  const timeStr = now.toTimeString().split(' ')[0].replace(/:/g, '-');
  return `${dateStr}_${timeStr}`;
}

function generateBookingCode() {
  const random = Math.random().toString(36).slice(-5).toUpperCase();
  const stamp = Date.now().toString().slice(-4);
  return `BB-${random}${stamp}`;
}

function getBookingDisplayCode(booking) {
  if (!booking) return '';
  return booking.shortId || booking.id;
}

function getPublicReviewEntries(limit = 8) {
  const bookings = getBookings();
  const entries = bookings
    .filter(booking => booking.beforeImage && booking.afterImage)
    .map(booking => ({
      id: booking.id,
      shortId: getBookingDisplayCode(booking),
      petName: booking.petName,
      packageName: booking.packageName,
      review: booking.review || '',
      rating: booking.rating || 0,
      beforeImage: booking.beforeImage,
      afterImage: booking.afterImage,
      date: booking.date,
      customerName: booking.customerName || 'Customer'
    }))
    .sort((a, b) => {
      const dateA = new Date(a.date || a.id);
      const dateB = new Date(b.date || b.id);
      return dateB - dateA;
    });
  return entries.slice(0, limit);
}

// Check if date is in the past
function isPastDate(dateString) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const date = new Date(dateString);
  date.setHours(0, 0, 0, 0);
  return date < today;
}

// Get minimum date (today)
function getMinDate() {
  const today = new Date();
  return today.toISOString().split('T')[0];
}

// Validate phone number
function validatePhoneNumber(phone) {
  if (!phone) return false;
  const cleaned = phone.replace(/\s/g, '');
  return /^(\+63|0)[0-9]{10}$/.test(cleaned);
}

// Mega calendar renderer shared across dashboards
function renderMegaCalendar(containerId, dataset = {}) {
  const container = document.getElementById(containerId);
  if (!container) return;

  const state = container.__calendarState || { monthOffset: 0 };
  container.__calendarState = state;
  state.dataset = dataset;

  const baseDate = new Date();
  const displayDate = new Date(baseDate.getFullYear(), baseDate.getMonth() + state.monthOffset, 1);
  const monthName = displayDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

  const firstDayOfMonth = new Date(displayDate.getFullYear(), displayDate.getMonth(), 1);
  const lastDayOfMonth = new Date(displayDate.getFullYear(), displayDate.getMonth() + 1, 0);
  const startWeekday = firstDayOfMonth.getDay(); // 0-6

  const days = [];
  for (let i = 0; i < startWeekday; i++) {
    days.push(null);
  }
  for (let day = 1; day <= lastDayOfMonth.getDate(); day++) {
    const date = new Date(displayDate.getFullYear(), displayDate.getMonth(), day);
    const iso = date.toISOString().split('T')[0];
    days.push({
      day,
      iso,
      stats: dataset[iso] || { bookings: 0, absences: 0 }
    });
  }

  while (days.length % 7 !== 0) {
    days.push(null);
  }

  const weeks = [];
  for (let i = 0; i < days.length; i += 7) {
    weeks.push(days.slice(i, i + 7));
  }

  container.innerHTML = `
    <div class="mega-calendar">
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
          const { bookings = 0, absences = 0, capacityStatus = 'green', remaining = 0, capacity = 0, blackout = null } = day.stats || {};
          const hasEvents = bookings > 0 || absences > 0;
          const statusClass = `status-${capacityStatus}`;
          const slotsText = capacityStatus === 'blackout'
            ? 'Closed'
            : remaining > 0
              ? `${remaining} slots left`
              : '0 slots left';
          const bookedText = bookings > 0 ? `${bookings} booked` : '';
          return `
            <div class="calendar-cell day ${statusClass} ${hasEvents ? 'has-events' : ''}" ${capacityStatus === 'blackout' ? 'style="background-color: var(--gray-300); color: var(--gray-500);"' : ''}>
              <span class="day-number">${day.day}</span>
              ${capacityStatus !== 'blackout' ? `<div class="capacity-pill" style="font-size: 0.7rem; margin-top: 0.25rem; font-weight: 600;">${slotsText}</div>` : ''}
              ${bookedText && capacityStatus !== 'blackout' ? `<div style="font-size: 0.65rem; color: var(--gray-600); margin-top: 0.15rem;">${bookedText}</div>` : ''}
              ${hasEvents ? `
                <div class="event-dots" style="margin-top: 0.25rem;">
                  ${bookings ? `<span class="event-dot bookings" style="font-size: 0.65rem; padding: 0.15rem 0.35rem;">${bookings}</span>` : ''}
                  ${absences ? `<span class="event-dot absences" style="font-size: 0.65rem; padding: 0.15rem 0.35rem;">${absences}</span>` : ''}
                </div>
              ` : ''}
            </div>
          `;
        }).join('')).join('')}
      </div>
      <div class="calendar-legend">
        <div class="legend-chip status-green">Open</div>
        <div class="legend-chip status-yellow">Filling fast</div>
        <div class="legend-chip status-red">Fully booked</div>
        <div class="legend-chip status-blackout">Closed</div>
      </div>
    </div>
  `;

  const prevBtn = container.querySelector('[data-cal-action="prev"]');
  const nextBtn = container.querySelector('[data-cal-action="next"]');
  if (prevBtn) {
    prevBtn.addEventListener('click', () => {
      state.monthOffset -= 1;
      renderMegaCalendar(containerId, state.dataset);
    });
  }
  if (nextBtn) {
    nextBtn.addEventListener('click', () => {
      state.monthOffset += 1;
      renderMegaCalendar(containerId, state.dataset);
    });
  }
}

function buildCalendarDataset(bookings = [], absences = []) {
  const dataset = {};
  const relevantStatuses = ['cancelled', 'cancelledByCustomer', 'cancelledByAdmin'];
  const activeBookings = bookings.filter(b => !relevantStatuses.includes(b.status));
  const activeAbsences = absences.filter(absence => !['rejected', 'cancelledByStaff'].includes(absence.status));

  // Get all dates from today onwards (for current month view)
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const endDate = new Date(today);
  endDate.setMonth(endDate.getMonth() + 2); // Show 2 months ahead

  // Initialize all dates with default status
  for (let d = new Date(today); d <= endDate; d.setDate(d.getDate() + 1)) {
    const iso = d.toISOString().split('T')[0];
    const dayBookings = activeBookings.filter(b => b.date === iso);
    const dayAbsences = activeAbsences.filter(a => a.date === iso);
    const blackout = getCalendarBlackout(iso);
    if (blackout) {
      dataset[iso] = {
        bookings: dayBookings.length,
        absences: dayAbsences.length,
        remaining: 0,
        capacity: 0,
        capacityStatus: 'blackout',
        blackout
      };
    } else {
      const snapshot = getDayCapacityStatus(iso, dayBookings.length, dayAbsences.length);
      dataset[iso] = {
        bookings: dayBookings.length,
        absences: dayAbsences.length,
        ...snapshot
      };
    }
  }

  return dataset;
}

function getDayCapacityStatus(date, bookingCount = 0, absenceCount = 0) {
  const blackout = getCalendarBlackout(date);
  if (blackout) {
    return {
      availableGroomers: 0,
      capacity: 0,
      remaining: 0,
      capacityStatus: 'blackout',
      blackout
    };
  }
  const groomers = getGroomers();
  const totalGroomers = groomers.length || DEFAULT_GROOMERS.length;
  const availableGroomers = Math.max(totalGroomers - absenceCount, 1);
  const capacity = availableGroomers * GROOMER_DAILY_LIMIT;
  const remaining = Math.max(capacity - bookingCount, 0);
  let capacityStatus = 'green';
  if (bookingCount === 0) {
    capacityStatus = 'green';
  } else if (remaining >= capacity * 0.5) {
    capacityStatus = 'green'; // More than 50% available
  } else if (remaining > 0) {
    capacityStatus = 'yellow'; // Less than 50% but still available
  } else {
    capacityStatus = 'red'; // Fully booked
  }
  return { availableGroomers, capacity, remaining, capacityStatus };
}

function isGroomerAbsent(groomerId, date) {
  if (!groomerId || !date) return false;
  if (isCalendarBlackout(date)) return true;
  return getStaffAbsences().some(absence =>
    absence.groomerId === groomerId &&
    absence.date === date &&
    !['rejected', 'cancelledByStaff'].includes(absence.status)
  );
}

function getActiveGroomers(date) {
  return getGroomers().filter(groomer => !isGroomerAbsent(groomer.id, date));
}

function groomerHasCapacity(groomerId, date) {
  if (!groomerId || !date) return false;
  if (isGroomerAbsent(groomerId, date)) return false;
  const groomer = getGroomerById(groomerId);
  const limit = groomer?.maxDailyBookings || GROOMER_DAILY_LIMIT;
  const bookings = getBookings().filter(booking =>
    booking.groomerId === groomerId &&
    booking.date === date &&
    !['cancelled', 'cancelledByCustomer', 'cancelledByAdmin'].includes(booking.status)
  );
  return bookings.length < limit;
}

function groomerSlotAvailable(groomerId, date, time) {
  if (!groomerId || !date || !time) return false;
  if (isCalendarBlackout(date)) return false;
  return !getBookings().some(booking =>
    booking.groomerId === groomerId &&
    booking.date === date &&
    booking.time === time &&
    !['cancelled', 'cancelledByCustomer', 'cancelledByAdmin'].includes(booking.status)
  );
}

function getAvailableGroomers(date) {
  if (!date || isCalendarBlackout(date)) return [];
  return getActiveGroomers(date).filter(groomer => groomerHasCapacity(groomer.id, date));
}

function getGroomerDailyLoad(groomerId, date) {
  if (!groomerId || !date) return 0;
  return getBookings().filter(booking =>
    booking.groomerId === groomerId &&
    booking.date === date &&
    !['cancelled', 'cancelledByCustomer', 'cancelledByAdmin'].includes(booking.status)
  ).length;
}

function linkStaffToGroomer(user) {
  if (!user) return null;
  if (user.groomerId) return user.groomerId;
  const groomers = getGroomers();
  let assigned = groomers.find(g => g.staffId === user.id);
  if (!assigned) {
    assigned = groomers.find(g => !g.staffId) || groomers[0];
    if (assigned) {
      assigned.staffId = user.id;
      saveGroomers(groomers);
    }
  }
  if (assigned) {
    user.groomerId = assigned.id;
    const users = getUsers().map(u => u.id === user.id ? { ...u, groomerId: assigned.id } : u);
    saveUsers(users);
    syncCurrentUser(user.id);
    return assigned.id;
  }
  return null;
}

// Initialize on page load
document.addEventListener('DOMContentLoaded', function() {
  initializeData();
});

window.getGroomers = getGroomers;
window.getGroomerById = getGroomerById;
window.getAvailableGroomers = getAvailableGroomers;
window.groomerHasCapacity = groomerHasCapacity;
window.groomerSlotAvailable = groomerSlotAvailable;
window.getGroomerDailyLoad = getGroomerDailyLoad;
window.linkStaffToGroomer = linkStaffToGroomer;
window.validatePhoneNumber = validatePhoneNumber;
window.formatDate = formatDate;
window.formatTime = formatTime;
window.escapeHtml = escapeHtml;
window.formatCurrency = formatCurrency;
window.computeBookingCost = computeBookingCost;
window.getSingleServicePrice = getSingleServicePrice;
window.SINGLE_SERVICE_PRICING = SINGLE_SERVICE_PRICING;
window.changePasswordForCurrentUser = changePasswordForCurrentUser;
window.BOOKING_FEE = BOOKING_FEE;

// Mobile drawer functionality
function initMobileDrawer() {
  const menuToggle = document.querySelector('.menu-toggle');
  const drawer = document.querySelector('.mobile-drawer');
  const overlay = document.querySelector('.mobile-drawer-overlay');
  const drawerClose = document.querySelector('.mobile-drawer-close');
  
  if (!menuToggle || !drawer || !overlay) return;
  
  function openDrawer() {
    drawer.classList.add('open');
    overlay.classList.add('active');
    document.body.style.overflow = 'hidden';
  }
  
  function closeDrawer() {
    drawer.classList.remove('open');
    overlay.classList.remove('active');
    document.body.style.overflow = '';
  }
  
  menuToggle.addEventListener('click', openDrawer);
  if (drawerClose) drawerClose.addEventListener('click', closeDrawer);
  overlay.addEventListener('click', closeDrawer);
  
  // Close drawer when clicking a link
  const drawerLinks = drawer.querySelectorAll('a');
  drawerLinks.forEach(link => {
    link.addEventListener('click', () => {
      setTimeout(closeDrawer, 100);
    });
  });
}

// Initialize drawer on page load
document.addEventListener('DOMContentLoaded', function() {
  initMobileDrawer();
});
window.getCustomerProfile = getCustomerProfile;
window.saveCustomerProfile = saveCustomerProfile;
window.getCustomerWarningInfo = getCustomerWarningInfo;
window.incrementCustomerWarning = incrementCustomerWarning;
window.liftCustomerBan = liftCustomerBan;
window.getCalendarBlackouts = getCalendarBlackouts;
window.addCalendarBlackout = addCalendarBlackout;
window.removeCalendarBlackout = removeCalendarBlackout;
window.isCalendarBlackout = isCalendarBlackout;
window.getCalendarBlackout = getCalendarBlackout;
window.getPublicReviewEntries = getPublicReviewEntries;
window.getBookingDisplayCode = getBookingDisplayCode;
window.generateBookingCode = generateBookingCode;
window.getStaffAbsences = getStaffAbsences;

