function ambilPinSesi(namaAkun) {
    try {
        const map = JSON.parse(sessionStorage.getItem(PIN_SESI_STORAGE_KEY) || '{}');
        const entry = map[namaAkun];
        if (!entry) return '';

        if (typeof entry === 'string') {
            return entry;
        }

        if (entry && typeof entry === 'object') {
            const sekarang = Date.now();
            if (!entry.expiresAt || sekarang > Number(entry.expiresAt)) {
                delete map[namaAkun];
                sessionStorage.setItem(PIN_SESI_STORAGE_KEY, JSON.stringify(map));
                return '';
            }
            return entry.pin || '';
        }
        return '';
    } catch (e) {
        return '';
    }
}

function simpanPinSesi(namaAkun, pin) {
    try {
        const map = JSON.parse(sessionStorage.getItem(PIN_SESI_STORAGE_KEY) || '{}');
        if (pin) {
            map[namaAkun] = {
                pin: pin,
                expiresAt: Date.now() + DURASI_SESI_PIN_MS
            };
        } else {
            delete map[namaAkun];
        }
        sessionStorage.setItem(PIN_SESI_STORAGE_KEY, JSON.stringify(map));
    } catch (e) {}
}

function akunMemilikiPin(namaAkun) {
    return Boolean(statusPinAkun && statusPinAkun[namaAkun]);
}

function mintaVerifikasiPinJikaPerlu(namaAkun, onSuccess) {
    const target = namaAkun || akunAktif;
    if (!akunMemilikiPin(target)) {
        onSuccess('');
        return;
    }
    const tersimpan = ambilPinSesi(target);
    if (tersimpan) {
        simpanPinSesi(target, tersimpan);
        onSuccess(tersimpan);
        return;
    }
    targetAkunVerifikasi = target;
    pendingPinCallback = onSuccess;
    document.getElementById('deskripsiVerifikasiPin').innerText = `Sesi PIN untuk akun "${target}" kosong atau sudah berakhir (30 menit). Masukkan PIN untuk melanjutkan.`;
    document.getElementById('inputPinVerifikasi').value = '';
    document.getElementById('modalVerifikasiPin').style.display = 'flex';
    document.getElementById('inputPinVerifikasi').focus();
}

function batalVerifikasiPin() {
    document.getElementById('modalVerifikasiPin').style.display = 'none';
    pendingPinCallback = null;
    targetAkunVerifikasi = null;
}

function prosesVerifikasiPin(e) {
    e.preventDefault();
    const pinInput = document.getElementById('inputPinVerifikasi').value.trim();
    const target = targetAkunVerifikasi || akunAktif;
    const cb = pendingPinCallback;
    if (!pinInput || !target) return;

    const btn = document.getElementById('btnSubmitVerifikasiPin');
    btn.disabled = true;
    btn.innerText = 'Memeriksa...';

    fetch(WEB_APP_URL, {
        method: 'POST',
        body: JSON.stringify({ action: 'cekPinAkun', akun: target, pin: pinInput })
    })
    .then(res => res.json())
    .then(async res => {
        btn.disabled = false;
        btn.innerText = 'Masuk';
        if (res && res.valid) {
            simpanPinSesi(target, pinInput);
            document.getElementById('modalVerifikasiPin').style.display = 'none';
            pendingPinCallback = null;
            targetAkunVerifikasi = null;
            if (typeof cb === 'function') cb(pinInput);
        } else {
            await tampilkanAlert(res && res.message ? res.message : 'PIN salah.', 'Verifikasi Gagal', '🔐');
        }
    })
    .catch(async () => {
        btn.disabled = false;
        btn.innerText = 'Masuk';
        await tampilkanAlert('Gagal memverifikasi PIN ke server.', 'Kesalahan Jaringan', '⚠️');
    });
}

function bukaModalAturPin() {
    document.getElementById('menuAksiAkun').classList.add('hidden');
    const hasPin = akunMemilikiPin(akunAktif);
    document.getElementById('infoStatusAturPin').innerText = hasPin
        ? `Akun "${akunAktif}" saat ini sudah menggunakan PIN (sesi aktif 30 menit).`
        : `Akun "${akunAktif}" belum menggunakan PIN.`;
    document.getElementById('wrapperPinLama').style.display = hasPin ? 'block' : 'none';
    document.getElementById('inputPinLama').value = ambilPinSesi(akunAktif);
    document.getElementById('inputPinBaru').value = '';
    document.getElementById('modalAturPin').style.display = 'flex';
}

function tutupModalAturPin() {
    document.getElementById('modalAturPin').style.display = 'none';
}

async function simpanPengaturanPin(e) {
    e.preventDefault();
    const hasPin = akunMemilikiPin(akunAktif);
    const pinLama = document.getElementById('inputPinLama').value.trim();
    const pinBaru = document.getElementById('inputPinBaru').value.trim();

    if (hasPin && !pinLama) {
        await tampilkanAlert('Masukkan PIN saat ini terlebih dahulu.', 'Validasi PIN', '🔐');
        return;
    }
    if (pinBaru && pinBaru.length < 4) {
        await tampilkanAlert('PIN baru minimal 4 karakter.', 'Validasi PIN', '🔐');
        return;
    }

    const btn = document.getElementById('btnSimpanPinAkun');
    btn.disabled = true;
    btn.innerText = 'Menyimpan...';

    fetch(WEB_APP_URL, {
        method: 'POST',
        body: JSON.stringify({
            action: 'aturPinAkun',
            akun: akunAktif,
            pinLama: pinLama,
            pinBaru: pinBaru
        })
    })
    .then(res => res.json())
    .then(async res => {
        btn.disabled = false;
        btn.innerText = 'Simpan PIN';
        if (res && res.status === 'success') {
            statusPinAkun[akunAktif] = Boolean(res.hasPin);
            simpanPinSesi(akunAktif, res.hasPin ? pinBaru : '');
            tutupModalAturPin();
            perbaruiBadgePinAkun();
            await tampilkanAlert(res.message || 'Pengaturan PIN berhasil disimpan.', 'PIN Diperbarui', '✅');
        } else {
            await tampilkanAlert(res && res.message ? res.message : 'Gagal memperbarui PIN.', 'Gagal Menyimpan PIN', '⚠️');
        }
    })
    .catch(async () => {
        btn.disabled = false;
        btn.innerText = 'Simpan PIN';
        await tampilkanAlert('Gagal menyimpan pengaturan PIN.', 'Kesalahan Jaringan', '⚠️');
    });
}

function perbaruiBadgePinAkun() {
    const badge = document.getElementById('badgeStatusPinAkun');
    if (!badge) return;
    if (akunMemilikiPin(akunAktif)) {
        const sesiAktif = Boolean(ambilPinSesi(akunAktif));
        badge.innerText = sesiAktif ? 'Aktif (Sesi)' : 'Aktif';
        badge.className = 'text-[10px] px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-bold';
    } else {
        badge.innerText = 'Tanpa PIN';
        badge.className = 'text-[10px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-500';
    }
}
