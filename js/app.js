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
    let daftarAkunSet = new Set([DEFAULT_AKUN]);
    if (saved) { try { JSON.parse(saved).forEach(a => daftarAkunSet.add(a)); } catch(e) {} }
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

function renderApp() {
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
        <button type="button" onclick="setFilter('Semua')" id="fSemua" class="py-1.5 px-3 rounded-xl text-[11px] transition cursor-pointer flex items-center gap-1 shadow-sm shrink-0 ${statusFilter === 'Semua' ? 'bg-slate-900 text-white font-bold border border-slate-900' : 'bg-white text-slate-700 border border-slate-300'}">📋 Semua</button>
        <button type="button" onclick="setFilter('Piutang')" id="fPiutang" class="py-1.5 px-3 rounded-xl text-[11px] transition cursor-pointer flex items-center gap-1 shadow-sm shrink-0 ${statusFilter === 'Piutang' ? 'bg-rose-600 text-white font-bold border border-rose-600' : 'bg-white text-rose-700 border border-rose-600'}">📗 Piutang</button>
        <button type="button" onclick="setFilter('Hutang')" id="fHutang" class="py-1.5 px-3 rounded-xl text-[11px] transition cursor-pointer flex items-center gap-1 shadow-sm shrink-0 ${statusFilter === 'Hutang' ? 'bg-blue-600 text-white font-bold border border-blue-600' : 'bg-white text-blue-700 border border-blue-600'}">📕 Hutang</button>
        <button type="button" onclick="setFilter('Lunas')" id="fLunas" class="py-1.5 px-3 rounded-xl text-[11px] transition cursor-pointer flex items-center gap-1 shadow-sm shrink-0 ${statusFilter === 'Lunas' ? 'bg-emerald-600 text-white font-bold border border-emerald-600' : 'bg-white text-emerald-700 border border-emerald-600'}">✨ Lunas</button>
    `;

    const transaksiDitampilkan = ambilDataTerfilterTabel();

    const tabelDesktop = document.getElementById('tabelDataDesktop');
    const tabelMobile = document.getElementById('tabelDataMobile');
    tabelDesktop.innerHTML = ''; tabelMobile.innerHTML = '';

    if (transaksiDitampilkan.length === 0) {
        const pesanKosong = kataKunciTabel
            ? `Tidak ada transaksi yang cocok dengan "${kataKunciTabel}".`
            : 'Belum ada data transaksi.';
        tabelDesktop.innerHTML = `<tr><td colspan="8" class="p-4 text-center text-slate-400 italic">${pesanKosong}</td></tr>`;
        tabelMobile.innerHTML = `<div class="p-6 text-center text-slate-400 italic text-xs">${pesanKosong}</div>`;
        return;
    }

    transaksiDitampilkan.forEach(item => {
        let isLunas = item.Kategori.includes('Lunas');
        let bgRowClass = isLunas ? "bg-emerald-200 hover:bg-emerald-300" : (item.Kategori === 'Piutang' ? "bg-rose-200 hover:bg-rose-300" : "bg-blue-200 hover:bg-blue-300");
        let teksKategori = item.Kategori.replace(' Lunas', '');
        let teksStatus = isLunas
            ? '<span class="px-2 py-0.5 rounded text-[10px] sm:text-xs font-bold bg-emerald-700 text-white whitespace-nowrap">Lunas</span>'
            : `<span class="px-2 py-0.5 rounded text-[10px] sm:text-xs font-bold ${item.Kategori === 'Piutang' ? 'bg-rose-700' : 'bg-blue-700'} text-white whitespace-nowrap">Belum Lunas</span>`;
        let isChecked = itemTerpilihSet.has(item.ID);
        let tglFmt = formatTanggalIndo(item.Tanggal);
        const { jumlahAwal, sisa } = hitungRingkasanTransaksi(item);
        const nilaiTabel = isLunas ? jumlahAwal : sisa;
        const bisaAlih = !isLunas && teksKategori === 'Piutang';

        let tr = document.createElement('tr');
        tr.className = `${bgRowClass} transition-colors`;
        tr.innerHTML = `
            <td class="p-3 text-center whitespace-nowrap">
                <div class="flex items-center justify-center gap-1.5">
                    <input type="checkbox" ${isChecked ? 'checked' : ''} onchange="togglePilihItem('${item.ID}')" class="w-4 h-4 rounded cursor-pointer">
                    <button type="button" onclick="bukaDetailTransaksi('${item.ID}')" class="bg-slate-200 hover:bg-slate-300 text-slate-700 p-1.5 rounded-lg text-xs font-bold cursor-pointer">🔍</button>
                </div>
            </td>
            <td class="p-3 text-slate-800 text-xs font-medium whitespace-nowrap">${tglFmt}</td>
            <td class="p-3 font-bold text-slate-900">${item.Nama}</td>
            <td class="p-3 font-semibold text-slate-800 whitespace-nowrap">${teksKategori}</td>
            <td class="p-3 font-bold text-slate-900 whitespace-nowrap">Rp ${Number(nilaiTabel).toLocaleString('id-ID')}</td>
            <td class="p-3 text-slate-800 text-xs font-medium">${item.Keterangan || '-'}</td>
            <td class="p-3 whitespace-nowrap">${teksStatus}</td>
            <td class="p-3 text-center whitespace-nowrap">
                <div class="flex items-center justify-center gap-1.5">
                    ${bisaAlih ? `<button type="button" onclick="bukaModalAlihkanPiutang(['${item.ID}'])" class="bg-indigo-600 hover:bg-indigo-700 text-white px-2.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer whitespace-nowrap" title="Titip Bayar / Alihkan ke Pihak Lain">Alihkan</button>` : ''}
                    ${!isLunas ? `<button type="button" onclick="bukaModalPelunasan('${item.ID}')" class="bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer whitespace-nowrap">Lunaskan</button>` : ''}
                    <button type="button" onclick="hapusDataOnline('${item.ID}')" class="bg-rose-600 hover:bg-rose-700 text-white px-2.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer whitespace-nowrap">Hapus</button>
                </div>
            </td>
        `;
        tabelDesktop.appendChild(tr);

        let card = document.createElement('div');
        card.className = `${bgRowClass} p-3.5 flex flex-col gap-2 transition-colors border-b border-slate-200 last:border-none`;
        card.innerHTML = `
            <div class="flex items-center justify-between gap-2">
                <div class="flex items-center gap-2 min-w-0">
                    <input type="checkbox" ${isChecked ? 'checked' : ''} onchange="togglePilihItem('${item.ID}')" class="w-4 h-4 rounded cursor-pointer shrink-0">
                    <span class="font-bold text-slate-900 text-sm truncate">${item.Nama}</span>
                </div>
                <div>${teksStatus}</div>
            </div>
            <div class="flex items-center justify-between text-xs">
                <span class="font-bold text-slate-900">Rp ${Number(nilaiTabel).toLocaleString('id-ID')}</span>
                <span class="bg-black/10 px-2 py-0.5 rounded font-medium">${teksKategori}</span>
            </div>
            ${item.Keterangan ? `<div class="text-[11px] text-slate-700 truncate">📝 ${item.Keterangan}</div>` : ''}
            <div class="flex items-center justify-between pt-1 border-t border-black/5 mt-0.5 text-xs gap-1 flex-wrap">
                <span class="text-slate-600">📅 ${tglFmt}</span>
                <div class="flex gap-1.5 flex-wrap">
                    <button type="button" onclick="bukaDetailTransaksi('${item.ID}')" class="bg-white px-2.5 py-1 rounded-lg font-bold border border-slate-300 cursor-pointer">🔍 Detail</button>
                    ${bisaAlih ? `<button type="button" onclick="bukaModalAlihkanPiutang(['${item.ID}'])" class="bg-indigo-600 text-white px-2.5 py-1 rounded-lg font-bold cursor-pointer">Alihkan</button>` : ''}
                    ${!isLunas ? `<button type="button" onclick="bukaModalPelunasan('${item.ID}')" class="bg-emerald-600 text-white px-2.5 py-1 rounded-lg font-bold cursor-pointer">Lunas</button>` : ''}
                    <button type="button" onclick="hapusDataOnline('${item.ID}')" class="bg-rose-600 text-white px-2.5 py-1 rounded-lg font-bold cursor-pointer">Hapus</button>
                </div>
            </div>
        `;
        tabelMobile.appendChild(card);
    });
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
