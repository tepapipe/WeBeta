/* ============================================
   BestBuddies Pet Grooming - Booking Flow
   ============================================ */

let bookingData = {
  petType: null,
  packageId: null,
  groomerId: null,
  groomerName: '',
  date: null,
  time: null,
  ownerName: '',
  contactNumber: '',
  ownerAddress: '',
  petName: '',
  petBreed: '',
  petAge: '',
  petWeight: '',
  medicalNotes: '',
  vaccinationNotes: '',
  addOns: [],
  bookingNotes: '',
  saveProfile: true,
  singleServices: []
};

let currentStep = 1;
const totalSteps = 4;
const SINGLE_SERVICE_PACKAGE_ID = 'single-service';
const SINGLE_SERVICE_OPTIONS = window.SINGLE_SERVICE_PRICING || {};

function normalizeWeightValue(value = '') {
  return value.replace(/-/g, '–');
}

// Initialize booking page
function initBooking() {
  // Check if user is logged in
  if (!requireLogin()) {
    return;
  }

  const user = getCurrentUser();
  const warningInfo = getCustomerWarningInfo(user.id);
  if (warningInfo?.isBanned) {
    alert('Your account is temporarily banned. Please check your customer dashboard for instructions on how to lift the ban.');
    redirect('customer-dashboard.html');
    return;
  }
  
  // Pre-fill owner name with account name
  const ownerNameInput = document.getElementById('ownerName');
  if (ownerNameInput) {
    ownerNameInput.value = user.name;
    bookingData.ownerName = user.name;
  }

  // Initialize step 1
  showStep(1);
  
  // Setup calendar time picker
  setupCalendarTimePicker();
  
  // Setup event listeners
  setupBookingListeners();

  // Render groomers
  renderGroomerChoices();

  // Attempt to load saved profile silently
  const savedProfile = getCustomerProfile(user.id);
  if (savedProfile) {
    applyProfileToForm(savedProfile);
  }
  
  // Load packages (after listeners are set up)
  loadPackages();
  renderSingleServiceConfigurator();
}

// Setup event listeners
function setupBookingListeners() {
  // Pet type selection
  const petCards = document.querySelectorAll('.pet-type-card');
  petCards.forEach(card => {
    card.addEventListener('click', function() {
      const petType = this.dataset.petType;
      selectPetType(petType);
    });
  });

  // Package selection
  const packageCards = document.querySelectorAll('.package-card');
  packageCards.forEach(card => {
    card.addEventListener('click', function() {
      const packageId = this.dataset.packageId;
      selectPackage(packageId);
    });
  });

  // Calendar time picker handles date/time selection

  // Time slot selection is handled in setupTimeSlots()

  // Form inputs
  bindInputToData('ownerName', 'ownerName');
  // Contact number with validation
  const contactInput = document.getElementById('contactNumber');
  if (contactInput) {
    contactInput.addEventListener('input', function() {
      let value = this.value.replace(/\s/g, '');
      // Remove +63 and check if it's 11 digits
      if (value.startsWith('+63')) {
        value = '0' + value.substring(3);
      }
      // Validate 11 digits
      if (value.length === 11 && /^0\d{10}$/.test(value)) {
        bookingData.contactNumber = value;
        this.setCustomValidity('');
      } else if (value.length > 0) {
        this.setCustomValidity('Please enter a valid 11-digit phone number (e.g., 09662233605)');
      } else {
        this.setCustomValidity('');
      }
      updateSummary();
      enableNextButton();
    });
  }
  bindInputToData('ownerAddress', 'ownerAddress');
  bindInputToData('petName', 'petName');
  bindInputToData('petBreed', 'petBreed');
  // Pet age - handle as select dropdown
  const petAgeSelect = document.getElementById('petAge');
  if (petAgeSelect) {
    petAgeSelect.addEventListener('change', function() {
      bookingData.petAge = this.value;
      updateSummary();
      enableNextButton();
    });
  }
  // Weight selection (radio buttons)
  document.querySelectorAll('input[name="petWeight"]').forEach(radio => {
    radio.addEventListener('change', function() {
      if (this.checked) {
        bookingData.petWeight = this.value;
        updateSummary();
        enableNextButton();
        updateSingleServicePriceLabels();
      }
    });
  });
  
  // Vaccination status - need to wait for DOM
  setTimeout(() => {
    document.querySelectorAll('input[name="vaccinationStatus"]').forEach(radio => {
      radio.addEventListener('change', function() {
        if (this.checked) {
          bookingData.vaccinationStatus = this.value;
          const detailsDiv = document.getElementById('vaccinationDetails');
          if (detailsDiv) {
            detailsDiv.style.display = this.value === 'vaccinated' ? 'block' : 'none';
          }
          updateSummary();
        }
      });
    });
  }, 100);
  bindTextAreaToData('medicalNotes', 'medicalNotes');
  bindTextAreaToData('vaccinationNotes', 'vaccinationNotes');
  bindTextAreaToData('bookingNotes', 'bookingNotes');

  const addonToothbrush = document.getElementById('addonToothbrush');
  if (addonToothbrush) {
    addonToothbrush.addEventListener('change', () => toggleAddon('toothbrush', addonToothbrush.checked));
  }
  const addonDematting = document.getElementById('addonDematting');
  if (addonDematting) {
    addonDematting.addEventListener('change', () => toggleAddon('dematting', addonDematting.checked));
  }

  const saveProfileToggle = document.getElementById('saveProfileToggle');
  if (saveProfileToggle) {
    bookingData.saveProfile = saveProfileToggle.checked;
    saveProfileToggle.addEventListener('change', () => {
      bookingData.saveProfile = saveProfileToggle.checked;
    });
  }

  const loadProfileBtn = document.getElementById('loadProfileBtn');
  if (loadProfileBtn) {
    loadProfileBtn.addEventListener('click', handleProfileLoad);
  }
  const clearProfileBtn = document.getElementById('clearProfileBtn');
  if (clearProfileBtn) {
    clearProfileBtn.addEventListener('click', clearProfileForm);
  }

  // Navigation buttons
  const nextBtn = document.getElementById('nextBtn');
  if (nextBtn) {
    nextBtn.addEventListener('click', nextStep);
  }

  const prevBtn = document.getElementById('prevBtn');
  if (prevBtn) {
    prevBtn.addEventListener('click', prevStep);
  }

  const submitBtn = document.getElementById('submitBooking');
  if (submitBtn) {
    submitBtn.addEventListener('click', submitBooking);
  }
}

