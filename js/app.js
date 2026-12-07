function setelTipeSandi(inputId, btnId, terlihat = false) {
    const input = document.getElementById(inputId);
    const btn = document.getElementById(btnId);
    if (input) {
        input.type = terlihat ? 'text' : 'password';
    }
    if (btn) {
        btn.innerText = terlihat ? '🙈' : '👁️';
        btn.title = terlihat ? 'Sembunyikan kata sandi' : 'Lihat kata sandi';
    }
}

function toggleVisibilitasSandi(inputId, btnId) {
    const input = document.getElementById(inputId);
    if (!input) return;
    setelTipeSandi(inputId, btnId, input.type === 'password');
}

function resetTampilanSandiAuth() {
    setelTipeSandi('loginSandi', 'btnToggleLoginSandi', false);
    setelTipeSandi('daftarSandi', 'btnToggleDaftarSandi', false);
    setelTipeSandi('daftarKonfirmasiSandi', 'btnToggleKonfirmasiSandi', false);
}

function tampilkanPesanAuth(pesan, tipe = 'info') {
    const el = document.getElementById('pesanStatusAuth');
    if (!el) return;
    if (!pesan) {
        el.className = 'hidden text-xs px-3.5 py-2.5 rounded-xl border leading-relaxed';
        el.innerText = '';
        return;
    }

    const gaya = tipe === 'error'
        ? 'bg-rose-50 text-rose-700 border-rose-200 font-medium'
        : (tipe === 'success'
            ? 'bg-emerald-50 text-emerald-700 border-emerald-200 font-medium'
            : 'bg-blue-50 text-blue-800 border-blue-200');

    el.className = `text-xs px-3.5 py-2.5 rounded-xl border leading-relaxed ${gaya}`;
    el.innerText = pesan;
}

function perbaruiVisibilitasGerbangAuth() {
    const gerbang = document.getElementById('gerbangAutentikasi');
    const shellUtama = document.getElementById('shellAplikasiUtama');
    const sudahLogin = Boolean(sesiLoginAktif && sesiLoginAktif.akun);

    if (sudahLogin) {
        if (gerbang) gerbang.classList.add('hidden');
        if (shellUtama) shellUtama.classList.remove('hidden');
        document.documentElement.classList.toggle('desktop-split-scroll', window.innerWidth >= 1024);
    } else {
        document.documentElement.classList.remove('desktop-split-scroll');
        if (shellUtama) shellUtama.classList.add('hidden');
        if (gerbang) gerbang.classList.remove('hidden');
    }
}

function gantiModeAuth(mode = 'masuk', opsi = {}) {
    const formLogin = document.getElementById('formLoginAkun');
    const formDaftar = document.getElementById('formDaftarAkun');
    const formOtp = document.getElementById('formVerifikasiOtp');
    const tabContainer = document.getElementById('tabAuthContainer');
    const tabMasuk = document.getElementById('tabBtnMasuk');
    const tabDaftar = document.getElementById('tabBtnDaftar');

    resetTampilanSandiAuth();

    if (!opsi.keepMessage) {
        tampilkanPesanAuth('');
    }

    formLogin.classList.add('hidden');
    formDaftar.classList.add('hidden');
    formOtp.classList.add('hidden');

    if (mode === 'otp') {
        tabContainer.classList.add('hidden');
        formOtp.classList.remove('hidden');
        document.getElementById('infoOtpAkun').innerText = (dataOtpMenunggu && dataOtpMenunggu.akun) || '-';
        document.getElementById('infoOtpEmail').innerText = (dataOtpMenunggu && dataOtpMenunggu.email) || '-';
        const inputOtp = document.getElementById('inputKodeOtp');
        if (inputOtp) {
            inputOtp.value = '';
            setTimeout(() => inputOtp.focus(), 50);
        }
        return;
    }

    tabContainer.classList.remove('hidden');
    if (mode === 'daftar') {
        formDaftar.classList.remove('hidden');
        tabDaftar.className = 'py-2 px-3 rounded-lg text-xs font-bold transition cursor-pointer bg-white text-slate-900 shadow-2xs';
        tabMasuk.className = 'py-2 px-3 rounded-lg text-xs font-semibold transition cursor-pointer text-slate-600 hover:text-slate-900';
    } else {
        formLogin.classList.remove('hidden');
        tabMasuk.className = 'py-2 px-3 rounded-lg text-xs font-bold transition cursor-pointer bg-white text-slate-900 shadow-2xs';
        tabDaftar.className = 'py-2 px-3 rounded-lg text-xs font-semibold transition cursor-pointer text-slate-600 hover:text-slate-900';
    }
}

