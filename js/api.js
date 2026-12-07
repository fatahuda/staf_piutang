function deskripsiAksiMutasi(payload) {
    const act = String((payload && payload.action) || '');
    if (act === 'tambah') return `Tambah ${payload.kategori || 'Transaksi'} (${payload.nama || '-'} • ${formatRupiah(payload.jumlah)})`;
    if (act === 'alihkanPiutang') return `Alihkan Piutang ke ${payload.penerimaNama || '-'} (${Array.isArray(payload.items) ? payload.items.length : 0} item)`;
    if (act === 'cicil') return `Cicilan ID ${payload.id || '-'} (${formatRupiah(payload.nominalCicilan)})`;
    if (act === 'editSemuaDetail') return `Edit Detail (${payload.nama || payload.id || '-'})`;
    if (act === 'editKategori') return `Pelunasan ID ${payload.id || '-'}`;
    if (act === 'editKategoriBatch') return `Pelunasan Massal (${Array.isArray(payload.ids) ? payload.ids.length : 0} item)`;
    if (act === 'hapus') return `Hapus Transaksi ID ${payload.id || '-'}`;
    if (act === 'hapusBatch') return `Hapus Massal (${Array.isArray(payload.ids) ? payload.ids.length : 0} item)`;
    return `Aksi ${act || 'Mutasi'}`;
}

function perbaruiIndikatorGagalSimpan() {
    const btn = document.getElementById('btnBadgeGagalSimpan');
    if (!btn) return;
    if (antreanGagalSimpan.length > 0) {
        btn.classList.remove('hidden');
        btn.innerText = `⚠ ${antreanGagalSimpan.length} Gagal Simpan`;
    } else {
        btn.classList.add('hidden');
        btn.innerText = '⚠ 0 Gagal Simpan';
    }
    const modal = document.getElementById('modalAntreanGagal');
    if (modal && modal.style.display !== 'none') {
        renderDaftarAntreanGagal();
    }
}

function perbaruiBadgeSinkron(mode, pesanCustom = '') {
    const badge = document.getElementById('badgeStatusSinkron');
    if (!badge) return;
    if (mode === 'syncing') {
        badge.innerText = pesanCustom || '⟳ Menyimpan...';
        badge.className = 'text-[10px] px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-semibold';
    } else if (mode === 'error' || antreanGagalSimpan.length > 0) {
        badge.innerText = pesanCustom || '⚠ Gagal Sinkron';
        badge.className = 'text-[10px] px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 font-bold';
    } else {
        badge.innerText = pesanCustom || '● Tersinkron';
        badge.className = 'text-[10px] px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-semibold';
    }
}

function tambahKeAntreanGagal(payload, pesanError, butuhPin = false, snapBefore = null) {
    const itemGagal = {
        idAntrean: 'ERR-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
        waktu: new Date().toISOString(),
        ringkasan: deskripsiAksiMutasi(payload),
        pesanError: pesanError || 'Gagal terhubung ke server',
        butuhPin: Boolean(butuhPin),
        payload: { ...payload },
        snapBefore: snapBefore || null
    };
    antreanGagalSimpan.push(itemGagal);
    simpanAntreanGagalKeStorage();
    perbaruiIndikatorGagalSimpan();
    return itemGagal;
}

function bukaModalAntreanGagal() {
    renderDaftarAntreanGagal();
    document.getElementById('modalAntreanGagal').style.display = 'flex';
}

function tutupModalAntreanGagal() {
    document.getElementById('modalAntreanGagal').style.display = 'none';
}