function bindInputToData(elementId, field) {
  const el = document.getElementById(elementId);
  if (!el) return;
  el.addEventListener('input', function() {
    bookingData[field] = this.value.trim();
    updateSummary();
    enableNextButton();
  });
}

function bindTextAreaToData(elementId, field) {
  const el = document.getElementById(elementId);
  if (!el) return;
  el.addEventListener('input', function() {
    bookingData[field] = this.value.trim();
    updateSummary();
  });
}

function toggleAddon(addonKey, enabled) {
  if (enabled) {
    if (!bookingData.addOns.includes(addonKey)) {
      bookingData.addOns.push(addonKey);
    }
  } else {
    bookingData.addOns = bookingData.addOns.filter(key => key !== addonKey);
  }
  updateSummary();
}

function handleProfileLoad() {
  const user = getCurrentUser();
  const profile = getCustomerProfile(user.id);
  if (!profile) {
    alert('No saved profile yet. Complete the form once and tick "Save details" to reuse.');
    return;
  }
  applyProfileToForm(profile);
}

function applyProfileToForm(profile = {}) {
  const fieldMap = [
    ['ownerName', 'ownerName', 'ownerName'],
    ['contactNumber', 'contactNumber', 'contactNumber'],
    ['ownerAddress', 'address', 'ownerAddress'],
    ['petName', 'petName', 'petName'],
    ['petBreed', 'breed', 'petBreed'],
    ['petAge', 'age', 'petAge'],
    ['petWeight', 'weight', 'petWeight'],
    ['medicalNotes', 'medical', 'medicalNotes'],
    ['vaccinationNotes', 'vaccinations', 'vaccinationNotes']
  ];
  fieldMap.forEach(([elementId, profileKey, dataField]) => {
    const el = document.getElementById(elementId);
    if (el && typeof profile[profileKey] !== 'undefined') {
      el.value = profile[profileKey];
      bookingData[dataField] = profile[profileKey];
    }
  });

  bookingData.ownerName = profile.ownerName || bookingData.ownerName;
  bookingData.contactNumber = profile.contactNumber || bookingData.contactNumber;
  bookingData.ownerAddress = profile.address || bookingData.ownerAddress;
  bookingData.petName = profile.petName || bookingData.petName;
  bookingData.petBreed = profile.breed || '';
  bookingData.petAge = profile.age || '';
  bookingData.petWeight = normalizeWeightValue(profile.weight || '');
  bookingData.medicalNotes = profile.medical || '';
  bookingData.vaccinationNotes = profile.vaccinations || '';
  bookingData.addOns = Array.isArray(profile.addOns) ? profile.addOns : [];

  const toothbrush = document.getElementById('addonToothbrush');
  if (toothbrush) {
    toothbrush.checked = bookingData.addOns.includes('toothbrush');
  }
  const dematting = document.getElementById('addonDematting');
  if (dematting) {
    dematting.checked = bookingData.addOns.includes('dematting');
  }

  updateSummary();
  enableNextButton();
  updateSingleServicePriceLabels();
}

