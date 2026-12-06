function bukaFormPiutang(jenis) {
    mintaVerifikasiPinJikaPerlu(akunAktif, () => {
        tutupForm();
        perbaruiAutocompleteNamaPihak();
        const hariIni = new Date().toISOString().split('T')[0];
        const el = document.getElementById(jenis === 'Piutang' ? 'containerFormPiutang' : 'containerFormHutang');
        el.classList.remove('hidden');
        if (!document.getElementById(jenis === 'Piutang' ? 'tanggalPiutang' : 'tanggalHutang').value) {
            document.getElementById(jenis === 'Piutang' ? 'tanggalPiutang' : 'tanggalHutang').value = hariIni;
        }
        el.scrollIntoView({ behavior: 'smooth' });
    });
}

function tutupForm() {
    document.getElementById('containerFormPiutang').classList.add('hidden');
    document.getElementById('containerFormHutang').classList.add('hidden');
}

function bukaDetailTransaksi(id) {
    idTrxDetailAktif = id;
    isModeEditSemua = false;
    let item = seluruhTransaksi.find(t => String(t.ID) === String(id));
    if (!item) return;
    renderIsiModalDetail(item);
    document.getElementById('modalDetail').style.display = 'flex';
}

function renderIsiModalDetail(item) {
    let tglFmt = formatTanggalIndo(item.Tanggal);
    let isLunas = item.Kategori.includes('Lunas');
    let kategoriAsli = item.Kategori.replace(' Lunas', '');

    document.getElementById('judulModalDetail').innerText = isModeEditSemua ? "✏️ Edit Detail" : "📋 Detail Transaksi";
    let konten = document.getElementById('kontenDetailTransaksi');
    let aksi = document.getElementById('aksiDetailTransaksi');
    let wrapperRiwayat = document.getElementById('wrapperRiwayatCicilan');
    let listRiwayat = document.getElementById('daftarRiwayatCicilan');

    const { riwayatCicil: riwayatList, totalCicil, jumlahAwal, sisa: sisaTagihan } = hitungRingkasanTransaksi(item);

    if (!isModeEditSemua) {
        wrapperRiwayat.style.display = 'block';
        if (riwayatList.length > 0) {
            listRiwayat.innerHTML = '';
            riwayatList.forEach((r, idx) => {
                const tglCicilFmt = r.tanggal ? formatTanggalIndo(r.tanggal) : '-';
                listRiwayat.innerHTML += `
                    <div class="bg-slate-50 p-2 rounded-xl border border-slate-200 flex justify-between items-center gap-2 text-xs">
                        <div class="min-w-0">
                            <div class="font-semibold text-slate-800">Cicil ke-${idx + 1} (${tglCicilFmt})</div>
                            <div class="font-bold text-amber-600">+Rp ${Number(r.nominal || 0).toLocaleString('id-ID')}</div>
                        </div>
                        <div class="flex items-center gap-1 shrink-0">
                            <button type="button" onclick="editCicilanItem('${item.ID}', ${idx})" class="bg-amber-100 hover:bg-amber-200 text-amber-800 font-bold px-2 py-1 rounded-lg text-[11px] cursor-pointer">Edit</button>
                            <button type="button" onclick="hapusCicilanItem('${item.ID}', ${idx})" class="bg-rose-100 hover:bg-rose-200 text-rose-700 font-bold px-2 py-1 rounded-lg text-[11px] cursor-pointer">Hapus</button>
                        </div>
                    </div>
                `;
            });
        } else {
            listRiwayat.innerHTML = `<p class="text-slate-400 italic text-xs">Belum ada riwayat cicilan.</p>`;
        }

        konten.innerHTML = `
            <div class="flex justify-between border-b border-slate-100 py-1"><span class="text-slate-600">Nama Pihak:</span><span class="font-bold">${item.Nama}</span></div>
            <div class="flex justify-between border-b border-slate-100 py-1"><span class="text-slate-600">Tanggal:</span><span class="font-semibold">${tglFmt}</span></div>
            <div class="flex justify-between border-b border-slate-100 py-1"><span class="text-slate-600">Kategori:</span><span class="font-semibold">${kategoriAsli}</span></div>
            <div class="flex justify-between border-b border-slate-100 py-1 bg-slate-50 px-2 rounded"><span class="text-slate-700 font-medium">Nominal Awal:</span><span class="font-bold text-slate-900">Rp ${jumlahAwal.toLocaleString('id-ID')}</span></div>
            <div class="flex justify-between border-b border-slate-100 py-1 px-2"><span class="text-slate-600">Sudah Dicicil:</span><span class="font-bold text-amber-600">Rp ${totalCicil.toLocaleString('id-ID')}</span></div>
            <div class="flex justify-between border-b border-slate-100 py-1 bg-rose-50/50 px-2 rounded"><span class="text-rose-700 font-semibold">Sisa Tagihan:</span><span class="font-black text-rose-700">Rp ${sisaTagihan.toLocaleString('id-ID')}</span></div>
            <div class="flex justify-between border-b border-slate-100 py-1"><span class="text-slate-600">Keterangan:</span><span>${item.Keterangan || '-'}</span></div>
            <div class="flex justify-between py-1"><span class="text-slate-600">Status:</span><span class="font-bold ${isLunas ? 'text-emerald-700' : 'text-rose-700'}">${isLunas ? 'Lunas' : 'Belum Lunas'}</span></div>
        `;

        let btnAlih = (!isLunas && kategoriAsli === 'Piutang') ? `<button type="button" onclick="bukaModalAlihkanPiutang(['${item.ID}'])" class="bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2 px-3 rounded-xl text-xs cursor-pointer">Alihkan</button>` : '';
        let btnCicil = !isLunas ? `<button type="button" onclick="bukaModalCicil('${item.ID}')" class="bg-amber-600 hover:bg-amber-700 text-white font-bold py-2 px-3 rounded-xl text-xs cursor-pointer">Cicil</button>` : '';
        let btnLunas = !isLunas ? `<button type="button" onclick="bukaModalPelunasan('${item.ID}')" class="bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2 px-3 rounded-xl text-xs cursor-pointer">Lunaskan</button>` : '';

        aksi.innerHTML = `
            <button type="button" onclick="toggleModeEditSemua()" class="bg-amber-600 text-white font-bold py-2 px-3 rounded-xl text-xs cursor-pointer mr-auto">Edit</button>
            ${btnAlih} ${btnCicil} ${btnLunas}
            <button type="button" onclick="hapusDataOnline('${item.ID}')" class="bg-rose-600 text-white font-bold py-2 px-3 rounded-xl text-xs cursor-pointer">Hapus</button>
        `;
    } else {
        wrapperRiwayat.style.display = 'none';
        konten.innerHTML = `
            <div class="space-y-3">
                <div><label class="block text-xs font-semibold mb-1">Tanggal</label><input type="date" id="editSemuaTanggal" value="${item.Tanggal ? item.Tanggal.split('T')[0] : ''}" class="w-full px-3 py-2 bg-slate-50 border rounded-xl text-sm"></div>
                <div><label class="block text-xs font-semibold mb-1">Nama Pihak</label><input type="text" id="editSemuaNama" value="${item.Nama}" class="w-full px-3 py-2 bg-slate-50 border rounded-xl text-sm"></div>
                <div><label class="block text-xs font-semibold mb-1">Nominal Sisa (Rp)</label><input type="text" id="editSemuaJumlah" value="Rp ${Number(item.Jumlah).toLocaleString('id-ID')}" inputmode="numeric" oninput="formatInputRupiah(this)" class="w-full px-3 py-2 bg-slate-50 border rounded-xl text-sm font-semibold"></div>
                <div><label class="block text-xs font-semibold mb-1">Keterangan</label><input type="text" id="editSemuaKeterangan" value="${item.Keterangan || ''}" class="w-full px-3 py-2 bg-slate-50 border rounded-xl text-sm"></div>
            </div>
        `;
        aksi.innerHTML = `
            <button type="button" onclick="toggleModeEditSemua()" class="bg-white border text-slate-700 py-2 px-4 rounded-xl text-xs cursor-pointer">Batal</button>
            <button type="button" onclick="simpanEditSemuaDetail('${item.ID}')" class="bg-blue-600 text-white font-bold py-2 px-4 rounded-xl text-xs cursor-pointer">Simpan</button>
        `;
    }
}

