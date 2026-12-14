// 1. STATE & RBAC MANAGEMENT
let currentRole = 'Praktikan';
let audioEnabled = true;
let audioCtx = null;
let activeOscillator = null;
let sirenLoopTimer = null;

// Actuator States
let fanActive = false;
let sirenActive = false;

// 3-Second Smoothing Guardrail State (RB-03)
let consecutiveDangerSeconds = 0;
let smoothingInterval = null;
let simulationTimer = null;

// Statistics Counters
let statsCount = {
    safe: 14,
    controlled: 6,
    warn: 3,
    danger: 2
};

// 2. EMBEDDED KNOWLEDGE BASE (msds_rules.json)
const MSDS_RULES = [
    {
        id: 'RULE-MSDS-01',
        pair: ['H2SO4', 'NaOH'],
        level: 'BAHAYA KRITIS',
        severity: 5,
        prob: 4,
        title: 'Reaksi Eksotermik Hebat & Percikan Korosif!',
        explanation: 'Pencampuran Asam Sulfat Pekat (H₂SO₄) dengan Natrium Hidroksida (NaOH) menghasilkan reaksi netralisasi sangat eksotermik yang dapat mendidihkan larutan seketika dan memicu semburan uap korosif.',
        apd: ['Jas Laboratorium Tahan Kimia', 'Kacamata Google & Face Shield', 'Sarung Tangan Nitril Tebal', 'Wajib di Lemari Asam'],
        firstAid: 'Segera bilas area kulit/mata dengan air mengalir pada Safety Shower/Eyewash selama 15-20 menit. Jangan gosok mata dan segera hubungi petugas medis K3 Ubhara Jaya.'
    },
    {
        id: 'RULE-MSDS-02',
        pair: ['HCl', 'NaOCl'],
        level: 'BAHAYA KRITIS',
        severity: 5,
        prob: 5,
        title: 'Pelepasan Gas Klorin (Cl₂) Sangat Beracun!',
        explanation: 'Pencampuran Asam Klorida (HCl) dengan Natrium Hipoklorit (NaOCl) memicu reaksi oksidasi-reduksi yang melepaskan gas Klorin (Cl₂) beracun. Dilarang keras mencampur kedua bahan ini!',
        apd: ['Respirator Cartridge Gas Asam', 'Kacamata Google Rapat', 'Sarung Tangan Nitril Tebal', 'Lemari Asam Exhaust Penuh'],
        firstAid: 'Segera evakuasi korban ke area udara segar! Longgarkan pakaian di area leher, posisikan setengah duduk, dan segera hubungi petugas medis K3 Ubhara Jaya.'
    },
    {
        id: 'RULE-MSDS-03',
        pair: ['NaOCl', 'NH4OH'],
        level: 'BAHAYA KRITIS',
        severity: 5,
        prob: 4,
        title: 'Pembentukan Gas Kloramin (NH₂Cl) Beracun!',
        explanation: 'Pencampuran pemutih (NaOCl) dengan Amonium Hidroksida (NH₄OH) menghasilkan uap Kloramin dan Hidrazin yang merusak saluran napas serta memicu iritasi mata berat.',
        apd: ['Respirator Kimia Multi-Gas', 'Kacamata Google', 'Sarung Tangan Karet/Nitril', 'Jas Lab Lengan Panjang'],
        firstAid: 'Pindahkan korban dari paparan uap ke udara terbuka. Bilas mata dengan air bersih 15 menit jika pedih, dan hubungi Klinik Kampus Ubhara Jaya.'
    },
    {
        id: 'RULE-MSDS-04',
        pair: ['HNO3', 'Etanol'],
        level: 'BAHAYA KRITIS',
        severity: 5,
        prob: 4,
        title: 'Reaksi Oksidasi Eksplosif & Nyala Api Spontan!',
        explanation: 'Asam Nitrat Pekat (HNO₃) adalah oksidator kuat yang bereaksi hebat dengan Etanol (C₂H₅OH), berisiko meledak dan melepaskan gas nitrogen dioksida (NO₂) cokelat beracun.',
        apd: ['Face Shield & Google', 'Sarung Tangan Nitril', 'Jas Lab Tahan Asam', 'Jauhkan dari Sumber Panas'],
        firstAid: 'Jika terjadi percikan, segera masuk ke Safety Shower 20 menit. Jika terhirup asap cokelat NO₂, segera cari pertolongan medis darurat.'
    },
    {
        id: 'RULE-MSDS-05',
        pair: ['H2SO4', 'H2O'],
        level: 'WASPADA',
        severity: 4,
        prob: 3,
        title: 'Panas Pengenceran Tinggi (Tuang Asam ke Air!)',
        explanation: 'Pengenceran Asam Sulfat melepaskan panas tinggi. DILARANG menuangkan air ke dalam asam pekat karena memicu ledakan percikan asam. Tuangkan asam perlahan ke dalam air.',
        apd: ['Jas Laboratorium', 'Kacamata Google', 'Sarung Tangan Nitril', 'Gunakan Batang Pengaduk Kaca'],
        firstAid: 'Jika terkena percikan asam, bilas dengan air mengalir selama minimal 15 menit. Lepaskan pakaian yang terkontaminasi.'
    },
    {
        id: 'RULE-MSDS-06',
        pair: ['Etanol', 'Aseton'],
        level: 'WASPADA',
        severity: 3,
        prob: 3,
        title: 'Campuran Pelarut Organik Sangat Mudah Terbakar',
        explanation: 'Etanol dan Aseton memiliki titik nyala (flash point) sangat rendah. Jauhkan dari api terbuka, pemanas listrik, maupun percikan listrik statis.',
        apd: ['Jas Lab Katun Anti-Statis', 'Kacamata Safety', 'Sarung Tangan Nitril', 'Ventilasi Ruangan Baik'],
        firstAid: 'Jika terhirup pusing, hirup udara segar. Jika terjadi nyala api kecil, gunakan APAR jenis CO₂ atau Dry Chemical Powder.'
    },
    {
        id: 'RULE-MSDS-07',
        pair: ['H2O', 'H2O'],
        level: 'AMAN',
        severity: 1,
        prob: 1,
        title: 'Kondisi Stabil & Tidak Ada Reaksi Berbahaya',
        explanation: 'Akuades (H₂O) bersifat netral dan aman digunakan pada kondisi laboratorium standar.',
        apd: ['Jas Laboratorium Standar', 'Sepatu Tertutup'],
        firstAid: 'Tidak diperlukan tindakan medis khusus; tetap patuhi tata tertib kebersihan laboratorium.'
    }
];