function clearProfileForm() {
  const inputs = ['contactNumber','ownerAddress','petName','petBreed','petAge','petWeight'];
  inputs.forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      el.value = '';
      bookingData[id] = '';
    }
  });
  ['medicalNotes','vaccinationNotes','bookingNotes'].forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      el.value = '';
      bookingData[id] = '';
    }
  });
  const toothbrush = document.getElementById('addonToothbrush');
  if (toothbrush) toothbrush.checked = false;
  const dematting = document.getElementById('addonDematting');
  if (dematting) dematting.checked = false;
  bookingData.addOns = [];
  updateSummary();
}

// Show specific step
function showStep(step) {
  currentStep = step;

  // Update step indicators
  document.querySelectorAll('.step').forEach((stepEl, index) => {
    const stepNum = index + 1;
    stepEl.classList.remove('active', 'completed');
    
    if (stepNum < step) {
      stepEl.classList.add('completed');
    } else if (stepNum === step) {
      stepEl.classList.add('active');
    }
  });

  // Show/hide step content
  document.querySelectorAll('.step-content').forEach((content, index) => {
    if (index + 1 === step) {
      content.classList.add('active');
    } else {
      content.classList.remove('active');
    }
  });

  // Show/hide navigation buttons
  const prevBtn = document.getElementById('prevBtn');
  const nextBtn = document.getElementById('nextBtn');
  const submitBtn = document.getElementById('submitBooking');

  if (prevBtn) {
    prevBtn.style.display = step > 1 ? 'inline-block' : 'none';
  }

  if (nextBtn) {
    nextBtn.style.display = step < totalSteps ? 'inline-block' : 'none';
  }

  if (submitBtn) {
    submitBtn.style.display = step === totalSteps ? 'inline-block' : 'none';
  }

  updateSummary();
}

// Next step
function nextStep() {
  // Validate current step
  if (!validateStep(currentStep)) {
    return;
  }

  if (currentStep < totalSteps) {
    showStep(currentStep + 1);
  }
}

// Previous step
function prevStep() {
  if (currentStep > 1) {
    showStep(currentStep - 1);
  }
}

// Validate step
function validateStep(step) {
  switch(step) {
    case 1:
      if (!bookingData.petType) {
        alert('Please select a pet type');
        return false;
      }
      break;
    case 2:
      if (!bookingData.packageId) {
        alert('Please select a package');
        return false;
      }
      if (bookingData.packageId === SINGLE_SERVICE_PACKAGE_ID && bookingData.singleServices.length === 0) {
        alert('Select at least one single service option.');
        return false;
      }
      break;
    case 3:
      if (!bookingData.groomerId) {
        alert('Please choose a groomer');
        return false;
      }
      if (!bookingData.date) {
        alert('Please select a date');
        return false;
      }
      if (typeof isCalendarBlackout === 'function' && isCalendarBlackout(bookingData.date)) {
        alert('Selected date is closed. Please pick another day.');
        return false;
      }
      if (!bookingData.time) {
        alert('Please select a time slot');
        return false;
      }
      break;
    case 4:
      if (!bookingData.ownerName.trim()) {
        alert('Please enter the owner name');
        return false;
      }
      if (!bookingData.contactNumber.trim()) {
        alert('Please enter a contact number');
        return false;
      }
      // Validate phone number format
      const phone = bookingData.contactNumber.replace(/\s/g, '');
      if (!/^(\+63|0)[0-9]{10}$/.test(phone)) {
        alert('Please enter a valid 11-digit phone number (e.g., 09662233605 or +63 9662233605)');
        return false;
      }
      if (!bookingData.petName.trim()) {
        alert('Please enter your pet\'s name');
        return false;
      }
      break;
  }
  return true;
}