function renderDaftarAntreanGagal() {
    const container = document.getElementById('daftarItemAntreanGagal');
    if (!container) return;

    if (antreanGagalSimpan.length === 0) {
        container.innerHTML = `<div class="p-4 text-center text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl text-xs font-semibold">✅ Tidak ada perubahan yang gagal tersimpan.</div>`;
        return;
    }

    container.innerHTML = antreanGagalSimpan.map((item, idx) => `
        <div class="bg-rose-50/50 border border-rose-200 rounded-xl p-3.5 space-y-2">
            <div class="flex items-start justify-between gap-2">
                <div class="min-w-0">
                    <p class="text-xs font-bold text-slate-900 truncate">${item.ringkasan}</p>
                    <p class="text-[11px] text-slate-500">Gagal pada: ${formatTanggalIndo(item.waktu.slice(0, 10))} ${item.waktu.slice(11, 19)}</p>
                </div>
                <span class="text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${item.butuhPin ? 'bg-amber-100 text-amber-800' : 'bg-rose-100 text-rose-700'}">${item.butuhPin ? 'Perlu PIN' : 'Gagal Kirim'}</span>
            </div>
            <p class="text-[11px] text-rose-700 bg-white/80 px-2.5 py-1.5 rounded-lg border border-rose-100 break-words">${item.pesanError}</p>
            <div class="flex items-center justify-end gap-1.5 pt-1">
                <button type="button" onclick="buangItemAntreanGagal(${idx})" class="bg-white hover:bg-slate-100 text-slate-600 border border-slate-300 text-[11px] font-semibold px-2.5 py-1 rounded-lg cursor-pointer">Buang</button>
                <button type="button" onclick="cobaSimpanUlangItem(${idx})" class="bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-bold px-3 py-1 rounded-lg cursor-pointer">🔄 Coba Simpan Ulang</button>
            </div>
        </div>
    `).join('');
}

async function buangItemAntreanGagal(idx) {
    const item = antreanGagalSimpan[idx];
    if (!item) return;
    const yakin = await tampilkanConfirm(
        `Buang catatan gagal simpan "${item.ringkasan}" dari antrean?`,
        {
            judul: 'Buang dari Antrean',
            ikon: '🗑️',
            teksOk: 'Ya, Buang',
            bahaya: true
        }
    );
    if (!yakin) return;
    antreanGagalSimpan.splice(idx, 1);
    simpanAntreanGagalKeStorage();
    perbaruiIndikatorGagalSimpan();
    if (antreanGagalSimpan.length === 0) {
        perbaruiBadgeSinkron('ok');
    }
}

async function kirimPayloadMentah(payload) {
    const resp = await fetch(WEB_APP_URL, {
        method: 'POST',
        body: JSON.stringify(payload)
    });
    if (!resp.ok) {
        throw new Error(`HTTP ${resp.status}`);
    }
    return await resp.json();
}

async function daftarAkunDenganOtp(namaAkun, email, sandi) {
    return await kirimPayloadMentah({
        action: 'daftarAkunOtp',
        akun: String(namaAkun || '').trim(),
        email: String(email || '').trim().toLowerCase(),
        sandi: String(sandi || '')
    });
}

async function verifikasiKodeOtpAkun(email, kodeOtp) {
    return await kirimPayloadMentah({
        action: 'verifikasiOtpAkun',
        email: String(email || '').trim().toLowerCase(),
        otp: String(kodeOtp || '').trim()
    });
}

async function kirimUlangKodeOtp(email) {
    return await kirimPayloadMentah({
        action: 'kirimUlangOtp',
        email: String(email || '').trim().toLowerCase()
    });
}

async function masukAkunPengguna(identifier, sandi) {
    return await kirimPayloadMentah({
        action: 'loginAkun',
        identifier: String(identifier || '').trim(),
        sandi: String(sandi || '')
    });
}