// 3. FIRST-AID PROTOCOLS DATABASE
const FIRST_AID_DB = {
    inhalation: {
        badge: 'PRIORITAS TINGGI • JALUR NAPAS',
        code: 'SOP-FA-01',
        title: 'Penanganan Korban Terhirup Gas Beracun (Klorin / Amonia / HCl)',
        steps: [
            '<strong>Evakuasi Segera:</strong> Pindahkan korban ke area terbuka dengan udara segar. Pastikan penolong memakai respirator jika gas masih pekat.',
            '<strong>Posisikan Korban:</strong> Longgarkan pakaian di area leher/dada dan posisikan setengah duduk agar pernapasan lebih lega.',
            '<strong>Pantau Kesadaran:</strong> Jika korban tidak bernapas, segera lakukan RJP/CPR oleh personel terlatih dan berikan oksigen murni bila tersedia.',
            '<strong>Larangan:</strong> Jangan memaksa korban minum cairan apa pun jika dalam kondisi setengah sadar.'
        ]
    },
    skin: {
        badge: 'KOROSIF • DEKONTAMINASI KULIT',
        code: 'SOP-FA-02',
        title: 'Penanganan Paparan Bahan Kimia Korosif pada Kulit',
        steps: [
            '<strong>Bilas Air Mengalir:</strong> Segera bawa korban ke Safety Shower dan bilas kulit yang terpapar dengan air mengalir minimal 15-20 menit.',
            '<strong>Lepas Pakaian Terkontaminasi:</strong> Lepaskan jas lab, jam tangan, atau sepatu yang terkena tumpahan bahan kimia saat proses pembilasan.',
            '<strong>Jangan Netralisasi Paksa:</strong> Jangan mengoleskan basa kuat pada luka asam (atau sebaliknya) karena reaksi netralisasi menimbulkan panas.',
            '<strong>Rujuk Medis:</strong> Tutup luka dengan kain kasa steril longgar dan bawa korban ke Klinik Kampus Ubhara Jaya.'
        ]
    },
    eye: {
        badge: 'DARURAT MATA • EMERGENCY EYEWASH',
        code: 'SOP-FA-03',
        title: 'Penanganan Percikan Bahan Kimia pada Mata',
        steps: [
            '<strong>Gunakan Emergency Eyewash:</strong> Segera arahkan aliran air lembut Eyewash langsung ke bola mata selama minimal 15 menit.',
            '<strong>Tahan Kelopak Mata:</strong> Buka kelopak mata secara perlahan dengan jari agar air membilas seluruh permukaan mata.',
            '<strong>Lepas Lensa Kontak:</strong> Jika korban memakai lensa kontak, segera lepaskan setelah pembilasan awal dimulai.',
            '<strong>Jangan Menggosok:</strong> Dilarang keras menggosok mata; segera rujuk ke dokter spesialis mata.'
        ]
    },
    burn: {
        badge: 'LUKA BAKAR TERMAL / API',
        code: 'SOP-FA-04',
        title: 'Penanganan Luka Bakar Akibat Panas atau Nyala Pelarut',
        steps: [
            '<strong>Hentikan Sumber Panas:</strong> Padamkan api pada pakaian menggunakan Fire Blanket atau berguling di lantai (Stop, Drop, and Roll).',
            '<strong>Dinginkan Luka:</strong> Alirkan air bersuhu ruang (bukan air es) pada area luka bakar selama 10-15 menit.',
            '<strong>Jangan Pecahkan Lepuhan:</strong> Biarkan gelembung luka bakar tetap utuh untuk mencegah infeksi bakteri.',
            '<strong>Tutup Steril:</strong> Balut ringan menggunakan perban steril tidak lengket dan hubungi tim medis K3.'
        ]
    }
};

