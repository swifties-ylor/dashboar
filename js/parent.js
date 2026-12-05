/**
 * PARENT.JS
 * Penanganan Dashboard Orang Tua (Read-Only) & Ringkasan Perkembangan Anak
 */

/**
 * Memuat Daftar Anak yang Terhubung dengan Akun Orang Tua
 */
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

        // Jika hanya 1 anak, otomatis pilih
        if (children.length === 1) {
            selector.value = children[0].studentId;
            loadParentChildData(children[0].studentId);
        }
    } catch (err) {
        alert("Gagal memuat data santri terhubung: " + err);
    }
}

/**
 * Memuat Rincian Laporan Mutabaah Anak (Terverifikasi oleh Isolation Security Backend)
 * @param {string} studentId 
 */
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