async function terapkanPerubahanRiwayatCicilan(idTrx, riwayatBaru) {
    const target = seluruhTransaksi.find(t => String(t.ID) === String(idTrx));
    if (!target) return;

    const akunTarget = target.Akun || akunAktif;
    mintaVerifikasiPinJikaPerlu(akunTarget, async (pin) => {
        const snap = ambilSnapshotState();
        const { jumlahAwal } = hitungRingkasanTransaksi(target);
        const totalCicilBaru = riwayatBaru.reduce((sum, r) => sum + (Number(r.nominal) || 0), 0);
        const dasarAwal = jumlahAwal > 0 ? jumlahAwal : Math.max(Number(target.Jumlah) || 0, totalCicilBaru);
        const sisaBaru = Math.max(0, dasarAwal - totalCicilBaru);
        const kategoriAsli = String(target.Kategori || '').replace(' Lunas', '');
        const kategoriBaru = sisaBaru === 0 ? `${kategoriAsli} Lunas` : kategoriAsli;

        const riwayatTerhitung = riwayatBaru.map((r, idx) => {
            const kumulatifSampaiSini = riwayatBaru
                .slice(0, idx + 1)
                .reduce((s, itemR) => s + (Number(itemR.nominal) || 0), 0);
            return {
                tanggal: r.tanggal || new Date().toISOString().split('T')[0],
                nominal: Math.max(0, Number(r.nominal) || 0),
                sisa: Math.max(0, dasarAwal - kumulatifSampaiSini)
            };
        });

        target.JumlahAwal = dasarAwal;
        target.Jumlah = sisaBaru;
        target.Kategori = kategoriBaru;
        if (sisaBaru > 0) {
            target.TanggalPelunasan = '';
        }

        const key = 'riwayat_cicil_' + idTrx;
        if (riwayatTerhitung.length > 0) {
            localStorage.setItem(key, JSON.stringify(riwayatTerhitung));
            riwayatCicilanServer[String(idTrx)] = riwayatTerhitung;
        } else {
            localStorage.removeItem(key);
            delete riwayatCicilanServer[String(idTrx)];
        }

        renderApp();
        if (String(idTrxDetailAktif) === String(idTrx)) {
            renderIsiModalDetail(target);
        }

        await kirimPostMutasi({
            action: 'editCicilan',
            id: String(idTrx),
            riwayatCicilan: riwayatTerhitung,
            totalCicilan: totalCicilBaru,
            sisaJumlah: sisaBaru,
            jumlahAwal: dasarAwal,
            kategoriBaru: kategoriBaru,
            akun: akunTarget,
            pin: pin
        }, snap, 'Gagal menyimpan perubahan cicilan ke server.');
    });
}

