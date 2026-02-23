/* ================================================================
   BIGMART SALES PREDICTOR — main.js  (Neo-Dashboard)
   Features: Dark Mode, Single-Select Pills, Animated Counter,
             Range Chart, Prediction History, Batch CSV Upload
   ================================================================ */

"use strict";

// ─── Constants ──────────────────────────────────────────────────
const SALES_MIN = 0;
const SALES_MAX = 13000;
const SALES_LOW = 1500;
const SALES_HIGH = 5000;

const PILL_GROUPS = {
    'item-type-group': 'item_type_',
    'item-id-group': 'item_identifier_',
    'outlet-id-group': 'outlet_identifier_'
};

// ─── DOMContentLoaded ───────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {

    // 1. AOS Animations
    AOS.init({ duration: 750, easing: 'ease-in-out', once: true });

    // 2. Dark Mode
    initDarkMode();

    // 3. Navbar scroll effect
    initNavbar();

    // 4. Smooth scroll
    document.querySelectorAll('a[href^="#"]').forEach(a => {
        a.addEventListener('click', e => {
            e.preventDefault();
            const t = document.querySelector(a.getAttribute('href'));
            if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
    });

    // 5. Counters on home page
    initCounters();

    // 6. Typing effect hero title
    initTypingEffect();

    // 7. Bootstrap Tooltips
    document.querySelectorAll('[data-bs-toggle="tooltip"]').forEach(el => {
        new bootstrap.Tooltip(el);
    });

    // 8. Ripple buttons
    initRipple();

    // 9. Single-select pill groups
    initPillGroups();

    // 10. Prediction form
    initPredictionForm();

    // 11. Batch upload
    initBatchUpload();

    // 12. Real-time field validation
    initFieldValidation();

    // 13. Load prediction history on predict page
    if (document.getElementById('historyPanel')) {
        loadHistory();
    }
});


// ═══════════════════════════════════════════════════════════════
// DARK MODE
// ═══════════════════════════════════════════════════════════════
function initDarkMode() {
    const btn = document.getElementById('darkModeToggle');
    if (!btn) return;

    // Dark is the default. Light mode is the override (data-theme="light").
    const saved = localStorage.getItem('bm_theme');
    if (saved === 'light') {
        document.documentElement.setAttribute('data-theme', 'light');
        btn.innerHTML = '🌙';
        btn.title = 'Switch to Dark Mode';
    } else {
        document.documentElement.removeAttribute('data-theme');
        btn.innerHTML = '☀️';
        btn.title = 'Switch to Light Mode';
    }

    btn.addEventListener('click', () => {
        const isLight = document.documentElement.getAttribute('data-theme') === 'light';
        if (isLight) {
            // Switch to dark
            document.documentElement.removeAttribute('data-theme');
            btn.innerHTML = '☀️';
            btn.title = 'Switch to Light Mode';
            localStorage.setItem('bm_theme', 'dark');
        } else {
            // Switch to light
            document.documentElement.setAttribute('data-theme', 'light');
            btn.innerHTML = '🌙';
            btn.title = 'Switch to Dark Mode';
            localStorage.setItem('bm_theme', 'light');
        }
    });
}


// ═══════════════════════════════════════════════════════════════
// NAVBAR
// ═══════════════════════════════════════════════════════════════
function initNavbar() {
    const navbar = document.querySelector('.navbar');
    if (!navbar) return;
    window.addEventListener('scroll', () => {
        if (window.scrollY > 50) {
            navbar.style.backdropFilter = 'blur(16px)';
            navbar.style.boxShadow = '0 4px 20px rgba(0,0,0,0.25)';
        } else {
            navbar.style.boxShadow = '0 2px 20px rgba(0,0,0,0.15)';
        }
    });
}


// ═══════════════════════════════════════════════════════════════
// HOME PAGE — STAT COUNTERS
// ═══════════════════════════════════════════════════════════════
function initCounters() {
    const counters = document.querySelectorAll('.stat-number');
    if (!counters.length) return;

    const animate = () => {
        counters.forEach(counter => {
            const target = parseInt(counter.getAttribute('data-target'));
            const current = parseInt(counter.innerText);
            const inc = Math.max(1, Math.ceil(target / 120));
            if (current < target) {
                counter.innerText = Math.min(current + inc, target);
                setTimeout(animate, 8);
            } else {
                counter.innerText = target;
            }
        });
    };

    const section = document.querySelector('.stats-bar');
    if (!section) return;
    new IntersectionObserver((entries, obs) => {
        entries.forEach(e => {
            if (e.isIntersecting) { animate(); obs.unobserve(e.target); }
        });
    }, { threshold: 0.2 }).observe(section);
}


