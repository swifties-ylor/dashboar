/**
 * UTILS.JS
 * Helper untuk komunikasi Backend Apps Script, Loading Indicator, & Utility Keamanan
 */

// Konfigurasi Utama Aplikasi
const APP_CONFIG = {
    SCRIPT_URL: "https://script.google.com/macros/s/AKfycbzjw7CZ6t3D7UWy7QjZx1NbroJ1R2fAIeOFD_M0WQBAwwNDOxRlHNWtof9Zxa0ILOskyA/exec",
    FRONTEND_ORIGIN: window.location.origin
};

// Global Session State
let CURRENT_SESSION = null;
let CURRENT_ANSWERS = {};

/**
 * Menampilkan atau menyembunyikan overlay loading spinner
 * @param {boolean} show 
 */
function showLoading(show) {
    const loadingEl = document.getElementById('loading');
    if (loadingEl) {
        loadingEl.classList.toggle('hidden', !show);
    }
}

/**
 * Komunikasi Asinkron Lintas Domain (Bypass CORS) via Hidden Form & PostMessage
 * @param {string} action - Nama endpoint / API action
 * @param {Object} payload - Data tambahan yang dikirim ke backend
 * @returns {Promise<Object>}
 */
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
            reject("Form komunikasi backend tidak ditemukan.");
            return;
        }

        form.action = APP_CONFIG.SCRIPT_URL;
        payloadInput.value = JSON.stringify(fullPayload);

        const handleMessage = (event) => {
            try {
                const response = JSON.parse(event.data);
                if (response.requestId === requestId || response.success !== undefined) {
                    window.removeEventListener('message', handleMessage);
                    showLoading(false);
                    if (response.success) {
                        resolve(response.data);
                    } else {
                        reject(response.error || 'Terjadi kesalahan pada sistem backend.');
                    }
                }
            } catch (e) {
                // Abaikan parsing error dari postMessage lain
            }
        };

        window.addEventListener('message', handleMessage);
        form.submit();

        // Timeout Fallback 15 Detik
        setTimeout(() => {
            showLoading(false);
            window.removeEventListener('message', handleMessage);
            reject('Koneksi terputus atau waktu permintaan habis (Timeout).');
        }, 15000);
    });
}

/**
 * Format Tanggal Lokal Gorontalo (Asia/Makassar)
 * @param {Date|string} dateObj 
 * @returns {string}
 */
function formatDateID(dateObj = new Date()) {
    return new Date(dateObj).toLocaleDateString('id-ID', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });
}