async function editCicilanItem(idTrx, idx) {
    const target = seluruhTransaksi.find(t => String(t.ID) === String(idTrx));
    if (!target) return;
    const riwayatLama = ambilRiwayatCicilanTrx(idTrx).map(r => ({ ...r }));
    const itemCicil = riwayatLama[idx];
    if (!itemCicil) return;

    const nominalInput = await tampilkanPrompt(
        `Masukkan nominal baru untuk Cicil ke-${idx + 1} (${target.Nama}):`,
        {
            judul: 'Edit Nominal Cicilan',
            ikon: '✏️',
            nilaiAwal: String(Number(itemCicil.nominal) || 0),
            placeholder: 'Contoh: 25000',
            teksOk: 'Simpan Cicilan',
            wajibIsi: true,
            pesanWajib: 'Nominal cicilan harus lebih dari 0.'
        }
    );
    if (nominalInput === null) return;

    const nominalBaru = Number(String(nominalInput).replace(/[^0-9]/g, '')) || 0;
    if (nominalBaru <= 0) {
        await tampilkanAlert('Nominal cicilan harus lebih dari Rp 0.', 'Validasi Cicilan', '⚠️');
        return;
    }

    const tglInput = await tampilkanPrompt(
        'Masukkan tanggal cicilan (format YYYY-MM-DD):',
        {
            judul: 'Tanggal Cicilan',
            ikon: '📅',
            nilaiAwal: ambilTanggalISO(itemCicil.tanggal) || new Date().toISOString().split('T')[0],
            placeholder: 'YYYY-MM-DD',
            teksOk: 'Lanjutkan',
            wajibIsi: true,
            pesanWajib: 'Tanggal cicilan tidak boleh kosong.'
        }
    );
    if (tglInput === null) return;

    riwayatLama[idx] = {
        ...itemCicil,
        tanggal: ambilTanggalISO(tglInput) || itemCicil.tanggal || new Date().toISOString().split('T')[0],
        nominal: nominalBaru
    };

    await terapkanPerubahanRiwayatCicilan(idTrx, riwayatLama);
}

async function hapusCicilanItem(idTrx, idx) {
    const target = seluruhTransaksi.find(t => String(t.ID) === String(idTrx));
    if (!target) return;
    const riwayatLama = ambilRiwayatCicilanTrx(idTrx).map(r => ({ ...r }));
    const itemCicil = riwayatLama[idx];
    if (!itemCicil) return;

    const yakin = await tampilkanConfirm(
        `Hapus Cicil ke-${idx + 1} sebesar ${formatRupiah(itemCicil.nominal)} untuk "${target.Nama}"? Sisa tagihan akan dihitung ulang.`,
        {
            judul: 'Hapus Cicilan',
            ikon: '🗑️',
            teksOk: 'Ya, Hapus Cicilan',
            bahaya: true
        }
    );
    if (!yakin) return;

    riwayatLama.splice(idx, 1);
    await terapkanPerubahanRiwayatCicilan(idTrx, riwayatLama);
}

function toggleModeEditSemua() {
    isModeEditSemua = !isModeEditSemua;
    let item = seluruhTransaksi.find(t => String(t.ID) === String(idTrxDetailAktif));
    if (item) renderIsiModalDetail(item);
}

