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

let seluruhTransaksi = [];
let riwayatCicilanServer = {};
let sudahSinkronServer = false;
let statusPinAkun = {};
let akunAktif = localStorage.getItem(AKUN_STORAGE_KEY) || DEFAULT_AKUN;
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