// Select pet type
function selectPetType(petType) {
  bookingData.petType = petType;
  
  // Update UI
  document.querySelectorAll('.pet-type-card').forEach(card => {
    if (card.dataset.petType === petType) {
      card.classList.add('selected');
    } else {
      card.classList.remove('selected');
    }
  });

  // Clear package selection if type changed
  bookingData.packageId = null;
  loadPackages();
  renderSingleServiceConfigurator();
  if (bookingData.petWeight) {
    const weightRadio = document.querySelector(`input[name="petWeight"][value="${bookingData.petWeight}"]`);
    if (weightRadio) {
      weightRadio.checked = true;
    }
  }

  updateSummary();
  enableNextButton();
  updateSingleServicePriceLabels();
}

// Load packages based on selected pet type
function loadPackages() {
  if (!bookingData.petType) return;

  const packages = getPackages();
  const filteredPackages = packages.filter(pkg => {
    if (pkg.type === 'addon') return false;
    if (pkg.type === 'any') return true;
    return pkg.type === bookingData.petType;
  });
  
  const packagesContainer = document.getElementById('packagesContainer');
  if (!packagesContainer) return;

  packagesContainer.innerHTML = filteredPackages.map(pkg => {
    const isSelected = bookingData.packageId === pkg.id;
    const tiers = (pkg.tiers || []).map(tier => `<div><strong>₱${tier.price.toLocaleString()}</strong> · ${escapeHtml(tier.label)}</div>`).join('');
    const inclusions = (pkg.includes || []).map(item => `<div>${escapeHtml(item)}</div>`).join('');
    return `
      <div class="card card-selectable package-card ${isSelected ? 'selected' : ''}" 
           data-package-id="${pkg.id}">
        <div class="card-body">
          <h3 class="card-title">${escapeHtml(pkg.name)}</h3>
          <p style="color: var(--gray-600); font-size:0.9rem;">Duration · ${pkg.duration} mins</p>
          <div class="package-includes" style="list-style: none; padding: 0; margin: 0.5rem 0;">${inclusions}</div>
          <div class="package-tiers" style="margin-top: 0.5rem;">
            <div style="list-style: none; padding: 0;">${tiers}</div>
          </div>
        </div>
      </div>
    `;
  }).join('');

  // Re-attach event listeners
  document.querySelectorAll('.package-card').forEach(card => {
    card.addEventListener('click', function() {
      const packageId = this.dataset.packageId;
      selectPackage(packageId);
    });
  });
}

function renderGroomerChoices() {
  const container = document.getElementById('groomerList');
  const notice = document.getElementById('groomerNotice');
  if (!container) return;
  const groomers = getGroomers();
  if (!groomers.length) {
    container.innerHTML = '<p class="empty-state">No groomers registered yet.</p>';
    if (notice) {
      notice.textContent = '';
    }
    return;
  }
  const targetDate = bookingData.date || getMinDate();
  container.innerHTML = groomers.map(groomer => {
    const available = groomerHasCapacity(groomer.id, targetDate);
    const dailyLoad = getGroomerDailyLoad(groomer.id, targetDate);
    const remaining = Math.max((groomer.maxDailyBookings || GROOMER_DAILY_LIMIT) - dailyLoad, 0);
    const isSelected = bookingData.groomerId === groomer.id;
    const classes = ['card','card-selectable','groomer-card'];
    if (isSelected) classes.push('selected');
    if (!available) classes.push('disabled');
    return `
      <div class="${classes.join(' ')}" data-groomer-id="${groomer.id}">
        <div class="card-body">
          <div class="groomer-avatar">${groomer.name.split(' ').map(n => n[0]).join('').slice(0,2)}</div>
          <div>
            <h3 class="card-title" style="margin-bottom:0.25rem;">${escapeHtml(groomer.name)}</h3>
            <p style="color:var(--gray-600); font-size:0.9rem; margin-bottom:0.5rem;">${escapeHtml(groomer.specialty || 'All-around stylist')}</p>
            <p class="groomer-capacity">
              ${available ? `${remaining} slots left` : 'Fully booked / on leave'}
            </p>
          </div>
        </div>
      </div>
    `;
  }).join('');

  container.querySelectorAll('.groomer-card').forEach(card => {
    card.addEventListener('click', () => {
      if (card.classList.contains('disabled')) return;
      const id = card.dataset.groomerId;
      bookingData.groomerId = id;
      const groomer = getGroomerById(id);
      bookingData.groomerName = groomer?.name || '';
      renderGroomerChoices();
      renderCalendarTimePicker();
      updateSummary();
      enableNextButton();
    });
  });

  if (notice) {
    notice.textContent = `Slots refresh daily · ${groomers.length} groomers on rotation · reserve early for weekends.`;
  }
}