async function simpanEditSemuaDetail(idTrx) {
    let tgl = document.getElementById('editSemuaTanggal').value;
    let nama = document.getElementById('editSemuaNama').value.trim();
    let jml = Math.max(0, Number(document.getElementById('editSemuaJumlah').value.replace(/[^0-9]/g, '')) || 0);
    let ket = document.getElementById('editSemuaKeterangan').value.trim();
    let target = seluruhTransaksi.find(t => String(t.ID) === String(idTrx));
    if (!target) return;
    if (!nama) {
        await tampilkanAlert('Nama pihak tidak boleh kosong.', 'Validasi Input', '⚠️');
        return;
    }

    const akunTarget = target.Akun || akunAktif;
    mintaVerifikasiPinJikaPerlu(akunTarget, async (pin) => {
        const snap = ambilSnapshotState();
        const { totalCicil } = hitungRingkasanTransaksi(target);
        let kategoriBaru = target.Kategori;
        if (jml === 0 && !String(kategoriBaru).includes('Lunas')) {
            kategoriBaru = String(kategoriBaru).includes('Piutang') ? 'Piutang Lunas' : 'Hutang Lunas';
        }
        const jumlahAwalBaru = totalCicil === 0 ? jml : Math.max(Number(target.JumlahAwal || 0), jml + totalCicil);

        target.Tanggal = tgl;
        target.Nama = nama;
        target.Jumlah = jml;
        target.JumlahAwal = jumlahAwalBaru;
        target.Kategori = kategoriBaru;
        target.Keterangan = ket;

        renderApp();
        tutupModalDetailManual();

        await kirimPostMutasi({
            action: 'editSemuaDetail',
            id: String(idTrx),
            tanggal: tgl,
            nama: nama,
            kategori: kategoriBaru,
            jumlah: jml,
            jumlahAwal: jumlahAwalBaru,
            keterangan: ket,
            akun: akunTarget,
            pin: pin
        }, snap, 'Gagal menyimpan perubahan detail transaksi.');
    });
}

function tutupModalDetailManual() {
    document.getElementById('modalDetail').style.display = 'none';
    idTrxDetailAktif = null; isModeEditSemua = false;
}

function bukaModalPelunasan(idTrx) {
    mintaVerifikasiPinJikaPerlu(akunAktif, () => {
        document.getElementById('modalDetail').style.display = 'none';
        document.getElementById('inputHiddenIdTrx').value = String(idTrx);
        document.getElementById('tanggalPelunasanInput').value = new Date().toISOString().split('T')[0];
        document.getElementById('modalPelunasan').style.display = 'flex';
    });
}

function tutupModalPelunasan() { document.getElementById('modalPelunasan').style.display = 'none'; }

function prosesPelunasan(e) {
    e.preventDefault();
    let idTrx = document.getElementById('inputHiddenIdTrx').value;
    let tglLunas = document.getElementById('tanggalPelunasanInput').value || new Date().toISOString().split('T')[0];
    tutupModalPelunasan();

    mintaVerifikasiPinJikaPerlu(akunAktif, async (pin) => {
        const snap = ambilSnapshotState();
        if (idTrx === 'MASSAL') {
            let daftarId = Array.from(itemTerpilihSet);
            daftarId.forEach(id => {
                let t = seluruhTransaksi.find(tr => String(tr.ID) === String(id));
                if (t) terapkanPelunasanLokal(t);
            });
            itemTerpilihSet.clear();
            renderApp();
            await kirimPostMutasi({
                action: 'editKategoriBatch',
                ids: daftarId,
                sisaJumlah: 0,
                tanggalPelunasan: tglLunas,
                akun: akunAktif,
                pin: pin
            }, snap, 'Gagal melunaskan transaksi terpilih.');
        } else {
            let t = seluruhTransaksi.find(tr => String(tr.ID) === String(idTrx));
            if (!t) return;
            terapkanPelunasanLokal(t);
            const katBaru = t.Kategori;
            renderApp();
            await kirimPostMutasi({
                action: 'editKategori',
                id: String(idTrx),
                kategoriBaru: katBaru,
                sisaJumlah: 0,
                jumlahAwal: t.JumlahAwal,
                tanggalPelunasan: tglLunas,
                akun: akunAktif,
                pin: pin
            }, snap, 'Gagal menyimpan status pelunasan.');
        }
    });
}

function bukaModalPelunasanMassal() {
    if (itemTerpilihSet.size === 0) return;
    mintaVerifikasiPinJikaPerlu(akunAktif, () => {
        document.getElementById('inputHiddenIdTrx').value = 'MASSAL';
        document.getElementById('tanggalPelunasanInput').value = new Date().toISOString().split('T')[0];
        document.getElementById('modalPelunasan').style.display = 'flex';
    });
}

