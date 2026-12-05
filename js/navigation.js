/**
 * NAVIGATION.JS
 * Pengaturan Navigasi Menu, Role-based UI View, dan Layout Mobile/Desktop
 */

/**
 * Inisialisasi Tampilan Dashboard Berdasarkan Role yang Login
 */
function initDashboard() {
    // Sembunyikan Form Login & Tampilkan Wrapper Utama
    const loginView = document.getElementById('view-login');
    const dashboardWrapper = document.getElementById('view-dashboard-wrapper');
    
    if (loginView) loginView.classList.add('hidden');
    if (dashboardWrapper) dashboardWrapper.classList.remove('hidden');
    
    // Set Identitas Pengguna pada UI
    const nameEl = document.getElementById('user-display-name');
    const roleEl = document.getElementById('user-display-role');
    if (nameEl) nameEl.innerText = CURRENT_SESSION.name || CURRENT_SESSION.username;
    if (roleEl) roleEl.innerText = CURRENT_SESSION.role;

    // Reset Semua Role View
    document.querySelectorAll('.role-view').forEach(el => el.classList.add('hidden'));
    
    // Tampilkan View Spesifik Sesuai Role
    const roleView = document.getElementById(`role-view-${CURRENT_SESSION.role}`);
    if (roleView) roleView.classList.remove('hidden');

    // Build Dynamic Menu Navigasi
    renderNavigationMenu(CURRENT_SESSION.role);

    // Jalankan Loader Data Spesifik Per Peran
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

/**
 * Render Menu Navigasi Sesuai Hak Akses
 * @param {string} role 
 */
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
            { label: 'Daftar Binaan', icon: 'fa-users', action: 'loadPembinaStudents()' },
            { label: 'Peninjauan Isian', icon: 'fa-clipboard-check', action: 'loadPendingReviews()' }
        ];
    } else if (role === 'ADMIN') {
        menuItems = [
            { label: 'Ringkasan', icon: 'fa-chart-pie', action: 'loadAdminOverview()' },
            { label: 'Indikator', icon: 'fa-list-check', action: 'loadAdminIndicators()' },
            { label: 'Pengguna', icon: 'fa-user-gear', action: 'loadAdminUsers()' }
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