function isSingleServicePackage() {
  return bookingData.packageId === SINGLE_SERVICE_PACKAGE_ID;
}

function renderSingleServiceConfigurator() {
  const wrapper = document.getElementById('singleServiceConfigurator');
  const optionsContainer = document.getElementById('singleServiceOptions');
  if (!wrapper || !optionsContainer) return;

  if (!isSingleServicePackage()) {
    wrapper.style.display = 'none';
    bookingData.singleServices = [];
    optionsContainer.innerHTML = '';
    return;
  }

  wrapper.style.display = 'block';
  const optionEntries = Object.values(SINGLE_SERVICE_OPTIONS);

  if (!optionEntries.length) {
    optionsContainer.innerHTML = '<p class="empty-state">Single services are not configured yet.</p>';
    return;
  }

  optionsContainer.innerHTML = optionEntries.map(option => {
    const checked = bookingData.singleServices.includes(option.id);
    return `
      <label class="addon-chip single-service-chip ${checked ? 'selected' : ''}">
        <input type="checkbox" ${checked ? 'checked' : ''} data-single-service="${option.id}">
        <div>
          <div style="font-weight:600;">${escapeHtml(option.label)}</div>
          <div class="price-hint" data-price-label="${option.id}" style="font-size:0.85rem; color: var(--gray-600);">
            ${bookingData.petWeight ? 'Calculating…' : 'Select weight to see pricing'}
          </div>
        </div>
      </label>
    `;
  }).join('');

  optionsContainer.querySelectorAll('[data-single-service]').forEach(input => {
    input.addEventListener('change', () => {
      toggleSingleServiceOption(input.dataset.singleService, input.checked);
    });
  });

  updateSingleServicePriceLabels();
}

function toggleSingleServiceOption(serviceId, enabled) {
  if (!serviceId) return;
  if (enabled) {
    if (!bookingData.singleServices.includes(serviceId)) {
      bookingData.singleServices.push(serviceId);
    }
  } else {
    bookingData.singleServices = bookingData.singleServices.filter(id => id !== serviceId);
  }
  updateSingleServicePriceLabels();
  updateSummary();
  enableNextButton();
}

function updateSingleServicePriceLabels() {
  if (!isSingleServicePackage()) return;
  const optionsContainer = document.getElementById('singleServiceOptions');
  if (!optionsContainer) return;

  optionsContainer.querySelectorAll('[data-price-label]').forEach(label => {
    const serviceId = label.dataset.priceLabel;
    if (typeof getSingleServicePrice !== 'function') {
      label.textContent = 'Pricing unavailable';
      return;
    }
    const info = getSingleServicePrice(serviceId, bookingData.petWeight || '');
    if (info.requiresWeight && !bookingData.petWeight) {
      label.textContent = 'Select weight to see pricing';
      return;
    }
    if (info.price) {
      label.textContent = `${formatCurrency(info.price)} · ${info.category === 'large' ? '15kg +' : 'Up to 15kg'}`;
    } else {
      label.textContent = 'Not available for this weight';
    }
  });
}

// Select package
function selectPackage(packageId) {
  bookingData.packageId = packageId;
  if (packageId !== SINGLE_SERVICE_PACKAGE_ID) {
    bookingData.singleServices = [];
  }
  
  // Update UI
  document.querySelectorAll('.package-card').forEach(card => {
    if (card.dataset.packageId === packageId) {
      card.classList.add('selected');
    } else {
      card.classList.remove('selected');
    }
  });

  updateSummary();
  enableNextButton();
  renderSingleServiceConfigurator();
}

// Setup calendar time picker
function setupCalendarTimePicker() {
  const container = document.getElementById('calendarTimePicker');
  if (!container) return;
  
  const state = { monthOffset: 0, selectedDate: null, selectedTime: null };
  container.__pickerState = state;
  
  renderCalendarTimePicker();
}