// 4. AUDIT LOG INITIAL DATA
let auditLogs = [
    { time: '21:30:05', actor: 'System (IoT)', event: 'Inisialisasi Sensor ESP32 MQ-2 & DHT22 Lab Fasilkom', status: 'AMAN' },
    { time: '21:34:18', actor: 'Laboran', event: 'Verifikasi Kalibrasi Threshold Gas TLV (300 PPM)', status: 'AMAN' },
    { time: '21:41:52', actor: 'Praktikan', event: 'Evaluasi MSDS: HCl + NaOCl (RULE-MSDS-02)', status: 'BAHAYA KRITIS' }
];

// ==================== UI NAVIGATION & DRAWER ====================
const navDrawer = document.getElementById('nav-drawer');
document.getElementById('open-drawer-btn').addEventListener('click', () => {
    navDrawer.classList.remove('translate-x-full');
});
document.getElementById('close-drawer-btn').addEventListener('click', () => {
    navDrawer.classList.add('translate-x-full');
});
document.querySelectorAll('.drawer-link').forEach(link => {
    link.addEventListener('click', () => {
        navDrawer.classList.add('translate-x-full');
    });
});

function scrollServices(direction) {
    const carousel = document.getElementById('services-carousel');
    const scrollAmount = carousel.clientWidth * 0.8;
    carousel.scrollBy({ left: direction * scrollAmount, behavior: 'smooth' });
}

// ==================== RBAC ROLE SWITCHER ====================
function switchRole(role) {
    currentRole = role;
    document.querySelectorAll('.role-btn').forEach(btn => {
        btn.classList.remove('bg-ubhara-green', 'text-white', 'shadow');
        btn.classList.add('text-slate-600');
    });
    const activeBtn = document.getElementById(`btn-role-${role}`);
    activeBtn.classList.add('bg-ubhara-green', 'text-white', 'shadow');
    activeBtn.classList.remove('text-slate-600');

    const descEl = document.getElementById('role-desc');
    const rbacBadge = document.getElementById('rbac-actuator-badge');
    const navRolePill = document.getElementById('nav-role-pill');

    navRolePill.innerHTML = `<i class="fa-solid fa-user-tag"></i> ${role}`;

    if (role === 'Praktikan') {
        descEl.textContent = 'Peran Aktif: Praktikan (Simulasi Bahan & Pemantauan Sensor)';
        rbacBadge.innerHTML = '<i class="fa-solid fa-lock mr-1"></i>Terkunci (Praktikan)';
        rbacBadge.className = 'text-[11px] px-3 py-1 rounded-full bg-white/10 text-emerald-100 border border-white/15 shrink-0';
    } else if (role === 'Laboran') {
        descEl.textContent = 'Peran Aktif: Laboran (Kontrol Relay Manual & Reset Alarm)';
        rbacBadge.innerHTML = '<i class="fa-solid fa-unlock text-emerald-300 mr-1"></i>Akses Override Aktif';
        rbacBadge.className = 'text-[11px] px-3 py-1 rounded-full bg-emerald-500/25 text-emerald-200 border border-emerald-400/40 shrink-0';
    } else {
        descEl.textContent = 'Peran Aktif: Admin Sistem (Akses Penuh KB, Aktuator & Audit)';
        rbacBadge.innerHTML = '<i class="fa-solid fa-key text-ubhara-gold mr-1"></i>Full Admin Access';
        rbacBadge.className = 'text-[11px] px-3 py-1 rounded-full bg-orange-500/25 text-amber-200 border border-orange-400/40 shrink-0';
    }

    addAuditLog(role, `Perubahan hak akses sesi ke peran ${role}`, 'AMAN');
    showToast(`Hak akses beralih ke: ${role}`);
}

// ==================== MODUL 1: EXPERT SYSTEM EVALUATION ====================
function evaluateChemicals() {
    const c1 = document.getElementById('chem1').value;
    const c2 = document.getElementById('chem2').value;
    const proc = document.getElementById('proc-type').value;

    let matched = MSDS_RULES.find(r =>
        (r.pair[0] === c1 && r.pair[1] === c2) ||
        (r.pair[0] === c2 && r.pair[1] === c1)
    );

    if (!matched) {
        matched = {
            id: 'RB-01-GUARDRAIL',
            level: 'WASPADA',
            severity: 4,
            prob: 3,
            title: 'Kombinasi Belum Terdaftar di MSDS Resmi (Aturan RB-01)',
            explanation: `Sesuai Aturan Bisnis RB-01, SI-K3LAB melarang menyatakan aman pada pencampuran ${c1} dan ${c2} karena data kompatibilitas belum terverifikasi di basis data resmi. Wajib berkonsultasi dengan Laboran sebelum melakukan eksperimen.`,
            apd: ['Jas Laboratorium Tahan Kimia', 'Kacamata Google', 'Sarung Tangan Nitril', 'Wajib di Lemari Asam'],
            firstAid: 'Jika timbul asap, panas, atau bau menyengat, segera hentikan kegiatan, nyalakan Exhaust Fan, dan hubungi Laboran K3.'
        };
    }

    let severity = matched.severity;
    let prob = matched.prob;
    let level = matched.level;
    let extraNote = '';

    if (proc === 'pemanasan' && level !== 'AMAN') {
        prob = Math.min(5, prob + 1);
        level = 'BAHAYA KRITIS';
        extraNote = ' [ESKALASI PROSEDUR: Pemanasan mempercepat laju reaksi dan tekanan uap secara ekstrem!]';
    } else if (proc === 'pencampuran' && level === 'BAHAYA KRITIS') {
        extraNote = ' [LARANGAN KERAS: Dilarang mencampur langsung di meja praktikum terbuka!]';
    } else if (proc === 'penyimpanan' && level !== 'AMAN') {
        extraNote = ' [TATA KELOLA PENYIMPANAN: Simpan di lemari terpisah sesuai kelas bahaya GHS!]';
    }

    const totalScore = severity * prob;
    renderChemicalResult(matched, level, severity, prob, totalScore, extraNote);

    if (level === 'AMAN') {
        statsCount.safe++;
    } else if (level === 'WASPADA') {
        statsCount.warn++;
        setActuatorState('siren', true);
        setActuatorState('fan', true);
        playSirenSound(4.0);
    } else {
        statsCount.danger++;
        setActuatorState('siren', true);
        setActuatorState('fan', true);
        playSirenSound(6.0);
    }
    updateDonutChart();

    addAuditLog(currentRole, `Evaluasi Bahan: ${c1} + ${c2} [${proc}] (${matched.id})`, level);
    showToast(`Hasil Evaluasi: ${level}`);
}

