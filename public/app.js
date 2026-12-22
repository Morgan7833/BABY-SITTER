const readToken = () => localStorage.getItem('carenest-token');
const request = (url, options = {}) => fetch(url, {
  ...options,
  headers: { ...(options.body ? { 'Content-Type': 'application/json' } : {}), ...(readToken() ? { Authorization: `Bearer ${readToken()}` } : {}), ...options.headers }
});
const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);

const login = document.querySelector('#login-form');
if (login) login.addEventListener('submit', async event => {
  event.preventDefault(); const message = login.querySelector('.form-message');
  const data = Object.fromEntries(new FormData(login));
  try {
    const response = await request('/auth/login', { method: 'POST', body: JSON.stringify(data) });
    const result = await response.json(); if (!response.ok) throw new Error(result.error || 'Unable to sign in.');
    localStorage.setItem('carenest-token', result.token); localStorage.setItem('carenest-role', result.role); location.href = '/dashboard';
  } catch (error) { message.textContent = error.message; }
});

const register = document.querySelector('#register-form');
if (register) {
  const roleSelect = register.elements.role;
  const updateFields = () => {
    const sitter = roleSelect.value === 'sitter';
    document.querySelector('#sitter-fields').hidden = !sitter; document.querySelector('#parent-fields').hidden = sitter;
    for (const field of document.querySelector('#sitter-fields').querySelectorAll('input')) field.required = sitter;
    for (const field of document.querySelector('#parent-fields').querySelectorAll('input')) field.required = !sitter;
  };
  roleSelect.addEventListener('change', updateFields); updateFields();
  register.addEventListener('submit', async event => {
    event.preventDefault(); const message = register.querySelector('.form-message'); const data = Object.fromEntries(new FormData(register));
    for (const key of ['hourlyRate']) if (data[key]) data[key] = Number(data[key]);
    try {
      const response = await request('/auth/register', { method: 'POST', body: JSON.stringify(data) });
      const result = await response.json(); if (!response.ok) throw new Error(result.error || 'Unable to create your account.');
      message.textContent = 'Your account is ready. Sign in to get started.'; register.reset(); updateFields();
      setTimeout(() => location.href = '/login', 1200);
    } catch (error) { message.textContent = error.message; }
  });
}

const resultContainer = document.querySelector('#sitter-results');
if (resultContainer) {
  const form = document.querySelector('#sitter-search'), status = document.querySelector('#directory-status');
  const search = async event => {
    if (event) event.preventDefault(); status.textContent = 'Finding caring people for your family…'; resultContainer.innerHTML = '';
    const query = new URLSearchParams([...new FormData(form)].filter(([, value]) => value));
    try {
      const response = await request(`/api/sitters?${query}`), sitters = await response.json(); if (!response.ok) throw new Error(sitters.error || 'Search is unavailable right now.');
      status.textContent = sitters.length ? `${sitters.length} sitter${sitters.length === 1 ? '' : 's'} ready to meet your family` : 'No sitters match those filters just yet. Try a nearby area or a wider rate.';
      resultContainer.innerHTML = sitters.map(sitter => `<article class="sitter-card"><div class="sitter-avatar">${esc((sitter.name || 'C').slice(0, 1).toUpperCase())}</div><div class="sitter-card-top"><span class="verified">✓ Verified</span><span class="sitter-rating">★ ${Number(sitter.ratingAverage || 0).toFixed(1)} <small>(${Number(sitter.ratingCount || 0)})</small></span></div><h2>${esc(sitter.name)}</h2><p class="sitter-area">⌖ ${esc(sitter.serviceArea)}</p><p class="sitter-bio">${esc(sitter.bio || 'A caring sitter ready to support your family.')}</p><div class="sitter-card-bottom"><b>KES ${esc(sitter.hourlyRate)} <small>/ hour</small></b><button class="text-link booking-toggle" type="button" data-sitter="${esc(sitter._id)}">Request care →</button></div><form class="booking-form" data-sitter="${esc(sitter._id)}" hidden><label>Date<input name="date" type="date" required min="${new Date().toISOString().slice(0, 10)}"></label><div class="booking-times"><label>From<input name="startTime" type="time" required></label><label>Until<input name="endTime" type="time" required></label></div><label>Children<input name="childrenCount" type="number" value="1" min="1" required></label><button class="button full-button" type="submit">Send request <span>↗</span></button><p class="form-message" role="status"></p></form></article>`).join('');
      resultContainer.querySelectorAll('.booking-toggle').forEach(button => button.addEventListener('click', () => {
        if (!readToken()) { location.href = '/login'; return; }
        if (localStorage.getItem('carenest-role') !== 'parent') { status.textContent = 'Booking requests are available to parent accounts.'; return; }
        const form = resultContainer.querySelector(`.booking-form[data-sitter="${button.dataset.sitter}"]`);
        form.hidden = !form.hidden;
      }));
      resultContainer.querySelectorAll('.booking-form').forEach(form => form.addEventListener('submit', async event => {
        event.preventDefault(); const message = form.querySelector('.form-message');
        const booking = Object.fromEntries(new FormData(form)); booking.sitterId = form.dataset.sitter; booking.childrenCount = Number(booking.childrenCount);
        try {
          const response = await request('/bookings', { method: 'POST', body: JSON.stringify(booking) }), result = await response.json();
          if (!response.ok) throw new Error(result.error || 'Unable to send the booking request.');
          message.textContent = 'Request sent! You can follow its status on your dashboard.'; form.reset();
        } catch (error) { message.textContent = error.message; }
      }));
    } catch (error) { status.textContent = error.message; }
  };
  form.addEventListener('submit', search); search();
}

const dashboard = document.querySelector('#dashboard-content');
if (dashboard) {
  if (!readToken()) { dashboard.innerHTML = '<p>Please <a href="/login">sign in</a> to see your bookings.</p>'; }
  else {
    Promise.all([request('/users/me'), request('/bookings')]).then(async ([userResponse, bookingResponse]) => {
      if (!userResponse.ok || !bookingResponse.ok) throw new Error('Your session may have expired. Please sign in again.');
      const user = await userResponse.json(), bookings = await bookingResponse.json();
      dashboard.innerHTML = `<div class="dashboard-welcome"><span class="eyebrow">${esc(user.role)} account</span><h2>Welcome, ${esc(user.name)}.</h2><p>${user.role === 'sitter' ? 'Your family connections and upcoming care.' : 'Your family’s bookings and care plans.'}</p><button class="button button-small" id="logout-button">Log out</button></div><h3>Your bookings</h3>${bookings.length ? `<div class="booking-list">${bookings.map(item => `<article class="booking-row"><span class="booking-date">${new Date(item.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</span><span><b>${esc(item.startTime)} – ${esc(item.endTime)}</b><small>${esc(item.childrenCount)} child${item.childrenCount === 1 ? '' : 'ren'}</small></span><span class="status-pill status-${esc(item.status)}">${esc(item.status)}</span><strong>KES ${esc(item.totalCost)}</strong></article>`).join('')}</div>` : '<p class="empty-state">No bookings yet. <a href="/sitters">Meet a sitter</a> to get started.</p>'}`;
      document.querySelector('#logout-button').addEventListener('click', () => { localStorage.removeItem('carenest-token'); localStorage.removeItem('carenest-role'); location.href = '/'; });
    }).catch(error => { dashboard.innerHTML = `<p>${esc(error.message)} <a href="/login">Sign in again</a></p>`; });
  }
}
