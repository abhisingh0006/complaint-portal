const form = document.getElementById('complaint-form');
const listEl = document.getElementById('complaints-list');
const filterSelect = document.getElementById('filter-category');
const companyInput = document.getElementById('company');
const segmentInput = document.getElementById('segment');
const userInfo = document.getElementById('user-info');
const messageBox = document.getElementById('message-box');

// Point this at wherever your backend is running.
// Local dev: http://localhost:4000  |  Production: your deployed API URL.
const API_BASE = 'http://localhost:4000/api';

// We still keep a lightweight per-browser user id in localStorage —
// that part is fine to keep client-side, it's just used to tag "my" complaints.
const USER_ID_KEY = 'rspl-user-id';
const uid = (() => {
  let id = localStorage.getItem(USER_ID_KEY);
  if (!id) { id = 'user-' + Math.random().toString(36).slice(2, 10); localStorage.setItem(USER_ID_KEY, id); }
  return id;
})();
userInfo.textContent = `Welcome to my portal`;

const companySegments = {
  'Ghadi': 'Home Care',
  'Xpert': 'Personal Care',
  'Namaste': 'Home Care',
  'Red Chief': 'Personal Care',
  'Furo': 'Personal Care',
  'RSPL Group': 'Other'
};

function showMessage(msg, type = 'success') {
  messageBox.textContent = msg; messageBox.className = `success ${type}`.trim();
  messageBox.style.display = 'block';
  setTimeout(() => { messageBox.style.display = 'none'; }, 2000);
}

function updateSegment() {
  const selectedCompany = companyInput.value;
  segmentInput.value = companySegments[selectedCompany] || '';
}

companyInput.addEventListener('change', updateSegment);

function escapeHtml(str) {
  return String(str)
    .replaceAll('&', '&amp;').replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#039;');
}

function renderComplaints(data) {
  listEl.innerHTML = '';
  if (!data.length) {
    listEl.innerHTML = '<p class="empty-list-message" style="text-align:center; color:#999; padding:2rem">No complaints found. Submit a new one!</p>';
    return;
  }

  data.forEach((c) => {
    const item = document.createElement('div');
    item.className = 'complaint-item';
    item.innerHTML = `
      <div>
        <h3>${escapeHtml(c.title)}</h3>
        <p>${escapeHtml(c.description)}</p>
        <p class="company-info"><strong>Company:</strong> ${escapeHtml(c.company)} | <strong>Segment:</strong> ${escapeHtml(c.segment)}</p>
        <p class="company-info"><strong>Category:</strong> ${escapeHtml(c.category)} | <strong>Status:</strong> ${escapeHtml(c.status || 'Open')}</p>
      </div>
      <button class="delete-btn" title="Delete" data-id="${c.id}" aria-label="Delete complaint ${escapeHtml(c.title)}">
        <i class="fas fa-trash"></i>
      </button>`;
    listEl.appendChild(item);
  });
}

function currentFilter() { return filterSelect.value || 'All'; }

// ---- API calls ----

async function fetchComplaints() {
  const cat = currentFilter();
  const url = new URL(`${API_BASE}/complaints`);
  url.searchParams.set('userId', uid);
  if (cat !== 'All') url.searchParams.set('category', cat);

  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error('Failed to load complaints');
    const data = await res.json();
    renderComplaints(data);
  } catch (err) {
    console.error(err);
    showMessage('Could not load complaints. Is the server running?', 'error');
    renderComplaints([]);
  }
}

async function createComplaint(complaint) {
  const res = await fetch(`${API_BASE}/complaints`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(complaint)
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || 'Failed to submit complaint');
  }
  return res.json();
}

async function deleteComplaint(id) {
  const res = await fetch(`${API_BASE}/complaints/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error('Failed to delete complaint');
  return res.json();
}

// ---- event wiring ----

filterSelect.addEventListener('change', fetchComplaints);

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const formData = new FormData(form);
  const complaint = {
    title: formData.get('title').trim(),
    company: formData.get('company'),
    category: formData.get('category'),
    description: formData.get('description').trim(),
    userId: uid
  };

  if (!complaint.title || !complaint.company || !complaint.category || !complaint.description) {
    showMessage('Please fill all required fields.', 'error');
    return;
  }

  try {
    await createComplaint(complaint);
    form.reset();
    segmentInput.value = '';
    showMessage('Complaint submitted successfully!', 'success');
    fetchComplaints();
  } catch (err) {
    console.error(err);
    showMessage(err.message || 'Something went wrong.', 'error');
  }
});

listEl.addEventListener('click', async (e) => {
  const btn = e.target.closest('.delete-btn');
  if (!btn) return;
  const id = btn.dataset.id;
  try {
    await deleteComplaint(id);
    showMessage('Complaint deleted successfully!', 'success');
    fetchComplaints();
  } catch (err) {
    console.error(err);
    showMessage('Could not delete complaint.', 'error');
  }
});

fetchComplaints();
