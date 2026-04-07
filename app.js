'use strict';

/* ================================================================
   STATE  —  everything persists in localStorage
   ================================================================ */
const state = {
  get savedJobs()    { return new Set(JSON.parse(localStorage.getItem('jl_saved') || '[]')); },
  get applications() { return JSON.parse(localStorage.getItem('jl_apps')    || '[]'); },
  get profile()      { return JSON.parse(localStorage.getItem('jl_profile') || JSON.stringify({
    name: 'John Doe', email: 'john.doe@email.com', role: 'Frontend Developer',
    about: 'Experienced frontend developer with 5+ years in React and modern JavaScript. Looking for remote-first opportunities.',
    skills: ['React', 'JavaScript', 'TypeScript', 'HTML/CSS', 'Node.js']
  })); },

  set savedJobs(v)    { localStorage.setItem('jl_saved',   JSON.stringify([...v])); },
  set applications(v) { localStorage.setItem('jl_apps',    JSON.stringify(v)); },
  set profile(v)      { localStorage.setItem('jl_profile', JSON.stringify(v)); },

  activeSection: 'dashboard',
  pendingJobId:  null
};

/* ================================================================
   JOB DATA
   ================================================================ */
const JOBS = [
  {
    id: 1, title: 'Frontend Developer', company: 'TechCorp Inc.',
    location: 'San Francisco, CA', type: 'Remote', salary: '$90k – $130k',
    tags: ['React', 'TypeScript', 'CSS'], posted: 'March 18, 2026',
    description: "We're looking for a skilled Frontend Developer with React experience. You'll build user-facing features, optimise performance, and collaborate closely with our design team."
  },
  {
    id: 2, title: 'UX Designer', company: 'Design Studio',
    location: 'New York, NY', type: 'Full-time', salary: '$80k – $110k',
    tags: ['Figma', 'UX Research', 'Prototyping'], posted: 'March 17, 2026',
    description: 'Create beautiful and intuitive designs for our clients. Own the end-to-end design process from user research to high-fidelity prototypes. Figma experience required.'
  },
  {
    id: 3, title: 'Backend Engineer', company: 'Cloud Systems',
    location: 'Austin, TX', type: 'Full-time', salary: '$100k – $140k',
    tags: ['Node.js', 'Python', 'AWS'], posted: 'March 15, 2026',
    description: 'Node.js and Python expert needed for scalable backend solutions. Architect APIs, maintain AWS infrastructure, and mentor junior engineers.'
  },
  {
    id: 4, title: 'Product Manager', company: 'StartupHub',
    location: 'Remote', type: 'Remote', salary: '$110k – $150k',
    tags: ['Strategy', 'Agile', 'Roadmapping'], posted: 'March 14, 2026',
    description: 'Drive product strategy and collaborate with engineering, design, and stakeholders to deliver impactful features. 3+ years PM experience required.'
  },
  {
    id: 5, title: 'Data Scientist', company: 'Analytics Co.',
    location: 'Chicago, IL', type: 'Full-time', salary: '$95k – $125k',
    tags: ['Python', 'Machine Learning', 'SQL'], posted: 'March 12, 2026',
    description: 'Build predictive models and derive insights from large datasets. Python, SQL, and ML framework experience required.'
  },
  {
    id: 6, title: 'DevOps Engineer', company: 'InfraScale',
    location: 'Seattle, WA', type: 'Contract', salary: '$120k – $160k',
    tags: ['Kubernetes', 'CI/CD', 'Terraform'], posted: 'March 10, 2026',
    description: 'Own CI/CD pipelines, Kubernetes clusters, and cloud infrastructure. Champion reliability and help engineering teams ship faster and safer.'
  }
];

/* ================================================================
   UTILITIES
   ================================================================ */
function formatDate(iso) {
  return new Date(iso).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
}

function initials(name) {
  return (name || '?').trim().split(/\s+/).map(n => n[0]).join('').slice(0, 2).toUpperCase();
}

/* ================================================================
   TOAST
   ================================================================ */
let _toastTimer;

function showToast(msg, isError = false) {
  const toast = document.getElementById('toast');
  const text  = document.getElementById('toastText');
  const icon  = document.getElementById('toastIcon');
  clearTimeout(_toastTimer);
  text.textContent = msg;
  icon.textContent = isError ? '✕' : '✓';
  toast.classList.toggle('error', isError);
  toast.classList.add('show');
  _toastTimer = setTimeout(() => toast.classList.remove('show'), 3000);
}

/* ================================================================
   NAVIGATION
   ================================================================ */