function kembaliDariOtpKeDaftar() {
    dataOtpMenunggu = null;
    gantiModeAuth('daftar');
}

function selesaikanLoginSukses(akun, email, ingatSaya = true) {
    const namaBersih = String(akun || '').trim() || DEFAULT_AKUN;
    const emailBersih = String(email || '').trim().toLowerCase();

    resetTampilanSandiAuth();
    sesiLoginAktif = {
        akun: namaBersih,
        email: emailBersih,
        loginPada: new Date().toISOString()
    };
    simpanSesiLoginKeStorage(sesiLoginAktif, ingatSaya);

    akunAktif = namaBersih;
    localStorage.setItem(AKUN_STORAGE_KEY, akunAktif);
    simpanDaftarAkunKeLocalStorage(ambilDaftarAkunTersimpan());

    dataOtpMenunggu = null;
    statusFilter = 'Semua';
    itemTerpilihSet.clear();

    perbaruiVisibilitasGerbangAuth();
    renderApp();
    muatDataDariServer();
}

async function prosesLoginAkun(event) {
    event.preventDefault();
    const identifier = document.getElementById('loginIdentifier').value.trim();
    const sandi = document.getElementById('loginSandi').value;
    const ingatSaya = Boolean(document.getElementById('loginIngatSaya').checked);
    const btn = document.getElementById('btnSubmitLogin');

    btn.disabled = true;
    btn.innerText = 'Memeriksa akun...';
    tampilkanPesanAuth('');

    try {
        const res = await masukAkunPengguna(identifier, sandi);
        if (!res || res.status !== 'success') {
            if (res && res.needOtp && res.email) {
                dataOtpMenunggu = {
                    akun: res.akun || identifier,
                    email: res.email,
                    ingatSaya: ingatSaya
                };
                gantiModeAuth('otp', { keepMessage: true });
                tampilkanPesanAuth(res.message || 'Akun belum diverifikasi OTP.', 'info');
                return;
            }
            tampilkanPesanAuth((res && res.message) || 'Gagal masuk ke akun.', 'error');
            return;
        }

        selesaikanLoginSukses(res.akun, res.email, ingatSaya);
    } catch (err) {
        tampilkanPesanAuth('Gagal terhubung ke server: ' + (err && err.message ? err.message : 'Periksa koneksi internet.'), 'error');
    } finally {
        btn.disabled = false;
        btn.innerText = 'Masuk ke Buku Piutang';
    }
}

async function prosesDaftarAkunBaru(event) {
    event.preventDefault();
    const namaAkun = document.getElementById('daftarNamaAkun').value.trim();
    const email = document.getElementById('daftarEmail').value.trim().toLowerCase();
    const sandi = document.getElementById('daftarSandi').value;
    const konfirmasi = document.getElementById('daftarKonfirmasiSandi').value;
    const btn = document.getElementById('btnSubmitDaftar');

    if (sandi !== konfirmasi) {
        tampilkanPesanAuth('Konfirmasi kata sandi tidak cocok.', 'error');
        return;
    }

    btn.disabled = true;
    btn.innerText = 'Mengirim kode OTP...';
    tampilkanPesanAuth('');

    try {
        const res = await daftarAkunDenganOtp(namaAkun, email, sandi);
        if (!res || res.status !== 'success') {
            tampilkanPesanAuth((res && res.message) || 'Gagal mendaftarkan akun baru.', 'error');
            return;
        }

        dataOtpMenunggu = {
            akun: res.akun || namaAkun,
            email: res.email || email,
            ingatSaya: true
        };
        gantiModeAuth('otp', { keepMessage: true });
        tampilkanPesanAuth(res.message || `Kode OTP 6 digit telah dikirim ke ${email}.`, 'success');
    } catch (err) {
        tampilkanPesanAuth('Gagal mengirim OTP: ' + (err && err.message ? err.message : 'Periksa koneksi internet.'), 'error');
    } finally {
        btn.disabled = false;
        btn.innerText = 'Kirim Kode OTP Verifikasi';
    }
}