function renderChemicalResult(rule, level, sev, prob, score, extraNote) {
    const banner = document.getElementById('chem-risk-banner');
    const iconBox = document.getElementById('chem-risk-icon');
    const badge = document.getElementById('chem-risk-badge');
    const scoreEl = document.getElementById('chem-matrix-score');

    document.getElementById('chem-rule-id').textContent = `Rule: ${rule.id}`;
    document.getElementById('chem-risk-title').textContent = rule.title;
    document.getElementById('chem-matrix-detail').textContent = `Severity ${sev} × Prob ${prob}`;
    document.getElementById('chem-explanation').textContent = rule.explanation + extraNote;
    document.getElementById('chem-first-aid').textContent = rule.firstAid;

    const apdList = document.getElementById('chem-apd-list');
    apdList.innerHTML = rule.apd.map(item =>
        `<li class="flex items-center gap-2"><i class="fa-solid fa-circle-check text-ubhara-green"></i> ${item}</li>`
    ).join('');

    if (level === 'BAHAYA KRITIS') {
        banner.className = 'rounded-2xl p-5 mb-6 bg-red-50 border border-red-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all';
        iconBox.className = 'w-12 h-12 rounded-2xl bg-red-600 text-white flex items-center justify-center text-xl shrink-0 shadow';
        iconBox.innerHTML = '<i class="fa-solid fa-triangle-exclamation"></i>';
        badge.className = 'px-3 py-0.5 rounded-full text-xs font-extrabold uppercase tracking-wider bg-red-600 text-white';
        scoreEl.className = 'font-display font-extrabold text-xl text-red-600';
    } else if (level === 'WASPADA') {
        banner.className = 'rounded-2xl p-5 mb-6 bg-orange-50 border border-orange-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all';
        iconBox.className = 'w-12 h-12 rounded-2xl bg-ubhara-orange text-white flex items-center justify-center text-xl shrink-0 shadow';
        iconBox.innerHTML = '<i class="fa-solid fa-circle-exclamation"></i>';
        badge.className = 'px-3 py-0.5 rounded-full text-xs font-extrabold uppercase tracking-wider bg-ubhara-orange text-white';
        scoreEl.className = 'font-display font-extrabold text-xl text-ubhara-orange';
    } else {
        banner.className = 'rounded-2xl p-5 mb-6 bg-emerald-50 border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all';
        iconBox.className = 'w-12 h-12 rounded-2xl bg-ubhara-green text-white flex items-center justify-center text-xl shrink-0 shadow';
        iconBox.innerHTML = '<i class="fa-solid fa-shield-check"></i>';
        badge.className = 'px-3 py-0.5 rounded-full text-xs font-extrabold uppercase tracking-wider bg-ubhara-green text-white';
        scoreEl.className = 'font-display font-extrabold text-xl text-ubhara-green';
    }

    badge.textContent = level;
    scoreEl.textContent = `${score} / 25`;
}

function testUnknownRuleRB01() {
    document.getElementById('chem1').value = 'Aseton';
    document.getElementById('chem2').value = 'NH4OH';
    document.getElementById('proc-type').value = 'pencampuran';
    evaluateChemicals();
}