// ═══════════════════════════════════════════════════════════════
// HERO TYPING EFFECT
// ═══════════════════════════════════════════════════════════════
function initTypingEffect() {
    const hero = document.querySelector('.hero-title');
    if (!hero) return;
    const text = hero.textContent;
    hero.textContent = '';
    let i = 0;
    const type = () => {
        if (i < text.length) {
            hero.textContent += text[i++];
            setTimeout(type, 55);
        }
    };
    setTimeout(type, 400);
}


// ═══════════════════════════════════════════════════════════════
// RIPPLE EFFECT
// ═══════════════════════════════════════════════════════════════
function initRipple() {
    document.querySelectorAll('.btn').forEach(btn => {
        btn.addEventListener('click', e => {
            const r = document.createElement('span');
            const rect = btn.getBoundingClientRect();
            const size = Math.max(rect.width, rect.height);
            r.style.cssText = `
                position:absolute; border-radius:50%;
                background:rgba(255,255,255,0.5);
                width:${size}px; height:${size}px;
                left:${e.clientX - rect.left - size / 2}px;
                top:${e.clientY - rect.top - size / 2}px;
                transform:scale(0); pointer-events:none;
                animation: ripple-anim 0.6s linear;
            `;
            btn.appendChild(r);
            setTimeout(() => r.remove(), 600);
        });
    });
}


// ═══════════════════════════════════════════════════════════════
// SINGLE-SELECT PILL GROUPS
// ═══════════════════════════════════════════════════════════════
function initPillGroups() {
    const groupIds = Object.keys(PILL_GROUPS);
    groupIds.forEach(groupId => {
        const group = document.getElementById(groupId);
        if (!group) return;

        const checkboxes = group.querySelectorAll('.pill-checkbox');
        checkboxes.forEach(cb => {
            cb.addEventListener('change', () => {
                if (cb.checked) {
                    // Uncheck all others in this group
                    checkboxes.forEach(other => {
                        if (other !== cb) other.checked = false;
                    });
                }
            });
        });
    });
}


// ═══════════════════════════════════════════════════════════════
// REAL-TIME FIELD VALIDATION
// ═══════════════════════════════════════════════════════════════
const FIELD_RULES = {
    item_weight: { min: 0.01, max: 999, msg: 'Weight must be between 0.01 and 999 g' },
    item_visibility: { min: 0, max: 1, msg: 'Visibility must be between 0 and 1' },
    item_mrp: { min: 0.01, max: 50000, msg: 'MRP must be greater than 0' },
    outlet_age: { min: 0, max: 50, msg: 'Age must be between 0 and 50 years' }
};

function initFieldValidation() {
    Object.entries(FIELD_RULES).forEach(([id, rule]) => {
        const el = document.getElementById(id);
        if (!el) return;
        el.addEventListener('input', () => validateField(el, rule));
        el.addEventListener('blur', () => validateField(el, rule));
    });
}

function validateField(el, rule) {
    const val = parseFloat(el.value);
    const feedback = el.nextElementSibling;  // .invalid-feedback or .valid-feedback
    const isValid = !isNaN(val) && val >= rule.min && val <= rule.max;

    el.classList.toggle('is-invalid', el.value !== '' && !isValid);
    el.classList.toggle('is-valid', el.value !== '' && isValid);

    if (feedback && feedback.classList.contains('invalid-feedback')) {
        feedback.textContent = (!isValid && el.value !== '') ? rule.msg : '';
    }
    return isValid || el.value === '';
}

function validateAllFields() {
    let allValid = true;
    Object.entries(FIELD_RULES).forEach(([id, rule]) => {
        const el = document.getElementById(id);
        if (!el) return;
        if (!validateField(el, rule) || el.value === '') allValid = false;
    });
    // Check dropdowns
    ['item_fat_content', 'outlet_size', 'outlet_location_type', 'outlet_type'].forEach(id => {
        const el = document.getElementById(id);
        if (!el) return;
        const valid = el.value !== '';
        el.classList.toggle('is-invalid', !valid);
        if (!valid) allValid = false;
    });
    return allValid;
}


