function bukaModalDirektoriPihak() {
    kataKunciDirektori = '';
    renderDaftarPihak();
    document.getElementById('modalDirektori').style.display = 'flex';
}

function tutupModalDirektori() {
    document.getElementById('modalDirektori').style.display = 'none';
}

function aturPencarianDirektori(nilai) {
    kataKunciDirektori = String(nilai || '').trim().toLowerCase();
    renderDaftarPihak(true);
}

function kumpulkanRekapPihakAkun() {
    const transaksiAkunIni = seluruhTransaksi.filter(item => (item.Akun || DEFAULT_AKUN) === akunAktif);
    const petaPihak = {};

    transaksiAkunIni.forEach(item => {
        const namaAsli = String(item.Nama || '').trim();
        if (!namaAsli) return;
        const kunci = namaAsli.toLowerCase();

        if (!petaPihak[kunci]) {
            petaPihak[kunci] = {
                nama: namaAsli,
                totalPiutangAktif: 0,
                totalHutangAktif: 0,
                totalAwalPiutang: 0,
                totalAwalHutang: 0,
                totalCicil: 0,
                jumlahTransaksi: 0,
                keteranganList: [],
                listTrx: []
            };
        }

        const info = petaPihak[kunci];
        if (!info.nama && namaAsli) info.nama = namaAsli;

        const isLunas = String(item.Kategori || '').includes('Lunas');
        const kategoriAsli = String(item.Kategori || '').replace(' Lunas', '');
        const { totalCicil, jumlahAwal, sisa } = hitungRingkasanTransaksi(item);

        info.jumlahTransaksi++;
        info.listTrx.push(item);
        info.totalCicil += totalCicil;
        if (item.Keterangan) info.keteranganList.push(String(item.Keterangan).toLowerCase());

        if (kategoriAsli === 'Piutang') {
            info.totalAwalPiutang += jumlahAwal;
            if (!isLunas) info.totalPiutangAktif += sisa;
        } else if (kategoriAsli === 'Hutang') {
            info.totalAwalHutang += jumlahAwal;
            if (!isLunas) info.totalHutangAktif += sisa;
        }
    });

    return Object.values(petaPihak).map(info => {
        const posisiBersih = info.totalPiutangAktif - info.totalHutangAktif;
        return { ...info, posisiBersih };
    });
}

function renderDaftarPihak(pertahankanFokusCari = false) {
    document.getElementById('judulModalDirektori').innerText = "👥 Direktori Pihak / Pelanggan";
    const container = document.getElementById('isiDirektoriPihak');

    const semuaPihak = kumpulkanRekapPihakAkun().sort((a, b) => a.nama.localeCompare(b.nama, 'id'));
    const pihakTersaring = kataKunciDirektori
        ? semuaPihak.filter(info =>
            info.nama.toLowerCase().includes(kataKunciDirektori) ||
            info.keteranganList.some(ket => ket.includes(kataKunciDirektori))
        )
        : semuaPihak;

    let html = `
        <div class="relative flex items-center">
            <span class="absolute left-3 text-xs text-slate-400 pointer-events-none">🔎</span>
            <input type="text" id="inputCariDirektori" value="${kataKunciDirektori.replace(/"/g, '&quot;')}" oninput="aturPencarianDirektori(this.value)" placeholder="Cari nama pihak atau keterangan..." class="w-full pl-8 pr-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm outline-none focus:border-blue-500">
        </div>
    `;

    if (pihakTersaring.length === 0) {
        const pesan = kataKunciDirektori
            ? `Tidak ada pihak yang cocok dengan "${kataKunciDirektori}".`
            : 'Belum ada data pihak/pelanggan yang tercatat di akun ini.';
        html += `<p class="text-center text-slate-400 italic py-6 text-xs">${pesan}</p>`;
        container.innerHTML = html;
        if (pertahankanFokusCari) {
            const inp = document.getElementById('inputCariDirektori');
            if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
        }
        return;
    }

    html += `
        <p class="text-xs text-slate-500">Klik nama pihak untuk melihat rincian transaksi, mencicil total piutang, atau melihat riwayat cicilannya:</p>
        <div class="space-y-2.5">
    `;

    pihakTersaring.forEach(info => {
        const totalAwalGabungan = info.totalAwalPiutang + info.totalAwalHutang;
        let labelBersih = 'Seimbang / Lunas';
        let warnaBersih = 'text-emerald-700 bg-emerald-50 border-emerald-200';
        if (info.posisiBersih > 0) {
            labelBersih = `Piutang Bersih: ${formatRupiah(info.posisiBersih)}`;
            warnaBersih = 'text-rose-700 bg-rose-50 border-rose-200';
        } else if (info.posisiBersih < 0) {
            labelBersih = `Hutang Bersih: ${formatRupiah(Math.abs(info.posisiBersih))}`;
            warnaBersih = 'text-blue-700 bg-blue-50 border-blue-200';
        }

        html += `
            <div onclick="bukaDetailPihak('${info.nama.replace(/'/g, "\'")}')" class="bg-slate-50 hover:bg-blue-50/50 border border-slate-200 hover:border-blue-300 p-3.5 rounded-xl transition cursor-pointer space-y-2">
                <div class="flex items-start justify-between gap-3">
                    <div class="min-w-0">
                        <h4 class="font-bold text-slate-900 text-sm truncate">👤 ${info.nama}</h4>
                        <p class="text-[11px] text-slate-500">${info.jumlahTransaksi} transaksi • Awal: ${formatRupiah(totalAwalGabungan)} • Cicil: ${formatRupiah(info.totalCicil)}</p>
                    </div>
                    <span class="text-[11px] font-bold px-2.5 py-1 rounded-lg border shrink-0 ${warnaBersih}">${labelBersih}</span>
                </div>
                <div class="flex flex-wrap gap-2 text-xs pt-1 border-t border-slate-200/70">
                    <span class="font-semibold text-rose-700">Piutang Aktif: ${formatRupiah(info.totalPiutangAktif)}</span>
                    <span class="text-slate-300">•</span>
                    <span class="font-semibold text-blue-700">Hutang Aktif: ${formatRupiah(info.totalHutangAktif)}</span>
                </div>
            </div>
        `;
    });

    html += `</div>`;
    container.innerHTML = html;

    if (pertahankanFokusCari) {
        const inp = document.getElementById('inputCariDirektori');
        if (inp) {
            inp.focus();
            inp.setSelectionRange(inp.value.length, inp.value.length);
        }
    }
}