function renderCalendarTimePicker() {
  const container = document.getElementById('calendarTimePicker');
  if (!container) return;
  
  const state = container.__pickerState || { monthOffset: 0, selectedDate: null, selectedTime: null };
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
  
  const timeSlots = ['9am-12pm', '12pm-3pm', '3pm-6pm']; // 3-hour intervals
  const selectedDate = state.selectedDate || bookingData.date;
  const selectedTime = state.selectedTime || bookingData.time;
  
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
        return `<p style="color: var(--gray-600); text-align: center; padding: 1.5rem;">${escapeHtml(blackout.reason || 'This date is closed')} · Please pick another day.</p>`;
      }
      return `
        <div class="time-slots-picker">
          <h4 style="margin-bottom: 1rem;">Select Time</h4>
          <div class="time-slots">
            ${timeSlots.map(time => {
              const isBooked = !groomerSlotAvailable(bookingData.groomerId, selectedDate, time);
              const isSelected = selectedTime === time;
              return `
                <button type="button" 
                        class="time-slot ${isSelected ? 'selected' : ''}" 
                        data-time="${time}"
                        ${isBooked || !bookingData.groomerId ? 'disabled' : ''}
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
      bookingData.date = date;
      renderGroomerChoices();
      renderCalendarTimePicker();
      updateSummary();
      enableNextButton();
    });
  });
  
  container.querySelectorAll('.time-slot:not(:disabled)').forEach(slot => {
    slot.addEventListener('click', function() {
      const time = this.dataset.time;
      state.selectedTime = time;
      bookingData.time = time;
      renderCalendarTimePicker();
      updateSummary();
      enableNextButton();
    });
  });
  
  const prevBtn = container.querySelector('[data-cal-action="prev"]');
  const nextBtn = container.querySelector('[data-cal-action="next"]');
  if (prevBtn) {
    prevBtn.addEventListener('click', () => {
      state.monthOffset -= 1;
      renderCalendarTimePicker();
    });
  }
  if (nextBtn) {
    nextBtn.addEventListener('click', () => {
      state.monthOffset += 1;
      renderCalendarTimePicker();
    });
  }
}

// Calendar time picker handles time slot updates

// Select time
function selectTime(time) {
  bookingData.time = time;
  
  // Update UI
  document.querySelectorAll('.time-slot').forEach(slot => {
    if (slot.dataset.time === time) {
      slot.classList.add('selected');
    } else {
      slot.classList.remove('selected');
    }
  });

  updateSummary();
  enableNextButton();
}

