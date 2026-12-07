function muatAntreanGagalDariStorage() {
    try {
        const raw = localStorage.getItem(ANTREAN_GAGAL_STORAGE_KEY);
        const parsed = raw ? JSON.parse(raw) : [];
        return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
        return [];
    }
}

function simpanAntreanGagalKeStorage() {
    try {
        localStorage.setItem(ANTREAN_GAGAL_STORAGE_KEY, JSON.stringify(antreanGagalSimpan));
    } catch (e) {}
}

function muatSesiLoginDariStorage() {
    try {
        const raw = localStorage.getItem('sesi_login_piutang') || sessionStorage.getItem('sesi_login_piutang');
        const parsed = raw ? JSON.parse(raw) : null;
        if (parsed && parsed.akun) {
            return {
                akun: String(parsed.akun).trim(),
                loginPada: parsed.loginPada || new Date().toISOString()
            };
        }
    } catch (e) {}

    const akunLokal = localStorage.getItem(AKUN_STORAGE_KEY);
    if (akunLokal && String(akunLokal).trim()) {
        return {
            akun: String(akunLokal).trim(),
            loginPada: new Date().toISOString()
        };
    }

    return null;
}

function simpanSesiLoginKeStorage(sesi, ingatSaya = true) {
    try {
        localStorage.removeItem('sesi_login_piutang');
        sessionStorage.removeItem('sesi_login_piutang');
        if (sesi && sesi.akun) {
            const dataSesi = {
                akun: String(sesi.akun).trim(),
                loginPada: sesi.loginPada || new Date().toISOString()
            };
            const targetStorage = ingatSaya ? localStorage : sessionStorage;
            targetStorage.setItem('sesi_login_piutang', JSON.stringify(dataSesi));
            if (ingatSaya) {
                localStorage.setItem(AKUN_STORAGE_KEY, dataSesi.akun);
            }
        }
    } catch (e) {}
}

let seluruhTransaksi = [];
let riwayatCicilanServer = {};
let sudahSinkronServer = false;
let statusPinAkun = {};
let sesiLoginAktif = muatSesiLoginDariStorage();
let akunAktif = (sesiLoginAktif && sesiLoginAktif.akun)
    ? sesiLoginAktif.akun
    : (localStorage.getItem(AKUN_STORAGE_KEY) || DEFAULT_AKUN);
let statusFilter = 'Semua';
let kataKunciTabel = '';
let kataKunciDirektori = '';
let currentSort = localStorage.getItem('sort_setting_piutang') || 'date-desc';
let idTrxDetailAktif = null;
let itemTerpilihSet = new Set();
let isModeEditSemua = false;
let pendingPinCallback = null;
let targetAkunVerifikasi = null;
let antreanMutasiAktif = 0;
let resolverDialogKustom = null;
let antreanGagalSimpan = muatAntreanGagalDariStorage();
let sedangRetryAntrean = false;
let daftarSumberAlihAktif = [];
let dataOtpMenunggu = null;

function ambilSnapshotState() {
    const riwayatSnapshot = {};
    Object.keys(riwayatCicilanServer).forEach(k => {
        riwayatSnapshot[k] = riwayatCicilanServer[k].map(item => ({ ...item }));
    });
    return {
        transaksi: seluruhTransaksi.map(item => ({ ...item })),
        riwayat: riwayatSnapshot,
        terpilih: Array.from(itemTerpilihSet)
    };
}

function pulihkanSnapshotState(snap) {
    if (!snap) return;
    seluruhTransaksi = snap.transaksi;
    riwayatCicilanServer = snap.riwayat;
    itemTerpilihSet = new Set(snap.terpilih);
    renderApp();
}