function susunRingkasanPihakWA(namaPihak, dataPihak) {
    const baris = [
        `*RINGKASAN PIHAK: ${namaPihak}*`,
        `Akun: ${akunAktif}`,
        `Total Awal: ${formatRupiah(dataPihak.awalPiutang + dataPihak.awalHutang)}`,
        `Sudah Dicicil: ${formatRupiah(dataPihak.totalCicilPihak)}`,
        `Piutang Aktif: *${formatRupiah(dataPihak.sisaPiutang)}*`,
        `Hutang Aktif: *${formatRupiah(dataPihak.sisaHutang)}*`,
        `Posisi Bersih: *${dataPihak.teksPosisi}*`
    ];

    const aktifTrx = dataPihak.transaksiPihak.filter(t => !String(t.Kategori || '').includes('Lunas'));
    if (aktifTrx.length > 0) {
        baris.push(``);
        baris.push(`*Tagihan Aktif:*`);
        aktifTrx.forEach(tr => {
            const katDasar = String(tr.Kategori || '').replace(' Lunas', '');
            const ketLabel = tr.Keterangan ? ` (${tr.Keterangan})` : '';
            const { sisa } = hitungRingkasanTransaksi(tr);
            baris.push(`- [${formatTanggalIndo(tr.Tanggal)}] ${katDasar}: ${formatRupiah(sisa)}${ketLabel}`);
        });
    }

    return baris.join('\n').trim();
}

function ambilDataDetailPihak(namaPihak) {
    const transaksiPihak = seluruhTransaksi.filter(item =>
        (item.Akun || DEFAULT_AKUN) === akunAktif &&
        (item.Nama || "").trim().toLowerCase() === namaPihak.toLowerCase()
    );

    let awalPiutang = 0, awalHutang = 0, sisaPiutang = 0, sisaHutang = 0, totalCicilPihak = 0;
    const cicilanGabungan = [];

    transaksiPihak.forEach(item => {
        const isLunas = String(item.Kategori || '').includes('Lunas');
        const kategoriAsli = String(item.Kategori || '').replace(' Lunas', '');
        const { riwayatCicil, totalCicil, jumlahAwal, sisa } = hitungRingkasanTransaksi(item);
        totalCicilPihak += totalCicil;

        if (kategoriAsli === 'Piutang') {
            awalPiutang += jumlahAwal;
            if (!isLunas) sisaPiutang += sisa;
        } else if (kategoriAsli === 'Hutang') {
            awalHutang += jumlahAwal;
            if (!isLunas) sisaHutang += sisa;
        }

        riwayatCicil.forEach((r, idx) => {
            cicilanGabungan.push({
                tanggal: r.tanggal || item.Tanggal || '',
                nominal: Number(r.nominal || 0),
                kategori: kategoriAsli,
                keterangan: item.Keterangan || '',
                trxId: item.ID,
                cicilIdx: idx
            });
        });
    });

    cicilanGabungan.sort((a, b) => ambilTanggalISO(a.tanggal).localeCompare(ambilTanggalISO(b.tanggal)));

    const posisiBersih = sisaPiutang - sisaHutang;
    const teksPosisi = posisiBersih > 0
        ? `Piutang Bersih ${formatRupiah(posisiBersih)}`
        : (posisiBersih < 0 ? `Hutang Bersih ${formatRupiah(Math.abs(posisiBersih))}` : 'Seimbang / Lunas');

    return {
        transaksiPihak,
        awalPiutang,
        awalHutang,
        sisaPiutang,
        sisaHutang,
        totalCicilPihak,
        cicilanGabungan,
        posisiBersih,
        teksPosisi
    };
}