async function cobaSimpanUlangItem(idx, opsi = {}) {
    const item = antreanGagalSimpan[idx];
    if (!item) return false;

    const akunTerkait = item.payload && item.payload.akun ? item.payload.akun : akunAktif;
    let pinDipakai = ambilPinSesi(akunTerkait) || (item.payload && item.payload.pin) || '';

    if (item.butuhPin || (akunMemilikiPin(akunTerkait) && !pinDipakai)) {
        if (opsi.otomatis) return false;
        pinDipakai = await new Promise((resolve) => {
            mintaVerifikasiPinJikaPerlu(akunTerkait, (pinBaru) => resolve(pinBaru));
        });
        if (!pinDipakai && akunMemilikiPin(akunTerkait)) {
            return false;
        }
    }

    const payloadKirim = { ...item.payload, pin: pinDipakai };
    antreanMutasiAktif++;
    perbaruiBadgeSinkron('syncing', '⟳ Mengirim ulang...');

    try {
        const res = await kirimPayloadMentah(payloadKirim);
        if (!res || res.status !== 'success') {
            if (res && res.status === 'unauthorized') {
                item.butuhPin = true;
                item.payload.pin = '';
                simpanPinSesi(akunTerkait, '');
                item.pesanError = res.message || 'PIN akun salah atau perlu verifikasi ulang.';
                simpanAntreanGagalKeStorage();
                perbaruiIndikatorGagalSimpan();
                perbaruiBadgeSinkron('error', '● Perlu PIN');
                if (!opsi.otomatis) {
                    await tampilkanAlert(item.pesanError, 'Akses PIN Ditolak', '🔐');
                }
                return false;
            }
            throw new Error((res && res.message) || 'Gagal mengirim ulang perubahan ke server.');
        }

        const idxSekarang = antreanGagalSimpan.findIndex(x => x.idAntrean === item.idAntrean);
        if (idxSekarang !== -1) {
            antreanGagalSimpan.splice(idxSekarang, 1);
            simpanAntreanGagalKeStorage();
        }

        await muatDataDariServer(true);
        perbaruiIndikatorGagalSimpan();
        perbaruiBadgeSinkron(antreanGagalSimpan.length > 0 ? 'error' : 'ok', antreanGagalSimpan.length > 0 ? `⚠ ${antreanGagalSimpan.length} Gagal` : '● Tersinkron');
        return true;
    } catch (err) {
        const idxSekarang = antreanGagalSimpan.findIndex(x => x.idAntrean === item.idAntrean);
        if (idxSekarang !== -1) {
            antreanGagalSimpan[idxSekarang].pesanError = err && err.message ? err.message : 'Koneksi terputus';
            antreanGagalSimpan[idxSekarang].waktu = new Date().toISOString();
            simpanAntreanGagalKeStorage();
        }
        perbaruiIndikatorGagalSimpan();
        perbaruiBadgeSinkron('error', `⚠ ${antreanGagalSimpan.length} Gagal`);
        if (!opsi.otomatis) {
            await tampilkanAlert(
                `Gagal menyimpan ulang "${item.ringkasan}".\nDetail: ${err && err.message ? err.message : 'Koneksi terputus'}`,
                'Masih Gagal Tersimpan',
                '⚠️'
            );
        }
        return false;
    } finally {
        antreanMutasiAktif = Math.max(0, antreanMutasiAktif - 1);
    }
}

async function cobaSimpanUlangSemua(opsi = {}) {
    if (sedangRetryAntrean || antreanGagalSimpan.length === 0) return;
    sedangRetryAntrean = true;
    const btnAll = document.getElementById('btnRetrySemuaGagal');
    if (btnAll) {
        btnAll.disabled = true;
        btnAll.innerText = '⟳ Mengirim ulang...';
    }

    let suksesCount = 0;
    let i = 0;
    while (i < antreanGagalSimpan.length) {
        const currentItem = antreanGagalSimpan[i];
        if (opsi.otomatis && currentItem.butuhPin) {
            i++;
            continue;
        }
        const lenSebelum = antreanGagalSimpan.length;
        const ok = await cobaSimpanUlangItem(i, opsi);
        if (ok) {
            suksesCount++;
            if (antreanGagalSimpan.length === lenSebelum) {
                i++;
            }
        } else {
            i++;
        }
    }

    sedangRetryAntrean = false;
    if (btnAll) {
        btnAll.disabled = false;
        btnAll.innerText = '🔄 Coba Simpan Ulang Semua';
    }
    perbaruiIndikatorGagalSimpan();

    if (!opsi.otomatis && suksesCount > 0) {
        await tampilkanAlert(
            `${suksesCount} perubahan berhasil disinkronkan ke Google Sheets.`,
            'Penyimpanan Ulang Berhasil',
            '✅'
        );
    }
}