// ═══════════════════════════════════════════════════════════════
// PREDICTION FORM
// ═══════════════════════════════════════════════════════════════
function initPredictionForm() {
    const form = document.getElementById('predictionForm');
    if (!form) return;

    form.addEventListener('submit', async e => {
        e.preventDefault();

        if (!validateAllFields()) {
            showNotification('⚠️ Please fix the highlighted fields before predicting.', 'warning');
            // Scroll to first invalid field
            const firstInvalid = form.querySelector('.is-invalid');
            if (firstInvalid) firstInvalid.scrollIntoView({ behavior: 'smooth', block: 'center' });
            return;
        }

        const loading = document.getElementById('loading');
        const resultDiv = document.getElementById('predictionResult');

        loading.classList.add('show');
        resultDiv.style.display = 'none';
        window.scrollTo({ top: 0, behavior: 'smooth' });

        // Collect data
        const formData = {
            item_weight: document.getElementById('item_weight').value,
            item_fat_content: document.getElementById('item_fat_content').value,
            item_visibility: document.getElementById('item_visibility').value,
            item_mrp: document.getElementById('item_mrp').value,
            outlet_size: document.getElementById('outlet_size').value,
            outlet_location_type: document.getElementById('outlet_location_type').value,
            outlet_type: document.getElementById('outlet_type').value,
            outlet_age: document.getElementById('outlet_age').value
        };

        // Checkboxes (pills)
        document.querySelectorAll('.pill-checkbox').forEach(cb => {
            formData[cb.id] = cb.checked;
        });

        try {
            const resp = await fetch('/predict_sales', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData)
            });
            const data = await resp.json();

            loading.classList.remove('show');

            if (data.success) {
                showPredictionResult(data.prediction_value, data.prediction);
                loadHistory();
            } else {
                // Highlight field errors
                if (data.field_errors) {
                    Object.entries(data.field_errors).forEach(([field, msg]) => {
                        const el = document.getElementById(field);
                        if (el) {
                            el.classList.add('is-invalid');
                            const fb = el.nextElementSibling;
                            if (fb && fb.classList.contains('invalid-feedback')) fb.textContent = msg;
                        }
                    });
                }
                showNotification('❌ ' + data.error, 'danger');
            }
        } catch (err) {
            loading.classList.remove('show');
            showNotification('❌ Network error: ' + err.message, 'danger');
        }
    });
}


// ═══════════════════════════════════════════════════════════════
// SHOW PREDICTION RESULT (Animated Counter + Range Chart)
// ═══════════════════════════════════════════════════════════════
function showPredictionResult(value, formattedStr) {
    const resultDiv = document.getElementById('predictionResult');
    const valueEl = document.getElementById('predictionValue');
    const chartEl = document.getElementById('rangeChart');

    resultDiv.style.display = 'block';
    resultDiv.scrollIntoView({ behavior: 'smooth', block: 'nearest' });

    // Animated counter
    animateCounter(valueEl, value, '₹');

    // Range chart
    if (chartEl) renderRangeChart(chartEl, value);
}

function animateCounter(el, targetValue, prefix = '') {
    const duration = 1200;
    const startTime = performance.now();
    const startVal = 0;

    const step = (now) => {
        const elapsed = now - startTime;
        const progress = Math.min(elapsed / duration, 1);
        // Ease-out cubic
        const eased = 1 - Math.pow(1 - progress, 3);
        const current = startVal + (targetValue - startVal) * eased;
        el.textContent = `${prefix}${current.toFixed(2)}`;
        if (progress < 1) requestAnimationFrame(step);
        else el.textContent = `${prefix}${targetValue.toFixed(2)}`;
    };
    requestAnimationFrame(step);
}

function renderRangeChart(container, value) {
    // Clamp position between 2% and 98% for visual niceness
    const pct = Math.max(2, Math.min(98,
        ((value - SALES_MIN) / (SALES_MAX - SALES_MIN)) * 100
    ));

    let zone, zoneColor;
    if (value < SALES_LOW) { zone = '🔴 Low Sales Range'; zoneColor = '#ff6b6b'; }
    else if (value < SALES_HIGH) { zone = '🟡 Medium Sales Range'; zoneColor = '#ffd93d'; }
    else { zone = '🟢 High Sales Range'; zoneColor = '#6bcb77'; }

    container.innerHTML = `
        <div class="range-chart">
            <div class="range-chart-title">📊 Where does this prediction fall?</div>
            <div class="range-bar-track" id="rangeTrack">
                <div class="range-marker" id="rangeMarker" style="left: 2%"></div>
            </div>
            <div class="range-labels">
                <span>₹0 (Low)</span>
                <span>₹1,500</span>
                <span>₹5,000</span>
                <span>₹13,000+ (High)</span>
            </div>
            <div>
                <span class="range-badge" style="background:${zoneColor}22; color:${zoneColor}; border:1px solid ${zoneColor}55;">
                    ${zone}
                </span>
            </div>
        </div>
    `;

    // Animate marker after a short delay
    setTimeout(() => {
        const marker = document.getElementById('rangeMarker');
        if (marker) marker.style.left = `${pct}%`;
    }, 200);
}


