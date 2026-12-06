function buatNamaFileEkspor(ext) {
    const slugAkun = String(akunAktif || DEFAULT_AKUN)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '') || 'akun';
    const slugFilter = String(statusFilter || 'semua').toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const tgl = new Date().toISOString().split('T')[0];
    return `buku-kas-${slugAkun}-${slugFilter}-${tgl}.${ext}`;
}

function unduhKontenFile(konten, mimeType, namaFile) {
    const blob = new Blob([konten], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = namaFile;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 500);
}

function escapeCSV(val) {
    const str = String(val === undefined || val === null ? '' : val);
    return `"${str.replace(/"/g, '""')}"`;
}

function escapeXML(val) {
    return String(val === undefined || val === null ? '' : val)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&apos;');
}

async function eksporDataCSV() {
    tutupSettingsPopup();
    const rowsData = ambilDataTerfilterTabel();
    if (rowsData.length === 0) {
        await tampilkanAlert('Tidak ada data transaksi pada filter aktif untuk diekspor.', 'Ekspor Dibatalkan', 'ℹ️');
        return;
    }

    const header = ['ID', 'Tanggal', 'Nama Pihak', 'Kategori', 'Jumlah Awal', 'Sisa Jumlah', 'Keterangan', 'Akun'];
    const lines = [header.map(escapeCSV).join(',')];

    rowsData.forEach(item => {
        const { jumlahAwal, sisa } = hitungRingkasanTransaksi(item);
        lines.push([
            item.ID || '',
            ambilTanggalISO(item.Tanggal) || item.Tanggal || '',
            item.Nama || '',
            item.Kategori || '',
            jumlahAwal,
            sisa,
            item.Keterangan || '',
            item.Akun || akunAktif
        ].map(escapeCSV).join(','));
    });

    unduhKontenFile('\uFEFF' + lines.join('\r\n'), 'text/csv;charset=utf-8;', buatNamaFileEkspor('csv'));
    await tampilkanAlert(`Berhasil mengekspor ${rowsData.length} transaksi ke format CSV.`, 'Ekspor CSV Berhasil', '📄');
}

async function eksporDataExcel() {
    tutupSettingsPopup();
    const rowsData = ambilDataTerfilterTabel();
    if (rowsData.length === 0) {
        await tampilkanAlert('Tidak ada data transaksi pada filter aktif untuk diekspor.', 'Ekspor Dibatalkan', 'ℹ️');
        return;
    }

    let totalPiutangAktif = 0;
    let totalHutangAktif = 0;

    const barisXML = rowsData.map(item => {
        const { jumlahAwal, sisa } = hitungRingkasanTransaksi(item);
        const kat = String(item.Kategori || '');
        if (!kat.includes('Lunas')) {
            if (kat === 'Piutang') totalPiutangAktif += sisa;
            else if (kat === 'Hutang') totalHutangAktif += sisa;
        }
        const cells = [
            item.ID || '',
            ambilTanggalISO(item.Tanggal) || item.Tanggal || '',
            item.Nama || '',
            kat,
            jumlahAwal,
            sisa,
            item.Keterangan || '',
            item.Akun || akunAktif
        ].map((v, idx) => {
            const isNum = idx === 4 || idx === 5;
            return `<Cell><Data ss:Type="${isNum ? 'Number' : 'String'}">${escapeXML(v)}</Data></Cell>`;
        }).join('');
        return `<Row>${cells}</Row>`;
    }).join('');

    const headerXML = ['ID', 'Tanggal', 'Nama Pihak', 'Kategori', 'Jumlah Awal', 'Sisa Jumlah', 'Keterangan', 'Akun']
        .map(h => `<Cell><Data ss:Type="String">${escapeXML(h)}</Data></Cell>`)
        .join('');

    const xmlContent = `<?xml version="1.0"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
  <Worksheet ss:Name="Transaksi">
    <Table>
      <Row>${headerXML}</Row>
      ${barisXML}
      <Row></Row>
      <Row>
        <Cell><Data ss:Type="String">Total Piutang Aktif</Data></Cell>
        <Cell><Data ss:Type="Number">${totalPiutangAktif}</Data></Cell>
        <Cell><Data ss:Type="String">Total Hutang Aktif</Data></Cell>
        <Cell><Data ss:Type="Number">${totalHutangAktif}</Data></Cell>
      </Row>
    </Table>
  </Worksheet>
</Workbook>`;

    unduhKontenFile(xmlContent, 'application/vnd.ms-excel;charset=utf-8;', buatNamaFileEkspor('xls'));
    await tampilkanAlert(`Berhasil mengekspor ${rowsData.length} transaksi ke format Excel (.xls).`, 'Ekspor Excel Berhasil', '📊');
}

async function eksporDataJSON() {
    tutupSettingsPopup();
    const rowsData = ambilDataTerfilterTabel();
    if (rowsData.length === 0) {
        await tampilkanAlert('Tidak ada data transaksi pada filter aktif untuk diekspor.', 'Ekspor Dibatalkan', 'ℹ️');
        return;
    }

    const riwayatTerkait = {};
    rowsData.forEach(item => {
        const idStr = String(item.ID || '');
        if (idStr) {
            riwayatTerkait[idStr] = ambilRiwayatCicilanTrx(idStr);
        }
    });

    const payloadEkspor = {
        dieksportPada: new Date().toISOString(),
        akun: akunAktif,
        filter: statusFilter,
        pencarian: kataKunciTabel,
        jumlahTransaksi: rowsData.length,
        transaksi: rowsData,
        riwayatCicilan: riwayatTerkait
    };

    unduhKontenFile(JSON.stringify(payloadEkspor, null, 2), 'application/json;charset=utf-8;', buatNamaFileEkspor('json'));
    await tampilkanAlert(`Berhasil mengekspor ${rowsData.length} transaksi ke format JSON.`, 'Ekspor JSON Berhasil', '🗂️');
}