async function bukaModalAlihkanPiutang(daftarIdInput) {
    const ids = Array.isArray(daftarIdInput) ? daftarIdInput.map(String) : [String(daftarIdInput)];
    const itemsValid = seluruhTransaksi.filter(t =>
        (t.Akun || DEFAULT_AKUN) === akunAktif &&
        ids.includes(String(t.ID)) &&
        String(t.Kategori || '') === 'Piutang' &&
        !String(t.Kategori || '').includes('Lunas') &&
        Number(t.Jumlah) > 0
    );

    if (itemsValid.length === 0) {
        await tampilkanAlert('Pilih minimal 1 piutang yang masih berstatus Belum Lunas untuk dialihkan.', 'Pengalihan Piutang', '⚠️');
        return;
    }

    daftarSumberAlihAktif = itemsValid;
    perbaruiAutocompleteNamaPihak();
    document.getElementById('modalDetail').style.display = 'none';
    document.getElementById('namaPenerimaAlih').value = '';
    document.getElementById('tanggalAlihInput').value = new Date().toISOString().split('T')[0];
    document.getElementById('keteranganAlihInput').value = '';

    const totalAlih = itemsValid.reduce((sum, it) => sum + (Number(it.Jumlah) || 0), 0);
    document.getElementById('ringkasanSumberAlih').innerHTML = `
        <div class="font-bold text-rose-900 flex justify-between items-center pb-1 border-b border-rose-200">
            <span>Daftar Piutang Dialihkan (${itemsValid.length} item):</span>
            <span>${formatRupiah(totalAlih)}</span>
        </div>
        ${itemsValid.map(it => `
            <div class="flex justify-between items-center text-slate-800">
                <span class="truncate pr-2">• <strong>${it.Nama}</strong> (${formatTanggalIndo(it.Tanggal)})</span>
                <span class="font-bold shrink-0">${formatRupiah(it.Jumlah)}</span>
            </div>
        `).join('')}
    `;

    document.getElementById('modalAlihkanPiutang').style.display = 'flex';
    setTimeout(() => document.getElementById('namaPenerimaAlih').focus(), 20);
}

function bukaModalAlihkanPiutangMassal() {
    if (itemTerpilihSet.size === 0) return;
    bukaModalAlihkanPiutang(Array.from(itemTerpilihSet));
}

function tutupModalAlihkanPiutang() {
    document.getElementById('modalAlihkanPiutang').style.display = 'none';
    daftarSumberAlihAktif = [];
}

async function prosesAlihkanPiutang(e) {
    e.preventDefault();
    const penerima = document.getElementById('namaPenerimaAlih').value.trim();
    const tglAlih = document.getElementById('tanggalAlihInput').value || new Date().toISOString().split('T')[0];
    const ketTambahan = document.getElementById('keteranganAlihInput').value.trim();

    if (!penerima) {
        await tampilkanAlert('Masukkan nama pihak penerima / perantara.', 'Validasi Pengalihan', '⚠️');
        return;
    }
    if (!Array.isArray(daftarSumberAlihAktif) || daftarSumberAlihAktif.length === 0) {
        tutupModalAlihkanPiutang();
        return;
    }

    const itemsSnapshot = daftarSumberAlihAktif.map(it => ({
        sourceId: String(it.ID),
        namaAsal: String(it.Nama || ''),
        ketAsal: String(it.Keterangan || ''),
        nominalAlih: Math.max(0, Number(it.Jumlah) || 0)
    })).filter(x => x.nominalAlih > 0);

    if (itemsSnapshot.length === 0) return;

    mintaVerifikasiPinJikaPerlu(akunAktif, async (pin) => {
        const btn = document.getElementById('btnSubmitAlihkanPiutang');
        btn.disabled = true;
        btn.innerText = 'Menyimpan...';

        const snap = ambilSnapshotState();
        const payloadItems = [];
        const trxBaruDibuat = [];

        itemsSnapshot.forEach((src, idx) => {
            const targetRow = seluruhTransaksi.find(t => String(t.ID) === src.sourceId);
            if (targetRow) {
                const { jumlahAwal } = hitungRingkasanTransaksi(targetRow);
                targetRow.JumlahAwal = Math.max(jumlahAwal, src.nominalAlih);
                targetRow.Jumlah = 0;
                targetRow.Kategori = 'Piutang Lunas';
                targetRow.TanggalPelunasan = tglAlih;
                const catatanLunas = `Dibayar lewat ${penerima} (${tglAlih})`;
                targetRow.Keterangan = src.ketAsal ? `${src.ketAsal} • ${catatanLunas}` : catatanLunas;
            }

            const newId = `TRX-${Date.now()}-${idx + 1}-${Math.random().toString(36).slice(2, 5)}`;
            const dasarKet = `Titip bayar dari ${src.namaAsal || 'Pihak Lain'}${src.ketAsal ? ` (${src.ketAsal})` : ''}`;
            const ketBaru = ketTambahan ? `${dasarKet} • ${ketTambahan}` : dasarKet;

            const baruObj = {
                ID: newId,
                Tanggal: tglAlih,
                Nama: penerima,
                Kategori: 'Piutang',
                Jumlah: src.nominalAlih,
                JumlahAwal: src.nominalAlih,
                Keterangan: ketBaru,
                Akun: akunAktif
            };
            seluruhTransaksi.push(baruObj);
            trxBaruDibuat.push(baruObj);

            payloadItems.push({
                sourceId: src.sourceId,
                newId: newId,
                nominalAlih: src.nominalAlih,
                keteranganBaru: ketBaru
            });

            itemTerpilihSet.delete(src.sourceId);
        });

        tutupModalAlihkanPiutang();
        renderApp();

        const hasil = await kirimPostMutasi({
            action: 'alihkanPiutang',
            penerimaNama: penerima,
            tanggal: tglAlih,
            items: payloadItems,
            akun: akunAktif,
            pin: pin
        }, snap, 'Gagal menyimpan pengalihan piutang ke server.');

        btn.disabled = false;
        btn.innerText = 'Simpan Pengalihan';

        if (hasil.ok) {
            const totalDipindah = itemsSnapshot.reduce((s, x) => s + x.nominalAlih, 0);
            await tampilkanAlert(
                `${itemsSnapshot.length} piutang sebesar ${formatRupiah(totalDipindah)} berhasil dialihkan ke "${penerima}".`,
                'Pengalihan Berhasil',
                '✅'
            );
        }
    });
}

