function ambilPinSesi() {
    return '';
}

function simpanPinSesi() {}

function akunMemilikiPin() {
    return false;
}

function mintaVerifikasiPinJikaPerlu(_namaAkun, onSuccess) {
    if (typeof onSuccess === 'function') {
        onSuccess('');
    }
}

function batalVerifikasiPin() {
    const el = document.getElementById('modalVerifikasiPin');
    if (el) el.style.display = 'none';
    pendingPinCallback = null;
    targetAkunVerifikasi = null;
}

function prosesVerifikasiPin(e) {
    if (e && typeof e.preventDefault === 'function') e.preventDefault();
    batalVerifikasiPin();
}

function bukaModalAturPin() {
    const menu = document.getElementById('menuAksiAkun');
    if (menu) menu.classList.add('hidden');
}

function tutupModalAturPin() {
    const el = document.getElementById('modalAturPin');
    if (el) el.style.display = 'none';
}

async function simpanPengaturanPin(e) {
    if (e && typeof e.preventDefault === 'function') e.preventDefault();
    tutupModalAturPin();
}

function perbaruiBadgePinAkun() {
    const badge = document.getElementById('badgeStatusPinAkun');
    if (!badge) return;
    badge.innerText = 'Nonaktif';
    badge.className = 'text-[10px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-500';
}
