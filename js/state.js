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
        if (parsed && parsed.akun && parsed.email) {
            return parsed;
        }
    } catch (e) {}
    return null;
}

function simpanSesiLoginKeStorage(sesi, ingatSaya = true) {
    try {
        localStorage.removeItem('sesi_login_piutang');
        sessionStorage.removeItem('sesi_login_piutang');
        if (sesi && sesi.akun && sesi.email) {
            const targetStorage = ingatSaya ? localStorage : sessionStorage;
            targetStorage.setItem('sesi_login_piutang', JSON.stringify(sesi));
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