// Update summary
function updateSummary() {
  const summaryContainer = document.getElementById('bookingSummary');
  if (!summaryContainer) return;

  const packages = getPackages();
  const selectedPackage = packages.find(p => p.id === bookingData.packageId);

  const user = getCurrentUser();
  const warningInfo = user ? getCustomerWarningInfo(user.id) : { warnings: 0 };

  let summaryHTML = '<div class="summary-card"><h3 style="margin-bottom: 1rem;">Booking Summary</h3>';

  if (warningInfo?.warnings) {
    summaryHTML += `
      <div class="summary-alert">
        ⚠️ ${warningInfo.warnings}/5 warnings${warningInfo.isBanned ? ' · account on hold' : ''}.
      </div>
    `;
  }

  if (bookingData.petType) {
    summaryHTML += `
      <div class="summary-item">
        <span class="summary-label">Pet Type:</span>
        <span class="summary-value">${escapeHtml(bookingData.petType.charAt(0).toUpperCase() + bookingData.petType.slice(1))}</span>
      </div>
    `;
  }

  if (selectedPackage) {
    summaryHTML += `
      <div class="summary-item">
        <span class="summary-label">Package:</span>
        <span class="summary-value">${escapeHtml(selectedPackage.name)}</span>
      </div>
      <div class="summary-item">
        <span class="summary-label">Duration:</span>
        <span class="summary-value">${selectedPackage.duration} min</span>
      </div>
    `;
  }

  if (bookingData.groomerName) {
    summaryHTML += `
      <div class="summary-item">
        <span class="summary-label">Groomer:</span>
        <span class="summary-value">${escapeHtml(bookingData.groomerName)}</span>
      </div>
    `;
  }

  if (bookingData.date) {
    summaryHTML += `
      <div class="summary-item">
        <span class="summary-label">Date:</span>
        <span class="summary-value">${formatDate(bookingData.date)}</span>
      </div>
    `;
  }

  if (bookingData.time) {
    summaryHTML += `
      <div class="summary-item">
        <span class="summary-label">Time:</span>
        <span class="summary-value">${formatTime(bookingData.time)}</span>
      </div>
    `;
  }

  if (bookingData.ownerName) {
    summaryHTML += `
      <div class="summary-item">
        <span class="summary-label">Owner:</span>
        <span class="summary-value">${escapeHtml(bookingData.ownerName)}</span>
      </div>
    `;
  }

  if (bookingData.contactNumber) {
    summaryHTML += `
      <div class="summary-item">
        <span class="summary-label">Contact:</span>
        <span class="summary-value">${escapeHtml(bookingData.contactNumber)}</span>
      </div>
    `;
  }

  if (bookingData.petName) {
    summaryHTML += `
      <div class="summary-item">
        <span class="summary-label">Pet:</span>
        <span class="summary-value">${escapeHtml(bookingData.petName)}</span>
      </div>
    `;
  }

  if (bookingData.petWeight) {
    summaryHTML += `
      <div class="summary-item">
        <span class="summary-label">Weight:</span>
        <span class="summary-value">${escapeHtml(bookingData.petWeight)}</span>
      </div>
    `;
  }

  if (bookingData.addOns.length) {
    summaryHTML += `
      <div class="summary-item">
        <span class="summary-label">Add-ons:</span>
        <span class="summary-value">${bookingData.addOns.map(addon => addon === 'toothbrush' ? 'Toothbrush' : 'De-matting').join(', ')}</span>
      </div>
    `;
  }

  summaryHTML += `
    <div class="summary-item">
      <span class="summary-label">Booking Fee:</span>
      <span class="summary-value">₱100 · Deductible upon arrival</span>
    </div>
  `;

  const shouldComputeCost = bookingData.packageId
    ? (bookingData.packageId === SINGLE_SERVICE_PACKAGE_ID
        ? bookingData.singleServices.length > 0 && !!bookingData.petWeight
        : !!bookingData.petWeight)
    : false;

  const costEstimate = shouldComputeCost
    ? computeBookingCost(bookingData.packageId, bookingData.petWeight, bookingData.addOns, bookingData.singleServices)
    : null;

  if (isSingleServicePackage()) {
    summaryHTML += `
      <div class="summary-item">
        <span class="summary-label">Selected Services:</span>
        <span class="summary-value">
          ${bookingData.singleServices.length ? bookingData.singleServices.map(id => escapeHtml(SINGLE_SERVICE_OPTIONS[id]?.label || id)).join(', ') : 'Choose at least one service'}
        </span>
      </div>
    `;
    if (!bookingData.singleServices.length) {
      summaryHTML += `<p style="color: var(--warning-600); font-size: 0.85rem;">Please tick at least one single service option.</p>`;
    }
  }

  if (costEstimate) {
    const addOnSummary = costEstimate.addOns.length
      ? costEstimate.addOns.map(addon => `${escapeHtml(addon.label)} (${formatCurrency(addon.price)})`).join(', ')
      : 'None';
    summaryHTML += `
      <div class="summary-divider" style="margin: 1rem 0; border-top: 1px solid var(--gray-200);"></div>
      ${isSingleServicePackage() && costEstimate.services?.length ? `
        <div class="summary-item">
          <span class="summary-label">Single Services:</span>
          <span class="summary-value">
            ${costEstimate.services.map(service => `${escapeHtml(service.label)} (${service.price ? formatCurrency(service.price) : 'Select weight'})`).join('<br>')}
          </span>
        </div>
      ` : ''}
      <div class="summary-item">
        <span class="summary-label">Package (${escapeHtml(costEstimate.weightLabel)}):</span>
        <span class="summary-value">${formatCurrency(costEstimate.packagePrice)}</span>
      </div>
      <div class="summary-item">
        <span class="summary-label">Add-ons:</span>
        <span class="summary-value">${addOnSummary}</span>
      </div>
      <div class="summary-item">
        <span class="summary-label">Subtotal:</span>
        <span class="summary-value">${formatCurrency(costEstimate.subtotal)}</span>
      </div>
      <div class="summary-item">
        <span class="summary-label">Booking Fee (must pay to approve):</span>
        <span class="summary-value">${formatCurrency(costEstimate.bookingFee)}</span>
      </div>
      <div class="summary-item">
        <span class="summary-label">Balance on Visit:</span>
        <span class="summary-value">${formatCurrency(costEstimate.balanceOnVisit)}</span>
      </div>
      <div class="summary-item" style="margin-top: 0.5rem; padding-top: 0.5rem; border-top: 1px solid var(--gray-200); font-weight: 600;">
        <span class="summary-label">Total Amount:</span>
        <span class="summary-value">${formatCurrency(costEstimate.totalAmount || (costEstimate.subtotal + costEstimate.bookingFee))}</span>
      </div>
    `;
    if (isSingleServicePackage() && (!bookingData.petWeight || costEstimate.services?.some(service => service.requiresWeight))) {
      summaryHTML += `
        <p style="color: var(--warning-600); font-size: 0.85rem; margin-top: 0.5rem;">
          Select the pet's weight to finalize the single-service pricing.
        </p>
      `;
    }
  } else if (bookingData.packageId) {
    summaryHTML += `
      <p style="color: var(--gray-500); font-size: 0.85rem; margin-top: 0.5rem;">
        Select a weight bracket to preview your estimated total.
      </p>
    `;
  }

  summaryHTML += '</div>';
  summaryContainer.innerHTML = summaryHTML;
}

