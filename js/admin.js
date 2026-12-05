/**
 * ADMIN.JS
 * Penanganan Menu Admin (Management Users, Indikator, & Audit Logs)
 */

/**
 * Memuat Ringkasan Panel Admin
 */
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

/**
 * Memuat dan Mengelola Daftar Indikator Mutaba'ah
 */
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

/**
 * Memuat Audit Log Keamanan
 */
async function loadAdminAuditLogs() {
    try {
        const logs = await callBackend('getAuditLogs');
        console.log("Audit Logs:", logs);
    } catch (err) {
        console.error("Gagal memuat Audit Log:", err);
    }
}