// ═══════════════════════════════════════════════════════════════
// PREDICTION HISTORY PANEL
// ═══════════════════════════════════════════════════════════════
async function loadHistory() {
    const panel = document.getElementById('historyPanel');
    if (!panel) return;

    try {
        const resp = await fetch('/api/history');
        const data = await resp.json();
        renderHistory(data.history || []);
    } catch (e) {
        console.warn('Could not load history:', e);
    }
}

function renderHistory(history) {
    const list = document.getElementById('historyList');
    const badge = document.getElementById('historyBadge');
    if (!list) return;

    if (badge) badge.textContent = history.length;

    if (!history.length) {
        list.innerHTML = `<div class="history-empty">
            <i class="fas fa-clock-rotate-left" style="font-size:2rem; opacity:0.3; margin-bottom:8px;display:block"></i>
            No predictions yet. Make your first prediction above!
        </div>`;
        return;
    }

    const icons = ['🛒', '🏪', '📦', '🍎', '🥤'];
    list.innerHTML = history.map((item, i) => `
        <div class="history-item fade-in">
            <div class="history-item-icon">${icons[i % icons.length]}</div>
            <div class="history-item-body">
                <div class="history-item-title">${item.item_type} — ${item.outlet_type}</div>
                <div class="history-item-sub">
                    MRP ₹${item.mrp} &nbsp;·&nbsp;
                    ${item.fat} &nbsp;·&nbsp;
                    ${item.location} &nbsp;·&nbsp;
                    <span style="opacity:0.7">${item.timestamp}</span>
                </div>
            </div>
            <div class="history-item-value">${item.prediction_str}</div>
        </div>
    `).join('');
}

async function clearHistory() {
    await fetch('/api/clear_history', { method: 'POST' });
    renderHistory([]);
    showNotification('🗑️ Prediction history cleared.', 'info');
}

// Expose to onclick
window.clearHistory = clearHistory;


// ═══════════════════════════════════════════════════════════════
// BATCH CSV UPLOAD
// ═══════════════════════════════════════════════════════════════
function initBatchUpload() {
    const dropZone = document.getElementById('dropZone');
    const fileInput = document.getElementById('batchFileInput');
    const uploadBtn = document.getElementById('uploadBtn');
    if (!dropZone || !fileInput) return;

    // Drag & Drop
    dropZone.addEventListener('dragover', e => {
        e.preventDefault();
        dropZone.classList.add('drag-over');
    });
    dropZone.addEventListener('dragleave', () => dropZone.classList.remove('drag-over'));
    dropZone.addEventListener('drop', e => {
        e.preventDefault();
        dropZone.classList.remove('drag-over');
        const file = e.dataTransfer.files[0];
        if (file) handleFileSelected(file);
    });

    fileInput.addEventListener('change', () => {
        if (fileInput.files[0]) handleFileSelected(fileInput.files[0]);
    });

    if (uploadBtn) {
        uploadBtn.addEventListener('click', () => {
            if (fileInput.files[0]) submitBatchFile(fileInput.files[0]);
        });
    }
}

let selectedBatchFile = null;

function handleFileSelected(file) {
    selectedBatchFile = file;
    const info = document.getElementById('fileSelectedInfo');
    const name = document.getElementById('selectedFileName');
    const size = document.getElementById('selectedFileSize');
    const btn = document.getElementById('uploadBtn');
    if (!file.name.toLowerCase().endsWith('.csv')) {
        showNotification('⚠️ Please upload a CSV file only.', 'warning');
        return;
    }
    if (info) info.classList.add('show');
    if (name) name.textContent = file.name;
    if (size) size.textContent = `${(file.size / 1024).toFixed(1)} KB`;
    if (btn) btn.disabled = false;
}