async function prosesVerifikasiOtp(event) {
    event.preventDefault();
    if (!dataOtpMenunggu || !dataOtpMenunggu.email) {
        tampilkanPesanAuth('Sesi pendaftaran tidak ditemukan. Silakan isi form daftar ulang.', 'error');
        gantiModeAuth('daftar', { keepMessage: true });
        return;
    }

    const kodeOtp = document.getElementById('inputKodeOtp').value.trim();
    const btn = document.getElementById('btnSubmitOtp');

    btn.disabled = true;
    btn.innerText = 'Memverifikasi OTP...';
    tampilkanPesanAuth('');

    try {
        const res = await verifikasiKodeOtpAkun(dataOtpMenunggu.email, kodeOtp);
        if (!res || res.status !== 'success') {
            tampilkanPesanAuth((res && res.message) || 'Kode OTP tidak valid.', 'error');
            return;
        }

        const akunAktifBaru = res.akun || dataOtpMenunggu.akun;
        const emailAktifBaru = res.email || dataOtpMenunggu.email;
        const ingatSaya = dataOtpMenunggu.ingatSaya !== false;
        selesaikanLoginSukses(akunAktifBaru, emailAktifBaru, ingatSaya);
    } catch (err) {
        tampilkanPesanAuth('Gagal memverifikasi OTP: ' + (err && err.message ? err.message : 'Periksa koneksi internet.'), 'error');
    } finally {
        btn.disabled = false;
        btn.innerText = 'Verifikasi & Aktifkan Akun';
    }
}

async function prosesKirimUlangOtp() {
    if (!dataOtpMenunggu || !dataOtpMenunggu.email) return;
    const btn = document.getElementById('btnKirimUlangOtp');
    if (btn) btn.disabled = true;
    tampilkanPesanAuth('Mengirim ulang kode OTP ke email...', 'info');

    try {
        const res = await kirimUlangKodeOtp(dataOtpMenunggu.email);
        if (!res || res.status !== 'success') {
            tampilkanPesanAuth((res && res.message) || 'Gagal mengirim ulang kode OTP.', 'error');
            return;
        }
        tampilkanPesanAuth(res.message || 'Kode OTP baru telah dikirim.', 'success');
    } catch (err) {
        tampilkanPesanAuth('Gagal mengirim ulang OTP: ' + (err && err.message ? err.message : 'Periksa koneksi internet.'), 'error');
    } finally {
        if (btn) btn.disabled = false;
    }
}

async function logoutAkun() {
    document.getElementById('menuAksiAkun').classList.add('hidden');
    const yakin = await tampilkanConfirm(
        `Keluar dari sesi akun "${akunAktif}"?`,
        {
            judul: 'Keluar dari Sesi',
            ikon: '🚪',
            teksOk: 'Ya, Keluar',
            bahaya: false
        }
    );
    if (!yakin) return;

    sesiLoginAktif = null;
    simpanSesiLoginKeStorage(null);
    itemTerpilihSet.clear();
    perbaruiVisibilitasGerbangAuth();
    gantiModeAuth('masuk');
}

function setFilter(filter) { statusFilter = filter; renderApp(); }

function aturPencarianTabel(nilai) {
    kataKunciTabel = String(nilai || '').trim().toLowerCase();
    const btnReset = document.getElementById('btnResetCariTabel');
    if (btnReset) {
        btnReset.classList.toggle('hidden', kataKunciTabel.length === 0);
    }
    renderApp();
}