// Enable next button if step is valid
function enableNextButton() {
  const nextBtn = document.getElementById('nextBtn');
  if (!nextBtn) return;

  let isValid = false;
  switch(currentStep) {
    case 1:
      isValid = !!bookingData.petType;
      break;
    case 2:
      isValid = !!bookingData.packageId;
      if (isValid && bookingData.packageId === SINGLE_SERVICE_PACKAGE_ID) {
        isValid = bookingData.singleServices.length > 0;
      }
      break;
    case 3:
      isValid = !!bookingData.groomerId && !!bookingData.date && !!bookingData.time;
      break;
    case 4:
      isValid = !!bookingData.ownerName.trim() && !!bookingData.contactNumber.trim() && !!bookingData.petName.trim();
      break;
  }

  nextBtn.disabled = !isValid;
}

// Submit booking
function submitBooking(event) {
  event.preventDefault();

  if (!validateStep(4)) {
    return;
  }

  if (typeof isCalendarBlackout === 'function' && isCalendarBlackout(bookingData.date)) {
    alert('This date has been closed by the admin. Please choose another slot.');
    return;
  }

  const user = getCurrentUser();
  const packages = getPackages();
  const selectedPackage = packages.find(p => p.id === bookingData.packageId);

  const profile = {
    ownerName: bookingData.ownerName.trim(),
    contactNumber: bookingData.contactNumber.trim(),
    address: bookingData.ownerAddress.trim(),
    petName: bookingData.petName.trim(),
    breed: bookingData.petBreed.trim(),
    age: bookingData.petAge.trim(),
    weight: bookingData.petWeight || '',
    medical: bookingData.medicalNotes.trim(),
    vaccinations: bookingData.vaccinationNotes.trim(),
    vaccinationStatus: bookingData.vaccinationStatus || '',
    addOns: bookingData.addOns.slice()
  };

  if (bookingData.saveProfile) {
    saveCustomerProfile(user.id, profile);
  }

  const groomer = getGroomerById(bookingData.groomerId);
  const costDetails = computeBookingCost(bookingData.packageId, bookingData.petWeight, bookingData.addOns);

  // Create booking object
  const booking = {
    id: generateId(),
    shortId: generateBookingCode ? generateBookingCode() : undefined,
    userId: user.id,
    petName: profile.petName,
    petType: bookingData.petType,
    packageName: selectedPackage.name,
    packageId: bookingData.packageId,
    date: bookingData.date,
    time: bookingData.time,
    phone: profile.contactNumber,
    customerName: profile.ownerName,
    groomerId: bookingData.groomerId,
    groomerName: groomer?.name || '',
    addOns: bookingData.addOns.slice(),
    bookingNotes: bookingData.bookingNotes,
    singleServices: bookingData.singleServices.slice(),
    petWeight: bookingData.petWeight || '',
    profile,
    beforeImage: '',
    afterImage: '',
    cancellationNote: '',
    status: 'pending',
    createdAt: Date.now(),
    cost: costDetails,
    totalPrice: costDetails?.subtotal || 0,
    bookingFeePaid: costDetails?.totalDueToday || 0,
    balanceOnVisit: costDetails?.balanceOnVisit || 0
  };

  // Save booking
  const bookings = getBookings();
  bookings.push(booking);
  saveBookings(bookings);
  logBookingHistory({
    bookingId: booking.id,
    action: 'created',
    message: `${user.name} booked ${selectedPackage ? selectedPackage.name : 'a service'} with ${booking.groomerName || 'a groomer'} on ${formatDate(booking.date)} at ${formatTime(booking.time)}`,
    actor: 'customer'
  });

  // Store booking in session for success page
  sessionStorage.setItem('lastBooking', JSON.stringify(booking));

  // Redirect to success page
  redirect('booking-success.html');
}

// Escape HTML
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// Initialize on page load
document.addEventListener('DOMContentLoaded', function() {
  if (document.getElementById('bookingPage')) {
    initBooking();
  }
});