function navigateTo(section) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(a => a.classList.remove('active'));

  document.getElementById(`section-${section}`)?.classList.add('active');
  document.querySelectorAll(`[data-section="${section}"]`).forEach(el => {
    if (el.classList.contains('nav-item')) el.classList.add('active');
  });

  state.activeSection = section;

  if (section === 'dashboard')    renderDashboard();
  if (section === 'saved')        renderSavedJobs();
  if (section === 'applications') renderApplications();
  if (section === 'profile')      renderProfile();
  if (section === 'settings')     loadSettingsForm();

  document.getElementById('navLinks').classList.remove('open');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

/* ================================================================
   DASHBOARD
   ================================================================ */
function renderDashboard() {
  const apps      = state.applications;
  const saved     = state.savedJobs;
  const interviews = apps.filter(a => a.status === 'Interview').length;

  document.getElementById('statApplications').textContent = apps.length;
  document.getElementById('statSaved').textContent        = saved.size;
  document.getElementById('statInterviews').textContent   = interviews;
  document.getElementById('savedBadge').textContent       = saved.size;

  // Recent 3 applications
  const recentList = document.getElementById('recentList');
  if (apps.length === 0) {
    recentList.innerHTML = `<p class="empty-state">No applications yet. <a href="#" data-section="jobs">Browse jobs →</a></p>`;
    return;
  }
  const recent = apps.slice(0, 3);
  recentList.innerHTML = '';
  const temp = document.createElement('div');
  temp.className = 'applications-list';
  recent.forEach(app => temp.appendChild(buildAppItem(app, apps.indexOf(app))));
  recentList.appendChild(temp);
}

/* ================================================================
   JOB CARDS
   ================================================================ */
function buildJobCard(job) {
  const isSaved   = state.savedJobs.has(job.id);
  const isApplied = state.applications.some(a => a.jobId === job.id);

  const card = document.createElement('div');
  card.className = 'job-card';
  card.innerHTML = `
    <div class="job-header">
      <div>
        <div class="job-title">${job.title}</div>
        <div class="job-company">${job.company}</div>
      </div>
      <button class="btn-save ${isSaved ? 'saved' : ''}" data-save="${job.id}" title="${isSaved ? 'Unsave' : 'Save job'}">❤</button>
    </div>
    <div class="job-location">📍 ${job.location}</div>
    <div class="job-tags">
      ${job.tags.map(t => `<span class="job-tag">${t}</span>`).join('')}
      <span class="job-tag">${job.type}</span>
    </div>
    <p class="job-description">${job.description.slice(0, 115)}…</p>
    <div class="job-actions">
      <button class="btn btn-primary" data-apply="${job.id}" ${isApplied ? 'disabled' : ''}>
        ${isApplied ? '✓ Applied' : 'Apply Now'}
      </button>
      <button class="btn btn-outline" data-detail="${job.id}">Details</button>
    </div>
  `;
  return card;
}

function renderJobsGrid(jobs, containerId) {
  const grid = document.getElementById(containerId);
  if (!grid) return;
  if (jobs.length === 0) {
    grid.innerHTML = `<p class="empty-state" style="grid-column:1/-1">No jobs match your search.</p>`;
    return;
  }
  grid.innerHTML = '';
  jobs.forEach(job => grid.appendChild(buildJobCard(job)));
}

/* ================================================================
   SAVED JOBS
   ================================================================ */
function renderSavedJobs() {
  const saved = JOBS.filter(j => state.savedJobs.has(j.id));
  const empty = document.getElementById('savedEmpty');
  if (saved.length === 0) {
    document.getElementById('savedGrid').innerHTML = '';
    empty.style.display = 'block';
  } else {
    empty.style.display = 'none';
    renderJobsGrid(saved, 'savedGrid');
  }
}

/* ================================================================
   SEARCH + FILTER
   ================================================================ */
let _activeFilter = 'all';

function applySearchAndFilter() {
  const query = document.getElementById('jobSearch').value.toLowerCase().trim();
  let results = JOBS;

  if (_activeFilter !== 'all') {
    results = results.filter(j => j.type === _activeFilter || j.tags.includes(_activeFilter));
  }

  if (query) {
    results = results.filter(j =>
      j.title.toLowerCase().includes(query)   ||
      j.company.toLowerCase().includes(query) ||
      j.location.toLowerCase().includes(query)||
      j.tags.some(t => t.toLowerCase().includes(query))
    );
  }

  renderJobsGrid(results, 'jobsGrid');
}

/* ================================================================
   SAVE / UNSAVE
   ================================================================ */