function resetPencarianTabel() {
    const input = document.getElementById('inputCariTabel');
    if (input) input.value = '';
    aturPencarianTabel('');
}

function toggleSettingsPopup(event) {
    event.stopPropagation();
    const popup = document.getElementById('settingsPopup');
    popup.classList.toggle('hidden');
    document.getElementById('settingsBtn').classList.toggle('active', !popup.classList.contains('hidden'));
}

function tutupSettingsPopup() {
    document.getElementById('settingsPopup').classList.add('hidden');
    document.getElementById('settingsBtn').classList.remove('active');
}

function pilihOpsiUrutkan(jenisSort) {
    currentSort = jenisSort;
    localStorage.setItem('sort_setting_piutang', currentSort);
    tutupSettingsPopup();
    renderApp();
}

function toggleMenuAksiAkun(e) { e.stopPropagation(); document.getElementById('menuAksiAkun').classList.toggle('hidden'); }
function toggleSubMenuAkun(e) { e.stopPropagation(); document.getElementById('subMenuGantiAkun').classList.toggle('hidden'); }

function ambilDaftarAkunTersimpan() {
    let saved = localStorage.getItem('daftar_akun_piutang_online');
    let daftarAkunSet = new Set();
    if (sesiLoginAktif && sesiLoginAktif.akun) daftarAkunSet.add(sesiLoginAktif.akun);
    if (saved) { try { JSON.parse(saved).forEach(a => { if (a) daftarAkunSet.add(a); }); } catch(e) {} }
    seluruhTransaksi.forEach(item => { if (item.Akun) daftarAkunSet.add(item.Akun); });
    Object.keys(statusPinAkun || {}).forEach(a => { if (a) daftarAkunSet.add(a); });
    return Array.from(daftarAkunSet);
}

function simpanDaftarAkunKeLocalStorage(daftarAkun) {
    localStorage.setItem('daftar_akun_piutang_online', JSON.stringify(daftarAkun));
}

function gantiAkun(namaBaru) {
    const terapkanAkun = () => {
        akunAktif = namaBaru;
        localStorage.setItem(AKUN_STORAGE_KEY, akunAktif);
        statusFilter = 'Semua'; itemTerpilihSet.clear(); renderApp();
    };

    if (akunMemilikiPin(namaBaru) && !ambilPinSesi(namaBaru)) {
        mintaVerifikasiPinJikaPerlu(namaBaru, terapkanAkun);
    } else {
        terapkanAkun();
    }
}

async function tambahBukuKasBaru() {
    const nama = await tampilkanPrompt(
        'Masukkan nama buku kas atau akun baru:',
        {
            judul: 'Buat Buku / Akun Baru',
            ikon: '➕',
            placeholder: 'Contoh: Piutang Warung Cabang',
            teksOk: 'Buat Akun',
            wajibIsi: true,
            pesanWajib: 'Nama akun/buku baru tidak boleh kosong.'
        }
    );
    if (nama) gantiAkun(nama);
}

async function editNamaAkun() {
    const nama = await tampilkanPrompt(
        'Ubah nama akun yang sedang aktif:',
        {
            judul: 'Ubah Nama Akun',
            ikon: '✏️',
            nilaiAwal: akunAktif,
            placeholder: 'Masukkan nama akun',
            teksOk: 'Simpan Nama',
            wajibIsi: true,
            pesanWajib: 'Nama akun tidak boleh kosong.'
        }
    );
    if (nama) gantiAkun(nama);
}

async function hapusAkunAktif() {
    const yakin = await tampilkanConfirm(
        `Hapus akun "${akunAktif}" dari daftar lokal dan beralih ke "${DEFAULT_AKUN}"?`,
        {
            judul: 'Hapus Akun Lokal',
            ikon: '🗑️',
            teksOk: 'Ya, Hapus Akun',
            bahaya: true
        }
    );
    if (yakin) gantiAkun(DEFAULT_AKUN);
}

