function formatInputRupiah(input) {
    let angkaBersih = input.value.replace(/[^0-9]/g, '');
    if (angkaBersih === '') { input.value = ''; return; }
    input.value = `Rp ${Number(angkaBersih).toLocaleString('id-ID')}`;
}

function formatRupiah(angka) {
    return `Rp ${Number(angka || 0).toLocaleString('id-ID')}`;
}

function formatTanggalIndo(tanggalStr) {
    if (!tanggalStr) return '-';
    let d = new Date(tanggalStr);
    if (isNaN(d.getTime())) return tanggalStr;
    return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
}

function ambilTanggalISO(tanggalStr) {
    if (!tanggalStr) return '';
    const str = String(tanggalStr).trim();
    if (/^\d{4}-\d{2}-\d{2}/.test(str)) return str.slice(0, 10);
    const d = new Date(str);
    if (isNaN(d.getTime())) return '';
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function ambilRiwayatCicilanTrx(idTrx) {
    const key = 'riwayat_cicil_' + idTrx;
    const serverData = riwayatCicilanServer[String(idTrx)];
    if (sudahSinkronServer) {
        const normalServer = Array.isArray(serverData) ? serverData : [];
        if (normalServer.length > 0) {
            localStorage.setItem(key, JSON.stringify(normalServer));
        } else {
            localStorage.removeItem(key);
        }
        return normalServer;
    }
    const localData = JSON.parse(localStorage.getItem(key) || '[]');
    return Array.isArray(localData) ? localData : [];
}

function hitungRingkasanTransaksi(item) {
    const riwayatCicil = ambilRiwayatCicilanTrx(item.ID);
    const totalCicil = riwayatCicil.reduce((sum, r) => sum + Number(r.nominal || 0), 0);
    const isLunas = String(item.Kategori || '').includes('Lunas');
    const sisa = isLunas ? 0 : Math.max(0, Number(item.Jumlah) || 0);
    const jumlahAwal = item.JumlahAwal !== undefined && item.JumlahAwal !== null && item.JumlahAwal !== ''
        ? Number(item.JumlahAwal) || 0
        : (sisa + totalCicil);
    return { riwayatCicil, totalCicil, jumlahAwal, sisa };
}

function terapkanPelunasanLokal(item) {
    if (!item) return;
    const { jumlahAwal } = hitungRingkasanTransaksi(item);
    item.JumlahAwal = jumlahAwal;
    item.Jumlah = 0;
    item.Kategori = String(item.Kategori || '').includes('Piutang') ? 'Piutang Lunas' : 'Hutang Lunas';
}

function ambilDataTerfilterTabel() {
    const transaksiAkunIni = seluruhTransaksi.filter(item => (item.Akun || DEFAULT_AKUN) === akunAktif);
    const list = transaksiAkunIni.filter(item => {
        if (statusFilter === 'Piutang' && item.Kategori !== 'Piutang') return false;
        if (statusFilter === 'Hutang' && item.Kategori !== 'Hutang') return false;
        if (statusFilter === 'Lunas' && !item.Kategori.includes('Lunas')) return false;

        if (kataKunciTabel) {
            const namaCocok = String(item.Nama || '').toLowerCase().includes(kataKunciTabel);
            const ketCocok = String(item.Keterangan || '').toLowerCase().includes(kataKunciTabel);
            if (!namaCocok && !ketCocok) return false;
        }
        return true;
    });

    list.sort((a, b) => {
        let tA = new Date(a.Tanggal).getTime() || 0, tB = new Date(b.Tanggal).getTime() || 0;
        let idA = String(a.ID || ''), idB = String(b.ID || '');
        if (currentSort === 'date-desc') return (tB !== tA) ? tB - tA : idB.localeCompare(idA);
        if (currentSort === 'date-asc') return (tA !== tB) ? tA - tB : idA.localeCompare(idB);
        if (currentSort === 'input-desc') return idB.localeCompare(idA);
        return idA.localeCompare(idB);
    });

    return list;
}