// ==================== MODUL 2: IoT SENSOR & 3-SECOND SMOOTHING ====================
function handleSensorInput() {
    const gas = parseInt(document.getElementById('slider-gas').value, 10);
    const temp = parseInt(document.getElementById('slider-temp').value, 10);
    const hum = parseInt(document.getElementById('slider-hum').value, 10);

    document.getElementById('val-gas').textContent = gas;
    document.getElementById('slider-gas-label').textContent = gas;
    document.getElementById('val-temp').textContent = temp;
    document.getElementById('slider-temp-label').textContent = temp;
    document.getElementById('val-hum').textContent = hum;
    document.getElementById('slider-hum-label').textContent = hum;

    const statusGas = document.getElementById('status-gas');
    const cardGas = document.getElementById('card-gas');
    if (gas > 300) {
        statusGas.textContent = 'BAHAYA! Melampaui TLV (>300 PPM)';
        statusGas.className = 'text-xs font-bold text-red-600 mt-2';
        cardGas.className = 'bg-red-50/80 rounded-3xl p-5 border-2 border-red-400 shadow-card transition-all';
    } else if (gas >= 200) {
        statusGas.textContent = 'Waspada: Mendekati TLV 300 PPM';
        statusGas.className = 'text-xs font-semibold text-ubhara-orange mt-2';
        cardGas.className = 'bg-orange-50/60 rounded-3xl p-5 border border-orange-300 shadow-card transition-all';
    } else {
        statusGas.textContent = 'Normal (TLV < 300 PPM)';
        statusGas.className = 'text-xs font-semibold text-ubhara-green mt-2';
        cardGas.className = 'bg-white rounded-3xl p-5 border border-emerald-900/10 shadow-card transition-all';
    }

    const statusTemp = document.getElementById('status-temp');
    const cardTemp = document.getElementById('card-temp');
    if (temp > 45) {
        statusTemp.textContent = 'BAHAYA! Suhu Kritis (>45°C)';
        statusTemp.className = 'text-xs font-bold text-red-600 mt-2';
        cardTemp.className = 'bg-red-50/80 rounded-3xl p-5 border-2 border-red-400 shadow-card transition-all';
    } else {
        statusTemp.textContent = 'Stabil (Batas < 45°C)';
        statusTemp.className = 'text-xs font-semibold text-ubhara-green mt-2';
        cardTemp.className = 'bg-white rounded-3xl p-5 border border-emerald-900/10 shadow-card transition-all';
    }

    evaluateSmoothingGuardrail(gas, temp);
}

function evaluateSmoothingGuardrail(gas, temp) {
    const isExceeded = gas > 300 || temp > 45;
    const box = document.getElementById('smoothing-box');
    const icon = document.getElementById('smoothing-icon');
    const title = document.getElementById('smoothing-title');
    const desc = document.getElementById('smoothing-desc');
    const counter = document.getElementById('smoothing-counter');

    if (isExceeded) {
        if (!smoothingInterval && consecutiveDangerSeconds < 3) {
            consecutiveDangerSeconds = 1;
            updateSmoothingUI();

            smoothingInterval = setInterval(() => {
                const currentGas = parseInt(document.getElementById('slider-gas').value, 10);
                const currentTemp = parseInt(document.getElementById('slider-temp').value, 10);

                if (currentGas > 300 || currentTemp > 45) {
                    consecutiveDangerSeconds++;
                    updateSmoothingUI();

                    if (consecutiveDangerSeconds >= 3) {
                        clearInterval(smoothingInterval);
                        smoothingInterval = null;
                        triggerEmergencyActuators(currentGas, currentTemp);
                    }
                } else {
                    clearInterval(smoothingInterval);
                    smoothingInterval = null;
                    consecutiveDangerSeconds = 0;
                    box.className = 'rounded-2xl p-4 bg-emerald-50 border border-emerald-300 flex items-center justify-between gap-3';
                    icon.className = 'w-10 h-10 rounded-full bg-ubhara-green text-white flex items-center justify-center shrink-0';
                    icon.innerHTML = '<i class="fa-solid fa-filter-circle-xmark"></i>';
                    title.textContent = 'False Spike Filtered (RB-03)';
                    desc.textContent = 'Lonjakan sinyal < 3 detik diabaikan untuk mencegah false alarm sirine.';
                    counter.textContent = '0/3s';
                    counter.className = 'font-display font-extrabold text-lg text-ubhara-green px-3 py-1 rounded-xl bg-white border border-emerald-200 shrink-0';
                    addAuditLog('Agent Verifier', 'Signal spike 1 detik difilter (RB-03) — Sirine dicegah', 'WASPADA');
                }
            }, 1000);
        }
    } else {
        if (smoothingInterval) {
            clearInterval(smoothingInterval);
            smoothingInterval = null;
        }
        consecutiveDangerSeconds = 0;
        box.className = 'rounded-2xl p-4 bg-ubhara-surface border border-emerald-900/15 flex items-center justify-between gap-3';
        icon.className = 'w-10 h-10 rounded-full bg-emerald-100 text-ubhara-green flex items-center justify-center shrink-0';
        icon.innerHTML = '<i class="fa-solid fa-shield-check"></i>';
        title.textContent = 'Filter Noise 3 Detik (RB-03): Stabil';
        desc.textContent = 'Pembacaan sensor berada di bawah ambang batas TLV (300 PPM).';
        counter.textContent = '0/3s';
        counter.className = 'font-display font-extrabold text-lg text-slate-400 px-3 py-1 rounded-xl bg-white border border-slate-200 shrink-0';
    }
}

