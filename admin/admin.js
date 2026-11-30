(function () {
    'use strict';

    const STORAGE_KEY = 'zhoop_admin_state_v1';
    const AUTH_KEY = 'zhoop_admin_auth_v1';
    const SESSION_KEY = 'zhoop_admin_session_active';

    // Default initial credentials hash for "zhoop@2026"
    const DEFAULT_USERNAME = 'tushar';
    const DEFAULT_PASS_PLAIN = 'zhoop@2026';

    // ── UTILITIES ──
    function escapeHtml(str) {
        return String(str || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function formatINR(num) {
        const val = Number(num) || 0;
        return '₹' + val.toLocaleString('en-IN', { maximumFractionDigits: 2 });
    }

    function numberToINRWords(num) {
        const amount = Math.round(Math.max(0, Number(num) || 0));
        if (amount === 0) return 'Zero Rupees Only';
        const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
            'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
        const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
        const twoDigits = (n) => n < 20 ? ones[n] : (tens[Math.floor(n / 10)] + (n % 10 ? ' ' + ones[n % 10] : ''));
        const threeDigits = (n) => {
            const h = Math.floor(n / 100);
            const r = n % 100;
            return (h ? ones[h] + ' Hundred' + (r ? ' ' : '') : '') + (r ? twoDigits(r) : '');
        };

        let n = amount;
        const parts = [];
        const crore = Math.floor(n / 10000000); n %= 10000000;
        const lakh = Math.floor(n / 100000); n %= 100000;
        const thousand = Math.floor(n / 1000); n %= 1000;

        if (crore) parts.push(threeDigits(crore) + ' Crore');
        if (lakh) parts.push(twoDigits(lakh) + ' Lakh');
        if (thousand) parts.push(twoDigits(thousand) + ' Thousand');
        if (n) parts.push(threeDigits(n));
        return parts.join(' ').trim() + ' Rupees Only';
    }

    function todayISO(offsetDays = 0) {
        const d = new Date();
        d.setDate(d.getDate() + offsetDays);
        return d.toISOString().slice(0, 10);
    }

    function daysBetween(startISO, endISO) {
        const a = new Date(startISO + 'T00:00:00');
        const b = new Date(endISO + 'T00:00:00');
        return Math.round((b - a) / 86400000);
    }

    function daysRemaining(deadlineISO) {
        const now = new Date();
        const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const target = new Date(deadlineISO + 'T00:00:00');
        return Math.round((target - today) / 86400000);
    }

    function showToast(msg) {
        const el = document.getElementById('adminToast');
        if (!el) return;
        el.textContent = msg;
        el.classList.add('show');
        clearTimeout(el._t);
        el._t = setTimeout(() => el.classList.remove('show'), 2800);
    }

    async function hashString(text) {
        if (window.crypto && window.crypto.subtle) {
            const data = new TextEncoder().encode(text);
            const buf = await window.crypto.subtle.digest('SHA-256', data);
            return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
        }
        // Deterministic fallback only if WebCrypto unavailable (e.g. non-HTTPS local context)
        let h = 5381;
        for (let i = 0; i < text.length; i++) {
            h = ((h << 5) + h) ^ text.charCodeAt(i);
        }
        return 'fb_' + (h >>> 0).toString(16);
    }

    // ── STATE INITIALIZATION ──
    function defaultState() {
        return {
            settings: {
                companyName: 'Zhoop Technologies',
                companyPhone: '+91 81691 51456',
                companyEmail: 'tushargautam@zhoop.in',
                companyAddress: 'Mumbai, Maharashtra, India',
                upiId: '',
                defaultNotes: '1. Please clear the balance within 7 days of invoice date.\n2. Share payment screenshot on WhatsApp (+91 81691 51456) for instant receipt.'
            },
            projects: [
                {
                    id: 'prj_' + Date.now() + '_1',
                    name: 'PropertyBuyKaro Portal + Lead Flow',
                    client: 'Dani Conglomerate',
                    phone: '+91 98200 11223',
                    service: 'Website Development',
                    stage: 'In Progress',
                    startDate: todayISO(-6),
                    days: 14,
                    deadline: todayISO(8),
                    value: 45000,
                    notes: 'Need responsive property filter + direct WhatsApp enquiry button.',
                    milestones: [
                        { label: 'UI & Architecture', done: true },
                        { label: 'Listings & Filters', done: true },
                        { label: 'Lead Capture & SEO', done: false },
                        { label: 'Live Deployment', done: false }
                    ]
                },
                {
                    id: 'prj_' + Date.now() + '_2',
                    name: 'AI Calling Agent + Custom CRM Setup',
                    client: 'Thane Realty Group',
                    phone: '+91 98199 44556',
                    service: 'Custom CRM + AI Calling',
                    stage: 'In Progress',
                    startDate: todayISO(-10),
                    days: 12,
                    deadline: todayISO(2),
                    value: 65000,
                    notes: 'Outbound Hinglish voice agent connected to site-visit booking CRM.',
                    milestones: [
                        { label: 'Voice Script (Hinglish)', done: true },
                        { label: 'CRM Pipeline Build', done: true },
                        { label: 'Webhook + WhatsApp Sync', done: true },
                        { label: 'QA & Handover', done: false }
                    ]
                }
            ],
            invoices: [
                {
                    id: 'inv_' + Date.now() + '_1',
                    docType: 'INVOICE',
                    number: 'ZH-2026-001',
                    status: 'Partial',
                    date: todayISO(-4),
                    dueDate: todayISO(3),
                    clientName: 'Rohan Sharma',
                    clientCompany: 'Thane Realty Group',
                    clientPhone: '+91 98199 44556',
                    clientEmail: 'rohan@thanerealty.in',
                    clientAddress: 'Thane West, Maharashtra',
                    items: [
                        { desc: 'Customized AI Calling Agent Setup (Hinglish + English)', qty: 1, rate: 30000 },
                        { desc: 'Custom CRM Development with Auto Call Sync', qty: 1, rate: 35000 }
                    ],
                    discount: 0,
                    taxPct: 0,
                    paid: 30000,
                    notes: '1. Please clear the balance within 7 days of invoice date.\n2. Share payment screenshot on WhatsApp (+91 81691 51456) for instant receipt.'
                }
            ],
            clients: [
                {
                    id: 'cl_1',
                    name: 'Rohan Sharma',
                    company: 'Thane Realty Group',
                    phone: '+91 98199 44556',
                    email: 'rohan@thanerealty.in',
                    address: 'Thane West, Maharashtra'
                },
                {
                    id: 'cl_2',
                    name: 'Mimi Cafe & Bistro',
                    company: 'Mimi Hospitality',
                    phone: '+91 98211 77889',
                    email: 'hello@mimicafeandbistro.com',
                    address: 'Kalyan, Maharashtra'
                }
            ],
            retainers: [
                {
                    id: 'ret_1',
                    client: 'Mimi Cafe & Bistro',
                    service: 'Local SEO + Social Reels Monthly',
                    amount: 15000,
                    billingDay: 5,
                    active: true
                }
            ],
            expenses: [
                {
                    id: 'exp_1',
                    title: 'Vapi / ElevenLabs Voice API Credits',
                    category: 'AI & APIs',
                    amount: 4500,
                    date: todayISO(-5)
                },
                {
                    id: 'exp_2',
                    title: 'Cloud VPS & Domain Hosting',
                    category: 'Servers & Domains',
                    amount: 3200,
                    date: todayISO(-9)
                }
            ]
        };
    }

    function loadState() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (!raw) {
                const init = defaultState();
                localStorage.setItem(STORAGE_KEY, JSON.stringify(init));
                return init;
            }
            const parsed = JSON.parse(raw);
            const merged = Object.assign(defaultState(), parsed);
            if (!Array.isArray(merged.expenses)) merged.expenses = [];
            return merged;
        } catch {
            return defaultState();
        }
    }

    function saveState() {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    }

    let state = loadState();
    let currentView = 'dashboard';
    let projectFilter = 'all';
    let projectViewMode = 'cards';
    let editingInvoiceId = null;

    // ── AUTHENTICATION GATE ──
    const loginView = document.getElementById('adminLoginView');
    const appView = document.getElementById('adminAppView');
    const loginForm = document.getElementById('loginForm');
    const loginError = document.getElementById('loginError');

    async function ensureAuthRecord() {
        const raw = localStorage.getItem(AUTH_KEY);
        if (!raw) {
            const passHash = await hashString(DEFAULT_PASS_PLAIN);
            localStorage.setItem(AUTH_KEY, JSON.stringify({ username: DEFAULT_USERNAME, passHash }));
        }
    }

    async function checkSession() {
        await ensureAuthRecord();
        const isLoggedIn = sessionStorage.getItem(SESSION_KEY) === '1';
        loginView.classList.toggle('hidden', isLoggedIn);
        appView.classList.toggle('hidden', !isLoggedIn);
        if (isLoggedIn) {
            renderAll();
        }
    }

    if (loginForm) {
        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            await ensureAuthRecord();
            const user = document.getElementById('loginUsername').value.trim();
            const pass = document.getElementById('loginPasscode').value;
            const auth = JSON.parse(localStorage.getItem(AUTH_KEY));
            const enteredHash = await hashString(pass);

            if (user.toLowerCase() === auth.username.toLowerCase() && enteredHash === auth.passHash) {
                loginError.classList.add('hidden');
                sessionStorage.setItem(SESSION_KEY, '1');
                checkSession();
                showToast('Welcome back to Zhoop Admin!');
            } else {
                loginError.textContent = 'Invalid username or passcode.';
                loginError.classList.remove('hidden');
            }
        });
    }

    const btnLogout = document.getElementById('btnLogout');
    if (btnLogout) {
        btnLogout.addEventListener('click', () => {
            sessionStorage.removeItem(SESSION_KEY);
            document.getElementById('loginPasscode').value = '';
            checkSession();
        });
    }

    // ── NAVIGATION & MOBILE SIDEBAR ──
    const sidebar = document.getElementById('adminSidebar');
    const mobToggle = document.getElementById('mobSidebarToggle');
    if (mobToggle && sidebar) {
        mobToggle.addEventListener('click', () => {
            sidebar.classList.toggle('open');
        });
    }

    function switchView(viewName) {
        currentView = viewName;
        document.querySelectorAll('.admin-view').forEach(v => v.classList.add('hidden'));
        const target = document.getElementById(`view-${viewName}`);
        if (target) target.classList.remove('hidden');

        document.querySelectorAll('.nav-tab-btn').forEach(btn => {
            btn.classList.toggle('active', btn.getAttribute('data-view') === viewName);
        });
        if (sidebar) sidebar.classList.remove('open');
        renderAll();
    }

    document.querySelectorAll('.nav-tab-btn').forEach(btn => {
        btn.addEventListener('click', () => switchView(btn.getAttribute('data-view')));
    });

    document.querySelectorAll('[data-goto-view]').forEach(btn => {
        btn.addEventListener('click', () => switchView(btn.getAttribute('data-goto-view')));
    });

    // ── INVOICE CALCULATION HELPERS ──
    function computeInvoiceTotals(inv) {
        const subtotal = (inv.items || []).reduce((sum, it) => sum + (Number(it.qty) || 0) * (Number(it.rate) || 0), 0);
        const discount = Math.max(0, Number(inv.discount) || 0);
        const taxable = Math.max(0, subtotal - discount);
        const taxPct = Math.max(0, Number(inv.taxPct) || 0);
        const taxAmt = Math.round((taxable * taxPct) / 100);
        const grandTotal = taxable + taxAmt;
        const paid = inv.status === 'Paid' ? grandTotal : Math.max(0, Number(inv.paid) || 0);
        const balance = Math.max(0, grandTotal - paid);
        return { subtotal, discount, taxPct, taxAmt, grandTotal, paid, balance };
    }

    function nextDocNumber(docType) {
        const prefix = docType === 'QUOTATION' ? 'QT-2026-' : 'ZH-2026-';
        const matching = state.invoices.filter(i => (i.number || '').startsWith(prefix));
        const nextNum = matching.length + 1;
        return prefix + String(nextNum).padStart(3, '0');
    }

    // ── DASHBOARD RENDER ──
    function renderDashboard() {
        const activePrjs = state.projects.filter(p => p.stage !== 'Completed');
        const completedPrjs = state.projects.filter(p => p.stage === 'Completed');
        let dueSoon = 0;
        let overdue = 0;
        activePrjs.forEach(p => {
            const left = daysRemaining(p.deadline);
            if (left < 0) overdue++;
            else if (left <= 5) dueSoon++;
        });

        let collected = 0;
        let pending = 0;
        let paidCount = 0;
        let unpaidCount = 0;
        state.invoices.forEach(inv => {
            if (inv.docType === 'QUOTATION') return;
            const t = computeInvoiceTotals(inv);
            collected += t.paid;
            pending += t.balance;
            if (inv.status === 'Paid' || t.balance === 0) paidCount++;
            else unpaidCount++;
        });

        const totalExpenses = (state.expenses || []).reduce((sum, ex) => sum + (Number(ex.amount) || 0), 0);
        const netProfit = collected - totalExpenses;
        const retainerMRR = (state.retainers || []).filter(r => r.active).reduce((sum, r) => sum + (Number(r.amount) || 0), 0);

        document.getElementById('kpiActiveProjects').textContent = activePrjs.length;
        document.getElementById('kpiCompletedSub').textContent = `${completedPrjs.length} completed`;
        document.getElementById('kpiDueSoon').textContent = dueSoon + overdue;
        document.getElementById('kpiOverdueSub').textContent = `${overdue} overdue`;
        document.getElementById('kpiCollected').textContent = formatINR(collected);
        document.getElementById('kpiPaidCountSub').textContent = `${paidCount} paid · Net ${formatINR(netProfit)}`;
        document.getElementById('kpiPending').textContent = formatINR(pending);
        document.getElementById('kpiUnpaidCountSub').textContent = `${unpaidCount} pending invoices`;

        // Analytics: Financial Snapshot & MRR
        const cashEl = document.getElementById('dashCashflowBars');
        if (cashEl) {
            const maxCash = Math.max(collected, pending, totalExpenses, retainerMRR, 1);
            const rows = [
                { label: 'Collected Revenue', val: collected, color: 'linear-gradient(90deg,#16a34a,#22c55e)' },
                { label: 'Pending Receivables', val: pending, color: 'linear-gradient(90deg,#f59e0b,#f97316)' },
                { label: 'Active Monthly Retainer (MRR)', val: retainerMRR, color: 'linear-gradient(90deg,#0284c7,#06b6d4)' },
                { label: 'Tracked Expenses', val: totalExpenses, color: 'linear-gradient(90deg,#ef4444,#f43f5e)' }
            ];
            cashEl.innerHTML = rows.map(r => {
                const pct = r.val > 0 ? Math.max(4, Math.round((r.val / maxCash) * 100)) : 0;
                return `
                    <div class="bar-row">
                        <div class="bar-row-meta">
                            <span>${escapeHtml(r.label)}</span>
                            <strong>${formatINR(r.val)}</strong>
                        </div>
                        <div class="bar-track"><div class="bar-fill" style="width:${pct}%;background:${r.color};"></div></div>
                    </div>
                `;
            }).join('');
        }

        // Analytics: Active Pipeline by Service
        const svcEl = document.getElementById('dashServiceBars');
        const svcBadge = document.getElementById('dashPipelineTotalBadge');
        const pipelineTotal = activePrjs.reduce((s, p) => s + (Number(p.value) || 0), 0);
        if (svcBadge) svcBadge.textContent = formatINR(pipelineTotal);
        if (svcEl) {
            const bySvc = {};
            activePrjs.forEach(p => {
                const key = p.service || 'Other';
                bySvc[key] = (bySvc[key] || 0) + (Number(p.value) || 0);
            });
            const entries = Object.entries(bySvc).sort((a, b) => b[1] - a[1]);
            if (entries.length === 0) {
                svcEl.innerHTML = '<p style="font-size:0.8rem;color:var(--muted);">No active pipeline yet.</p>';
            } else {
                const maxSvc = Math.max(...entries.map(e => e[1]), 1);
                svcEl.innerHTML = entries.map(([svc, val]) => {
                    const pct = val > 0 ? Math.max(6, Math.round((val / maxSvc) * 100)) : 0;
                    return `
                        <div class="bar-row">
                            <div class="bar-row-meta">
                                <span>${escapeHtml(svc)}</span>
                                <strong>${formatINR(val)}</strong>
                            </div>
                            <div class="bar-track"><div class="bar-fill" style="width:${pct}%;"></div></div>
                        </div>
                    `;
                }).join('');
            }
        }

        // Active projects list on dashboard
        const dashPrjEl = document.getElementById('dashProjectsList');
        const sortedPrjs = [...activePrjs].sort((a, b) => daysRemaining(a.deadline) - daysRemaining(b.deadline)).slice(0, 4);
        dashPrjEl.innerHTML = sortedPrjs.length === 0
            ? '<p style="font-size:0.8rem;color:var(--muted);">No running projects. Click "New Project" to add one.</p>'
            : sortedPrjs.map(p => {
                const badge = countdownBadgeHTML(p);
                return `
                    <div class="list-row-item">
                        <div style="min-width:0;">
                            <div style="font-weight:700;font-size:0.84rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(p.name)}</div>
                            <div style="font-size:0.72rem;color:var(--muted);">${escapeHtml(p.client)} · ${escapeHtml(p.service)}</div>
                        </div>
                        <div style="flex-shrink:0;">${badge}</div>
                    </div>
                `;
            }).join('');

        // Recent invoices on dashboard
        const dashInvEl = document.getElementById('dashInvoicesList');
        const recentInvs = [...state.invoices].slice(-4).reverse();
        dashInvEl.innerHTML = recentInvs.length === 0
            ? '<p style="font-size:0.8rem;color:var(--muted);">No invoices created yet.</p>'
            : recentInvs.map(inv => {
                const t = computeInvoiceTotals(inv);
                const statusBadge = inv.status === 'Paid' ? 'badge-green' : inv.status === 'Partial' ? 'badge-amber' : 'badge-red';
                return `
                    <div class="list-row-item">
                        <div style="min-width:0;">
                            <div style="font-weight:700;font-size:0.84rem;">${escapeHtml(inv.number)} · ${escapeHtml(inv.clientName)}</div>
                            <div style="font-size:0.72rem;color:var(--muted);">${escapeHtml(inv.docType)} · ${formatINR(t.grandTotal)}</div>
                        </div>
                        <span class="badge ${statusBadge}">${escapeHtml(inv.status)}</span>
                    </div>
                `;
            }).join('');
    }

    // ── PROJECTS & TIMELINE TRACKER ──
    function countdownBadgeHTML(prj) {
        if (prj.stage === 'Completed') {
            return '<span class="badge badge-green"><i class="fas fa-check"></i> Completed</span>';
        }
        const left = daysRemaining(prj.deadline);
        if (left < 0) {
            return `<span class="badge badge-red"><i class="fas fa-triangle-exclamation"></i> Overdue ${Math.abs(left)}d</span>`;
        }
        if (left === 0) {
            return '<span class="badge badge-amber"><i class="fas fa-clock"></i> Due Today</span>';
        }
        if (left <= 5) {
            return `<span class="badge badge-amber"><i class="fas fa-hourglass-half"></i> ${left} days left</span>`;
        }
        return `<span class="badge badge-cyan"><i class="fas fa-calendar"></i> ${left} days left</span>`;
    }

    function renderProjects() {
        const grid = document.getElementById('projectsGrid');
        const ganttBoard = document.getElementById('projectsTimelineBoard');
        if (!grid) return;
        const q = (document.getElementById('projectSearch')?.value || '').trim().toLowerCase();

        const filtered = state.projects.filter(p => {
            const matchQ = !q || p.name.toLowerCase().includes(q) || p.client.toLowerCase().includes(q) || p.service.toLowerCase().includes(q);
            if (!matchQ) return false;
            if (projectFilter === 'active') return p.stage !== 'Completed';
            if (projectFilter === 'Completed') return p.stage === 'Completed';
            if (projectFilter === 'dueSoon') return p.stage !== 'Completed' && daysRemaining(p.deadline) <= 5;
            return true;
        });

        const showTimeline = projectViewMode === 'timeline' && ganttBoard;
        grid.classList.toggle('hidden', Boolean(showTimeline));
        if (ganttBoard) ganttBoard.classList.toggle('hidden', !showTimeline);

        if (filtered.length === 0) {
            const emptyHtml = '<div class="panel-card" style="grid-column:1/-1;text-align:center;color:var(--muted);">No projects match this filter.</div>';
            grid.innerHTML = emptyHtml;
            if (ganttBoard) ganttBoard.innerHTML = emptyHtml;
            return;
        }

        if (showTimeline) {
            ganttBoard.innerHTML = filtered.map(p => {
                const totalDays = Math.max(1, Number(p.days) || daysBetween(p.startDate, p.deadline) || 1);
                const elapsed = Math.max(0, daysBetween(p.startDate, todayISO(0)));
                const timePct = p.stage === 'Completed' ? 100 : Math.min(100, Math.max(10, Math.round((elapsed / totalDays) * 100)));
                const left = daysRemaining(p.deadline);
                const barCls = p.stage === 'Completed' ? 'done' : left < 0 ? 'overdue' : '';
                return `
                    <div class="gantt-row">
                        <div style="min-width:0;">
                            <div style="font-weight:700;font-size:0.86rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(p.name)}</div>
                            <div style="font-size:0.72rem;color:var(--muted);">${escapeHtml(p.client)} · ${escapeHtml(p.startDate)} → ${escapeHtml(p.deadline)}</div>
                        </div>
                        <div class="gantt-track" title="Time elapsed: ${elapsed}/${totalDays} days">
                            <div class="gantt-bar ${barCls}" style="width:${timePct}%;">${timePct}% (${totalDays}d)</div>
                        </div>
                        <div style="display:flex;justify-content:flex-end;align-items:center;gap:6px;">
                            ${countdownBadgeHTML(p)}
                        </div>
                    </div>
                `;
            }).join('');
            return;
        }

        grid.innerHTML = filtered.map(p => {
            const milestones = p.milestones || [];
            const doneCount = milestones.filter(m => m.done).length;
            const pct = milestones.length > 0 ? Math.round((doneCount / milestones.length) * 100) : (p.stage === 'Completed' ? 100 : 0);
            const stageBadge = p.stage === 'Completed' ? 'badge-green' : p.stage === 'On Hold' ? 'badge-slate' : 'badge-purple';

            return `
                <article class="project-card">
                    <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;">
                        <div>
                            <span class="badge ${stageBadge}" style="margin-bottom:6px;">${escapeHtml(p.stage)}</span>
                            <h3 style="font-family:var(--font-head);font-size:1.02rem;">${escapeHtml(p.name)}</h3>
                            <div style="font-size:0.76rem;color:var(--muted);">${escapeHtml(p.client)} · ${escapeHtml(p.service)}</div>
                        </div>
                        ${countdownBadgeHTML(p)}
                    </div>

                    <div>
                        <div style="display:flex;justify-content:space-between;font-size:0.7rem;color:var(--muted);margin-bottom:4px;">
                            <span>Timeline: ${p.days} days (${escapeHtml(p.startDate)} → ${escapeHtml(p.deadline)})</span>
                            <strong style="color:var(--text);">${pct}%</strong>
                        </div>
                        <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
                    </div>

                    <div class="milestone-list">
                        ${milestones.map((m, idx) => `
                            <span class="milestone-chip ${m.done ? 'done' : ''}" data-toggle-milestone="${escapeHtml(p.id)}:${idx}">
                                <i class="fas ${m.done ? 'fa-check-circle' : 'fa-circle'}"></i>
                                ${escapeHtml(m.label)}
                            </span>
                        `).join('')}
                    </div>

                    <div class="milestone-inline-add">
                        <input type="text" class="field-input" data-ms-input="${escapeHtml(p.id)}" placeholder="+ Add milestone...">
                        <button type="button" class="btn btn-secondary btn-sm" data-ms-add="${escapeHtml(p.id)}" title="Add Milestone"><i class="fas fa-plus"></i></button>
                    </div>

                    ${p.notes ? `<div style="font-size:0.74rem;color:var(--muted);background:#f8fafc;padding:7px 10px;border-radius:8px;border:1px solid var(--border);"><i class="fas fa-note-sticky" style="margin-right:5px;"></i>${escapeHtml(p.notes)}</div>` : ''}

                    <div style="display:flex;justify-content:space-between;align-items:center;padding-top:8px;border-top:1px solid var(--border);gap:6px;flex-wrap:wrap;">
                        <strong style="font-size:0.84rem;color:var(--cyan);">${formatINR(p.value)}</strong>
                        <div style="display:flex;gap:6px;flex-wrap:wrap;">
                            ${p.stage !== 'Completed' ? `<button type="button" class="btn btn-primary btn-sm" data-complete-project="${escapeHtml(p.id)}" title="Mark Completed"><i class="fas fa-check-double"></i></button>` : ''}
                            <button type="button" class="btn btn-success btn-sm" data-bill-project="${escapeHtml(p.id)}" title="Generate Invoice">
                                <i class="fas fa-file-invoice"></i> Invoice
                            </button>
                            <button type="button" class="btn btn-secondary btn-sm" data-edit-project="${escapeHtml(p.id)}">
                                <i class="fas fa-pen"></i>
                            </button>
                            <button type="button" class="btn btn-danger btn-sm" data-delete-project="${escapeHtml(p.id)}">
                                <i class="fas fa-trash"></i>
                            </button>
                        </div>
                    </div>
                </article>
            `;
        }).join('');
    }

    // Project grid event delegation
    document.getElementById('projectsGrid')?.addEventListener('click', (e) => {
        const msAddBtn = e.target.closest('[data-ms-add]');
        if (msAddBtn) {
            const pid = msAddBtn.getAttribute('data-ms-add');
            const input = document.querySelector(`[data-ms-input="${pid}"]`);
            const label = (input?.value || '').trim();
            if (!label) return;
            const prj = state.projects.find(p => p.id === pid);
            if (prj) {
                prj.milestones = prj.milestones || [];
                prj.milestones.push({ label, done: false });
                saveState();
                renderProjects();
                renderDashboard();
                showToast('Milestone added!');
            }
            return;
        }

        const completeBtn = e.target.closest('[data-complete-project]');
        if (completeBtn) {
            const prj = state.projects.find(p => p.id === completeBtn.getAttribute('data-complete-project'));
            if (prj) {
                prj.stage = 'Completed';
                (prj.milestones || []).forEach(m => { m.done = true; });
                saveState();
                renderAll();
                showToast(`"${prj.name}" marked Completed!`);
            }
            return;
        }

        const msBtn = e.target.closest('[data-toggle-milestone]');
        if (msBtn) {
            const [pid, idxStr] = msBtn.getAttribute('data-toggle-milestone').split(':');
            const prj = state.projects.find(p => p.id === pid);
            const idx = parseInt(idxStr, 10);
            if (prj && prj.milestones && prj.milestones[idx]) {
                prj.milestones[idx].done = !prj.milestones[idx].done;
                saveState();
                renderProjects();
                renderDashboard();
            }
            return;
        }

        const billBtn = e.target.closest('[data-bill-project]');
        if (billBtn) {
            const prj = state.projects.find(p => p.id === billBtn.getAttribute('data-bill-project'));
            if (prj) {
                startInvoiceFromData({
                    clientName: prj.client,
                    clientPhone: prj.phone || '',
                    items: [{ desc: `${prj.name} (${prj.service})`, qty: 1, rate: Number(prj.value) || 0 }]
                });
            }
            return;
        }

        const editBtn = e.target.closest('[data-edit-project]');
        if (editBtn) {
            const prj = state.projects.find(p => p.id === editBtn.getAttribute('data-edit-project'));
            if (prj) openProjectModal(prj);
            return;
        }

        const delBtn = e.target.closest('[data-delete-project]');
        if (delBtn) {
            const pid = delBtn.getAttribute('data-delete-project');
            state.projects = state.projects.filter(p => p.id !== pid);
            saveState();
            renderAll();
            showToast('Project removed.');
        }
    });

    document.getElementById('projectsGrid')?.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && e.target.matches('[data-ms-input]')) {
            e.preventDefault();
            const pid = e.target.getAttribute('data-ms-input');
            document.querySelector(`[data-ms-add="${pid}"]`)?.click();
        }
    });

    document.querySelectorAll('[data-prj-mode]').forEach(btn => {
        btn.addEventListener('click', () => {
            projectViewMode = btn.getAttribute('data-prj-mode') || 'cards';
            document.querySelectorAll('[data-prj-mode]').forEach(b => b.classList.toggle('active', b === btn));
            renderProjects();
        });
    });

    document.getElementById('projectStageFilters')?.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-pfilter]');
        if (!btn) return;
        projectFilter = btn.getAttribute('data-pfilter');
        document.querySelectorAll('#projectStageFilters .filter-pill').forEach(b => b.classList.toggle('active', b === btn));
        renderProjects();
    });
    document.getElementById('projectSearch')?.addEventListener('input', renderProjects);

    // ── PROJECT MODAL & BIDIRECTIONAL TIMELINE MATH ──
    const prjStartEl = document.getElementById('prjStartDate');
    const prjDaysEl = document.getElementById('prjDays');
    const prjDeadlineEl = document.getElementById('prjDeadline');

    function syncDeadlineFromDays() {
        if (!prjStartEl.value) return;
        const d = new Date(prjStartEl.value + 'T00:00:00');
        d.setDate(d.getDate() + Math.max(1, parseInt(prjDaysEl.value || '1', 10)));
        prjDeadlineEl.value = d.toISOString().slice(0, 10);
    }

    function syncDaysFromDeadline() {
        if (!prjStartEl.value || !prjDeadlineEl.value) return;
        const diff = Math.max(1, daysBetween(prjStartEl.value, prjDeadlineEl.value));
        prjDaysEl.value = diff;
    }

    prjStartEl?.addEventListener('change', syncDeadlineFromDays);
    prjDaysEl?.addEventListener('input', syncDeadlineFromDays);
    prjDeadlineEl?.addEventListener('change', syncDaysFromDeadline);

    function openProjectModal(prj = null) {
        document.getElementById('projectModalTitle').textContent = prj ? 'Edit Project & Timeline' : 'Add Running Project';
        document.getElementById('prjId').value = prj ? prj.id : '';
        document.getElementById('prjName').value = prj ? prj.name : '';
        document.getElementById('prjClient').value = prj ? prj.client : '';
        document.getElementById('prjService').value = prj ? prj.service : 'Website Development';
        document.getElementById('prjStage').value = prj ? prj.stage : 'In Progress';
        document.getElementById('prjStartDate').value = prj ? prj.startDate : todayISO(0);
        document.getElementById('prjDays').value = prj ? prj.days : 14;
        document.getElementById('prjDeadline').value = prj ? prj.deadline : todayISO(14);
        document.getElementById('prjValue').value = prj ? prj.value : 35000;
        document.getElementById('prjPhone').value = prj ? (prj.phone || '') : '';
        document.getElementById('prjMilestonesInput').value = prj
            ? (prj.milestones || []).map(m => m.label).join(', ')
            : 'UI & Architecture, Core Build, AI / API Testing, Live Deployment';
        const notesEl = document.getElementById('prjNotes');
        if (notesEl) notesEl.value = prj ? (prj.notes || '') : '';
        document.getElementById('projectModal').classList.add('open');
    }

    document.getElementById('btnOpenNewProject')?.addEventListener('click', () => openProjectModal());
    document.getElementById('dashAddProjectBtn')?.addEventListener('click', () => {
        switchView('projects');
        openProjectModal();
    });

    document.getElementById('projectForm')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const id = document.getElementById('prjId').value;
        const existing = id ? state.projects.find(p => p.id === id) : null;

        const rawLabels = document.getElementById('prjMilestonesInput').value
            .split(',').map(s => s.trim()).filter(Boolean);
        const existingMap = new Map((existing?.milestones || []).map(m => [m.label, m.done]));
        const milestones = rawLabels.map(lbl => ({ label: lbl, done: existingMap.get(lbl) || false }));

        const payload = {
            id: id || ('prj_' + Date.now()),
            name: document.getElementById('prjName').value.trim(),
            client: document.getElementById('prjClient').value.trim(),
            phone: document.getElementById('prjPhone').value.trim(),
            service: document.getElementById('prjService').value,
            stage: document.getElementById('prjStage').value,
            startDate: document.getElementById('prjStartDate').value,
            days: parseInt(document.getElementById('prjDays').value, 10) || 1,
            deadline: document.getElementById('prjDeadline').value,
            value: Number(document.getElementById('prjValue').value) || 0,
            notes: document.getElementById('prjNotes')?.value.trim() || '',
            milestones
        };

        if (existing) {
            Object.assign(existing, payload);
        } else {
            state.projects.unshift(payload);
        }
        saveState();
        document.getElementById('projectModal').classList.remove('open');
        renderAll();
        showToast(existing ? 'Project updated!' : 'Running project added!');
    });

    // ── INVOICE & QUOTATION STUDIO ──
    let draftItems = [
        { desc: 'Website Development & Responsive UI', qty: 1, rate: 25000 }
    ];

    function renderLineItemsEditor() {
        const container = document.getElementById('lineItemsEditor');
        if (!container) return;
        container.innerHTML = draftItems.map((it, idx) => `
            <div class="line-item-row" data-row-idx="${idx}">
                <input type="text" class="field-input li-desc" value="${escapeHtml(it.desc)}" placeholder="Service description">
                <input type="number" class="field-input li-qty" min="1" value="${Number(it.qty) || 1}">
                <input type="number" class="field-input li-rate" min="0" value="${Number(it.rate) || 0}">
                <button type="button" class="btn btn-danger btn-sm li-del" title="Remove row"><i class="fas fa-trash"></i></button>
            </div>
        `).join('');

        container.querySelectorAll('.line-item-row').forEach(row => {
            const idx = parseInt(row.getAttribute('data-row-idx'), 10);
            row.querySelector('.li-desc').addEventListener('input', (e) => {
                draftItems[idx].desc = e.target.value;
                updateInvoicePreview();
            });
            row.querySelector('.li-qty').addEventListener('input', (e) => {
                draftItems[idx].qty = Math.max(1, Number(e.target.value) || 1);
                updateInvoicePreview();
            });
            row.querySelector('.li-rate').addEventListener('input', (e) => {
                draftItems[idx].rate = Math.max(0, Number(e.target.value) || 0);
                updateInvoicePreview();
            });
            row.querySelector('.li-del').addEventListener('click', () => {
                if (draftItems.length > 1) {
                    draftItems.splice(idx, 1);
                    renderLineItemsEditor();
                    updateInvoicePreview();
                } else {
                    showToast('At least one line item is required.');
                }
            });
        });
    }

    function readDraftInvoiceFromDOM() {
        return {
            id: editingInvoiceId || ('inv_' + Date.now()),
            docType: document.getElementById('invDocType').value,
            number: document.getElementById('invNumber').value.trim() || nextDocNumber('INVOICE'),
            status: document.getElementById('invStatus').value,
            date: document.getElementById('invDate').value || todayISO(0),
            dueDate: document.getElementById('invDueDate').value || todayISO(7),
            clientName: document.getElementById('invClientName').value.trim(),
            clientCompany: document.getElementById('invClientCompany').value.trim(),
            clientPhone: document.getElementById('invClientPhone').value.trim(),
            clientEmail: document.getElementById('invClientEmail').value.trim(),
            clientAddress: document.getElementById('invClientAddress').value.trim(),
            items: draftItems.map(i => ({ desc: i.desc, qty: Number(i.qty) || 1, rate: Number(i.rate) || 0 })),
            discount: Number(document.getElementById('invDiscount').value) || 0,
            taxPct: Number(document.getElementById('invTaxPct').value) || 0,
            paid: Number(document.getElementById('invPaid').value) || 0,
            accentTheme: document.getElementById('invAccentTheme')?.value || 'navy',
            notes: document.getElementById('invNotes').value
        };
    }

    function updateInvoicePreview() {
        const inv = readDraftInvoiceFromDOM();
        const t = computeInvoiceTotals(inv);
        const s = state.settings;

        const paperEl = document.getElementById('invoicePaper');
        if (paperEl) {
            paperEl.classList.remove('accent-indigo', 'accent-emerald', 'accent-slate');
            if (inv.accentTheme && inv.accentTheme !== 'navy') {
                paperEl.classList.add(`accent-${inv.accentTheme}`);
            }
        }

        document.getElementById('pvCompanyName').textContent = s.companyName;
        document.getElementById('pvCompanyPhone').textContent = s.companyPhone;
        document.getElementById('pvCompanyEmail').textContent = s.companyEmail;
        document.getElementById('pvCompanyAddr').textContent = s.companyAddress;
        document.getElementById('pvPayeeName').textContent = s.companyName;
        document.getElementById('pvPayeePhone').textContent = s.companyPhone;
        document.getElementById('pvPayeeEmail').textContent = s.companyEmail;
        document.getElementById('pvSignatory').textContent = s.companyName;
        document.getElementById('pvUpiId').textContent = s.upiId ? `UPI: ${s.upiId}` : '';

        document.getElementById('pvDocType').textContent = inv.docType;
        document.getElementById('pvDocNumber').textContent = '#' + inv.number;
        document.getElementById('pvDate').textContent = inv.date;
        document.getElementById('pvDueDate').textContent = inv.dueDate;

        const statusPill = document.getElementById('pvStatusPill');
        const isInvOverdue = inv.docType !== 'QUOTATION' && inv.status !== 'Paid' && daysRemaining(inv.dueDate) < 0;
        statusPill.textContent = inv.docType === 'QUOTATION' ? 'Estimate' : isInvOverdue ? `${inv.status} · Overdue` : inv.status;
        if (inv.status === 'Paid') {
            statusPill.style.background = '#dcfce7';
            statusPill.style.color = '#166534';
        } else if (inv.status === 'Partial' && !isInvOverdue) {
            statusPill.style.background = '#fef3c7';
            statusPill.style.color = '#92400e';
        } else {
            statusPill.style.background = '#fee2e2';
            statusPill.style.color = '#991b1b';
        }

        document.getElementById('pvClientName').textContent = inv.clientName || 'Client Name';
        document.getElementById('pvClientCompany').textContent = inv.clientCompany || '';
        const contactParts = [inv.clientPhone, inv.clientEmail].filter(Boolean).join(' · ');
        document.getElementById('pvClientContact').textContent = contactParts;
        document.getElementById('pvClientAddress').textContent = inv.clientAddress || '';

        const tbody = document.getElementById('pvItemsBody');
        tbody.innerHTML = inv.items.map(it => {
            const lineAmt = (Number(it.qty) || 0) * (Number(it.rate) || 0);
            return `
                <tr>
                    <td>${escapeHtml(it.desc || 'Service')}</td>
                    <td>${Number(it.qty) || 1}</td>
                    <td>${formatINR(it.rate)}</td>
                    <td><strong>${formatINR(lineAmt)}</strong></td>
                </tr>
            `;
        }).join('');

        document.getElementById('pvSubtotal').textContent = formatINR(t.subtotal);
        document.getElementById('pvDiscountRow').style.display = t.discount > 0 ? 'flex' : 'none';
        document.getElementById('pvDiscount').textContent = '-' + formatINR(t.discount);
        document.getElementById('pvTaxRow').style.display = t.taxPct > 0 ? 'flex' : 'none';
        document.getElementById('pvTaxRate').textContent = t.taxPct;
        document.getElementById('pvTaxAmount').textContent = formatINR(t.taxAmt);
        document.getElementById('pvGrandTotal').textContent = formatINR(t.grandTotal);
        document.getElementById('pvPaidRow').style.display = t.paid > 0 ? 'flex' : 'none';
        document.getElementById('pvPaidAmount').textContent = '-' + formatINR(t.paid);
        document.getElementById('pvBalanceDue').textContent = formatINR(t.balance);
        const wordsEl = document.getElementById('pvAmountWords');
        if (wordsEl) {
            wordsEl.textContent = numberToINRWords(t.balance > 0 ? t.balance : t.grandTotal);
        }
        document.getElementById('pvNotes').textContent = inv.notes || '';
    }

    function resetInvoiceForm(keepPrefill = null) {
        editingInvoiceId = null;
        const docType = keepPrefill?.docType || 'INVOICE';
        document.getElementById('invDocType').value = docType;
        document.getElementById('invNumber').value = nextDocNumber(docType);
        document.getElementById('invStatus').value = 'Unpaid';
        document.getElementById('invDate').value = todayISO(0);
        document.getElementById('invDueDate').value = todayISO(7);
        document.getElementById('invClientPicker').value = '';
        document.getElementById('invClientName').value = keepPrefill?.clientName || '';
        document.getElementById('invClientCompany').value = keepPrefill?.clientCompany || '';
        document.getElementById('invClientPhone').value = keepPrefill?.clientPhone || '';
        document.getElementById('invClientEmail').value = keepPrefill?.clientEmail || '';
        document.getElementById('invClientAddress').value = keepPrefill?.clientAddress || '';
        document.getElementById('invDiscount').value = 0;
        document.getElementById('invTaxPct').value = 0;
        document.getElementById('invPaid').value = 0;
        const accentEl = document.getElementById('invAccentTheme');
        if (accentEl) accentEl.value = keepPrefill?.accentTheme || 'navy';
        document.getElementById('invNotes').value = state.settings.defaultNotes;
        draftItems = keepPrefill?.items ? keepPrefill.items.map(i => ({ ...i })) : [{ desc: 'Website Development & Responsive UI', qty: 1, rate: 25000 }];
        renderLineItemsEditor();
        updateInvoicePreview();
    }

    function startInvoiceFromData(prefill) {
        switchView('invoices');
        resetInvoiceForm(prefill);
    }

    function loadInvoiceIntoEditor(inv, asDuplicate = false) {
        editingInvoiceId = asDuplicate ? null : inv.id;
        document.getElementById('invDocType').value = inv.docType;
        document.getElementById('invNumber').value = asDuplicate ? nextDocNumber(inv.docType) : inv.number;
        document.getElementById('invStatus').value = asDuplicate ? 'Unpaid' : inv.status;
        document.getElementById('invDate').value = asDuplicate ? todayISO(0) : inv.date;
        document.getElementById('invDueDate').value = asDuplicate ? todayISO(7) : inv.dueDate;
        document.getElementById('invClientName').value = inv.clientName || '';
        document.getElementById('invClientCompany').value = inv.clientCompany || '';
        document.getElementById('invClientPhone').value = inv.clientPhone || '';
        document.getElementById('invClientEmail').value = inv.clientEmail || '';
        document.getElementById('invClientAddress').value = inv.clientAddress || '';
        document.getElementById('invDiscount').value = inv.discount || 0;
        document.getElementById('invTaxPct').value = inv.taxPct || 0;
        document.getElementById('invPaid').value = asDuplicate ? 0 : (inv.paid || 0);
        const accentEl = document.getElementById('invAccentTheme');
        if (accentEl) accentEl.value = inv.accentTheme || 'navy';
        document.getElementById('invNotes').value = inv.notes || state.settings.defaultNotes;
        draftItems = (inv.items || []).map(i => ({ ...i }));
        renderLineItemsEditor();
        updateInvoicePreview();
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    // Bind live input updates for invoice editor
    ['invDocType', 'invNumber', 'invStatus', 'invDate', 'invDueDate',
     'invClientName', 'invClientCompany', 'invClientPhone', 'invClientEmail',
     'invClientAddress', 'invDiscount', 'invTaxPct', 'invPaid', 'invAccentTheme', 'invNotes'].forEach(id => {
        const el = document.getElementById(id);
        if (!el) return;
        el.addEventListener('input', updateInvoicePreview);
        el.addEventListener('change', () => {
            if (id === 'invDocType' && !editingInvoiceId) {
                document.getElementById('invNumber').value = nextDocNumber(el.value);
            }
            updateInvoicePreview();
        });
    });

    document.getElementById('invClientPicker')?.addEventListener('change', (e) => {
        const cl = state.clients.find(c => c.id === e.target.value);
        if (!cl) return;
        document.getElementById('invClientName').value = cl.name || '';
        document.getElementById('invClientCompany').value = cl.company || '';
        document.getElementById('invClientPhone').value = cl.phone || '';
        document.getElementById('invClientEmail').value = cl.email || '';
        document.getElementById('invClientAddress').value = cl.address || '';
        updateInvoicePreview();
    });

    document.querySelectorAll('.preset-chip').forEach(chip => {
        chip.addEventListener('click', () => {
            draftItems.push({
                desc: chip.getAttribute('data-preset'),
                qty: 1,
                rate: Number(chip.getAttribute('data-rate')) || 0
            });
            renderLineItemsEditor();
            updateInvoicePreview();
        });
    });

    document.getElementById('btnAddLineItem')?.addEventListener('click', () => {
        draftItems.push({ desc: '', qty: 1, rate: 0 });
        renderLineItemsEditor();
        updateInvoicePreview();
    });

    document.getElementById('btnResetInvoiceForm')?.addEventListener('click', () => {
        resetInvoiceForm();
        showToast('Started a fresh invoice.');
    });

    document.getElementById('btnSaveInvoice')?.addEventListener('click', () => {
        const inv = readDraftInvoiceFromDOM();
        if (!inv.clientName) {
            document.getElementById('invClientName').focus();
            showToast('Please enter Client Name before saving.');
            return;
        }
        const existingIdx = state.invoices.findIndex(i => i.id === inv.id);
        if (existingIdx >= 0) {
            state.invoices[existingIdx] = inv;
        } else {
            state.invoices.push(inv);
            editingInvoiceId = inv.id;
        }

        // Auto-register new client in Client Directory if not already present
        const hasClient = state.clients.some(c => c.name.toLowerCase() === inv.clientName.toLowerCase());
        if (!hasClient) {
            state.clients.unshift({
                id: 'cl_' + Date.now(),
                name: inv.clientName,
                company: inv.clientCompany,
                phone: inv.clientPhone,
                email: inv.clientEmail,
                address: inv.clientAddress
            });
        }

        saveState();
        renderAll();
        showToast(`${inv.docType} #${inv.number} saved!`);
    });

    function openWhatsAppForInvoice(inv) {
        const t = computeInvoiceTotals(inv);
        const s = state.settings;
        const cleanPhone = (inv.clientPhone || '').replace(/[^\d]/g, '');
        const lines = (inv.items || []).map(i => `• ${i.desc}: ${formatINR((i.qty || 1) * (i.rate || 0))}`).join('\n');
        const msg = `Hi ${inv.clientName || 'there'},\n\nSharing your *${inv.docType} #${inv.number}* from *${s.companyName}*:\n\n${lines}\n\n*Total:* ${formatINR(t.grandTotal)}\n*Balance Due:* ${formatINR(t.balance)}\n*Due Date:* ${inv.dueDate}\n\nContact: ${s.companyPhone} | ${s.companyEmail}`;
        const url = cleanPhone.length >= 10
            ? `https://wa.me/${cleanPhone}?text=${encodeURIComponent(msg)}`
            : `https://wa.me/?text=${encodeURIComponent(msg)}`;
        window.open(url, '_blank', 'noopener,noreferrer');
    }

    document.getElementById('btnPrintInvoice')?.addEventListener('click', () => {
        updateInvoicePreview();
        const inv = readDraftInvoiceFromDOM();
        const prevTitle = document.title;
        const safeClient = (inv.clientName || inv.docType || 'Client').replace(/[\\/:*?"<>|]/g, '').trim();
        document.title = `${inv.number} - ${safeClient}`;
        const restore = () => {
            document.title = prevTitle;
            window.removeEventListener('afterprint', restore);
        };
        window.addEventListener('afterprint', restore);
        setTimeout(restore, 3000);
        window.print();
    });

    document.getElementById('btnWhatsAppInvoice')?.addEventListener('click', () => {
        openWhatsAppForInvoice(readDraftInvoiceFromDOM());
    });

    document.getElementById('btnQuickNewInvoice')?.addEventListener('click', () => startInvoiceFromData());
    document.getElementById('dashNewInvoiceBtn')?.addEventListener('click', () => startInvoiceFromData());

    // Render Saved Invoices Table
    function renderSavedInvoices() {
        const tbody = document.getElementById('savedInvoicesBody');
        if (!tbody) return;
        const statusFilter = document.getElementById('invHistoryFilter')?.value || 'all';
        const q = (document.getElementById('invHistorySearch')?.value || '').trim().toLowerCase();

        const list = [...state.invoices].reverse().filter(inv => {
            if (statusFilter !== 'all' && inv.status !== statusFilter) return false;
            if (q && !inv.number.toLowerCase().includes(q) && !inv.clientName.toLowerCase().includes(q)) return false;
            return true;
        });

        if (list.length === 0) {
            tbody.innerHTML = '<tr><td colspan="8" style="text-align:center;color:var(--muted);">No matching records found.</td></tr>';
            return;
        }

        tbody.innerHTML = list.map(inv => {
            const t = computeInvoiceTotals(inv);
            const isOverdue = inv.docType !== 'QUOTATION' && inv.status !== 'Paid' && daysRemaining(inv.dueDate) < 0;
            const badge = inv.status === 'Paid' ? 'badge-green' : (inv.status === 'Partial' && !isOverdue) ? 'badge-amber' : 'badge-red';
            return `
                <tr>
                    <td><strong>${escapeHtml(inv.number)}</strong></td>
                    <td>${escapeHtml(inv.docType)}</td>
                    <td>${escapeHtml(inv.clientName)}</td>
                    <td>${escapeHtml(inv.date)}</td>
                    <td>${formatINR(t.grandTotal)}</td>
                    <td><strong>${formatINR(t.balance)}</strong></td>
                    <td><span class="badge ${badge}">${escapeHtml(inv.status)}${isOverdue ? ' · Overdue' : ''}</span></td>
                    <td style="white-space:nowrap;">
                        <button type="button" class="btn btn-secondary btn-sm" data-inv-load="${escapeHtml(inv.id)}" title="Load / Print"><i class="fas fa-eye"></i></button>
                        <button type="button" class="btn btn-secondary btn-sm" data-inv-wa="${escapeHtml(inv.id)}" title="Send on WhatsApp"><i class="fab fa-whatsapp"></i></button>
                        ${inv.docType === 'QUOTATION' ? `<button type="button" class="btn btn-primary btn-sm" data-inv-convert="${escapeHtml(inv.id)}" title="Convert Quote to Invoice"><i class="fas fa-arrow-right"></i> Inv</button>` : ''}
                        ${inv.status !== 'Paid' ? `<button type="button" class="btn btn-success btn-sm" data-inv-paid="${escapeHtml(inv.id)}" title="Mark Paid"><i class="fas fa-check"></i></button>` : ''}
                        <button type="button" class="btn btn-secondary btn-sm" data-inv-dup="${escapeHtml(inv.id)}" title="Duplicate"><i class="fas fa-copy"></i></button>
                        <button type="button" class="btn btn-danger btn-sm" data-inv-del="${escapeHtml(inv.id)}" title="Delete"><i class="fas fa-trash"></i></button>
                    </td>
                </tr>
            `;
        }).join('');
    }

    document.getElementById('invHistoryFilter')?.addEventListener('change', renderSavedInvoices);
    document.getElementById('invHistorySearch')?.addEventListener('input', renderSavedInvoices);

    document.getElementById('savedInvoicesBody')?.addEventListener('click', (e) => {
        const loadBtn = e.target.closest('[data-inv-load]');
        if (loadBtn) {
            const inv = state.invoices.find(i => i.id === loadBtn.getAttribute('data-inv-load'));
            if (inv) loadInvoiceIntoEditor(inv, false);
            return;
        }
        const waBtn = e.target.closest('[data-inv-wa]');
        if (waBtn) {
            const inv = state.invoices.find(i => i.id === waBtn.getAttribute('data-inv-wa'));
            if (inv) openWhatsAppForInvoice(inv);
            return;
        }
        const dupBtn = e.target.closest('[data-inv-dup]');
        if (dupBtn) {
            const inv = state.invoices.find(i => i.id === dupBtn.getAttribute('data-inv-dup'));
            if (inv) { loadInvoiceIntoEditor(inv, true); showToast('Duplicated as new draft!'); }
            return;
        }
        const convBtn = e.target.closest('[data-inv-convert]');
        if (convBtn) {
            const inv = state.invoices.find(i => i.id === convBtn.getAttribute('data-inv-convert'));
            if (inv) {
                const clone = { ...inv, docType: 'INVOICE', number: nextDocNumber('INVOICE'), status: 'Unpaid' };
                loadInvoiceIntoEditor(clone, true);
                document.getElementById('invDocType').value = 'INVOICE';
                document.getElementById('invNumber').value = nextDocNumber('INVOICE');
                updateInvoicePreview();
                showToast('Converted Quotation to Invoice draft — click Save Record!');
            }
            return;
        }
        const paidBtn = e.target.closest('[data-inv-paid]');
        if (paidBtn) {
            const inv = state.invoices.find(i => i.id === paidBtn.getAttribute('data-inv-paid'));
            if (inv) {
                inv.status = 'Paid';
                inv.paid = computeInvoiceTotals(inv).grandTotal;
                saveState();
                renderAll();
                showToast(`Marked #${inv.number} as Paid!`);
            }
            return;
        }
        const delBtn = e.target.closest('[data-inv-del]');
        if (delBtn) {
            const id = delBtn.getAttribute('data-inv-del');
            state.invoices = state.invoices.filter(i => i.id !== id);
            saveState();
            renderAll();
            showToast('Invoice deleted.');
        }
    });

    // ── CLIENTS & MONTHLY RETAINERS ──
    function renderClientsAndRetainers() {
        const picker = document.getElementById('invClientPicker');
        if (picker) {
            picker.innerHTML = '<option value="">Pick saved client...</option>' +
                state.clients.map(c => `<option value="${escapeHtml(c.id)}">${escapeHtml(c.name)}${c.company ? ' (' + escapeHtml(c.company) + ')' : ''}</option>`).join('');
        }

        const clList = document.getElementById('clientsList');
        if (clList) {
            clList.innerHTML = state.clients.length === 0
                ? '<p style="font-size:0.8rem;color:var(--muted);">No clients added yet.</p>'
                : state.clients.map(c => {
                    const clientInvs = state.invoices.filter(i => i.clientName.toLowerCase() === c.name.toLowerCase() && i.docType !== 'QUOTATION');
                    const billed = clientInvs.reduce((s, i) => s + computeInvoiceTotals(i).grandTotal, 0);
                    return `
                        <div class="list-row-item">
                            <div style="min-width:0;">
                                <div style="font-weight:700;font-size:0.86rem;">${escapeHtml(c.name)} ${c.company ? `<span style="color:var(--muted);font-weight:500;">· ${escapeHtml(c.company)}</span>` : ''}</div>
                                <div style="font-size:0.72rem;color:var(--muted);">${escapeHtml(c.phone || 'No phone')} · Billed: ${formatINR(billed)}</div>
                            </div>
                            <div style="display:flex;gap:6px;">
                                <button type="button" class="btn btn-primary btn-sm" data-bill-client="${escapeHtml(c.id)}">Invoice</button>
                                <button type="button" class="btn btn-danger btn-sm" data-del-client="${escapeHtml(c.id)}"><i class="fas fa-trash"></i></button>
                            </div>
                        </div>
                    `;
                }).join('');
        }

        const retList = document.getElementById('retainersList');
        if (retList) {
            retList.innerHTML = state.retainers.length === 0
                ? '<p style="font-size:0.8rem;color:var(--muted);">No monthly retainers added yet.</p>'
                : state.retainers.map(r => `
                    <div class="list-row-item">
                        <div style="min-width:0;">
                            <div style="font-weight:700;font-size:0.86rem;">${escapeHtml(r.client)} · <span style="color:var(--cyan);">${formatINR(r.amount)}/mo</span></div>
                            <div style="font-size:0.72rem;color:var(--muted);">${escapeHtml(r.service)} · Bills on day ${r.billingDay}</div>
                        </div>
                        <div style="display:flex;gap:6px;">
                            <button type="button" class="btn btn-success btn-sm" data-bill-retainer="${escapeHtml(r.id)}">Bill Month</button>
                            <button type="button" class="btn btn-danger btn-sm" data-del-retainer="${escapeHtml(r.id)}"><i class="fas fa-trash"></i></button>
                        </div>
                    </div>
                `).join('');
        }
    }

    document.getElementById('clientsList')?.addEventListener('click', (e) => {
        const b = e.target.closest('[data-bill-client]');
        if (b) {
            const cl = state.clients.find(c => c.id === b.getAttribute('data-bill-client'));
            if (cl) startInvoiceFromData({ clientName: cl.name, clientCompany: cl.company, clientPhone: cl.phone, clientEmail: cl.email, clientAddress: cl.address });
            return;
        }
        const d = e.target.closest('[data-del-client]');
        if (d) {
            state.clients = state.clients.filter(c => c.id !== d.getAttribute('data-del-client'));
            saveState();
            renderClientsAndRetainers();
            showToast('Client removed.');
        }
    });

    document.getElementById('retainersList')?.addEventListener('click', (e) => {
        const b = e.target.closest('[data-bill-retainer]');
        if (b) {
            const r = state.retainers.find(x => x.id === b.getAttribute('data-bill-retainer'));
            if (r) {
                const monthName = new Date().toLocaleString('en-IN', { month: 'long', year: 'numeric' });
                startInvoiceFromData({
                    clientName: r.client,
                    items: [{ desc: `${r.service} (${monthName})`, qty: 1, rate: Number(r.amount) || 0 }]
                });
            }
            return;
        }
        const d = e.target.closest('[data-del-retainer]');
        if (d) {
            state.retainers = state.retainers.filter(x => x.id !== d.getAttribute('data-del-retainer'));
            saveState();
            renderClientsAndRetainers();
            showToast('Retainer removed.');
        }
    });

    document.getElementById('btnAddClientModal')?.addEventListener('click', () => document.getElementById('clientModal').classList.add('open'));
    document.getElementById('btnAddRetainerModal')?.addEventListener('click', () => document.getElementById('retainerModal').classList.add('open'));

    document.getElementById('clientForm')?.addEventListener('submit', (e) => {
        e.preventDefault();
        state.clients.unshift({
            id: 'cl_' + Date.now(),
            name: document.getElementById('clName').value.trim(),
            company: document.getElementById('clCompany').value.trim(),
            phone: document.getElementById('clPhone').value.trim(),
            email: document.getElementById('clEmail').value.trim(),
            address: document.getElementById('clAddress').value.trim()
        });
        saveState();
        e.target.reset();
        document.getElementById('clientModal').classList.remove('open');
        renderClientsAndRetainers();
        showToast('Client saved!');
    });

    document.getElementById('retainerForm')?.addEventListener('submit', (e) => {
        e.preventDefault();
        state.retainers.unshift({
            id: 'ret_' + Date.now(),
            client: document.getElementById('retClient').value.trim(),
            service: document.getElementById('retService').value.trim(),
            amount: Number(document.getElementById('retAmount').value) || 0,
            billingDay: Number(document.getElementById('retDay').value) || 1,
            active: true
        });
        saveState();
        e.target.reset();
        document.getElementById('retainerModal').classList.remove('open');
        renderClientsAndRetainers();
        showToast('Monthly retainer added!');
    });

    // ── SETTINGS, CREDENTIALS & JSON BACKUP ──
    function renderSettings() {
        const s = state.settings;
        document.getElementById('setCompanyName').value = s.companyName || '';
        document.getElementById('setCompanyPhone').value = s.companyPhone || '';
        document.getElementById('setCompanyEmail').value = s.companyEmail || '';
        document.getElementById('setUpiId').value = s.upiId || '';
        document.getElementById('setCompanyAddress').value = s.companyAddress || '';
        document.getElementById('setDefaultNotes').value = s.defaultNotes || '';

        const auth = JSON.parse(localStorage.getItem(AUTH_KEY) || '{}');
        document.getElementById('setUsername').value = auth.username || DEFAULT_USERNAME;
    }

    document.getElementById('settingsForm')?.addEventListener('submit', (e) => {
        e.preventDefault();
        state.settings = {
            companyName: document.getElementById('setCompanyName').value.trim() || 'Zhoop Technologies',
            companyPhone: document.getElementById('setCompanyPhone').value.trim(),
            companyEmail: document.getElementById('setCompanyEmail').value.trim(),
            upiId: document.getElementById('setUpiId').value.trim(),
            companyAddress: document.getElementById('setCompanyAddress').value.trim(),
            defaultNotes: document.getElementById('setDefaultNotes').value
        };
        saveState();
        updateInvoicePreview();
        showToast('Company invoice settings saved!');
    });

    document.getElementById('authSettingsForm')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const username = document.getElementById('setUsername').value.trim();
        const passcode = document.getElementById('setPasscode').value;
        if (!username || passcode.length < 4) {
            showToast('Username and min 4-character passcode required.');
            return;
        }
        const passHash = await hashString(passcode);
        localStorage.setItem(AUTH_KEY, JSON.stringify({ username, passHash }));
        document.getElementById('setPasscode').value = '';
        showToast('Admin login credentials updated!');
    });

    document.getElementById('btnExportJson')?.addEventListener('click', () => {
        const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `zhoop-admin-backup-${todayISO(0)}.json`;
        a.click();
        URL.revokeObjectURL(url);
        showToast('Backup JSON downloaded!');
    });

    document.getElementById('importJsonInput')?.addEventListener('change', (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
            try {
                const imported = JSON.parse(reader.result);
                if (!imported || typeof imported !== 'object') throw new Error('Invalid');
                state = Object.assign(defaultState(), imported);
                saveState();
                renderAll();
                showToast('Backup restored successfully!');
            } catch {
                showToast('Invalid JSON backup file.');
            }
        };
        reader.readAsText(file);
        e.target.value = '';
    });

    document.getElementById('btnClearDemo')?.addEventListener('click', () => {
        if (confirm('Clear all saved projects, invoices, clients, retainers, and expenses?')) {
            state = {
                settings: state.settings,
                projects: [],
                invoices: [],
                clients: [],
                retainers: [],
                expenses: []
            };
            saveState();
            resetInvoiceForm();
            renderAll();
            showToast('All workspace data cleared.');
        }
    });

    // ── TOP COMMAND BAR, ALERTS POPOVER & CTRL+K GLOBAL SEARCH ──
    function renderTopbarAndAlerts() {
        const greetEl = document.getElementById('topbarGreeting');
        const dateEl = document.getElementById('topbarDate');
        if (greetEl) {
            const hr = new Date().getHours();
            const part = hr < 12 ? 'Good morning' : hr < 17 ? 'Good afternoon' : 'Good evening';
            const auth = JSON.parse(localStorage.getItem(AUTH_KEY) || '{}');
            const name = (auth.username || DEFAULT_USERNAME).replace(/^\w/, c => c.toUpperCase());
            greetEl.textContent = `${part}, ${name} — Zhoop Workspace`;
        }
        if (dateEl) {
            dateEl.textContent = new Date().toLocaleDateString('en-IN', {
                weekday: 'short', day: 'numeric', month: 'short', year: 'numeric'
            });
        }

        const alerts = [];
        state.projects.forEach(p => {
            if (p.stage === 'Completed') return;
            const left = daysRemaining(p.deadline);
            if (left < 0) {
                alerts.push({ kind: 'project', id: p.id, cls: 'badge-red', title: `${p.name} overdue by ${Math.abs(left)}d`, sub: p.client });
            } else if (left <= 5) {
                alerts.push({ kind: 'project', id: p.id, cls: 'badge-amber', title: `${p.name} due in ${left === 0 ? 'today' : left + 'd'}`, sub: p.client });
            }
        });
        state.invoices.forEach(inv => {
            if (inv.docType === 'QUOTATION' || inv.status === 'Paid') return;
            const left = daysRemaining(inv.dueDate);
            if (left < 0) {
                const t = computeInvoiceTotals(inv);
                alerts.push({ kind: 'invoice', id: inv.id, cls: 'badge-red', title: `Invoice #${inv.number} overdue (${formatINR(t.balance)})`, sub: inv.clientName });
            }
        });

        const bellBtn = document.getElementById('alertBellBtn');
        const bellText = document.getElementById('alertBellText');
        const popover = document.getElementById('alertPopover');
        if (bellBtn && bellText) {
            bellBtn.classList.toggle('all-clear', alerts.length === 0);
            bellText.textContent = alerts.length === 0 ? 'All Clear' : `${alerts.length} Alert${alerts.length > 1 ? 's' : ''}`;
        }
        if (popover) {
            popover.innerHTML = alerts.length === 0
                ? '<div style="font-size:0.78rem;color:var(--green);font-weight:600;padding:4px 2px;"><i class="fas fa-circle-check"></i> No overdue projects or invoices!</div>'
                : `<div style="font-size:0.7rem;font-weight:700;color:var(--muted);text-transform:uppercase;margin-bottom:6px;">Action Needed</div>` +
                  alerts.map(a => `
                    <div class="search-hit-item" data-alert-nav="${a.kind}" data-alert-id="${escapeHtml(a.id)}">
                        <div style="min-width:0;">
                            <div style="font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(a.title)}</div>
                            <div style="font-size:0.68rem;color:var(--muted);">${escapeHtml(a.sub)}</div>
                        </div>
                        <span class="badge ${a.cls}">${a.kind === 'project' ? 'Project' : 'Invoice'}</span>
                    </div>
                  `).join('');
        }
    }

    const alertBellBtnEl = document.getElementById('alertBellBtn');
    const alertPopoverEl = document.getElementById('alertPopover');
    alertBellBtnEl?.addEventListener('click', (e) => {
        e.stopPropagation();
        alertPopoverEl?.classList.toggle('hidden');
    });
    alertPopoverEl?.addEventListener('click', (e) => {
        const row = e.target.closest('[data-alert-nav]');
        if (!row) return;
        const kind = row.getAttribute('data-alert-nav');
        const id = row.getAttribute('data-alert-id');
        alertPopoverEl.classList.add('hidden');
        if (kind === 'project') {
            switchView('projects');
        } else {
            const inv = state.invoices.find(i => i.id === id);
            switchView('invoices');
            if (inv) loadInvoiceIntoEditor(inv, false);
        }
    });

    const globalSearchInput = document.getElementById('globalSearchInput');
    const globalSearchResults = document.getElementById('globalSearchResults');
    globalSearchInput?.addEventListener('input', () => {
        const q = globalSearchInput.value.trim().toLowerCase();
        if (!q) {
            globalSearchResults?.classList.add('hidden');
            return;
        }
        const hits = [];
        state.projects.forEach(p => {
            if (p.name.toLowerCase().includes(q) || p.client.toLowerCase().includes(q) || p.service.toLowerCase().includes(q)) {
                hits.push({ kind: 'project', id: p.id, title: p.name, sub: `Project · ${p.client}`, badge: p.stage });
            }
        });
        state.invoices.forEach(inv => {
            if ((inv.number || '').toLowerCase().includes(q) || (inv.clientName || '').toLowerCase().includes(q)) {
                hits.push({ kind: 'invoice', id: inv.id, title: `${inv.number} — ${inv.clientName}`, sub: `${inv.docType} · ${formatINR(computeInvoiceTotals(inv).grandTotal)}`, badge: inv.status });
            }
        });
        state.clients.forEach(c => {
            if ((c.name || '').toLowerCase().includes(q) || (c.company || '').toLowerCase().includes(q) || (c.phone || '').includes(q)) {
                hits.push({ kind: 'client', id: c.id, title: c.name, sub: `Client · ${c.company || c.phone || ''}`, badge: 'Client' });
            }
        });

        if (globalSearchResults) {
            globalSearchResults.classList.remove('hidden');
            globalSearchResults.innerHTML = hits.length === 0
                ? '<div style="font-size:0.78rem;color:var(--muted);padding:8px;">No matching projects, invoices, or clients.</div>'
                : hits.slice(0, 8).map(h => `
                    <div class="search-hit-item" data-search-kind="${h.kind}" data-search-id="${escapeHtml(h.id)}">
                        <div style="min-width:0;">
                            <div style="font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(h.title)}</div>
                            <div style="font-size:0.68rem;color:var(--muted);">${escapeHtml(h.sub)}</div>
                        </div>
                        <span class="badge badge-slate">${escapeHtml(h.badge)}</span>
                    </div>
                `).join('');
        }
    });

    globalSearchResults?.addEventListener('click', (e) => {
        const hit = e.target.closest('[data-search-kind]');
        if (!hit) return;
        const kind = hit.getAttribute('data-search-kind');
        const id = hit.getAttribute('data-search-id');
        globalSearchResults.classList.add('hidden');
        globalSearchInput.value = '';
        if (kind === 'project') {
            switchView('projects');
        } else if (kind === 'invoice') {
            const inv = state.invoices.find(i => i.id === id);
            switchView('invoices');
            if (inv) loadInvoiceIntoEditor(inv, false);
        } else {
            switchView('clients');
        }
    });

    document.addEventListener('click', (e) => {
        if (alertPopoverEl && !e.target.closest('#alertPopover') && !e.target.closest('#alertBellBtn')) {
            alertPopoverEl.classList.add('hidden');
        }
        if (globalSearchResults && !e.target.closest('.global-search-box')) {
            globalSearchResults.classList.add('hidden');
        }
    });

    // ── EXPENSES & P&L ──
    function renderExpenses() {
        const tbody = document.getElementById('expensesTableBody');
        const filterCat = document.getElementById('expCategoryFilter')?.value || 'all';
        const expenses = state.expenses || [];

        const collected = state.invoices.reduce((sum, inv) => {
            if (inv.docType === 'QUOTATION') return sum;
            return sum + computeInvoiceTotals(inv).paid;
        }, 0);
        const totalExp = expenses.reduce((sum, ex) => sum + (Number(ex.amount) || 0), 0);
        const net = collected - totalExp;
        const margin = collected > 0 ? Math.round((net / collected) * 100) : 0;

        const plCollEl = document.getElementById('plCollected');
        const plExpEl = document.getElementById('plExpenses');
        const plExpSubEl = document.getElementById('plExpenseCountSub');
        const plNetEl = document.getElementById('plNetProfit');
        const plMarginEl = document.getElementById('plMarginSub');

        if (plCollEl) plCollEl.textContent = formatINR(collected);
        if (plExpEl) plExpEl.textContent = formatINR(totalExp);
        if (plExpSubEl) plExpSubEl.textContent = `${expenses.length} logged item${expenses.length === 1 ? '' : 's'}`;
        if (plNetEl) {
            plNetEl.textContent = formatINR(net);
            plNetEl.style.color = net >= 0 ? 'var(--cyan)' : 'var(--red)';
        }
        if (plMarginEl) plMarginEl.textContent = `${margin}% net margin`;

        if (!tbody) return;
        const filtered = [...expenses]
            .sort((a, b) => (b.date || '').localeCompare(a.date || ''))
            .filter(ex => filterCat === 'all' || ex.category === filterCat);

        if (filtered.length === 0) {
            tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;color:var(--muted);">No expenses logged for this category.</td></tr>';
            return;
        }
        tbody.innerHTML = filtered.map(ex => `
            <tr>
                <td>${escapeHtml(ex.date || '')}</td>
                <td><strong>${escapeHtml(ex.title)}</strong></td>
                <td><span class="badge badge-slate">${escapeHtml(ex.category)}</span></td>
                <td><strong style="color:var(--red);">${formatINR(ex.amount)}</strong></td>
                <td>
                    <button type="button" class="btn btn-danger btn-sm" data-exp-del="${escapeHtml(ex.id)}" title="Delete Expense">
                        <i class="fas fa-trash"></i>
                    </button>
                </td>
            </tr>
        `).join('');
    }

    document.getElementById('btnAddExpenseModal')?.addEventListener('click', () => {
        const expDateEl = document.getElementById('expDate');
        if (expDateEl && !expDateEl.value) expDateEl.value = todayISO(0);
        document.getElementById('expenseModal')?.classList.add('open');
    });

    document.getElementById('expenseForm')?.addEventListener('submit', (e) => {
        e.preventDefault();
        state.expenses = state.expenses || [];
        state.expenses.unshift({
            id: 'exp_' + Date.now(),
            title: document.getElementById('expTitle').value.trim(),
            category: document.getElementById('expCategory').value,
            amount: Number(document.getElementById('expAmount').value) || 0,
            date: document.getElementById('expDate').value || todayISO(0)
        });
        saveState();
        e.target.reset();
        document.getElementById('expenseModal')?.classList.remove('open');
        renderAll();
        showToast('Expense logged!');
    });

    document.getElementById('expCategoryFilter')?.addEventListener('change', renderExpenses);
    document.getElementById('expensesTableBody')?.addEventListener('click', (e) => {
        const delBtn = e.target.closest('[data-exp-del]');
        if (!delBtn) return;
        const id = delBtn.getAttribute('data-exp-del');
        state.expenses = (state.expenses || []).filter(ex => ex.id !== id);
        saveState();
        renderAll();
        showToast('Expense deleted.');
    });

    // Modal close & Ctrl+K global search shortcut
    document.querySelectorAll('[data-close-modal]').forEach(btn => {
        btn.addEventListener('click', () => {
            document.getElementById(btn.getAttribute('data-close-modal'))?.classList.remove('open');
        });
    });
    document.querySelectorAll('.modal-backdrop').forEach(modal => {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) modal.classList.remove('open');
        });
    });
    document.addEventListener('keydown', (e) => {
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
            e.preventDefault();
            globalSearchInput?.focus();
            return;
        }
        if (e.key === 'Escape') {
            document.querySelectorAll('.modal-backdrop.open').forEach(m => m.classList.remove('open'));
            alertPopoverEl?.classList.add('hidden');
            globalSearchResults?.classList.add('hidden');
        }
    });

    function renderAll() {
        renderTopbarAndAlerts();
        renderDashboard();
        renderProjects();
        renderSavedInvoices();
        renderClientsAndRetainers();
        renderExpenses();
        renderSettings();
        if (!document.getElementById('invNumber').value) {
            resetInvoiceForm();
        } else {
            updateInvoicePreview();
        }
    }

    checkSession();
})();
