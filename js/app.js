/**
 * APP.JS
 * Main Entry Point, Autentikasi (Login/Logout), dan Handler Form Pengisian Santri
 */

document.addEventListener('DOMContentLoaded', () => {
    // Event Handler Form Login
    const formLogin = document.getElementById('form-login');
    if (formLogin) {
        formLogin.addEventListener('submit', async (e) => {
            e.preventDefault();
            const u = document.getElementById('login-username').value.trim();
            const p = document.getElementById('login-password').value.trim();
            const alertEl = document.getElementById('login-alert');

            if (alertEl) alertEl.classList.add('hidden');

            try {
                const sessionData = await callBackend('login', { username: u, password: p });
                CURRENT_SESSION = sessionData;
                initDashboard();
            } catch (err) {
                if (alertEl) {
                    alertEl.innerText = err;
                    alertEl.classList.remove('hidden');
                }
            }
        });
    }
});

/**
 * Fungsi Logout Akun
 */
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

/**
 * Memuat Mutabaah & Catatan Pembina untuk Santri
 */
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

/**
 * Membuka Form Pengisian Checklist Mutaba'ah Harian Santri
 */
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

/**
 * Pilihan Jawaban Checklist Indicator
 */
function setAnswer(indId, val, btn) {
    CURRENT_ANSWERS[indId] = val;
    const parent = btn.parentElement;
    parent.querySelectorAll('.btn-toggle').forEach(b => b.className = 'btn-toggle');
    btn.classList.add(`active-${val}`);
}

/**
 * Mengirim Isian Mutabaah Harian ke Backend
 */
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

/**
 * Memuat Daftar Santri Binaan Musyrif / Musyrifah
 */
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