function toggleSave(jobId) {
  const set = state.savedJobs;
  const wasSaved = set.has(jobId);
  wasSaved ? set.delete(jobId) : set.add(jobId);
  state.savedJobs = set;

  showToast(wasSaved ? 'Removed from saved jobs.' : 'Job saved! ❤️');
  renderDashboard();

  // Update all save buttons for this job across the page
  document.querySelectorAll(`[data-save="${jobId}"]`).forEach(btn => {
    btn.classList.toggle('saved', !wasSaved);
    btn.title = !wasSaved ? 'Unsave' : 'Save job';
  });

  if (state.activeSection === 'saved') renderSavedJobs();
}

/* ================================================================
   APPLY MODAL
   ================================================================ */
function openApplyModal(jobId) {
  const job = JOBS.find(j => j.id === jobId);
  if (!job) return;
  state.pendingJobId = jobId;
  document.getElementById('applyJobTitle').textContent   = job.title;
  document.getElementById('applyJobCompany').textContent = `@ ${job.company}`;
  document.getElementById('coverLetter').value = '';
  document.getElementById('resumeLink').value  = '';
  document.getElementById('applyModal').classList.add('open');
}

function closeApplyModal() {
  document.getElementById('applyModal').classList.remove('open');
  state.pendingJobId = null;
}

function submitApplication() {
  const jobId = state.pendingJobId;
  if (!jobId) return;

  const apps = state.applications;
  if (apps.some(a => a.jobId === jobId)) {
    showToast('You already applied to this job.', true);
    closeApplyModal();
    return;
  }

  const job = JOBS.find(j => j.id === jobId);
  apps.unshift({
    jobId,
    title:   job.title,
    company: job.company,
    date:    new Date().toISOString(),
    status:  'Submitted'
  });
  state.applications = apps;

  closeApplyModal();
  renderDashboard();
  showToast(`Application submitted for ${job.title}! 🎉`);

  // Update apply buttons for this job
  document.querySelectorAll(`[data-apply="${jobId}"]`).forEach(btn => {
    btn.textContent = '✓ Applied';
    btn.disabled    = true;
  });
}

/* ================================================================
   DETAIL MODAL
   ================================================================ */
function openDetailModal(jobId) {
  const job     = JOBS.find(j => j.id === jobId);
  if (!job) return;
  const applied = state.applications.some(a => a.jobId === job.id);
  const saved   = state.savedJobs.has(job.id);

  document.getElementById('detailTitle').textContent   = job.title;
  document.getElementById('detailCompany').textContent = `${job.company} · ${job.location}`;
  document.getElementById('detailMeta').innerHTML =
    `<span class="job-tag">${job.type}</span>
     <span class="job-tag">${job.salary}</span>
     <span class="job-tag">Posted ${job.posted}</span>`;
  document.getElementById('detailDesc').textContent = job.description;
  document.getElementById('detailTags').innerHTML   = job.tags.map(t => `<span class="job-tag">${t}</span>`).join('');

  const applyBtn = document.getElementById('detailApplyBtn');
  const saveBtn  = document.getElementById('detailSaveBtn');

  applyBtn.textContent = applied ? '✓ Applied' : 'Apply Now';
  applyBtn.disabled    = applied;
  saveBtn.textContent  = saved ? '💔 Unsave' : '❤️ Save';

  applyBtn.onclick = () => { closeDetailModal(); if (!applied) openApplyModal(jobId); };
  saveBtn.onclick  = () => {
    toggleSave(jobId);
    saveBtn.textContent = state.savedJobs.has(jobId) ? '💔 Unsave' : '❤️ Save';
  };

  document.getElementById('detailModal').classList.add('open');
}

function closeDetailModal() {
  document.getElementById('detailModal').classList.remove('open');
}

/* ================================================================
   APPLICATION TRACKER
   ================================================================ */
const STATUS_CYCLE = ['Submitted', 'Under Review', 'Interview', 'Offer', 'Rejected'];
const STATUS_CLASS = {
  'Submitted':   'status-submitted',
  'Under Review':'status-reviewing',
  'Interview':   'status-interview',
  'Offer':       'status-offer',
  'Rejected':    'status-rejected'
};

function buildAppItem(app, idx) {
  const item = document.createElement('div');
  item.className = 'application-item';
  item.innerHTML = `
    <div class="app-info">
      <h4>${app.title} at ${app.company}</h4>
      <p>Applied ${formatDate(app.date)}</p>
    </div>
    <span class="status ${STATUS_CLASS[app.status] || 'status-submitted'}" title="Click to advance status">
      ${app.status}
    </span>
  `;
  item.querySelector('.status').addEventListener('click', () => {
    const all = state.applications;
    all[idx].status = STATUS_CYCLE[(STATUS_CYCLE.indexOf(app.status) + 1) % STATUS_CYCLE.length];
    state.applications = all;
    renderApplications();
    if (state.activeSection === 'dashboard') renderDashboard();
  });
  return item;
}