function updateSmoothingUI() {
    const box = document.getElementById('smoothing-box');
    const icon = document.getElementById('smoothing-icon');
    const title = document.getElementById('smoothing-title');
    const desc = document.getElementById('smoothing-desc');
    const counter = document.getElementById('smoothing-counter');

    if (consecutiveDangerSeconds < 3) {
        box.className = 'rounded-2xl p-4 bg-orange-50 border border-orange-300 flex items-center justify-between gap-3';
        icon.className = 'w-10 h-10 rounded-full bg-ubhara-orange text-white flex items-center justify-center shrink-0 animate-spin';
        icon.innerHTML = '<i class="fa-solid fa-spinner"></i>';
        title.textContent = 'Memverifikasi Sinyal Bahaya (Smoothing 3 Detik)...';
        desc.textContent = 'Menunggu pembacaan berturut-turut agar bebas noise.';
        counter.textContent = `${consecutiveDangerSeconds}/3s`;
        counter.className = 'font-display font-extrabold text-lg text-ubhara-orange px-3 py-1 rounded-xl bg-white border border-orange-300 shrink-0';
    } else {
        box.className = 'rounded-2xl p-4 bg-red-50 border border-red-300 flex items-center justify-between gap-3';
        icon.className = 'w-10 h-10 rounded-full bg-red-600 text-white flex items-center justify-center shrink-0';
        icon.innerHTML = '<i class="fa-solid fa-bolt"></i>';
        title.textContent = 'Threshold Terkonfirmasi (3/3s)! Aktuator Dipicu';
        desc.textContent = 'Exhaust Fan & Sirine Darurat diaktifkan otomatis oleh Agent.';
        counter.textContent = '3/3s';
        counter.className = 'font-display font-extrabold text-lg text-red-600 px-3 py-1 rounded-xl bg-white border border-red-300 shrink-0';
    }
}

function triggerEmergencyActuators(gas, temp) {
    setActuatorState('fan', true);
    setActuatorState('siren', true);
    playSirenSound(5.0);

    const navBadge = document.getElementById('nav-system-badge');
    navBadge.className = 'hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-red-600 text-white animate-pulse';
    navBadge.innerHTML = '<span class="w-2 h-2 rounded-full bg-white"></span> DARURAT AKTIF';

    statsCount.danger++;
    updateDonutChart();

    addAuditLog('Agent Actuator', `Auto-Trigger Fan & Sirine (Gas: ${gas} PPM, Suhu: ${temp}°C)`, 'BAHAYA KRITIS');
    showToast('DARURAT: Kebocoran Gas/Suhu Tinggi! Aktuator menyala otomatis.');

    if (gas > 450 && temp > 55) {
        openEmergencyModal();
    }
}

function setActuatorState(type, state) {
    if (type === 'fan') {
        fanActive = state;
        const fanIcon = document.getElementById('fan-icon');
        const fanText = document.getElementById('fan-status-text');
        if (state) {
            fanIcon.classList.add('fan-spinning', 'text-ubhara-gold');
            fanText.textContent = 'Status: AKTIF MENYEDOT UDARA (ON)';
            fanText.className = 'text-xs font-bold text-ubhara-gold mt-0.5';
        } else {
            fanIcon.classList.remove('fan-spinning', 'text-ubhara-gold');
            fanText.textContent = 'Status: STANDBY (OFF)';
            fanText.className = 'text-xs text-emerald-200/80 mt-0.5';
        }
    } else if (type === 'siren') {
        sirenActive = state;
        const sirenBox = document.getElementById('siren-badge-box');
        const sirenText = document.getElementById('siren-status-text');
        if (state) {
            sirenBox.classList.add('siren-active', 'text-white');
            sirenText.textContent = 'Status: ALARM BERBUNYI (ON)';
            sirenText.className = 'text-xs font-bold text-red-400 mt-0.5';
        } else {
            sirenBox.classList.remove('siren-active', 'text-white');
            sirenText.textContent = 'Status: STANDBY (OFF)';
            sirenText.className = 'text-xs text-emerald-200/80 mt-0.5';
        }
    }
}

function manualOverrideActuator(type) {
    if (currentRole === 'Praktikan') {
        showToast('Ditolak RBAC: Praktikan tidak memiliki izin override aktuator!');
        addAuditLog('Praktikan', `Percobaan override ${type} ditolak kebijakan RBAC`, 'BAHAYA');
        return;
    }
    if (type === 'fan') {
        setActuatorState('fan', !fanActive);
        addAuditLog(currentRole, `Manual Override Exhaust Fan -> ${fanActive ? 'ON' : 'OFF'}`, 'WASPADA');
    } else {
        setActuatorState('siren', !sirenActive);
        if (sirenActive) {
            playSirenSound(4.0);
        } else {
            stopSirenSound();
        }
        addAuditLog(currentRole, `Manual Override Sirine -> ${sirenActive ? 'ON' : 'OFF'}`, 'WASPADA');
    }
}

