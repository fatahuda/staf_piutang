function bukaModalLaporanWA() {
    const tglMulaiEl = document.getElementById('tglMulaiWA');
    const tglAkhirEl = document.getElementById('tglAkhirWA');
    const hariIni = new Date().toISOString().split('T')[0];

    if (!tglMulaiEl.value) tglMulaiEl.value = hariIni;
    if (!tglAkhirEl.value) tglAkhirEl.value = hariIni;

    toggleRentangTanggalWA(false);
    perbaruiPreviewLaporanWA();
    document.getElementById('modalLaporanWA').style.display = 'flex';
}

function tutupModalLaporanWA() {
    document.getElementById('modalLaporanWA').style.display = 'none';
}

function toggleRentangTanggalWA(updatePreview = true) {
    const mode = document.getElementById('modeRentangWA').value;
    const wrapper = document.getElementById('wrapperRentangTanggalWA');
    if (mode === 'rentang') {
        wrapper.classList.remove('hidden');
    } else {
        wrapper.classList.add('hidden');
    }
    if (updatePreview) perbaruiPreviewLaporanWA();
}

function susunTeksLaporanWA() {
    const jenis = document.getElementById('jenisLaporanWA').value;
    const modeStatus = document.getElementById('statusLaporanWA').value;
    const modeRincian = document.getElementById('rincianLaporanWA').value;
    const modeRentang = document.getElementById('modeRentangWA').value;
    let tglMulai = document.getElementById('tglMulaiWA').value;
    let tglAkhir = document.getElementById('tglAkhirWA').value;

    if (modeRentang === 'rentang' && tglMulai && tglAkhir && tglMulai > tglAkhir) {
        const temp = tglMulai;
        tglMulai = tglAkhir;
        tglAkhir = temp;
    }

    const transaksiAkun = seluruhTransaksi.filter(
        item => (item.Akun || DEFAULT_AKUN) === akunAktif
    ).filter(item => {
        if (modeRentang !== 'rentang') return true;
        const tglItem = ambilTanggalISO(item.Tanggal);
        if (!tglItem) return false;
        if (tglMulai && tglItem < tglMulai) return false;
        if (tglAkhir && tglItem > tglAkhir) return false;
        return true;
    }).filter(item => {
        const isLunas = String(item.Kategori || '').includes('Lunas');
        if (modeStatus === 'belum_lunas') return !isLunas;
        if (modeStatus === 'hanya_lunas') return isLunas;
        return true;
    });

    const rekapPiutang = {};
    const rekapHutang = {};
    const detailPiutang = [];
    const detailHutang = [];
    let totalPiutang = 0;
    let totalHutang = 0;

    transaksiAkun.forEach(item => {
        const kat = String(item.Kategori || '');
        const isLunas = kat.includes('Lunas');
        const katDasar = kat.replace(' Lunas', '');
        const nama = String(item.Nama || '').trim() || 'Tanpa Nama';
        const { jumlahAwal, sisa } = hitungRingkasanTransaksi(item);
        const nilaiTampil = modeStatus === 'hanya_lunas' ? jumlahAwal : sisa;

        if (katDasar === 'Piutang') {
            totalPiutang += nilaiTampil;
            rekapPiutang[nama] = (rekapPiutang[nama] || 0) + nilaiTampil;
            detailPiutang.push({
                tanggal: item.Tanggal,
                nama,
                nominal: nilaiTampil,
                keterangan: item.Keterangan || '',
                isLunas
            });
        } else if (katDasar === 'Hutang') {
            totalHutang += nilaiTampil;
            rekapHutang[nama] = (rekapHutang[nama] || 0) + nilaiTampil;
            detailHutang.push({
                tanggal: item.Tanggal,
                nama,
                nominal: nilaiTampil,
                keterangan: item.Keterangan || '',
                isLunas
            });
        }
    });

    const judulJenis = jenis === 'piutang'
        ? 'LAPORAN PIUTANG'
        : (jenis === 'hutang' ? 'LAPORAN HUTANG' : 'LAPORAN HUTANG & PIUTANG');

    const labelStatus = modeStatus === 'belum_lunas'
        ? 'Belum Lunas'
        : (modeStatus === 'hanya_lunas' ? 'Lunas' : 'Semua Status');

    const labelPeriode = modeRentang === 'rentang'
        ? `${formatTanggalIndo(tglMulai)} s.d. ${formatTanggalIndo(tglAkhir)}`
        : 'Semua';

    const baris = [
        `*${judulJenis}*`,
        `Akun: ${akunAktif}`,
        `Status: ${labelStatus}`,
        `Periode: ${labelPeriode}`,
        ``
    ];

    const tambahBlok = (labelTotal, totalNilai, petaPihak, listRinci) => {
        baris.push(`${labelTotal}: *${formatRupiah(totalNilai)}*`);
        if (modeRincian === 'rinci') {
            if (listRinci.length === 0) {
                baris.push(`- Tidak ada data`);
            } else {
                const urutRinci = [...listRinci].sort((a, b) =>
                    ambilTanggalISO(a.tanggal).localeCompare(ambilTanggalISO(b.tanggal))
                );
                urutRinci.forEach(tr => {
                    const tglLabel = formatTanggalIndo(tr.tanggal);
                    const ketLabel = tr.keterangan ? ` (${tr.keterangan})` : '';
                    const statusLabel = modeStatus === 'termasuk_lunas'
                        ? (tr.isLunas ? ' [Lunas]' : ' [Belum Lunas]')
                        : '';
                    baris.push(`- [${tglLabel}] ${tr.nama}: ${formatRupiah(tr.nominal)}${ketLabel}${statusLabel}`);
                });
            }
        } else {
            const daftarNama = Object.keys(petaPihak).sort((a, b) => a.localeCompare(b, 'id'));
            if (daftarNama.length === 0) {
                baris.push(`- Tidak ada data`);
            } else {
                daftarNama.forEach(nama => {
                    baris.push(`- ${nama}: ${formatRupiah(petaPihak[nama])}`);
                });
            }
        }
    };

    if (jenis === 'piutang') {
        tambahBlok('Total Piutang', totalPiutang, rekapPiutang, detailPiutang);
    } else if (jenis === 'hutang') {
        tambahBlok('Total Hutang', totalHutang, rekapHutang, detailHutang);
    } else {
        tambahBlok('Total Piutang', totalPiutang, rekapPiutang, detailPiutang);
        baris.push(``);
        tambahBlok('Total Hutang', totalHutang, rekapHutang, detailHutang);
    }

    return baris.join('\n').trim();
}

function perbaruiPreviewLaporanWA() {
    const textarea = document.getElementById('teksPreviewWA');
    if (!textarea) return;
    textarea.value = susunTeksLaporanWA();
}

async function salinTeksLaporanWA() {
    const teks = susunTeksLaporanWA();
    document.getElementById('teksPreviewWA').value = teks;
    if (navigator.clipboard && navigator.clipboard.writeText) {
        try {
            await navigator.clipboard.writeText(teks);
            await tampilkanAlert('Teks laporan WA berhasil disalin ke clipboard.', 'Berhasil Disalin', '📋');
            return;
        } catch (e) {}
    }
    salinManualFallback(teks);
    await tampilkanAlert('Teks laporan WA berhasil disalin.', 'Berhasil Disalin', '📋');
}

function salinManualFallback(teks) {
    const ta = document.getElementById('teksPreviewWA');
    ta.value = teks;
    ta.focus();
    ta.select();
    document.execCommand('copy');
}

function kirimKeWhatsApp() {
    const teks = susunTeksLaporanWA();
    document.getElementById('teksPreviewWA').value = teks;
    const url = `https://wa.me/?text=${encodeURIComponent(teks)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
}
