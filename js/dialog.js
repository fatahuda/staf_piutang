function tutupDialogKustom(hasil = null) {
    const modal = document.getElementById('modalDialogKustom');
    if (!modal || modal.style.display === 'none') return;
    modal.style.display = 'none';
    const resolve = resolverDialogKustom;
    resolverDialogKustom = null;
    if (typeof resolve === 'function') resolve(hasil);
}

function bukaDialogKustom({
    mode = 'alert',
    judul = 'Informasi',
    pesan = '',
    ikon = 'ℹ️',
    teksOk = 'OK',
    teksBatal = 'Batal',
    warnaOk = 'bg-slate-900 hover:bg-black text-white',
    nilaiAwal = '',
    placeholder = '',
    wajibIsi = false,
    pesanWajib = 'Field ini tidak boleh kosong.'
}) {
    return new Promise((resolve) => {
        if (resolverDialogKustom) {
            const prevResolve = resolverDialogKustom;
            resolverDialogKustom = null;
            prevResolve(mode === 'alert' ? undefined : (mode === 'confirm' ? false : null));
        }

        resolverDialogKustom = resolve;

        const modal = document.getElementById('modalDialogKustom');
        const ikonEl = document.getElementById('ikonDialogKustom');
        const judulEl = document.getElementById('judulDialogKustom');
        const pesanEl = document.getElementById('pesanDialogKustom');
        const wrapperInput = document.getElementById('wrapperInputDialogKustom');
        const inputEl = document.getElementById('inputDialogKustom');
        const errorInputEl = document.getElementById('errorInputDialogKustom');
        const btnBatal = document.getElementById('btnBatalDialogKustom');
        const btnOk = document.getElementById('btnOkDialogKustom');

        ikonEl.innerText = ikon;
        judulEl.innerText = judul;
        pesanEl.innerText = pesan;
        errorInputEl.classList.add('hidden');
        errorInputEl.innerText = '';

        btnOk.className = `${warnaOk} font-semibold py-2 px-4 rounded-xl text-xs transition cursor-pointer shadow-sm`;
        btnOk.innerText = teksOk;

        if (mode === 'alert') {
            btnBatal.classList.add('hidden');
            wrapperInput.classList.add('hidden');
        } else if (mode === 'confirm') {
            btnBatal.classList.remove('hidden');
            btnBatal.innerText = teksBatal;
            wrapperInput.classList.add('hidden');
        } else if (mode === 'prompt') {
            btnBatal.classList.remove('hidden');
            btnBatal.innerText = teksBatal;
            wrapperInput.classList.remove('hidden');
            inputEl.value = nilaiAwal || '';
            inputEl.placeholder = placeholder || '';
        }

        btnBatal.onclick = () => {
            if (mode === 'confirm') tutupDialogKustom(false);
            else if (mode === 'prompt') tutupDialogKustom(null);
            else tutupDialogKustom(undefined);
        };

        const submitAction = () => {
            if (mode === 'alert') {
                tutupDialogKustom(undefined);
            } else if (mode === 'confirm') {
                tutupDialogKustom(true);
            } else if (mode === 'prompt') {
                const val = inputEl.value.trim();
                if (wajibIsi && !val) {
                    errorInputEl.innerText = pesanWajib;
                    errorInputEl.classList.remove('hidden');
                    inputEl.focus();
                    return;
                }
                tutupDialogKustom(val);
            }
        };

        btnOk.onclick = submitAction;
        inputEl.onkeydown = (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                submitAction();
            }
        };

        modal.style.display = 'flex';
        if (mode === 'prompt') {
            setTimeout(() => {
                inputEl.focus();
                inputEl.select();
            }, 10);
        } else {
            setTimeout(() => btnOk.focus(), 10);
        }
    });
}

function tampilkanAlert(pesan, judul = 'Informasi', ikon = 'ℹ️') {
    return bukaDialogKustom({
        mode: 'alert',
        judul,
        pesan,
        ikon,
        teksOk: 'Mengerti',
        warnaOk: 'bg-slate-900 hover:bg-black text-white'
    });
}

function tampilkanConfirm(pesan, {
    judul = 'Konfirmasi',
    ikon = '⚠️',
    teksOk = 'Ya, Lanjutkan',
    teksBatal = 'Batal',
    bahaya = false
} = {}) {
    return bukaDialogKustom({
        mode: 'confirm',
        judul,
        pesan,
        ikon,
        teksOk,
        teksBatal,
        warnaOk: bahaya
            ? 'bg-rose-600 hover:bg-rose-700 text-white'
            : 'bg-blue-600 hover:bg-blue-700 text-white'
    });
}

function tampilkanPrompt(pesan, {
    judul = 'Input Data',
    ikon = '✏️',
    nilaiAwal = '',
    placeholder = '',
    teksOk = 'Simpan',
    teksBatal = 'Batal',
    wajibIsi = true,
    pesanWajib = 'Nilai tidak boleh kosong.'
} = {}) {
    return bukaDialogKustom({
        mode: 'prompt',
        judul,
        pesan,
        ikon,
        nilaiAwal,
        placeholder,
        teksOk,
        teksBatal,
        warnaOk: 'bg-blue-600 hover:bg-blue-700 text-white',
        wajibIsi,
        pesanWajib
    });
}