function perbaruiAutocompleteNamaPihak() {
    const datalist = document.getElementById('daftarNamaPihak');
    if (!datalist) return;

    const transaksiAkunIni = seluruhTransaksi.filter(
        item => (item.Akun || DEFAULT_AKUN) === akunAktif
    );
    const namaUnik = Array.from(new Set(
        transaksiAkunIni
            .map(item => (item.Nama || '').trim())
            .filter(Boolean)
    )).sort((a, b) => a.localeCompare(b, 'id'));

    datalist.innerHTML = namaUnik
        .map(nama => `<option value="${nama.replace(/"/g, '&quot;')}"></option>`)
        .join('');
}

function togglePilihItem(id) {
    if (itemTerpilihSet.has(id)) itemTerpilihSet.delete(id);
    else itemTerpilihSet.add(id);
    updateActionBarMassal();
    renderApp();
}

function batalkanPilihan() { itemTerpilihSet.clear(); updateActionBarMassal(); renderApp(); }

function updateActionBarMassal() {
    const bar = document.getElementById('actionBarMassal');
    if (itemTerpilihSet.size > 0) {
        bar.classList.remove('hidden');
        document.getElementById('infoJumlahPilih').innerText = `${itemTerpilihSet.size} dipilih`;
    } else { bar.classList.add('hidden'); }
}