function bukaModalCicil(idTrx) {
    mintaVerifikasiPinJikaPerlu(akunAktif, () => {
        document.getElementById('modalDetail').style.display = 'none';
        document.getElementById('judulModalCicil').innerText = '💸 Form Cicil Pembayaran';
        document.getElementById('inputHiddenIdTrxCicil').value = String(idTrx);
        document.getElementById('inputHiddenNamaPihakCicil').value = '';
        document.getElementById('jumlahCicilanInput').value = '';
        document.getElementById('tanggalCicilanInput').value = new Date().toISOString().split('T')[0];
        let item = seluruhTransaksi.find(t => String(t.ID) === String(idTrx));
        if (item) document.getElementById('infoSisaTagihan').innerText = `Sisa tagihan saat ini: Rp ${Number(item.Jumlah).toLocaleString('id-ID')}`;
        document.getElementById('modalCicil').style.display = 'flex';
        setTimeout(() => document.getElementById('jumlahCicilanInput').focus(), 20);
    });
}

function bukaModalCicilGabunganPihak(namaPihak) {
    mintaVerifikasiPinJikaPerlu(akunAktif, async () => {
        const aktifPiutang = seluruhTransaksi.filter(t =>
            (t.Akun || DEFAULT_AKUN) === akunAktif &&
            String(t.Nama || '').trim().toLowerCase() === String(namaPihak).trim().toLowerCase() &&
            !String(t.Kategori || '').includes('Lunas') &&
            String(t.Kategori || '').replace(' Lunas', '') === 'Piutang' &&
            Number(t.Jumlah) > 0
        );
        const totalSisa = aktifPiutang.reduce((sum, t) => sum + (Number(t.Jumlah) || 0), 0);
        if (totalSisa <= 0) {
            await tampilkanAlert(`Tidak ada sisa piutang aktif untuk "${namaPihak}".`, 'Cicil Piutang', 'ℹ️');
            return;
        }

        document.getElementById('judulModalCicil').innerText = `💸 Cicil Total Piutang: ${namaPihak}`;
        document.getElementById('inputHiddenIdTrxCicil').value = 'GABUNGAN_PIUTANG';
        document.getElementById('inputHiddenNamaPihakCicil').value = namaPihak;
        document.getElementById('jumlahCicilanInput').value = '';
        document.getElementById('tanggalCicilanInput').value = new Date().toISOString().split('T')[0];
        document.getElementById('infoSisaTagihan').innerText = `Total sisa piutang aktif (${aktifPiutang.length} catatan): ${formatRupiah(totalSisa)}`;
        document.getElementById('modalCicil').style.display = 'flex';
        setTimeout(() => document.getElementById('jumlahCicilanInput').focus(), 20);
    });
}

function tutupModalCicil() { document.getElementById('modalCicil').style.display = 'none'; }