async function submitBatchFile(file) {
    const progress = document.getElementById('batchProgress');
    const bar = document.getElementById('batchProgressBar');
    const resultWrap = document.getElementById('batchResultWrapper');
    const btn = document.getElementById('uploadBtn');

    if (progress) progress.classList.add('show');
    if (resultWrap) resultWrap.classList.remove('show');
    if (btn) { btn.disabled = true; btn.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Processing…'; }

    // Fake progress animation
    let prog = 0;
    const interval = setInterval(() => {
        prog = Math.min(prog + Math.random() * 15, 88);
        if (bar) bar.style.width = prog + '%';
    }, 200);

    const formData = new FormData();
    formData.append('file', file);

    try {
        const resp = await fetch('/batch_predict', { method: 'POST', body: formData });
        const data = await resp.json();

        clearInterval(interval);
        if (bar) bar.style.width = '100%';
        setTimeout(() => {
            if (progress) progress.classList.remove('show');
            if (bar) bar.style.width = '0%';
        }, 400);

        if (btn) { btn.disabled = false; btn.innerHTML = '<i class="fas fa-rocket me-2"></i>Run Predictions'; }

        if (data.success) {
            renderBatchResults(data);
        } else {
            showNotification('❌ ' + data.error, 'danger');
        }
    } catch (err) {
        clearInterval(interval);
        if (progress) progress.style.display = 'none';
        if (btn) { btn.disabled = false; btn.innerHTML = '<i class="fas fa-rocket me-2"></i>Run Predictions'; }
        showNotification('❌ Network error: ' + err.message, 'danger');
    }
}

function renderBatchResults(data) {
    const wrapper = document.getElementById('batchResultWrapper');
    const countEl = document.getElementById('batchCount');
    const avgEl = document.getElementById('batchAvg');
    const maxEl = document.getElementById('batchMax');
    const tableWrap = document.getElementById('batchTableWrapper');
    const dlBtn = document.getElementById('downloadBtn');

    if (!wrapper) return;
    wrapper.classList.add('show');
    wrapper.scrollIntoView({ behavior: 'smooth', block: 'start' });

    const preds = data.predictions || [];
    const avg = preds.length ? preds.reduce((a, b) => a + b, 0) / preds.length : 0;
    const max = preds.length ? Math.max(...preds) : 0;

    if (countEl) countEl.textContent = data.total_rows;
    if (avgEl) avgEl.textContent = `₹${avg.toFixed(0)}`;
    if (maxEl) maxEl.textContent = `₹${max.toFixed(0)}`;

    // Build preview table
    if (tableWrap && data.preview && data.preview.length) {
        const cols = data.columns || Object.keys(data.preview[0]);
        const orderedCols = cols.filter(c => c !== 'Predicted_Sales (INR)').concat(['Predicted_Sales (INR)']);
        tableWrap.innerHTML = `
            <table class="table table-dark mb-0">
                <thead>
                    <tr>${orderedCols.map(c =>
            `<th>${c === 'Predicted_Sales (INR)' ? '💰 Predicted' : c}</th>`
        ).join('')}</tr>
                </thead>
                <tbody>
                    ${data.preview.map(row => `
                        <tr>${orderedCols.map(c => {
            const val = row[c];
            if (c === 'Predicted_Sales (INR)') {
                return `<td style="color:var(--cyan);font-weight:600;font-family:var(--mono)">₹${Number(val).toFixed(2)}</td>`;
            }
            return `<td>${val ?? ''}</td>`;
        }).join('')}</tr>
                    `).join('')}
                </tbody>
            </table>
            ${data.preview.length < data.total_rows ? `<p style="color:var(--text-muted);font-size:0.78rem;padding:10px 16px;margin:0">Showing first ${data.preview.length} of ${data.total_rows} rows</p>` : ''}
        `;
    }

    // Download button
    if (dlBtn && data.csv_data) {
        dlBtn.onclick = () => {
            const blob = new Blob([data.csv_data], { type: 'text/csv' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = 'bigmart_predictions.csv';
            a.click();
            URL.revokeObjectURL(url);
        };
    }

    if (data.errors && data.errors.length) {
        showNotification(`⚠️ ${data.errors.length} row(s) had errors and were skipped.`, 'warning');
    } else {
        showNotification(`✅ Successfully predicted ${data.total_rows} rows!`, 'success');
    }
}


// ═══════════════════════════════════════════════════════════════
// NOTIFICATION TOAST
// ═══════════════════════════════════════════════════════════════
function showNotification(message, type = 'success') {
    const iconMap = { success: '✅', danger: '❌', warning: '⚠️', info: 'ℹ️' };
    const toast = document.createElement('div');
    toast.className = `alert alert-${type} alert-dismissible bm-toast`;
    toast.innerHTML = `${message}
        <button type="button" class="btn-close" data-bs-dismiss="alert"></button>`;
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 5000);
}

// ─── expose to HTML inline handlers ─────────────────────────────
window.showNotification = showNotification;