function buatMarkupKartuTransaksi(item, isDesktop) {
    const isLunas = String(item.Kategori || '').includes('Lunas');
    const teksKategori = String(item.Kategori || '').replace(' Lunas', '');
    const isPiutang = teksKategori === 'Piutang';
    const isChecked = itemTerpilihSet.has(item.ID);
    const tglFmt = formatTanggalIndo(item.Tanggal);
    const { jumlahAwal, sisa } = hitungRingkasanTransaksi(item);
    const nilaiTampil = isLunas ? jumlahAwal : sisa;
    const bisaAlih = !isLunas && isPiutang;

    const simbolKartu = isLunas ? '✓' : (isPiutang ? '+' : '−');

    const gayaKartu = isLunas
        ? 'bg-white hover:bg-slate-50/80 border-slate-200'
        : (isPiutang
            ? 'bg-rose-50/70 hover:bg-rose-50 border-rose-200'
            : 'bg-blue-50/70 hover:bg-blue-50 border-blue-200');

    const kotakSimbolClass = isLunas
        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
        : (isPiutang
            ? 'bg-rose-50 text-rose-600 border border-rose-200'
            : 'bg-blue-50 text-blue-600 border border-blue-200');

    const nominalClass = isLunas
        ? 'text-emerald-700'
        : (isPiutang ? 'text-rose-600' : 'text-blue-600');

    const badgeStatus = isLunas
        ? '<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700 whitespace-nowrap">Lunas</span>'
        : `<span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${isPiutang ? 'bg-rose-100 text-rose-700' : 'bg-blue-100 text-blue-700'} whitespace-nowrap">Belum Lunas</span>`;

    const metaBagian = [
        tglFmt,
        teksKategori,
        item.Keterangan ? item.Keterangan : null
    ].filter(Boolean).join(' • ');

    if (isDesktop) {
        return `
            <div class="${gayaKartu} border rounded-2xl px-4 py-3 flex items-center justify-between gap-3 transition">
                <div class="flex items-center gap-3 min-w-0 flex-1">
                    <input type="checkbox" ${isChecked ? 'checked' : ''} onchange="togglePilihItem('${item.ID}')" class="w-4 h-4 rounded cursor-pointer shrink-0 accent-slate-800" title="Pilih transaksi">
                    <button type="button" onclick="bukaDetailTransaksi('${item.ID}')" class="w-9 h-9 rounded-xl ${kotakSimbolClass} flex items-center justify-center font-bold text-base shrink-0 cursor-pointer transition hover:opacity-85" title="Lihat Detail & Riwayat Cicilan">${simbolKartu}</button>
                    <div class="min-w-0 flex-1">
                        <div class="flex items-center gap-2 flex-wrap">
                            <button type="button" onclick="bukaDetailTransaksi('${item.ID}')" class="font-bold text-slate-900 text-sm hover:underline cursor-pointer truncate text-left">${item.Nama}</button>
                            ${badgeStatus}
                        </div>
                        <div class="text-xs text-slate-600 truncate mt-0.5">${metaBagian}</div>
                    </div>
                </div>

                <div class="flex items-center gap-3 shrink-0">
                    <div class="text-right font-extrabold text-sm ${nominalClass} whitespace-nowrap">
                        ${isLunas ? '' : (isPiutang ? '+ ' : '− ')}Rp ${Number(nilaiTampil).toLocaleString('id-ID')}
                    </div>
                    <div class="flex items-center gap-1.5">
                        <button type="button" onclick="bukaDetailTransaksi('${item.ID}')" class="bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer transition">Detail</button>
                        ${bisaAlih ? `<button type="button" onclick="bukaModalAlihkanPiutang(['${item.ID}'])" class="bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer transition">Alihkan</button>` : ''}
                        ${!isLunas ? `<button type="button" onclick="bukaModalPelunasan('${item.ID}')" class="bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer transition">Lunaskan</button>` : ''}
                        <button type="button" onclick="hapusDataOnline('${item.ID}')" class="bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer transition">Hapus</button>
                    </div>
                </div>
            </div>
        `;
    }

    return `
        <div class="${gayaKartu} border rounded-2xl p-3.5 flex flex-col gap-2.5 transition">
            <div class="flex items-start justify-between gap-2">
                <div class="flex items-start gap-2.5 min-w-0">
                    <input type="checkbox" ${isChecked ? 'checked' : ''} onchange="togglePilihItem('${item.ID}')" class="w-4 h-4 rounded cursor-pointer shrink-0 mt-1 accent-slate-800">
                    <div class="w-8 h-8 rounded-xl ${kotakSimbolClass} flex items-center justify-center font-bold text-sm shrink-0">${simbolKartu}</div>
                    <div class="min-w-0">
                        <div class="font-bold text-slate-900 text-sm truncate">${item.Nama}</div>
                        <div class="text-[11px] text-slate-600 mt-0.5">${tglFmt} • ${teksKategori}</div>
                    </div>
                </div>
                <div class="text-right shrink-0">
                    <div class="font-extrabold text-sm ${nominalClass} whitespace-nowrap">
                        ${isLunas ? '' : (isPiutang ? '+ ' : '− ')}Rp ${Number(nilaiTampil).toLocaleString('id-ID')}
                    </div>
                    <div class="mt-0.5">${badgeStatus}</div>
                </div>
            </div>

            ${item.Keterangan ? `<div class="text-xs text-slate-700 bg-white/80 px-2.5 py-1.5 rounded-xl border border-slate-200/80 break-words">${item.Keterangan}</div>` : ''}

            <div class="flex items-center justify-end gap-1.5 pt-2 border-t border-slate-200/70 flex-wrap">
                <button type="button" onclick="bukaDetailTransaksi('${item.ID}')" class="bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer">Detail</button>
                ${bisaAlih ? `<button type="button" onclick="bukaModalAlihkanPiutang(['${item.ID}'])" class="bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer">Alihkan</button>` : ''}
                ${!isLunas ? `<button type="button" onclick="bukaModalPelunasan('${item.ID}')" class="bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer">Lunas</button>` : ''}
                <button type="button" onclick="hapusDataOnline('${item.ID}')" class="bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer">Hapus</button>
            </div>
        </div>
    `;
}