async function salinRingkasanPihak(namaPihak) {
    const dataPihak = ambilDataDetailPihak(namaPihak);
    const teks = susunRingkasanPihakWA(namaPihak, dataPihak);
    if (navigator.clipboard && navigator.clipboard.writeText) {
        try {
            await navigator.clipboard.writeText(teks);
            await tampilkanAlert(`Ringkasan "${namaPihak}" berhasil disalin ke clipboard.`, 'Berhasil Disalin', '📋');
            return;
        } catch (e) {}
    }
    const helper = document.createElement('textarea');
    helper.value = teks;
    document.body.appendChild(helper);
    helper.select();
    document.execCommand('copy');
    document.body.removeChild(helper);
    await tampilkanAlert(`Ringkasan "${namaPihak}" berhasil disalin.`, 'Berhasil Disalin', '📋');
}

function kirimRingkasanPihakWA(namaPihak) {
    const dataPihak = ambilDataDetailPihak(namaPihak);
    const teks = susunRingkasanPihakWA(namaPihak, dataPihak);
    const url = `https://wa.me/?text=${encodeURIComponent(teks)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
}

function bukaDetailPihak(namaPihak) {
    document.getElementById('judulModalDirektori').innerText = `📂 Riwayat: ${namaPihak}`;
    let container = document.getElementById('isiDirektoriPihak');

    const {
        transaksiPihak,
        awalPiutang,
        awalHutang,
        sisaPiutang,
        sisaHutang,
        totalCicilPihak,
        cicilanGabungan,
        teksPosisi
    } = ambilDataDetailPihak(namaPihak);

    const namaAman = namaPihak.replace(/'/g, "\'");

    let html = `
        <div class="flex flex-wrap items-center justify-between gap-2 mb-2">
            <button type="button" onclick="renderDaftarPihak()" class="text-xs font-bold text-blue-600 hover:underline inline-flex items-center gap-1 cursor-pointer">
                ← Kembali ke Daftar Pihak
            </button>
            <div class="flex items-center gap-1.5 flex-wrap">
                ${sisaPiutang > 0 ? `<button type="button" onclick="bukaModalCicilGabunganPihak('${namaAman}')" class="bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-bold px-2.5 py-1.5 rounded-lg cursor-pointer">💸 Cicil Total Piutang</button>` : ''}
                <button type="button" onclick="salinRingkasanPihak('${namaAman}')" class="bg-slate-800 hover:bg-slate-900 text-white text-[11px] font-semibold px-2.5 py-1.5 rounded-lg cursor-pointer">📋 Salin Ringkasan</button>
                <button type="button" onclick="kirimRingkasanPihakWA('${namaAman}')" class="bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold px-2.5 py-1.5 rounded-lg cursor-pointer">💬 Kirim WA</button>
            </div>
        </div>
        <div class="bg-slate-50 border border-slate-200 rounded-xl p-3 mb-3 grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
            <div><span class="text-slate-500 block text-[10px]">Total Awal</span><span class="font-bold text-slate-900">${formatRupiah(awalPiutang + awalHutang)}</span></div>
            <div><span class="text-slate-500 block text-[10px]">Sudah Dicicil</span><span class="font-bold text-amber-700">${formatRupiah(totalCicilPihak)}</span></div>
            <div><span class="text-slate-500 block text-[10px]">Sisa Aktif</span><span class="font-bold text-rose-700">P: ${formatRupiah(sisaPiutang)}</span><span class="font-bold text-blue-700 block">H: ${formatRupiah(sisaHutang)}</span></div>
            <div><span class="text-slate-500 block text-[10px]">Posisi Bersih</span><span class="font-bold text-slate-900">${teksPosisi}</span></div>
        </div>
    `;

    if (cicilanGabungan.length > 0) {
        html += `
            <div class="bg-amber-50/60 border border-amber-200 rounded-xl p-3 mb-3 space-y-1.5">
                <div class="flex items-center justify-between text-xs">
                    <span class="font-bold text-amber-900">📜 Riwayat Cicilan Gabungan (Kronologis)</span>
                    <span class="font-bold text-amber-800">${formatRupiah(totalCicilPihak)}</span>
                </div>
                <div class="space-y-1 max-h-40 overflow-y-auto">
        `;
        cicilanGabungan.forEach((c, idx) => {
            const ketInfo = c.keterangan ? ` • ${c.keterangan}` : '';
            html += `
                <div class="bg-white/90 border border-amber-100 px-2.5 py-1.5 rounded-lg flex justify-between items-center gap-2 text-[11px]">
                    <span class="text-slate-700 truncate min-w-0">#${idx + 1} • ${formatTanggalIndo(c.tanggal)} (${c.kategori}${ketInfo})</span>
                    <div class="flex items-center gap-1.5 shrink-0">
                        <span class="font-bold text-amber-700">+${formatRupiah(c.nominal)}</span>
                        <button type="button" onclick="editCicilanItem('${c.trxId}', ${c.cicilIdx})" class="bg-amber-100 hover:bg-amber-200 text-amber-800 font-bold px-1.5 py-0.5 rounded text-[10px] cursor-pointer">Edit</button>
                        <button type="button" onclick="hapusCicilanItem('${c.trxId}', ${c.cicilIdx})" class="bg-rose-100 hover:bg-rose-200 text-rose-700 font-bold px-1.5 py-0.5 rounded text-[10px] cursor-pointer">Hapus</button>
                    </div>
                </div>
            `;
        });
        html += `</div></div>`;
    }

    html += `<div class="space-y-3">`;

    transaksiPihak.forEach(item => {
        let isLunas = item.Kategori.includes('Lunas');
        let kategoriAsli = item.Kategori.replace(' Lunas', '');
        let tglFmt = formatTanggalIndo(item.Tanggal);
        const { riwayatCicil, jumlahAwal, sisa } = hitungRingkasanTransaksi(item);

        html += `
            <div class="bg-white border ${isLunas ? 'border-emerald-300 bg-emerald-50/20' : 'border-slate-300'} p-3.5 rounded-xl shadow-xs space-y-2">
                <div class="flex justify-between items-center text-xs">
                    <span class="font-bold text-slate-800">📅 ${tglFmt} — <span class="bg-slate-100 px-2 py-0.5 rounded">${kategoriAsli}</span></span>
                    <span class="font-bold ${isLunas ? 'text-emerald-700' : 'text-rose-700'}">${isLunas ? 'Lunas' : 'Belum Lunas'}</span>
                </div>
                <div class="flex justify-between items-center text-xs text-slate-600">
                    <span>Nominal Awal:</span>
                    <span class="font-semibold text-slate-800">${formatRupiah(jumlahAwal)}</span>
                </div>
                <div class="flex justify-between items-center text-sm">
                    <span class="text-slate-600 text-xs">Sisa Tagihan:</span>
                    <span class="font-black text-slate-900">${formatRupiah(sisa)}</span>
                </div>
                ${item.Keterangan ? `<div class="text-xs text-slate-500 italic">Ket: ${item.Keterangan}</div>` : ''}
        `;

        if (riwayatCicil.length > 0) {
            html += `<div class="mt-2 pt-2 border-t border-slate-100 space-y-1"><p class="text-[10px] font-bold text-slate-400 uppercase">Riwayat Cicilan:</p>`;
            riwayatCicil.forEach((r, idx) => {
                html += `<div class="text-[11px] flex justify-between items-center gap-2 text-slate-600 bg-slate-50 px-2 py-1 rounded">
                    <span class="truncate">Cicil ke-${idx+1} (${formatTanggalIndo(r.tanggal)})</span>
                    <div class="flex items-center gap-1.5 shrink-0">
                        <span class="font-bold text-amber-600">+Rp ${Number(r.nominal).toLocaleString('id-ID')}</span>
                        <button type="button" onclick="editCicilanItem('${item.ID}', ${idx})" class="bg-amber-100 hover:bg-amber-200 text-amber-800 font-bold px-1.5 py-0.5 rounded text-[10px] cursor-pointer">Edit</button>
                        <button type="button" onclick="hapusCicilanItem('${item.ID}', ${idx})" class="bg-rose-100 hover:bg-rose-200 text-rose-700 font-bold px-1.5 py-0.5 rounded text-[10px] cursor-pointer">Hapus</button>
                    </div>
                </div>`;
            });
            html += `</div>`;
        }

        html += `
                <div class="pt-2 flex justify-end gap-1.5 border-t border-slate-100">
                    <button type="button" onclick="tutupModalDirektori(); bukaDetailTransaksi('${item.ID}')" class="bg-slate-800 hover:bg-black text-white text-[11px] font-bold px-3 py-1.5 rounded-lg cursor-pointer">Buka Detail Trx</button>
                </div>
            </div>
        `;
    });

    html += `</div>`;
    container.innerHTML = html;
}