async function kirimPostMutasi(payload, snapBefore, pesanErrorFallback = 'Gagal menyinkronkan perubahan ke Google Sheets.', opsi = {}) {
    const skipReload = Boolean(opsi && opsi.skipReload);
    antreanMutasiAktif++;
    perbaruiBadgeSinkron('syncing');
    try {
        const res = await kirimPayloadMentah(payload);
        if (!res || res.status !== 'success') {
            if (res && res.status === 'unauthorized') {
                simpanPinSesi(akunAktif, '');
                pulihkanSnapshotState(snapBefore);
                tambahKeAntreanGagal(
                    { ...payload, pin: '' },
                    res.message || 'PIN tidak valid. Verifikasi ulang PIN sebelum simpan ulang.',
                    true,
                    snapBefore
                );
                perbaruiBadgeSinkron('error', '● Perlu PIN');
                await tampilkanAlert(
                    (res.message || 'PIN tidak valid.') + '\nPerubahan disimpan di daftar gagal simpan agar mudah dikirim ulang setelah verifikasi PIN.',
                    'Akses PIN Ditolak',
                    '🔐'
                );
                if (!skipReload) await muatDataDariServer(true);
                return { ok: false, unauthorized: true, res };
            }
            throw new Error((res && res.message) || pesanErrorFallback);
        }
        if (!skipReload) await muatDataDariServer(true);
        perbaruiIndikatorGagalSimpan();
        perbaruiBadgeSinkron(antreanGagalSimpan.length > 0 ? 'error' : 'ok');
        return { ok: true, res };
    } catch (err) {
        const detailErr = err && err.message ? err.message : 'Koneksi terputus';
        tambahKeAntreanGagal(payload, `${pesanErrorFallback} (${detailErr})`, false, snapBefore);
        perbaruiBadgeSinkron('error', `⚠ ${antreanGagalSimpan.length} Gagal`);
        if (!opsi.silentError) {
            await tampilkanAlert(
                `${pesanErrorFallback}\nDetail: ${detailErr}.\nPerubahan tetap tampil di layar dan masuk antrean simpan ulang otomatis saat online.`,
                'Gagal Sinkronisasi',
                '⚠️'
            );
        }
        return { ok: false, error: err };
    } finally {
        antreanMutasiAktif = Math.max(0, antreanMutasiAktif - 1);
        if (antreanMutasiAktif === 0) {
            const badge = document.getElementById('badgeStatusSinkron');
            if (badge && badge.innerText.includes('Menyimpan')) {
                perbaruiBadgeSinkron(antreanGagalSimpan.length > 0 ? 'error' : 'ok');
            }
        }
    }
}

async function muatDataDariServer(diam = false) {
    const btnSinkron = document.getElementById('btnSinkronkan');
    if (btnSinkron) btnSinkron.disabled = true;
    if (!diam) perbaruiBadgeSinkron('syncing', '⟳ Memuat...');
    try {
        const res = await fetch(WEB_APP_URL + "?t=" + new Date().getTime());
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        const grouped = {};
        if (Array.isArray(data)) {
            seluruhTransaksi = data;
        } else if (data && typeof data === 'object') {
            seluruhTransaksi = Array.isArray(data.transaksi) ? data.transaksi : [];
            statusPinAkun = (data.pinStatus && typeof data.pinStatus === 'object') ? data.pinStatus : {};
            if (Array.isArray(data.riwayat)) {
                data.riwayat.forEach(row => {
                    const trxId = String(row.ID_Transaksi || row.id || '').trim();
                    if (!trxId) return;
                    if (!grouped[trxId]) grouped[trxId] = [];
                    grouped[trxId].push({
                        tanggal: row.TanggalCicilan || row.tanggal || '',
                        nominal: Number(row.NominalCicilan || row.nominal || 0),
                        sisa: Number(row.SisaSetelahCicil || row.sisa || 0)
                    });
                });
            }
        }

        Object.keys(localStorage).forEach(k => {
            if (k.startsWith('riwayat_cicil_')) {
                const idKey = k.replace('riwayat_cicil_', '');
                if (Array.isArray(grouped[idKey]) && grouped[idKey].length > 0) {
                    localStorage.setItem(k, JSON.stringify(grouped[idKey]));
                } else {
                    localStorage.removeItem(k);
                }
            }
        });
        Object.keys(grouped).forEach(trxId => {
            localStorage.setItem('riwayat_cicil_' + trxId, JSON.stringify(grouped[trxId]));
        });

        riwayatCicilanServer = grouped;
        sudahSinkronServer = true;

        perbaruiBadgePinAkun();
        perbaruiIndikatorGagalSimpan();
        perbaruiBadgeSinkron(antreanGagalSimpan.length > 0 ? 'error' : 'ok', antreanGagalSimpan.length > 0 ? `⚠ ${antreanGagalSimpan.length} Gagal` : '● Tersinkron');
        renderApp();
        if (idTrxDetailAktif !== null) bukaDetailTransaksi(idTrxDetailAktif);
    } catch (err) {
        console.error('Gagal memuat:', err);
        perbaruiBadgeSinkron('error');
        if (!diam) {
            await tampilkanAlert(
                'Gagal memuat data dari Google Sheets. Periksa koneksi internet lalu coba Sinkronkan lagi.',
                'Gagal Memuat Data',
                '⚠️'
            );
        }
    } finally {
        if (btnSinkron) btnSinkron.disabled = false;
    }
}
