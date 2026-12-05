/**
 * APP.JS - GABUNGAN LENGKAP UTILS, NAVIGATION, PARENT, ADMIN, & APP
 */

// Global Session State
let CURRENT_SESSION = null;
let CURRENT_ANSWERS = {};

// Konfigurasi Utama Backend
const APP_CONFIG = {
    SCRIPT_URL: "https://script.google.com/macros/s/AKfycbzjw7CZ6t3D7UWy7QjZx1NbroJ1R2fAIeOFD_M0WQBAwwNDOxRlHNWtof9Zxa0ILOskyA/exec",
    FRONTEND_ORIGIN: window.location.origin
};

/* ================= 1. UTILS & BACKEND COMMUNICATION ================= */

function showLoading(show) {
    const loadingEl = document.getElementById('loading');
    if (loadingEl) {
        loadingEl.classList.toggle('hidden', !show);
    }
}

function formatDateID(dateObj = new Date()) {
    return new Date(dateObj).toLocaleDateString('id-ID', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });
}

function callBackend(action, payload = {}) {
    return new Promise((resolve, reject) => {
        showLoading(true);
        const requestId = 'req_' + Math.random().toString(36).substr(2, 9);
        const fullPayload = {
            action: action,
            token: CURRENT_SESSION ? CURRENT_SESSION.token : null,
            ...payload
        };

        const form = document.getElementById('gas_form');
        const payloadInput = document.getElementById('gas_payload');
        
        if (!form || !payloadInput) {
            showLoading(false);
            reject("Form komunikasi backend tidak ditemukan di HTML.");
            return;
        }

        form.action = APP_CONFIG.SCRIPT_URL;
        payloadInput.value = JSON.stringify(fullPayload);

        const handleMessage = (event) => {
            try {
                let response = event.data;
                if (typeof response === 'string') {
                    response = JSON.parse(response);
                }
                if (response && (response.requestId === requestId || response.success !== undefined)) {
                    window.removeEventListener('message', handleMessage);
                    showLoading(false);
                    if (response.success) {
                        resolve(response.data);
                    } else {
                        reject(response.error || 'Terjadi kesalahan dari backend.');
                    }
                }
            } catch (e) {
                // Ignore parse errors from other extensions/messages
            }
        };

        window.addEventListener('message', handleMessage);
        form.submit();

        setTimeout(() => {
            showLoading(false);
            window.removeEventListener('message', handleMessage);
            reject('Koneksi terputus atau waktu permintaan habis. Pastikan Google Apps Script sudah di-Deploy!');
        }, 15000);
    });
}

/* ================= 2. NAVIGATION & DASHBOARD INITIALIZER ================= */

function initDashboard() {
    const loginView = document.getElementById('view-login');
    const dashboardWrapper = document.getElementById('view-dashboard-wrapper');
    
    if (loginView) loginView.classList.add('hidden');
    if (dashboardWrapper) dashboardWrapper.classList.remove('hidden');
    
    const nameEl = document.getElementById('user-display-name');
    const roleEl = document.getElementById('user-display-role');
    if (nameEl) nameEl.innerText = CURRENT_SESSION.name || CURRENT_SESSION.username;
    if (roleEl) roleEl.innerText = CURRENT_SESSION.role;

    document.querySelectorAll('.role-view').forEach(el => el.classList.add('hidden'));
    
    const roleView = document.getElementById(`role-view-${CURRENT_SESSION.role}`);
    if (roleView) roleView.classList.remove('hidden');

    renderNavigationMenu(CURRENT_SESSION.role);

    switch (CURRENT_SESSION.role) {
        case 'SANTRI':
            const profileName = document.querySelector('.profile-name');
            const todayStr = document.getElementById('today-date-str');
            if (profileName) profileName.innerText = CURRENT_SESSION.name;
            if (todayStr) todayStr.innerText = formatDateID();
            loadSantriData();
            break;
        case 'ORANG_TUA':
            loadParentChildren();
            break;
        case 'PEMBINA':
            loadPembinaStudents();
            break;
        case 'ADMIN':
            loadAdminOverview();
            break;
    }
}