async function prosesCicilan(e) {
    e.preventDefault();
    let idTrx = document.getElementById('inputHiddenIdTrxCicil').value;
    let namaPihakGabungan = document.getElementById('inputHiddenNamaPihakCicil').value;
    let nominalCicil = Number(document.getElementById('jumlahCicilanInput').value.replace(/[^0-9]/g, '')) || 0;
    let tglCicil = document.getElementById('tanggalCicilanInput').value || new Date().toISOString().split('T')[0];
    if (!idTrx || nominalCicil <= 0) {
        await tampilkanAlert('Masukkan nominal cicilan lebih dari Rp 0.', 'Validasi Cicilan', '⚠️');
        return;
    }

    if (idTrx === 'GABUNGAN_PIUTANG') {
        const kandidat = seluruhTransaksi
            .filter(t =>
                (t.Akun || DEFAULT_AKUN) === akunAktif &&
                String(t.Nama || '').trim().toLowerCase() === String(namaPihakGabungan).trim().toLowerCase() &&
                !String(t.Kategori || '').includes('Lunas') &&
                String(t.Kategori || '').replace(' Lunas', '') === 'Piutang' &&
                Number(t.Jumlah) > 0
            )
            .sort((a, b) => ambilTanggalISO(a.Tanggal).localeCompare(ambilTanggalISO(b.Tanggal)) || String(a.ID).localeCompare(String(b.ID)));

        const totalTersedia = kandidat.reduce((s, x) => s + (Number(x.Jumlah) || 0), 0);
        if (kandidat.length === 0 || totalTersedia <= 0) return;

        let sisaPembayaran = Math.min(nominalCicil, totalTersedia);
        const alokasi = [];

        for (const trx of kandidat) {
            if (sisaPembayaran <= 0) break;
            const sisaTrxLama = Number(trx.Jumlah) || 0;
            const potong = Math.min(sisaTrxLama, sisaPembayaran);
            if (potong > 0) {
                alokasi.push({
                    trx,
                    potong,
                    sisaBaru: Math.max(0, sisaTrxLama - potong)
                });
                sisaPembayaran -= potong;
            }
        }

        mintaVerifikasiPinJikaPerlu(akunAktif, async (pin) => {
            const snap = ambilSnapshotState();

            alokasi.forEach(({ trx, potong, sisaBaru }) => {
                const { jumlahAwal } = hitungRingkasanTransaksi(trx);
                trx.JumlahAwal = jumlahAwal;
                trx.Jumlah = sisaBaru;
                if (sisaBaru === 0) {
                    trx.Kategori = 'Piutang Lunas';
                    trx.TanggalPelunasan = tglCicil;
                }

                const riwayatList = ambilRiwayatCicilanTrx(trx.ID).slice();
                const entry = { tanggal: tglCicil, nominal: potong, sisa: sisaBaru };
                riwayatList.push(entry);
                localStorage.setItem('riwayat_cicil_' + trx.ID, JSON.stringify(riwayatList));
                if (!riwayatCicilanServer[String(trx.ID)]) riwayatCicilanServer[String(trx.ID)] = [];
                riwayatCicilanServer[String(trx.ID)].push(entry);
            });

            tutupModalCicil();
            renderApp();
            const modalDir = document.getElementById('modalDirektori');
            if (modalDir && modalDir.style.display !== 'none') {
                bukaDetailPihak(namaPihakGabungan);
            }

            let semuaOk = true;
            for (let idx = 0; idx < alokasi.length; idx++) {
                const { trx, potong, sisaBaru } = alokasi[idx];
                const res = await kirimPostMutasi({
                    action: 'cicil',
                    id: String(trx.ID),
                    nominalCicilan: potong,
                    sisaJumlah: sisaBaru,
                    tanggal: tglCicil,
                    akun: trx.Akun || akunAktif,
                    pin: pin
                }, snap, 'Gagal menyimpan cicilan gabungan ke server.', { skipReload: true, silentError: true });
                if (!res.ok) semuaOk = false;
            }

            await muatDataDariServer(true);
            if (!semuaOk) {
                await tampilkanAlert(
                    'Sebagian atau seluruh cicilan masuk ke antrean simpan ulang. Cek badge Gagal Simpan bila perlu.',
                    'Status Sinkronisasi Cicilan',
                    '⚠️'
                );
            }
        });
        return;
    }

    let target = seluruhTransaksi.find(t => String(t.ID) === String(idTrx));
    if (!target) return;

    mintaVerifikasiPinJikaPerlu(target.Akun || akunAktif, async (pin) => {
        const snap = ambilSnapshotState();
        const { jumlahAwal } = hitungRingkasanTransaksi(target);
        target.JumlahAwal = jumlahAwal;

        let sisaBaru = Number(target.Jumlah) - nominalCicil;
        if (sisaBaru < 0) sisaBaru = 0;

        target.Jumlah = sisaBaru;
        if (sisaBaru === 0) target.Kategori = target.Kategori.includes('Piutang') ? 'Piutang Lunas' : 'Hutang Lunas';

        let riwayatList = ambilRiwayatCicilanTrx(idTrx).slice();
        const entry = { tanggal: tglCicil, nominal: nominalCicil, sisa: sisaBaru };
        riwayatList.push(entry);
        localStorage.setItem('riwayat_cicil_' + idTrx, JSON.stringify(riwayatList));
        if (!riwayatCicilanServer[String(idTrx)]) riwayatCicilanServer[String(idTrx)] = [];
        riwayatCicilanServer[String(idTrx)].push(entry);

        tutupModalCicil();
        renderApp();

        const hasil = await kirimPostMutasi({
            action: 'cicil',
            id: String(idTrx),
            nominalCicilan: nominalCicil,
            sisaJumlah: sisaBaru,
            tanggal: tglCicil,
            akun: target.Akun || akunAktif,
            pin: pin
        }, snap, 'Gagal menyimpan cicilan ke server.');

        if (!hasil.ok && !hasil.unauthorized) {
            localStorage.setItem('riwayat_cicil_' + idTrx, JSON.stringify(riwayatList));
        }
    });
}