function renderApp() {
    if (!sesiLoginAktif || !sesiLoginAktif.akun) {
        perbaruiVisibilitasGerbangAuth();
        return;
    }

    perbaruiVisibilitasGerbangAuth();
    document.getElementById('judulAkunAktif').innerText = akunAktif;
    document.getElementById('labelAkunDiMenu').innerText = akunAktif;
    perbaruiBadgePinAkun();
    perbaruiIndikatorGagalSimpan();
    perbaruiAutocompleteNamaPihak();

    let daftarAkun = ambilDaftarAkunTersimpan();
    if (!daftarAkun.includes(akunAktif)) { daftarAkun.push(akunAktif); simpanDaftarAkunKeLocalStorage(daftarAkun); }

    const daftarPilihanAkunEl = document.getElementById('daftarPilihanAkun');
    daftarPilihanAkunEl.innerHTML = '';
    daftarAkun.forEach(namaAkun => {
        let isAktif = (namaAkun === akunAktif);
        let locked = akunMemilikiPin(namaAkun);
        let itemBtn = document.createElement('button');
        itemBtn.type = 'button';
        itemBtn.className = `w-full text-left px-2.5 py-2 text-xs rounded-xl transition cursor-pointer flex justify-between items-center ${isAktif ? 'bg-blue-100 text-blue-800 font-semibold' : 'text-slate-600 hover:bg-slate-100'}`;
        itemBtn.innerHTML = `<span class="truncate">${locked ? '🔒 ' : ''}${namaAkun}</span><span class="text-blue-600 font-bold shrink-0">${isAktif ? ' ✓' : ''}</span>`;
        itemBtn.onclick = () => { gantiAkun(namaAkun); document.getElementById('menuAksiAkun').classList.add('hidden'); };
        daftarPilihanAkunEl.appendChild(itemBtn);
    });

    let btnBuatAkunBaru = document.createElement('button');
    btnBuatAkunBaru.type = 'button';
    btnBuatAkunBaru.className = 'w-full text-left px-2.5 py-2 text-xs font-semibold text-blue-600 hover:bg-blue-50 rounded-xl transition flex items-center gap-2 cursor-pointer mt-1 border-t border-slate-100 pt-2';
    btnBuatAkunBaru.innerHTML = '➕ Buat Buku/Akun Baru';
    btnBuatAkunBaru.onclick = () => tambahBukuKasBaru();
    daftarPilihanAkunEl.appendChild(btnBuatAkunBaru);

    let transaksiAkunIni = seluruhTransaksi.filter(item => (item.Akun || DEFAULT_AKUN) === akunAktif);
    let totalPiutang = 0, totalHutang = 0;
    transaksiAkunIni.forEach(item => {
        const isLunas = String(item.Kategori || '').includes('Lunas');
        if (isLunas) return;
        let jml = Number(item.Jumlah) || 0;
        if (item.Kategori === 'Piutang') totalPiutang += jml;
        else if (item.Kategori === 'Hutang') totalHutang += jml;
    });

    document.getElementById('valTotalPiutangSaja').innerText = `Rp ${totalPiutang.toLocaleString('id-ID')}`;
    document.getElementById('valTotalHutangSaja').innerText = `Rp ${totalHutang.toLocaleString('id-ID')}`;

    const filterContainer = document.getElementById('filterContainer');
    filterContainer.innerHTML = `
        <button type="button" onclick="setFilter('Semua')" id="fSemua" class="py-1.5 px-3 rounded-xl text-[11px] transition cursor-pointer flex items-center gap-1 shrink-0 ${statusFilter === 'Semua' ? 'bg-slate-900 text-white font-bold' : 'bg-slate-100 text-slate-600 hover:bg-slate-200 font-medium'}">Semua</button>
        <button type="button" onclick="setFilter('Piutang')" id="fPiutang" class="py-1.5 px-3 rounded-xl text-[11px] transition cursor-pointer flex items-center gap-1 shrink-0 ${statusFilter === 'Piutang' ? 'bg-rose-600 text-white font-bold' : 'bg-slate-100 text-rose-700 hover:bg-rose-50 font-medium'}">Piutang</button>
        <button type="button" onclick="setFilter('Hutang')" id="fHutang" class="py-1.5 px-3 rounded-xl text-[11px] transition cursor-pointer flex items-center gap-1 shrink-0 ${statusFilter === 'Hutang' ? 'bg-blue-600 text-white font-bold' : 'bg-slate-100 text-blue-700 hover:bg-blue-50 font-medium'}">Hutang</button>
        <button type="button" onclick="setFilter('Lunas')" id="fLunas" class="py-1.5 px-3 rounded-xl text-[11px] transition cursor-pointer flex items-center gap-1 shrink-0 ${statusFilter === 'Lunas' ? 'bg-emerald-600 text-white font-bold' : 'bg-slate-100 text-emerald-700 hover:bg-emerald-50 font-medium'}">Lunas</button>
    `;

    const transaksiDitampilkan = ambilDataTerfilterTabel();
    const badgeJumlah = document.getElementById('badgeJumlahTransaksi');
    if (badgeJumlah) {
        badgeJumlah.innerText = `${transaksiDitampilkan.length} transaksi`;
    }

    const tabelDesktop = document.getElementById('tabelDataDesktop');
    const tabelMobile = document.getElementById('tabelDataMobile');
    tabelDesktop.innerHTML = '';
    tabelMobile.innerHTML = '';

    if (transaksiDitampilkan.length === 0) {
        const pesanKosong = kataKunciTabel
            ? `Tidak ada transaksi yang cocok dengan "${kataKunciTabel}".`
            : 'Belum ada data transaksi.';
        tabelDesktop.innerHTML = `<div class="p-8 text-center text-slate-400 italic text-xs">${pesanKosong}</div>`;
        tabelMobile.innerHTML = `<div class="p-6 text-center text-slate-400 italic text-xs">${pesanKosong}</div>`;
        return;
    }

    const wrapperKartuDesktop = document.createElement('div');
    wrapperKartuDesktop.className = 'space-y-2.5';

    transaksiDitampilkan.forEach(item => {
        wrapperKartuDesktop.insertAdjacentHTML('beforeend', buatMarkupKartuTransaksi(item, true));
        tabelMobile.insertAdjacentHTML('beforeend', buatMarkupKartuTransaksi(item, false));
    });

    tabelDesktop.appendChild(wrapperKartuDesktop);
    updateActionBarMassal();
}