function renderNavigationMenu(role) {
    const desktopMenu = document.getElementById('desktop-menu');
    const mobileMenu = document.getElementById('mobile-menu');
    let menuItems = [];

    if (role === 'SANTRI') {
        menuItems = [
            { label: 'Beranda', icon: 'fa-house', action: 'initDashboard()' },
            { label: 'Form Mutabaah', icon: 'fa-pen-to-square', action: 'openFormEntry()' },
            { label: 'Riwayat Saya', icon: 'fa-history', action: 'loadSantriData()' }
        ];
    } else if (role === 'ORANG_TUA') {
        menuItems = [
            { label: 'Perkembangan Anak', icon: 'fa-child', action: 'initDashboard()' },
            { label: 'Laporan Mingguan', icon: 'fa-chart-line', action: 'loadParentChildren()' }
        ];
    } else if (role === 'PEMBINA') {
        menuItems = [
            { label: 'Daftar Binaan', icon: 'fa-users', action: 'loadPembinaStudents()' }
        ];
    } else if (role === 'ADMIN') {
        menuItems = [
            { label: 'Ringkasan', icon: 'fa-chart-pie', action: 'loadAdminOverview()' },
            { label: 'Indikator', icon: 'fa-list-check', action: 'loadAdminIndicators()' }
        ];
    }

    if (desktopMenu) {
        desktopMenu.innerHTML = menuItems.map(m => `
            <li class="nav-item" onclick="${m.action}">
                <i class="fa-solid ${m.icon}"></i>
                <span>${m.label}</span>
            </li>
        `).join('');
    }

    if (mobileMenu) {
        mobileMenu.classList.remove('hidden');
        mobileMenu.innerHTML = menuItems.map(m => `
            <div class="nav-item-mobile" onclick="${m.action}" style="text-align:center; font-size:0.75rem;">
                <i class="fa-solid ${m.icon}" style="font-size:1.2rem; display:block;"></i>
                <span>${m.label}</span>
            </div>
        `).join('');
    }
}

/* ================= 3. SANTRI & AUTHENTICATION HANDLERS ================= */

function bindLoginForm() {
    const formLogin = document.getElementById('form-login');
    if (formLogin && !formLogin.dataset.bound) {
        formLogin.dataset.bound = "true";
        formLogin.addEventListener('submit', async (e) => {
            e.preventDefault();
            e.stopPropagation();

            const uInput = document.getElementById('login-username');
            const pInput = document.getElementById('login-password');
            const u = uInput ? uInput.value.trim() : '';
            const p = pInput ? pInput.value.trim() : '';
            const alertEl = document.getElementById('login-alert');

            if (alertEl) alertEl.classList.add('hidden');

            if (!u || !p) {
                if (alertEl) {
                    alertEl.innerText = "Username dan password tidak boleh kosong.";
                    alertEl.classList.remove('hidden');
                }
                return false;
            }

            try {
                const sessionData = await callBackend('login', { username: u, password: p });
                CURRENT_SESSION = sessionData;
                initDashboard();
            } catch (err) {
                if (alertEl) {
                    alertEl.innerText = typeof err === 'string' ? err : 'Gagal masuk. Periksa username & password.';
                    alertEl.classList.remove('hidden');
                }
            }
            return false;
        });
    }
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bindLoginForm);
} else {
    bindLoginForm();
}

function logout() {
    if (CURRENT_SESSION) {
        callBackend('logout', {}).catch(() => {});
    }
    CURRENT_SESSION = null;
    CURRENT_ANSWERS = {};

    const dashboardWrapper = document.getElementById('view-dashboard-wrapper');
    const mobileMenu = document.getElementById('mobile-menu');
    const loginView = document.getElementById('view-login');

    if (dashboardWrapper) dashboardWrapper.classList.add('hidden');
    if (mobileMenu) mobileMenu.classList.add('hidden');
    if (loginView) loginView.classList.remove('hidden');
}

async function loadSantriData() {
    try {
        const dash = await callBackend('getStudentDashboard');
        const container = document.getElementById('santri-mentor-notes');
        
        if (!container) return;

        if (dash.history && dash.history.length > 0) {
            const notes = dash.history
                .filter(h => h.verifierNote)
                .map(h => `
                    <div style="padding:0.75rem; background:var(--cream); margin-bottom:0.5rem; border-radius:8px; border:1px solid var(--milk-beige);">
                        <b style="color:var(--milk-chocolate);">${h.date}:</b>
                        <p style="margin-top:0.25rem;">"${h.verifierNote}"</p>
                    </div>
                `).join('');
            
            container.innerHTML = notes || '<p>Belum ada catatan pembinaan minggu ini.</p>';
        } else {
            container.innerHTML = '<p>Belum ada data pengisian mutabaah.</p>';
        }
    } catch (e) {
        console.error("Gagal memuat data santri:", e);
    }
}