function resetAllActuators() {
    stopSirenSound();
    if (simulationTimer) clearInterval(simulationTimer);
    if (smoothingInterval) clearInterval(smoothingInterval);
    smoothingInterval = null;
    consecutiveDangerSeconds = 0;

    document.getElementById('slider-gas').value = 85;
    document.getElementById('slider-temp').value = 26;
    document.getElementById('slider-hum').value = 56;
    handleSensorInput();

    setActuatorState('fan', false);
    setActuatorState('siren', false);

    const navBadge = document.getElementById('nav-system-badge');
    navBadge.className = 'hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-ubhara-green border border-emerald-200';
    navBadge.innerHTML = '<span class="w-2 h-2 rounded-full bg-ubhara-emerald animate-pulse"></span> Sistem Siaga';

    addAuditLog(currentRole, 'Reset kondisi sensor & aktuator ke status normal', 'AMAN');
    showToast('Sistem dikembalikan ke kondisi normal.');
}

function runIoTScenario(mode) {
    if (simulationTimer) clearInterval(simulationTimer);

    if (mode === 'normal') {
        resetAllActuators();
    } else if (mode === 'spike') {
        showToast('Uji Spike Noise 1 Detik dimulai...');
        document.getElementById('slider-gas').value = 390;
        handleSensorInput();
        setTimeout(() => {
            document.getElementById('slider-gas').value = 90;
            handleSensorInput();
        }, 1300);
    } else if (mode === 'leak') {
        showToast('Simulasi Kebocoran Gas Bertahap (>300 PPM)...');
        let current = 180;
        simulationTimer = setInterval(() => {
            current += 45;
            document.getElementById('slider-gas').value = Math.min(440, current);
            handleSensorInput();
            if (current >= 440) clearInterval(simulationTimer);
        }, 700);
    } else if (mode === 'critical') {
        showToast('Simulasi Insiden Skala Besar (Gas Peletus + Suhu Tinggi)...');
        document.getElementById('slider-gas').value = 540;
        document.getElementById('slider-temp').value = 68;
        handleSensorInput();
    }
}

// ==================== WEB AUDIO API SIREN SYNTHESIZER ====================
function stopSirenSound() {
    if (sirenLoopTimer) {
        clearInterval(sirenLoopTimer);
        sirenLoopTimer = null;
    }
    if (activeOscillator) {
        try {
            activeOscillator.stop();
            activeOscillator.disconnect();
        } catch (e) {}
        activeOscillator = null;
    }
}

function toggleAudioAlarm() {
    audioEnabled = !audioEnabled;
    const icon = document.getElementById('audio-icon');
    const label = document.getElementById('audio-label');
    if (audioEnabled) {
        icon.className = 'fa-solid fa-volume-high text-ubhara-green';
        label.textContent = 'Suara Sirine: Aktif';
    } else {
        icon.className = 'fa-solid fa-volume-xmark text-slate-400';
        label.textContent = 'Suara Sirine: Senyap';
        stopSirenSound();
    }
}

function playSirenSound(durationSeconds = 4.0) {
    if (!audioEnabled) return;
    stopSirenSound();

    try {
        if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        if (audioCtx.state === 'suspended') audioCtx.resume();

        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'sawtooth';
        gain.gain.setValueAtTime(0.1, audioCtx.currentTime);

        const now = audioCtx.currentTime;
        osc.frequency.setValueAtTime(520, now);

        const cycles = Math.ceil(durationSeconds);
        for (let i = 0; i < cycles; i++) {
            osc.frequency.linearRampToValueAtTime(920, now + i + 0.5);
            osc.frequency.linearRampToValueAtTime(520, now + i + 1.0);
        }

        gain.gain.setValueAtTime(0.1, now + durationSeconds - 0.15);
        gain.gain.exponentialRampToValueAtTime(0.001, now + durationSeconds);

        osc.connect(gain);
        gain.connect(audioCtx.destination);

        activeOscillator = osc;
        osc.start(now);
        osc.stop(now + durationSeconds);

        osc.onended = () => {
            activeOscillator = null;
        };
    } catch (e) {}
}

// ==================== FIRST-AID TABS ====================
function selectFirstAid(key) {
    document.querySelectorAll('.fa-tab').forEach(tab => {
        tab.className = 'fa-tab px-5 py-2.5 rounded-full text-xs sm:text-sm font-bold bg-emerald-50 text-ubhara-dark hover:bg-emerald-100 transition';
    });
    const active = document.getElementById(`fa-tab-${key}`);
    active.className = 'fa-tab px-5 py-2.5 rounded-full text-xs sm:text-sm font-bold bg-ubhara-green text-white shadow transition';

    const data = FIRST_AID_DB[key];
    document.getElementById('fa-badge').textContent = data.badge;
    document.getElementById('fa-code').textContent = data.code;
    document.getElementById('fa-title').textContent = data.title;
    document.getElementById('fa-steps').innerHTML = data.steps.map(s => `<li>${s}</li>`).join('');
}

// ==================== DONUT CHART & AUDIT LOG ====================
let safetyChart = null;
function initDonutChart() {
    const ctx = document.getElementById('safetyDonutChart').getContext('2d');
    safetyChart = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: ['Aman', 'Terkendali', 'Waspada', 'Bahaya Kritis'],
            datasets: [{
                data: [statsCount.safe, statsCount.controlled, statsCount.warn, statsCount.danger],
                backgroundColor: ['#0B6E3B', '#138A4B', '#F5B800', '#EF4444'],
                borderWidth: 0,
                hoverOffset: 4
            }]
        },
        options: {
            cutout: '72%',
            plugins: { legend: { display: false } },
            responsive: true,
            maintainAspectRatio: true
        }
    });
}