// Global Event Listeners
window.addEventListener('click', (e) => {
    if (!e.target.closest('#settingsBtn') && !e.target.closest('#settingsPopup')) tutupSettingsPopup();
    if (!e.target.closest('#btnMenuAkun') && !e.target.closest('#menuAksiAkun')) {
        document.getElementById('menuAksiAkun').classList.add('hidden');
        document.getElementById('subMenuGantiAkun').classList.add('hidden');
    }
});

window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        const dialogModal = document.getElementById('modalDialogKustom');
        if (dialogModal && dialogModal.style.display !== 'none') {
            if (resolverDialogKustom) {
                const isConfirm = !document.getElementById('wrapperInputDialogKustom').classList.contains('hidden')
                    ? null
                    : (!document.getElementById('btnBatalDialogKustom').classList.contains('hidden') ? false : undefined);
                tutupDialogKustom(isConfirm);
            }
        }
    }
});

window.addEventListener('online', () => {
    if (antreanGagalSimpan.length > 0) {
        perbaruiBadgeSinkron('syncing', '⟳ Koneksi kembali...');
        setTimeout(() => {
            cobaSimpanUlangSemua({ otomatis: true });
        }, 600);
    }
});

document.addEventListener("DOMContentLoaded", () => {
    perbaruiIndikatorGagalSimpan();

    if (!sesiLoginAktif || !sesiLoginAktif.akun) {
        perbaruiVisibilitasGerbangAuth();
        gantiModeAuth('masuk');
        return;
    }

    perbaruiVisibilitasGerbangAuth();
    if (akunMemilikiPin(akunAktif) && !ambilPinSesi(akunAktif)) {
        muatDataDariServer();
        mintaVerifikasiPinJikaPerlu(akunAktif, () => renderApp());
    } else {
        muatDataDariServer();
    }
    if (navigator.onLine && antreanGagalSimpan.length > 0) {
        setTimeout(() => cobaSimpanUlangSemua({ otomatis: true }), 800);
    }
});

if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
        navigator.serviceWorker.register("./sw.js").catch((err) => {
            console.warn("Registrasi Service Worker gagal:", err);
        });
    });
}