async function openFormEntry() {
    try {
        const indicators = await callBackend('getMyIndicators');
        const roleView = document.getElementById('role-view-SANTRI');

        if (!roleView) return;

        let html = `
            <h2>Form Mutaba'ah Harian</h2>
            <p style="margin-bottom: 1rem;">Tanggal: ${formatDateID()}</p>
            <div class="checklist-group">
        `;

        indicators.forEach(ind => {
            html += `
                <div class="checklist-item">
                    <span><b>${ind.name}</b> <br><small style="color:var(--soft-brown);">${ind.description || ''}</small></span>
                    <div class="btn-toggle-group">
                        <button type="button" class="btn-toggle" onclick="setAnswer('${ind.indicatorId}', 'YES', this)">Sudah</button>
                        <button type="button" class="btn-toggle" onclick="setAnswer('${ind.indicatorId}', 'NO', this)">Belum</button>
                        <button type="button" class="btn-toggle" onclick="setAnswer('${ind.indicatorId}', 'EXCUSED', this)">Berhalangan</button>
                    </div>
                </div>
            `;
        });

        html += `
            </div>
            <div class="form-group" style="margin-top:1.25rem;">
                <label>Catatan Pribadi (Opsional)</label>
                <textarea id="santri-note" class="form-control" rows="2" placeholder="Tuliskan catatan harianmu jika ada..."></textarea>
            </div>
            <div style="display:flex; gap:1rem; margin-top:1rem;">
                <button onclick="initDashboard()" class="btn btn-secondary" style="flex:1;">Kembali</button>
                <button onclick="submitMutabaah()" class="btn" style="flex:2;">Kirim Mutaba'ah</button>
            </div>
        `;
        
        roleView.innerHTML = html;
    } catch (e) {
        alert("Gagal membuka form: " + e);
    }
}

function setAnswer(indId, val, btn) {
    CURRENT_ANSWERS[indId] = val;
    const parent = btn.parentElement;
    parent.querySelectorAll('.btn-toggle').forEach(b => b.className = 'btn-toggle');
    btn.classList.add(`active-${val}`);
}

async function submitMutabaah() {
    const noteEl = document.getElementById('santri-note');
    const note = noteEl ? noteEl.value : '';
    const today = new Date().toISOString().split('T')[0];

    if (Object.keys(CURRENT_ANSWERS).length === 0) {
        alert("Silakan isi setidaknya satu indikator.");
        return;
    }

    try {
        await callBackend('submitDailyEntry', {
            date: today,
            answers: CURRENT_ANSWERS,
            studentNote: note
        });
        alert('Alhamdulillah, mutabaah harianmu berhasil dikirim!');
        location.reload();
    } catch (e) {
        alert("Gagal mengirim mutabaah: " + e);
    }
}

/* ================= 4. ORANG TUA, PEMBINA, & ADMIN HANDLERS ================= */

async function loadParentChildren() {
    try {
        const children = await callBackend('getLinkedChildren');
        const selector = document.getElementById('parent-child-selector');
        
        if (!selector) return;

        if (!children || children.length === 0) {
            selector.innerHTML = '<option value="">-- Belum Ada Anak Terhubung --</option>';
            document.getElementById('parent-child-details').innerHTML = `
                <div class="card" style="text-align: center;">
                    <p>Akun Anda belum dihubungkan dengan data santri. Silakan hubungi Admin Asrama.</p>
                </div>
            `;
            return;
        }

        selector.innerHTML = '<option value="">-- Pilih Anak --</option>' + 
            children.map(c => `<option value="${c.studentId}">${c.name} (Kelas ${c.grade})</option>`).join('');

        if (children.length === 1) {
            selector.value = children[0].studentId;
            loadParentChildData(children[0].studentId);
        }
    } catch (err) {
        alert("Gagal memuat data santri terhubung: " + err);
    }
}