async function simpanTransaksiOnline(event, kategori) {
    event.preventDefault();
    let rawJumlah = Number(document.getElementById(kategori === 'Piutang' ? 'jumlahPiutang' : 'jumlahHutang').value.replace(/[^0-9]/g, '')) || 0;
    let tanggal = document.getElementById(kategori === 'Piutang' ? 'tanggalPiutang' : 'tanggalHutang').value;
    let nama = document.getElementById(kategori === 'Piutang' ? 'namaPiutang' : 'namaHutang').value.trim();
    let ket = document.getElementById(kategori === 'Piutang' ? 'keteranganPiutang' : 'keteranganHutang').value.trim();
    let btn = document.getElementById(kategori === 'Piutang' ? 'btnSubmitPiutang' : 'btnSubmitHutang');
    const formEl = document.getElementById(kategori === 'Piutang' ? 'formPiutang' : 'formHutang');

    if (!nama || rawJumlah <= 0) {
        await tampilkanAlert('Lengkapi nama pihak dan nominal transaksi.', 'Validasi Form', '⚠️');
        return;
    }

    mintaVerifikasiPinJikaPerlu(akunAktif, async (pin) => {
        const snap = ambilSnapshotState();
        const labelAwal = kategori === 'Piutang' ? 'Simpan Piutang' : 'Simpan Hutang';
        btn.innerText = 'Menyimpan...';
        btn.disabled = true;

        const trxBaru = {
            ID: 'TRX-' + Date.now(),
            Tanggal: tanggal,
            Nama: nama,
            Kategori: kategori,
            Jumlah: rawJumlah,
            JumlahAwal: rawJumlah,
            Keterangan: ket,
            Akun: akunAktif
        };
        seluruhTransaksi.push(trxBaru);
        renderApp();

        const hasil = await kirimPostMutasi({
            action: 'tambah',
            id: trxBaru.ID,
            tanggal: tanggal,
            nama: nama,
            kategori: kategori,
            jumlah: rawJumlah,
            keterangan: ket,
            akun: akunAktif,
            pin: pin
        }, snap, `Gagal menyimpan ${kategori.toLowerCase()} baru.`);

        btn.innerText = labelAwal;
        btn.disabled = false;

        if (hasil.ok) {
            formEl.reset();
            tutupForm();
        }
    });
}

async function hapusDataOnline(idTrx) {
    const yakin = await tampilkanConfirm(
        'Transaksi dan riwayat cicilan terkait akan dihapus secara permanen dari server. Lanjutkan?',
        {
            judul: 'Hapus Transaksi',
            ikon: '🗑️',
            teksOk: 'Ya, Hapus',
            bahaya: true
        }
    );
    if (!yakin) return;

    mintaVerifikasiPinJikaPerlu(akunAktif, async (pin) => {
        const snap = ambilSnapshotState();
        document.getElementById('modalDetail').style.display = 'none';
        seluruhTransaksi = seluruhTransaksi.filter(t => String(t.ID) !== String(idTrx));
        delete riwayatCicilanServer[String(idTrx)];
        itemTerpilihSet.delete(idTrx);
        renderApp();
        localStorage.removeItem('riwayat_cicil_' + idTrx);

        const hasil = await kirimPostMutasi({
            action: 'hapus',
            id: String(idTrx),
            akun: akunAktif,
            pin: pin
        }, snap, 'Gagal menghapus transaksi di server.');

        if (!hasil.ok && !hasil.unauthorized && snap.riwayat[String(idTrx)]) {
            localStorage.setItem('riwayat_cicil_' + idTrx, JSON.stringify(snap.riwayat[String(idTrx)]));
        }
    });
}

async function hapusMassal() {
    if (itemTerpilihSet.size === 0) return;
    const jumlahItem = itemTerpilihSet.size;
    const yakin = await tampilkanConfirm(
        `Hapus ${jumlahItem} transaksi terpilih secara permanen?`,
        {
            judul: 'Hapus Massal',
            ikon: '🗑️',
            teksOk: `Hapus (${jumlahItem})`,
            bahaya: true
        }
    );
    if (!yakin) return;

    mintaVerifikasiPinJikaPerlu(akunAktif, async (pin) => {
        const snap = ambilSnapshotState();
        let ids = Array.from(itemTerpilihSet);
        seluruhTransaksi = seluruhTransaksi.filter(t => !ids.includes(String(t.ID)));
        itemTerpilihSet.clear();
        renderApp();
        ids.forEach(id => {
            delete riwayatCicilanServer[String(id)];
            localStorage.removeItem('riwayat_cicil_' + id);
        });

        const hasil = await kirimPostMutasi({
            action: 'hapusBatch',
            ids: ids,
            akun: akunAktif,
            pin: pin
        }, snap, 'Gagal menghapus transaksi terpilih di server.');

        if (!hasil.ok && !hasil.unauthorized) {
            ids.forEach(id => {
                if (snap.riwayat[String(id)]) {
                    localStorage.setItem('riwayat_cicil_' + id, JSON.stringify(snap.riwayat[String(id)]));
                }
            });
        }
    });
}