function renderApplications() {
  const list  = document.getElementById('applicationsList');
  const empty = document.getElementById('appsEmpty');
  const apps  = state.applications;
  list.innerHTML = '';

  if (apps.length === 0) { empty.style.display = 'block'; return; }
  empty.style.display = 'none';
  apps.forEach((app, idx) => list.appendChild(buildAppItem(app, idx)));
}

/* ================================================================
   PROFILE
   ================================================================ */
function renderProfile() {
  const p = state.profile;
  document.getElementById('profileAvatarLarge').textContent = initials(p.name);
  document.getElementById('profileName').textContent        = p.name  || '—';
  document.getElementById('profileRole').textContent        = p.role  || '—';
  document.getElementById('profileEmail').textContent       = p.email || '—';
  document.getElementById('profileAbout').textContent       = p.about || 'Update your profile in Settings.';
  document.getElementById('skillsList').innerHTML =
    (p.skills || []).map(s => `<span class="skill-tag">${s}</span>`).join('');
  document.getElementById('userAvatar').textContent = initials(p.name);
}

/* ================================================================
   SETTINGS
   ================================================================ */
function loadSettingsForm() {
  const p = state.profile;
  document.getElementById('settingName').value   = p.name  || '';
  document.getElementById('settingEmail').value  = p.email || '';
  document.getElementById('settingRole').value   = p.role  || '';
  document.getElementById('settingAbout').value  = p.about || '';
  document.getElementById('settingSkills').value = (p.skills || []).join(', ');
}

function saveSettings() {
  const name   = document.getElementById('settingName').value.trim();
  const email  = document.getElementById('settingEmail').value.trim();
  const role   = document.getElementById('settingRole').value.trim();
  const about  = document.getElementById('settingAbout').value.trim();
  const skills = document.getElementById('settingSkills').value
    .split(',').map(s => s.trim()).filter(Boolean);

  if (!name || !email) { showToast('Name and email are required.', true); return; }

  state.profile = { name, email, role, about, skills };
  renderProfile();
  showToast('Settings saved! ✓');
}

/* ================================================================
   EVENT WIRING
   ================================================================ */
document.addEventListener('DOMContentLoaded', () => {

  // Initial render
  renderJobsGrid(JOBS, 'jobsGrid');
  renderDashboard();
  renderProfile();
  loadSettingsForm();

  // Navigation — delegated
  document.addEventListener('click', e => {
    const navItem   = e.target.closest('.nav-item, [data-section]');
    const saveBtn   = e.target.closest('[data-save]');
    const applyBtn  = e.target.closest('[data-apply]');
    const detailBtn = e.target.closest('[data-detail]');

    if (navItem && navItem.dataset.section) {
      e.preventDefault();
      navigateTo(navItem.dataset.section);
      return;
    }
    if (saveBtn)                        { e.preventDefault(); toggleSave(Number(saveBtn.dataset.save)); return; }
    if (applyBtn && !applyBtn.disabled) { e.preventDefault(); openApplyModal(Number(applyBtn.dataset.apply)); return; }
    if (detailBtn)                      { e.preventDefault(); openDetailModal(Number(detailBtn.dataset.detail)); return; }

    // Close modal on backdrop click
    if (e.target.id === 'applyModal')  closeApplyModal();
    if (e.target.id === 'detailModal') closeDetailModal();
  });

  // Logo
  document.getElementById('logoLink')?.addEventListener('click', e => {
    e.preventDefault(); navigateTo('dashboard');
  });

  // Hamburger
  document.getElementById('hamburger')?.addEventListener('click', () => {
    document.getElementById('navLinks').classList.toggle('open');
  });

  // Search
  document.getElementById('jobSearch')?.addEventListener('input', applySearchAndFilter);

  // Filter buttons
  document.getElementById('filterBar')?.addEventListener('click', e => {
    const btn = e.target.closest('.filter-btn');
    if (!btn) return;
    document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    _activeFilter = btn.dataset.filter;
    applySearchAndFilter();
  });

  // Modal buttons
  document.getElementById('applyModalClose')    ?.addEventListener('click', closeApplyModal);
  document.getElementById('detailModalClose')   ?.addEventListener('click', closeDetailModal);
  document.getElementById('submitApplicationBtn')?.addEventListener('click', submitApplication);
  document.getElementById('saveSettingsBtn')    ?.addEventListener('click', saveSettings);
  document.getElementById('editProfileBtn')     ?.addEventListener('click', () => navigateTo('settings'));
});