async function loadParentChildData(studentId) {
    if (!studentId) {
        document.getElementById('parent-child-details').innerHTML = '';
        return;
    }

    try {
        const data = await callBackend('getChildWeeklySummary', { studentId: studentId });
        const container = document.getElementById('parent-child-details');

        let historyHtml = '<p>Belum ada catatan mutabaah harian.</p>';
        if (data.history && data.history.length > 0) {
            historyHtml = data.history.map(h => `
                <div class="checklist-item" style="margin-bottom:0.5rem;">
                    <div>
                        <b>${h.date}</b> - Status: 
                        <span class="badge ${h.verificationStatus === 'REVIEWED' ? 'badge-success' : 'badge-warning'}">
                            ${h.verificationStatus === 'REVIEWED' ? 'Sudah Ditinjau Pembina' : 'Belum Ditinjau'}
                        </span>
                        ${h.verifierNote ? `<p style="margin-top:0.4rem; color:var(--dark-brown);"><b>Catatan Pembina:</b> <i>"${h.verifierNote}"</i></p>` : ''}
                    </div>
                </div>
            `).join('');
        }

        container.innerHTML = `
            <div class="card" style="margin-top: 1rem;">
                <h3>Ringkasan Mutaba'ah Mingguan</h3>
                <p style="margin-bottom: 1rem;">Total Pengisian Dicatat: <b>${data.summary.totalEntries} Hari</b></p>
                <h4>Riwayat & Catatan Pembina:</h4>
                <div style="margin-top: 0.75rem;">
                    ${historyHtml}
                </div>
            </div>
        `;
    } catch (err) {
        alert("Akses Ditolak: " + err);
    }
}

async function loadPembinaStudents() {
    try {
        const students = await callBackend('getAssignedStudents');
        const container = document.getElementById('pembina-student-list');
        
        if (!container) return;

        if (!students || students.length === 0) {
            container.innerHTML = '<p>Belum ada santri yang ditugaskan kepada Anda.</p>';
            return;
        }

        container.innerHTML = students.map(s => `
            <div class="checklist-item" style="margin-bottom:0.5rem;">
                <div>
                    <b>${s.name}</b> (Kelas ${s.grade})
                </div>
                <button class="btn btn-sm btn-secondary" onclick="alert('Membuka rincian santri ${s.name}')">Tinjau</button>
            </div>
        `).join('');
    } catch (e) {
        console.error("Gagal memuat binaan:", e);
    }
}

async function loadAdminOverview() {
    try {
        const data = await callBackend('getAdminDashboard');
        const container = document.getElementById('role-view-ADMIN');
        
        if (!container) return;

        const overviewCard = `
            <div class="card" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 1rem;">
                <div style="background: var(--cream); padding: 1rem; border-radius: 8px; text-align: center;">
                    <h3>${data.totalStudents}</h3>
                    <p>Total Santri Master</p>
                </div>
                <div style="background: var(--blush-pink); padding: 1rem; border-radius: 8px; text-align: center;">
                    <h3>${data.totalSupervisors}</h3>
                    <p>Musyrif & Musyrifah</p>
                </div>
                <div style="background: var(--soft-pink); padding: 1rem; border-radius: 8px; text-align: center;">
                    <h3>${data.totalUsers}</h3>
                    <p>Total Akun Terdaftar</p>
                </div>
            </div>
        `;

        const existingCard = container.querySelector('.admin-overview-card');
        if (existingCard) {
            existingCard.innerHTML = overviewCard;
        } else {
            const div = document.createElement('div');
            div.className = 'admin-overview-card';
            div.innerHTML = overviewCard;
            container.insertBefore(div, container.children[2]);
        }
    } catch (err) {
        console.error("Gagal memuat overview admin:", err);
    }
}

async function loadAdminIndicators() {
    try {
        const list = await callBackend('manageIndicators', { subAction: 'list' });
        const container = document.getElementById('admin-indicator-list');
        
        if (!container) return;

        if (!list || list.length === 0) {
            container.innerHTML = '<p>Belum ada indikator yang dibuat.</p>';
            return;
        }

        container.innerHTML = list.map(i => `
            <div class="checklist-item" style="margin-bottom:0.5rem; justify-content: space-between;">
                <div>
                    <b>${i.name}</b> <span class="badge badge-info">${i.category}</span>
                    <p style="font-size:0.8rem;">Target Kelas: ${i.applicableGrades}</p>
                </div>
                <div>
                    <span class="badge ${i.approvalStatus === 'APPROVED' ? 'badge-success' : 'badge-warning'}">
                        ${i.approvalStatus}
                    </span>
                </div>
            </div>
        `).join('');
    } catch (err) {
        alert("Gagal memuat indikator: " + err);
    }
}