function updateDonutChart() {
    if (!safetyChart) return;
    safetyChart.data.datasets[0].data = [statsCount.safe, statsCount.controlled, statsCount.warn, statsCount.danger];
    safetyChart.update();

    document.getElementById('stat-safe').textContent = statsCount.safe;
    document.getElementById('stat-controlled').textContent = statsCount.controlled;
    document.getElementById('stat-warn').textContent = statsCount.warn;
    document.getElementById('stat-danger').textContent = statsCount.danger;

    const total = statsCount.safe + statsCount.controlled + statsCount.warn + statsCount.danger;
    const compliance = Math.round(((statsCount.safe + statsCount.controlled) / total) * 100);
    document.getElementById('donut-center-val').textContent = `${compliance}%`;
}

function renderAuditLogs() {
    const filterVal = document.getElementById('audit-filter').value;
    const tbody = document.getElementById('audit-log-tbody');

    const filtered = auditLogs.filter(log => {
        if (filterVal === 'ALL') return true;
        return log.status.includes(filterVal);
    });

    tbody.innerHTML = filtered.map(log => {
        let badgeClass = 'bg-slate-100 text-slate-700';
        if (log.status.includes('BAHAYA')) {
            badgeClass = 'bg-red-100 text-red-700';
        } else if (log.status.includes('WASPADA')) {
            badgeClass = 'bg-orange-100 text-ubhara-orange';
        } else if (log.status.includes('AMAN')) {
            badgeClass = 'bg-emerald-100 text-ubhara-green';
        }

        return `
            <tr class="hover:bg-ubhara-surface transition">
                <td class="py-3 px-4 font-mono text-xs text-slate-500 whitespace-nowrap">${log.time}</td>
                <td class="py-3 px-4 font-bold text-ubhara-dark whitespace-nowrap">${log.actor}</td>
                <td class="py-3 px-4 text-slate-700">${log.event}</td>
                <td class="py-3 px-4 whitespace-nowrap">
                    <span class="px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase ${badgeClass}">${log.status}</span>
                </td>
            </tr>
        `;
    }).join('');
}

function addAuditLog(actor, event, status) {
    const now = new Date();
    const timeStr = now.toTimeString().split(' ')[0];
    auditLogs.unshift({ time: timeStr, actor, event, status });
    if (auditLogs.length > 40) auditLogs.pop();
    renderAuditLogs();
}

function exportAuditCSV() {
    const header = 'Timestamp,Actor,Event,Status\n';
    const rows = auditLogs.map(l => `"${l.time}","${l.actor}","${l.event}","${l.status}"`).join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'si-k3lab_ubharajaya_audit_logs.csv';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Audit log berhasil diekspor ke CSV.');
}

// ==================== MODALS & TOAST HELPERS ====================
function openEmergencyModal() {
    const m = document.getElementById('emergency-modal');
    m.classList.remove('hidden');
    m.classList.add('flex');
    addAuditLog(currentRole, 'Membuka Panel Rute Evakuasi Gedung Ubhara Jaya', 'BAHAYA');
}
function closeEmergencyModal() {
    const m = document.getElementById('emergency-modal');
    m.classList.add('hidden');
    m.classList.remove('flex');
}

function toggleKBModal() {
    const m = document.getElementById('kb-modal');
    if (m.classList.contains('hidden')) {
        const container = document.getElementById('kb-list-container');
        container.innerHTML = MSDS_RULES.map(r => `
            <div class="p-3.5 rounded-2xl bg-ubhara-surface border border-emerald-900/15">
                <div class="flex justify-between items-center mb-1">
                    <span class="font-mono font-bold text-ubhara-dark">${r.id} (${r.pair.join(' + ')})</span>
                    <span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-ubhara-green text-white">${r.level}</span>
                </div>
                <p class="text-slate-600">${r.explanation}</p>
            </div>
        `).join('');
        m.classList.remove('hidden');
        m.classList.add('flex');
    } else {
        m.classList.add('hidden');
        m.classList.remove('flex');
    }
}

function openFeedbackModal() {
    const m = document.getElementById('feedback-modal');
    m.classList.remove('hidden');
    m.classList.add('flex');
}
function closeFeedbackModal() {
    const m = document.getElementById('feedback-modal');
    m.classList.add('hidden');
    m.classList.remove('flex');
}
function submitFeedback(e) {
    e.preventDefault();
    const cat = document.getElementById('fb-category').value;
    const note = document.getElementById('fb-note').value;
    addAuditLog(currentRole, `Laporan K3 [${cat}]: ${note}`, 'WASPADA');
    document.getElementById('fb-note').value = '';
    closeFeedbackModal();
    showToast('Laporan K3 berhasil dicatat ke Audit Log.');
}

let toastTimeout = null;
function showToast(msg) {
    const box = document.getElementById('toast-box');
    document.getElementById('toast-msg').textContent = msg;
    box.classList.remove('opacity-0');
    if (toastTimeout) clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => {
        box.classList.add('opacity-0');
    }, 3200);
}

// Initialize on load
window.addEventListener('DOMContentLoaded', () => {
    initDonutChart();
    renderAuditLogs();
});