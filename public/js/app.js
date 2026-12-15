(() => {
  'use strict';

  const REF_SEQ_KEY = 'kc_culture_ref_seq_v1';
  const OTHER_OPTION_VALUE = '__other__';
  const KHMER_DIGITS = ['០', '១', '២', '៣', '៤', '៥', '៦', '៧', '៨', '៩'];
  const KHMER_MONTHS = [
    'មករា',
    'កុម្ភៈ',
    'មីនា',
    'មេសា',
    'ឧសភា',
    'មិថុនា',
    'កក្កដា',
    'សីហា',
    'កញ្ញា',
    'តុលា',
    'វិច្ឆិកា',
    'ធ្នូ'
  ];

  let currentPhotoDataUrl = '';
  let refSequence = 1;
  let isSampleActive = false;
  let preSampleSnapshot = null;

  // DOM References
  const el = {
    form: document.getElementById('staffForm'),
    fillSampleBtn: document.getElementById('fillSampleBtn'),
    fillSampleIconSample: document.getElementById('fillSampleIconSample'),
    fillSampleIconBack: document.getElementById('fillSampleIconBack'),
    fillSampleBtnLabel: document.getElementById('fillSampleBtnLabel'),
    autoKhmerDigits: document.getElementById('autoKhmerDigits'),
    cardPinsToggle: document.getElementById('cardPinsToggle'),
    formErrorBox: document.getElementById('formErrorBox'),
    submitTelegramBtn: document.getElementById('submitTelegramBtn'),
    submitBtnLabel: document.getElementById('submitBtnLabel'),
    resetBtn: document.getElementById('resetBtn'),

    // Photo controls
    photoDropzone: document.getElementById('photoDropzone'),
    photoInput: document.getElementById('photoInput'),
    formPhotoPreview: document.getElementById('formPhotoPreview'),
    photoPlaceholder: document.getElementById('photoPlaceholder'),
    choosePhotoBtn: document.getElementById('choosePhotoBtn'),
    removePhotoBtn: document.getElementById('removePhotoBtn'),

    // Inputs
    role: document.getElementById('role'),
    fullNameKh: document.getElementById('fullNameKh'),
    fullNameLat: document.getElementById('fullNameLat'),
    civilId: document.getElementById('civilId'),
    dobText: document.getElementById('dobText'),
    dobPicker: document.getElementById('dobPicker'),
    startDateText: document.getElementById('startDateText'),
    startDatePicker: document.getElementById('startDatePicker'),
    pob: document.getElementById('pob'),
    address: document.getElementById('address'),
    generalEduSelect: document.getElementById('generalEduSelect'),
    generalEduCustom: document.getElementById('generalEduCustom'),
    degreeSelect: document.getElementById('degreeSelect'),
    degreeCustom: document.getElementById('degreeCustom'),
    languages: document.getElementById('languages'),
    salaryGrade: document.getElementById('salaryGrade'),
    medals: document.getElementById('medals'),

    // Card preview
    officialCard: document.getElementById('officialCard'),
    cardRole: document.getElementById('cardRole'),
    cardNameKh: document.getElementById('cardNameKh'),
    cardNameLat: document.getElementById('cardNameLat'),
    cardGender: document.getElementById('cardGender'),
    cardCivilId: document.getElementById('cardCivilId'),
    cardDob: document.getElementById('cardDob'),
    cardPob: document.getElementById('cardPob'),
    cardAddress: document.getElementById('cardAddress'),
    cardStartDate: document.getElementById('cardStartDate'),
    cardGeneralEdu: document.getElementById('cardGeneralEdu'),
    cardDegree: document.getElementById('cardDegree'),
    cardLanguages: document.getElementById('cardLanguages'),
    cardSalaryGrade: document.getElementById('cardSalaryGrade'),
    cardMedals: document.getElementById('cardMedals'),
    cardRefCode: document.getElementById('cardRefCode'),
    cardPhotoImg: document.getElementById('cardPhotoImg'),
    cardPhotoEmpty: document.getElementById('cardPhotoEmpty'),

    // Card export actions
    printCardBtn: document.getElementById('printCardBtn'),
    downloadPngBtn: document.getElementById('downloadPngBtn'),

    toastContainer: document.getElementById('toastContainer')
  };

  /* ===========================
     Khmer & Utility Helpers
     =========================== */
  function toKhmerDigits(value) {
    if (value == null) return '';
    return String(value).replace(/[0-9]/g, (digit) => KHMER_DIGITS[Number(digit)]);
  }

  function formatDisplayValue(value) {
    const trimmed = String(value || '').trim();
    if (!trimmed) return '';
    return el.autoKhmerDigits.checked ? toKhmerDigits(trimmed) : trimmed;
  }

  function formatKhmerBirthDate(isoDate) {
    const parts = String(isoDate || '').split('-');
    if (parts.length !== 3) return '';
    const [year, month, day] = parts;
    const monthName = KHMER_MONTHS[Number(month) - 1] || month;
    const dayNum = String(Number(day));
    return `${toKhmerDigits(dayNum)} ${monthName} ${toKhmerDigits(year)}`;
  }

  function formatKhmerServiceDate(isoDate) {
    const parts = String(isoDate || '').split('-');
    if (parts.length !== 3) return '';
    const [year, month, day] = parts;
    return `ថ្ងៃទី${toKhmerDigits(day)}-${toKhmerDigits(month)}-${toKhmerDigits(year)}`;
  }

  function loadRefSequence() {
    try {
      const n = Number(localStorage.getItem(REF_SEQ_KEY));
      return Number.isFinite(n) && n > 0 ? n : 1;
    } catch {
      return 1;
    }
  }

  function incrementRefSequence() {
    refSequence += 1;
    try {
      localStorage.setItem(REF_SEQ_KEY, String(refSequence));
    } catch {
      // Ignore storage failures
    }
  }

  function buildNextRefCode() {
    const year = new Date().getFullYear();
    const seq = String(refSequence).padStart(3, '0');
    return `KC/${toKhmerDigits(year)}/${toKhmerDigits(seq)}`;
  }

  function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast ${type === 'success' ? 'is-success' : type === 'error' ? 'is-error' : ''}`;
    toast.textContent = message;
    el.toastContainer.appendChild(toast);
    setTimeout(() => {
      toast.remove();
    }, 3800);
  }

  /* ===========================
     Photo Upload & Compression
     =========================== */
  function setPhoto(dataUrl) {
    currentPhotoDataUrl = dataUrl || '';
    if (currentPhotoDataUrl) {
      el.formPhotoPreview.src = currentPhotoDataUrl;
      el.formPhotoPreview.classList.remove('hidden');
      el.photoPlaceholder.classList.add('hidden');
      el.removePhotoBtn.classList.remove('hidden');

      el.cardPhotoImg.src = currentPhotoDataUrl;
      el.cardPhotoImg.classList.remove('hidden');
      el.cardPhotoEmpty.classList.add('hidden');
    } else {
      el.formPhotoPreview.removeAttribute('src');
      el.formPhotoPreview.classList.add('hidden');
      el.photoPlaceholder.classList.remove('hidden');
      el.removePhotoBtn.classList.add('hidden');

      el.cardPhotoImg.removeAttribute('src');
      el.cardPhotoImg.classList.add('hidden');
      el.cardPhotoEmpty.classList.remove('hidden');
      el.photoInput.value = '';
    }
  }

  function compressAndSetImage(file) {
    if (!file || !file.type.startsWith('image/')) {
      showToast('សូមជ្រើសរើសឯកសាររូបភាព (JPG, PNG, WEBP)។', 'error');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      if (file.type === 'image/svg+xml') {
        setPhoto(result);
        return;
      }

      const img = new Image();
      img.onload = () => {
        const maxW = 420;
        const maxH = 540;
        let { width, height } = img;
        const ratio = Math.min(maxW / width, maxH / height, 1);
        width = Math.round(width * ratio);
        height = Math.round(height * ratio);

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          setPhoto(result);
          return;
        }
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        setPhoto(canvas.toDataURL('image/jpeg', 0.86));
      };
      img.onerror = () => showToast('មិនអាចអានរូបភាពនេះបានទេ។', 'error');
      img.src = result;
    };
    reader.readAsDataURL(file);
  }

  /* ===========================
     Form State & Card Sync
     =========================== */
  function getSelectedGender() {
    const checked = el.form.querySelector('input[name="gender"]:checked');
    return checked ? checked.value : 'ប្រុស';
  }

  function setSelectedGender(gender) {
    const target = el.form.querySelector(`input[name="gender"][value="${gender === 'ស្រី' ? 'ស្រី' : 'ប្រុស'}"]`);
    if (target) target.checked = true;
  }

  function readSelectWithCustom(selectEl, customEl) {
    if (selectEl.value === OTHER_OPTION_VALUE) {
      return customEl.value.trim();
    }
    return selectEl.value.trim();
  }

  function setSelectWithCustom(selectEl, customEl, rawValue) {
    const val = String(rawValue || '').trim();
    if (!val) {
      selectEl.value = '';
      customEl.value = '';
      customEl.classList.add('hidden');
      return;
    }

    const hasPreset = Array.from(selectEl.options).some(
      (opt) => opt.value !== OTHER_OPTION_VALUE && opt.value === val
    );
    if (hasPreset) {
      selectEl.value = val;
      customEl.value = '';
      customEl.classList.add('hidden');
    } else {
      selectEl.value = OTHER_OPTION_VALUE;
      customEl.value = val;
      customEl.classList.remove('hidden');
    }
  }

  function readFormData() {
    return {
      role: el.role.value.trim(),
      refCode: buildNextRefCode(),
      fullNameKh: el.fullNameKh.value.trim(),
      fullNameLat: el.fullNameLat.value.trim(),
      gender: getSelectedGender(),
      civilId: el.civilId.value.trim(),
      dobText: el.dobText.value.trim(),
      pob: el.pob.value.trim(),
      address: el.address.value.trim(),
      startDateText: el.startDateText.value.trim(),
      generalEdu: readSelectWithCustom(el.generalEduSelect, el.generalEduCustom),
      degree: readSelectWithCustom(el.degreeSelect, el.degreeCustom),
      languages: el.languages.value.trim(),
      salaryGrade: el.salaryGrade.value.trim(),
      medals: el.medals.value.trim(),
      photoDataUrl: currentPhotoDataUrl
    };
  }

  function setCardField(node, value, fallback = '') {
    const hasVal = Boolean(value);
    node.textContent = hasVal ? value : fallback;
    node.classList.toggle('placeholder-text', !hasVal);
  }

  function renderPreview() {
    const data = readFormData();
    setCardField(el.cardRole, formatDisplayValue(data.role), 'មិនទាន់បញ្ចូលតួនាទី');
    setCardField(el.cardNameKh, formatDisplayValue(data.fullNameKh));

    el.cardNameLat.textContent = data.fullNameLat;
    el.cardNameLat.classList.toggle('hidden', !data.fullNameLat);

    el.cardGender.textContent = `ភេទ${data.gender}`;
    setCardField(el.cardCivilId, formatDisplayValue(data.civilId));
    setCardField(el.cardDob, formatDisplayValue(data.dobText));
    setCardField(el.cardPob, formatDisplayValue(data.pob));
    setCardField(el.cardAddress, formatDisplayValue(data.address));
    setCardField(el.cardStartDate, formatDisplayValue(data.startDateText));
    setCardField(el.cardGeneralEdu, formatDisplayValue(data.generalEdu));
    setCardField(el.cardDegree, formatDisplayValue(data.degree));
    setCardField(el.cardLanguages, formatDisplayValue(data.languages));
    setCardField(el.cardSalaryGrade, formatDisplayValue(data.salaryGrade));
    setCardField(el.cardMedals, formatDisplayValue(data.medals));

    el.cardRefCode.textContent = formatDisplayValue(data.refCode);
  }

  function restoreSelectSnapshot(selectEl, customEl, selectValue, customValue) {
    selectEl.value = selectValue || '';
    const isOther = selectEl.value === OTHER_OPTION_VALUE;
    customEl.value = isOther ? customValue || '' : '';
    customEl.classList.toggle('hidden', !isOther);
  }

  function populateForm(record) {
    if (!record) {
      resetForm();
      return;
    }

    el.role.value = record.role || '';
    el.fullNameKh.value = record.fullNameKh || '';
    el.fullNameLat.value = record.fullNameLat || '';
    setSelectedGender(record.gender || 'ប្រុស');
    el.civilId.value = record.civilId || '';
    el.dobText.value = record.dobText || '';
    el.dobPicker.value = record.dobPicker || '';
    el.pob.value = record.pob || '';
    el.address.value = record.address || '';
    el.startDateText.value = record.startDateText || '';
    el.startDatePicker.value = record.startDatePicker || '';

    if ('generalEduSelectValue' in record) {
      restoreSelectSnapshot(
        el.generalEduSelect,
        el.generalEduCustom,
        record.generalEduSelectValue,
        record.generalEduCustomValue
      );
    } else {
      setSelectWithCustom(el.generalEduSelect, el.generalEduCustom, record.generalEdu);
    }

    if ('degreeSelectValue' in record) {
      restoreSelectSnapshot(
        el.degreeSelect,
        el.degreeCustom,
        record.degreeSelectValue,
        record.degreeCustomValue
      );
    } else {
      setSelectWithCustom(el.degreeSelect, el.degreeCustom, record.degree);
    }

    el.languages.value = record.languages || '';
    el.salaryGrade.value = record.salaryGrade || '';
    el.medals.value = record.medals || '';
    setPhoto(record.photoDataUrl || '');

    clearValidationErrors();
    renderPreview();
  }

  function captureFormSnapshot() {
    return {
      role: el.role.value,
      fullNameKh: el.fullNameKh.value,
      fullNameLat: el.fullNameLat.value,
      gender: getSelectedGender(),
      civilId: el.civilId.value,
      dobText: el.dobText.value,
      dobPicker: el.dobPicker.value,
      pob: el.pob.value,
      address: el.address.value,
      startDateText: el.startDateText.value,
      startDatePicker: el.startDatePicker.value,
      generalEduSelectValue: el.generalEduSelect.value,
      generalEduCustomValue: el.generalEduCustom.value,
      degreeSelectValue: el.degreeSelect.value,
      degreeCustomValue: el.degreeCustom.value,
      languages: el.languages.value,
      salaryGrade: el.salaryGrade.value,
      medals: el.medals.value,
      photoDataUrl: currentPhotoDataUrl
    };
  }

  function updateSampleToggleButton(active) {
    isSampleActive = Boolean(active);
    el.fillSampleBtn.classList.toggle('is-sample-active', isSampleActive);
    el.fillSampleBtn.setAttribute('aria-pressed', isSampleActive ? 'true' : 'false');
    el.fillSampleBtn.title = isSampleActive
      ? 'ចុចដើម្បីត្រឡប់ទៅទិន្នន័យដើមវិញ'
      : 'បំពេញទិន្នន័យគំរូដូចរូបភាពដើម្បីសាកល្បង';
    if (el.fillSampleIconSample) {
      el.fillSampleIconSample.classList.toggle('hidden', isSampleActive);
    }
    if (el.fillSampleIconBack) {
      el.fillSampleIconBack.classList.toggle('hidden', !isSampleActive);
    }
    if (el.fillSampleBtnLabel) {
      el.fillSampleBtnLabel.textContent = isSampleActive
        ? 'ត្រឡប់ក្រោយ (ដកគំរូ)'
        : 'បំពេញទិន្នន័យគំរូ';
    }
  }

  function resetForm() {
    el.form.reset();
    setSelectedGender('ប្រុស');
    setPhoto('');
    el.dobPicker.value = '';
    el.startDatePicker.value = '';
    el.generalEduCustom.classList.add('hidden');
    el.degreeCustom.classList.add('hidden');
    preSampleSnapshot = null;
    updateSampleToggleButton(false);
    clearValidationErrors();
    renderPreview();
  }

  function clearValidationErrors() {
    el.formErrorBox.classList.add('hidden');
    el.formErrorBox.textContent = '';
    el.form.querySelectorAll('.is-invalid').forEach((node) => node.classList.remove('is-invalid'));
  }

  function validateForm() {
    clearValidationErrors();
    const requiredFields = [
      { input: el.role, label: 'តួនាទី' },
      { input: el.fullNameKh, label: 'គោត្តនាម និងនាម (អក្សរខ្មែរ)' },
      { input: el.civilId, label: 'អត្តលេខមន្ត្រីរាជការ' }
    ];

    const missing = [];
    for (const item of requiredFields) {
      if (!item.input.value.trim()) {
        item.input.classList.add('is-invalid');
        missing.push(item.label);
      }
    }

    if (missing.length > 0) {
      el.formErrorBox.textContent = `សូមបំពេញព័ត៌មានចាំបាច់៖ ${missing.join(' • ')}`;
      el.formErrorBox.classList.remove('hidden');
      const firstInvalid = el.form.querySelector('.is-invalid');
      if (firstInvalid) firstInvalid.focus();
      return false;
    }

    return true;
  }

  /* ===========================
     Sample Data Generator
     =========================== */
  function createSamplePortraitSvgDataUrl() {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="380" viewBox="0 0 300 380">
      <defs>
        <linearGradient id="idBg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#dbeafe"/>
          <stop offset="100%" stop-color="#bfdbfe"/>
        </linearGradient>
      </defs>
      <rect width="300" height="380" fill="url(#idBg)"/>
      <!-- Short Natural Neck & Chin Shadow -->
      <path d="M128 194h44v40h-44z" fill="#d4a380"/>
      <path d="M128 194c12 12 32 12 44 0v14c-14 8-30 8-44 0z" fill="#b98764"/>
      <!-- Ears -->
      <ellipse cx="104" cy="156" rx="7" ry="12" fill="#cfa07e"/>
      <ellipse cx="196" cy="156" rx="7" ry="12" fill="#cfa07e"/>
      <!-- Head -->
      <ellipse cx="150" cy="152" rx="45" ry="54" fill="#e2b492"/>
      <!-- Hair -->
      <path d="M104 146c-2-36 18-62 46-62 28 0 48 24 46 62-4-18-13-29-26-34-12-5-28-3-40 2-12 5-21 15-26 32z" fill="#1e242b"/>
      <!-- Face Details -->
      <path d="M123 138c6-4 14-4 19-1" stroke="#262c36" stroke-width="3" stroke-linecap="round" fill="none"/>
      <path d="M158 137c5-3 13-3 19 1" stroke="#262c36" stroke-width="3" stroke-linecap="round" fill="none"/>
      <circle cx="132" cy="149" r="3.5" fill="#1e242b"/>
      <circle cx="168" cy="149" r="3.5" fill="#1e242b"/>
      <path d="M150 148v17c0 3-3 4-5 4" stroke="#b98764" stroke-width="2.4" stroke-linecap="round" fill="none"/>
      <path d="M137 178c7 6 19 6 26 0" stroke="#9d634a" stroke-width="2.6" stroke-linecap="round" fill="none"/>
      <!-- Formal Suit, Shirt & Tie -->
      <path d="M20 380c5-82 44-136 106-154l24 68 24-68c62 18 101 72 106 154H20z" fill="#1f324d"/>
      <path d="M122 224l28 78 28-78c-9-4-19-6-28-6s-19 2-28 6z" fill="#f8fafc"/>
      <path d="M128 218l22 30-16 12-16-32z" fill="#ffffff" stroke="#cbd5e1" stroke-width="1"/>
      <path d="M172 218l-22 30 16 12 16-32z" fill="#ffffff" stroke="#cbd5e1" stroke-width="1"/>
      <path d="M144 238h12l-2 10h-8z" fill="#5c1115"/>
      <path d="M146 248h8l5 64-9 18-9-18 5-64z" fill="#7a191e"/>
      <path d="M124 226l26 74-18-8-22-48z" fill="#2a4263"/>
      <path d="M176 226l-26 74 18-8 22-48z" fill="#2a4263"/>
    </svg>`;
    return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
  }

  function toggleSampleRecord() {
    if (isSampleActive) {
      const snapshot = preSampleSnapshot;
      preSampleSnapshot = null;
      populateForm(snapshot);
      updateSampleToggleButton(false);
      showToast('បានត្រឡប់ទៅទិន្នន័យមុនរួចរាល់។', 'info');
      return;
    }

    preSampleSnapshot = captureFormSnapshot();
    populateForm({
      role: 'ប្រធាននាយកដ្ឋាន',
      fullNameKh: 'កែវ កាន់វីរៈ',
      fullNameLat: 'Keo Kannvirak',
      gender: 'ប្រុស',
      civilId: '១៦៨២១០០០៣៤',
      dobText: '២៧ មិថុនា ១៩៦៨',
      pob: 'ឃុំរកា ស្រុកទ្រាំង ខេត្តតាកែវ',
      address: 'ភូមិទី១៣ សង្កាត់បឹងកក់I ខណ្ឌទួលគោក រាជធានីភ្នំពេញ',
      startDateText: 'ថ្ងៃទី១០-១០-១៩៨៧',
      generalEdu: 'ទុតិយភូមិ',
      degree: 'បរិញ្ញាបត្រជាន់ខ្ពស់',
      languages: 'អង់គ្លេស',
      salaryGrade: 'ក២-៣ (អនុក្រឹត្យ៖ ៨៥៩ អនក្រ.តត) នឹងដាក់ស្នើសុំ ក២-២ (ឆ្នាំ២០១៩មិនទាន់ធ្លាក់)',
      medals: 'មេដាយមុនីសារាភណ្ឌ ថ្នាក់ធិបឌិន្ទ (២០១៨)',
      photoDataUrl: createSamplePortraitSvgDataUrl()
    });
    updateSampleToggleButton(true);
    showToast('បានបំពេញទិន្នន័យគំរូរួចរាល់។ ចុចម្តងទៀតដើម្បីត្រឡប់ក្រោយ ឬចុច «ចុះឈ្មោះ»។', 'info');
  }

  /* ===========================
     Card Canvas Rendering & PNG
     =========================== */
  function triggerDownload(blobOrUrl, filename) {
    const link = document.createElement('a');
    if (typeof blobOrUrl === 'string') {
      link.href = blobOrUrl;
    } else {
      const url = URL.createObjectURL(blobOrUrl);
      link.href = url;
      setTimeout(() => URL.revokeObjectURL(url), 4000);
    }
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
  }

  function wrapCanvasText(ctx, text, maxWidth) {
    const str = String(text || '');
    if (!str) return [''];
    const words = str.split(' ');
    const lines = [];
    let current = '';

    for (const word of words) {
      const test = current ? `${current} ${word}` : word;
      if (ctx.measureText(test).width <= maxWidth) {
        current = test;
      } else {
        if (current) lines.push(current);
        if (ctx.measureText(word).width <= maxWidth) {
          current = word;
        } else {
          let chunk = '';
          for (const ch of word) {
            if (ctx.measureText(chunk + ch).width > maxWidth && chunk) {
              lines.push(chunk);
              chunk = ch;
            } else {
              chunk += ch;
            }
          }
          current = chunk;
        }
      }
    }
    if (current) lines.push(current);
    return lines.length ? lines : [''];
  }

  function loadImageAsync(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = src;
    });
  }

  function layoutStyledRuns(ctx, segments, maxWidth) {
    const lines = [[]];
    let currentLineWidth = 0;

    for (const seg of segments) {
      if (!seg.text) continue;
      ctx.font = seg.font;
      const words = seg.text.trim().split(/\s+/);
      words.forEach((word, wIdx) => {
        const prefix = currentLineWidth > 0 ? (wIdx === 0 ? (seg.leadingGap ?? '  ') : ' ') : '';
        const piece = prefix + word;
        const pieceW = ctx.measureText(piece).width;

        if (currentLineWidth > 0 && currentLineWidth + pieceW > maxWidth) {
          lines.push([]);
          currentLineWidth = 0;
        }

        const token = currentLineWidth > 0 ? piece : word;
        const tokenW = currentLineWidth > 0 ? pieceW : ctx.measureText(word).width;
        if (tokenW <= maxWidth) {
          lines[lines.length - 1].push({
            text: token,
            font: seg.font,
            color: seg.color,
            dy: seg.dy || 0,
            width: tokenW
          });
          currentLineWidth += tokenW;
        } else {
          const wrapped = wrapCanvasText(ctx, word, maxWidth);
          wrapped.forEach((chunk, cIdx) => {
            if (cIdx > 0) lines.push([]);
            const cw = ctx.measureText(chunk).width;
            lines[lines.length - 1].push({
              text: chunk,
              font: seg.font,
              color: seg.color,
              dy: seg.dy || 0,
              width: cw
            });
            currentLineWidth = cw;
          });
        }
      });
    }

    return lines.length && lines[0].length ? lines : [[]];
  }

  function drawStyledLines(ctx, styledLines, startX, startY, lineH, fallbackColor = '#0f172a') {
    let y = startY;
    styledLines.forEach((lineRuns) => {
      let x = startX;
      lineRuns.forEach((run) => {
        ctx.font = run.font;
        ctx.fillStyle = run.color || fallbackColor;
        ctx.fillText(run.text, x, y + (run.dy || 0));
        x += run.width;
      });
      y += lineH;
    });
    return y;
  }

  function createCultureCrestDataUrl(isWatermark = false) {
    const svg = isWatermark
      ? `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" viewBox="0 0 64 64" fill="none">
          <circle cx="32" cy="32" r="29" stroke="#7A191E" stroke-width="1.5"/>
          <circle cx="32" cy="32" r="23" stroke="#C89D28" stroke-width="1" stroke-dasharray="3 3"/>
          <path d="M32 13C35.5 19.5 39 24.5 39 30.5C39 35.5 35.8 39 32 39C28.2 39 25 35.5 25 30.5C25 24.5 28.5 19.5 32 13Z" fill="#7A191E"/>
          <path d="M21.5 21.5C24.5 24 27.5 28.5 26.8 34C26.2 38.2 22.8 40.5 19 39.5C15.5 38.5 14 33.8 15.5 29C16.8 25 19.2 22.8 21.5 21.5Z" fill="#C89D28"/>
          <path d="M42.5 21.5C39.5 24 36.5 28.5 37.2 34C37.8 38.2 41.2 40.5 45 39.5C48.5 38.5 50 33.8 48.5 29C47.2 25 44.8 22.8 42.5 21.5Z" fill="#C89D28"/>
          <path d="M18 44.5C22.5 42 41.5 42 46 44.5C43 48.5 38 50.5 32 50.5C26 50.5 21 48.5 18 44.5Z" fill="#7A191E"/>
        </svg>`
      : `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 64 64" fill="none">
          <circle cx="32" cy="32" r="30" fill="#7A191E" stroke="#C89D28" stroke-width="2.5"/>
          <path d="M32 13C35.5 19.5 39 24.5 39 30.5C39 35.5 35.8 39 32 39C28.2 39 25 35.5 25 30.5C25 24.5 28.5 19.5 32 13Z" fill="#F6E6B4"/>
          <path d="M21.5 21.5C24.5 24 27.5 28.5 26.8 34C26.2 38.2 22.8 40.5 19 39.5C15.5 38.5 14 33.8 15.5 29C16.8 25 19.2 22.8 21.5 21.5Z" fill="#D4AF37"/>
          <path d="M42.5 21.5C39.5 24 36.5 28.5 37.2 34C37.8 38.2 41.2 40.5 45 39.5C48.5 38.5 50 33.8 48.5 29C47.2 25 44.8 22.8 42.5 21.5Z" fill="#D4AF37"/>
          <path d="M18 44.5C22.5 42 41.5 42 46 44.5C43 48.5 38 50.5 32 50.5C26 50.5 21 48.5 18 44.5Z" fill="#F6E6B4"/>
        </svg>`;
    return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
  }

  function drawRoundedRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  async function buildCardCanvas(data) {
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready;
    }

    const framed = el.cardPinsToggle.checked;
    const scale = 2;
    const cardW = 1040;
    const paddingX = 48;
    const headerTop = 36;
    const headerDividerY = headerTop + 76;
    const bodyTopY = headerDividerY + 22;
    const labelW = 290;
    const colonW = 28;
    const lineH = 40;
    const photoW = 188;
    const photoH = 236;
    const photoX = cardW - paddingX - photoW;
    const photoY = bodyTopY;

    const fontRegular = '23px "Battambang", "Khmer OS Battambang", "Kantumruy Pro", sans-serif';
    const fontBold = '700 24px "Battambang", "Khmer OS Battambang", "Kantumruy Pro", sans-serif';
    const fontLatin = '700 22px "Kantumruy Pro", sans-serif';

    const measureCanvas = document.createElement('canvas');
    const mCtx = measureCanvas.getContext('2d');

    const valueX = paddingX + labelW + colonW;
    const topValueMaxW = photoX - 28 - valueX;
    const roleBoxW = photoX - 28 - paddingX;
    const roleMaxW = roleBoxW - 26;
    const bottomValueMaxW = cardW - paddingX - valueX;

    mCtx.font = fontBold;
    const rolePrefix = '- តួនាទីៈ ';
    const rolePrefixW = mCtx.measureText(rolePrefix).width;
    const roleText = `${rolePrefix}${formatDisplayValue(data.role) || 'មិនទាន់បញ្ចូលតួនាទី'}`;
    const roleLines = wrapCanvasText(mCtx, roleText, roleMaxW);

    const row1Segments = [
      { text: formatDisplayValue(data.fullNameKh), font: fontBold, dy: 0 },
      { text: data.fullNameLat || '', font: fontLatin, dy: 2 },
      { text: `ភេទ${data.gender}`, font: fontRegular, dy: 0 }
    ];
    const row1Lines = layoutStyledRuns(mCtx, row1Segments, topValueMaxW);

    mCtx.font = fontRegular;
    const topRows = [
      { label: '១.គោត្តនាម និងនាម', styledLines: row1Lines },
      { label: '  - អត្តលេខមន្ត្រីរាជការ', lines: wrapCanvasText(mCtx, formatDisplayValue(data.civilId), topValueMaxW) },
      { label: '២.ថ្ងៃខែឆ្នាំកំណើត', lines: wrapCanvasText(mCtx, formatDisplayValue(data.dobText), topValueMaxW) },
      { label: '៣.ទីកន្លែងកំណើត', lines: wrapCanvasText(mCtx, formatDisplayValue(data.pob), topValueMaxW) }
    ];

    const bottomRows = [
      { label: '៤.អាសយដ្ឋានបច្ចុប្បន្ន', lines: wrapCanvasText(mCtx, formatDisplayValue(data.address), bottomValueMaxW) },
      { label: '៥.ថ្ងៃចូលបម្រើការងារ', lines: wrapCanvasText(mCtx, formatDisplayValue(data.startDateText), bottomValueMaxW) },
      { label: '៦.កម្រិតវប្បធម៌ទូទៅ', lines: wrapCanvasText(mCtx, formatDisplayValue(data.generalEdu), bottomValueMaxW) },
      { label: '៧.សញ្ញាបត្រ', lines: wrapCanvasText(mCtx, formatDisplayValue(data.degree), bottomValueMaxW) },
      { label: '៨.ចំណេះដឹងផ្នែកភាសា', lines: wrapCanvasText(mCtx, formatDisplayValue(data.languages), bottomValueMaxW) },
      { label: '៩.កាំប្រាក់ចុងក្រោយ', lines: wrapCanvasText(mCtx, formatDisplayValue(data.salaryGrade), bottomValueMaxW) }
    ];

    const roleBoxH = roleLines.length * lineH + 10;
    let cursorY = bodyTopY + roleBoxH + 12;
    topRows.forEach((row) => {
      const count = row.styledLines ? row.styledLines.length : row.lines.length;
      cursorY += count * lineH;
    });
    cursorY = Math.max(cursorY, photoY + photoH + 16);

    bottomRows.forEach((row) => {
      cursorY += row.lines.length * lineH;
    });

    const medalsSegments = [
      { text: '១០.ធ្លាប់ទទួលបានគ្រឿងឥស្សរិយយសចុងក្រោយ', font: fontRegular, color: '#1e293b' },
      { text: '៖', font: fontRegular, color: '#7a191e', leadingGap: ' ' },
      { text: formatDisplayValue(data.medals), font: fontRegular, color: '#0f172a' }
    ];
    const medalsLines = layoutStyledRuns(mCtx, medalsSegments, cardW - paddingX * 2);
    cursorY += medalsLines.length * lineH + 22;
    const cardH = Math.max(cursorY + 76, 650);

    const canvas = document.createElement('canvas');
    canvas.width = cardW * scale;
    canvas.height = cardH * scale;
    const ctx = canvas.getContext('2d');
    ctx.scale(scale, scale);

    // Warm Ivory Surface + Cultural Frame
    if (framed) {
      ctx.fillStyle = '#efe7d4';
      ctx.fillRect(0, 0, cardW, cardH);

      const bgGrad = ctx.createLinearGradient(0, 12, 0, cardH - 12);
      bgGrad.addColorStop(0, '#ffffff');
      bgGrad.addColorStop(1, '#fcf9f2');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(12, 12, cardW - 24, cardH - 24);

      ctx.strokeStyle = '#c89d28';
      ctx.lineWidth = 4;
      ctx.strokeRect(12, 12, cardW - 24, cardH - 24);

      ctx.strokeStyle = 'rgba(122, 25, 30, 0.24)';
      ctx.lineWidth = 1;
      ctx.strokeRect(18, 18, cardW - 36, cardH - 36);

      // 4 Khmer Gold Corner Brackets
      const cSize = 26;
      const offset = 24;
      ctx.strokeStyle = '#9e7818';
      ctx.lineWidth = 3;
      [
        [offset, offset, 1, 1],
        [cardW - offset, offset, -1, 1],
        [offset, cardH - offset, 1, -1],
        [cardW - offset, cardH - offset, -1, -1]
      ].forEach(([cx, cy, dx, dy]) => {
        ctx.beginPath();
        ctx.moveTo(cx, cy + dy * cSize);
        ctx.lineTo(cx, cy);
        ctx.lineTo(cx + dx * cSize, cy);
        ctx.stroke();
      });
    } else {
      const bgGrad = ctx.createLinearGradient(0, 0, 0, cardH);
      bgGrad.addColorStop(0, '#ffffff');
      bgGrad.addColorStop(1, '#fcf9f2');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, cardW, cardH);
      ctx.strokeStyle = '#d7c79c';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(0.75, 0.75, cardW - 1.5, cardH - 1.5);
    }

    // Center Subtle Watermark
    try {
      const wmImg = await loadImageAsync(createCultureCrestDataUrl(true));
      ctx.save();
      ctx.globalAlpha = 0.045;
      ctx.drawImage(wmImg, cardW / 2 - 155, cardH * 0.56 - 155, 310, 310);
      ctx.restore();
    } catch {
      // Non-fatal if watermark SVG fails
    }

    // Institutional Culture Card Header
    ctx.textBaseline = 'top';
    try {
      const crestImg = await loadImageAsync(createCultureCrestDataUrl(false));
      ctx.drawImage(crestImg, paddingX, headerTop + 2, 62, 62);
    } catch {
      // Non-fatal
    }

    ctx.fillStyle = '#7a191e';
    ctx.font = '600 18px "Kantumruy Pro", sans-serif';
    ctx.fillText('ក្រសួងវប្បធម៌ និងវិចិត្រសិល្បៈ', paddingX + 76, headerTop + 4);

    ctx.fillStyle = '#5c1115';
    ctx.font = '19px "Moul", "Battambang", "Kantumruy Pro", sans-serif';
    ctx.fillText('មន្ទីរវប្បធម៌ និងវិចិត្រសិល្បៈ ខេត្តកំពង់ឆ្នាំង', paddingX + 76, headerTop + 33);

    // Header Doc Badge
    const badgeLabel = 'ប្រវត្តិរូបសង្ខេប';
    ctx.font = '700 18px "Kantumruy Pro", sans-serif';
    const badgeTextW = ctx.measureText(badgeLabel).width;
    const badgeW = badgeTextW + 30;
    const badgeH = 36;
    const badgeX = cardW - paddingX - badgeW;
    const badgeY = headerTop + 15;
    drawRoundedRect(ctx, badgeX, badgeY, badgeW, badgeH, 18);
    ctx.fillStyle = '#fbf4df';
    ctx.fill();
    ctx.strokeStyle = '#dec271';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#694b08';
    ctx.fillText(badgeLabel, badgeX + 15, badgeY + 5);

    // Header Crimson + Gold Double Divider
    ctx.strokeStyle = '#7a191e';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(paddingX, headerDividerY);
    ctx.lineTo(cardW - paddingX, headerDividerY);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(200, 157, 40, 0.8)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(paddingX, headerDividerY + 5);
    ctx.lineTo(cardW - paddingX, headerDividerY + 5);
    ctx.stroke();

    // Role Highlight Box
    const roleGrad = ctx.createLinearGradient(paddingX, bodyTopY, paddingX + roleBoxW, bodyTopY);
    roleGrad.addColorStop(0, 'rgba(122, 25, 30, 0.07)');
    roleGrad.addColorStop(1, 'rgba(200, 157, 40, 0.02)');
    drawRoundedRect(ctx, paddingX, bodyTopY, roleBoxW, roleBoxH, 6);
    ctx.fillStyle = roleGrad;
    ctx.fill();

    ctx.fillStyle = '#7a191e';
    ctx.fillRect(paddingX, bodyTopY, 5, roleBoxH);

    let y = bodyTopY + 5;
    ctx.font = fontBold;
    roleLines.forEach((ln, idx) => {
      if (idx === 0 && ln.startsWith(rolePrefix)) {
        ctx.fillStyle = '#7a191e';
        ctx.fillText(rolePrefix, paddingX + 16, y);
        ctx.fillStyle = '#0f172a';
        ctx.fillText(ln.slice(rolePrefix.length), paddingX + 16 + rolePrefixW, y);
      } else {
        ctx.fillStyle = '#0f172a';
        ctx.fillText(ln, paddingX + 16, y);
      }
      y += lineH;
    });

    y += 12;
    topRows.forEach((row) => {
      ctx.font = fontRegular;
      ctx.fillStyle = '#1e293b';
      ctx.fillText(row.label, paddingX, y);
      ctx.fillStyle = '#7a191e';
      ctx.fillText('៖', paddingX + labelW, y);
      ctx.fillStyle = '#0f172a';

      const rowStartY = y;
      if (row.styledLines) {
        y = drawStyledLines(ctx, row.styledLines, valueX, y, lineH);
      } else {
        row.lines.forEach((ln) => {
          ctx.fillText(ln, valueX, y);
          y += lineH;
        });
      }

      // Subtle dotted row guide
      ctx.save();
      ctx.setLineDash([2, 4]);
      ctx.strokeStyle = 'rgba(200, 157, 40, 0.3)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(paddingX, Math.max(rowStartY + lineH - 4, y - 4));
      ctx.lineTo(photoX - 24, Math.max(rowStartY + lineH - 4, y - 4));
      ctx.stroke();
      ctx.restore();
    });

    // Double-Matted Gold Portrait Frame (4x6)
    ctx.fillStyle = '#fffdf8';
    ctx.fillRect(photoX, photoY, photoW, photoH);
    ctx.strokeStyle = '#c89d28';
    ctx.lineWidth = 3;
    ctx.strokeRect(photoX, photoY, photoW, photoH);

    const innerPad = 6;
    const innerX = photoX + innerPad;
    const innerY = photoY + innerPad;
    const innerW = photoW - innerPad * 2;
    const innerH = photoH - innerPad * 2;

    if (data.photoDataUrl) {
      const img = await loadImageAsync(data.photoDataUrl);
      const imgRatio = img.width / img.height;
      const boxRatio = innerW / innerH;
      let sx = 0;
      let sy = 0;
      let sWidth = img.width;
      let sHeight = img.height;
      if (imgRatio > boxRatio) {
        sWidth = img.height * boxRatio;
        sx = (img.width - sWidth) / 2;
      } else {
        sHeight = img.width / boxRatio;
        sy = (img.height - sHeight) * 0.15;
      }
      ctx.drawImage(img, sx, sy, sWidth, sHeight, innerX, innerY, innerW, innerH);
    } else {
      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = '#d7c79c';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(innerX, innerY, innerW, innerH);
      ctx.restore();
      ctx.fillStyle = '#94a3b8';
      ctx.font = '18px "Kantumruy Pro", sans-serif';
      ctx.fillText('រូបថត ៤×៦', photoX + 46, photoY + photoH / 2 - 12);
    }

    y = Math.max(y, photoY + photoH + 16);
    ctx.font = fontRegular;

    bottomRows.forEach((row) => {
      ctx.fillStyle = '#1e293b';
      ctx.fillText(row.label, paddingX, y);
      ctx.fillStyle = '#7a191e';
      ctx.fillText('៖', paddingX + labelW, y);
      ctx.fillStyle = '#0f172a';
      row.lines.forEach((ln) => {
        ctx.fillText(ln, valueX, y);
        y += lineH;
      });

      ctx.save();
      ctx.setLineDash([2, 4]);
      ctx.strokeStyle = 'rgba(200, 157, 40, 0.3)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(paddingX, y - 4);
      ctx.lineTo(cardW - paddingX, y - 4);
      ctx.stroke();
      ctx.restore();
    });

    y = drawStyledLines(ctx, medalsLines, paddingX, y, lineH);

    // Official Footer Bar
    const footerLineY = cardH - 64;
    ctx.strokeStyle = 'rgba(200, 157, 40, 0.5)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(paddingX, footerLineY);
    ctx.lineTo(cardW - paddingX, footerLineY);
    ctx.stroke();

    ctx.fillStyle = '#718096';
    ctx.font = '500 17px "Kantumruy Pro", sans-serif';
    ctx.fillText('ឯកសារផ្លូវការ • ខេត្តកំពង់ឆ្នាំង', paddingX, cardH - 49);

    const refText = formatDisplayValue(data.refCode) || buildNextRefCode();
    ctx.font = '700 19px "Kantumruy Pro", sans-serif';
    const refW = ctx.measureText(refText).width;
    const pillW = refW + 26;
    const pillH = 34;
    const pillX = cardW - paddingX - pillW;
    const pillY = cardH - 54;
    drawRoundedRect(ctx, pillX, pillY, pillW, pillH, 8);
    ctx.fillStyle = '#fbf4df';
    ctx.fill();
    ctx.strokeStyle = '#dfc472';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#694b08';
    ctx.fillText(refText, pillX + 13, pillY + 4);

    return canvas;
  }

  async function downloadCardAsPng() {
    try {
      const data = readFormData();
      const canvas = await buildCardCanvas(data);
      const safeId = (data.civilId || data.fullNameLat || 'staff').replace(/[^\w\u1780-\u17FF-]+/g, '_');
      triggerDownload(canvas.toDataURL('image/png'), `card-${safeId}.png`);
      showToast('បានទាញយករូបភាពកាត (PNG) រួចរាល់។', 'success');
    } catch {
      showToast('មិនអាចទាញយក PNG បានទេ សូមប្រើ «បោះពុម្ព / រក្សាទុក PDF» ជំនួស។', 'error');
    }
  }

  /* ===========================
     Telegram Submission (Server)
     =========================== */
  async function sendViaServer(data, cardCanvas) {
    if (window.location.protocol === 'file:') {
      throw new Error('សូមបើកគេហទំព័រតាមម៉ាស៊ីនមេ (http://localhost:3000) ដើម្បីផ្ញើចូល Telegram Group។');
    }

    const cardImageBase64 = cardCanvas ? cardCanvas.toDataURL('image/png') : '';
    const res = await fetch('/api/submit-staff', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        staff: {
          ...data,
          role: formatDisplayValue(data.role),
          refCode: formatDisplayValue(data.refCode),
          fullNameKh: formatDisplayValue(data.fullNameKh),
          civilId: formatDisplayValue(data.civilId),
          dobText: formatDisplayValue(data.dobText),
          pob: formatDisplayValue(data.pob),
          address: formatDisplayValue(data.address),
          startDateText: formatDisplayValue(data.startDateText),
          generalEdu: formatDisplayValue(data.generalEdu),
          degree: formatDisplayValue(data.degree),
          languages: formatDisplayValue(data.languages),
          salaryGrade: formatDisplayValue(data.salaryGrade),
          medals: formatDisplayValue(data.medals)
        },
        cardImageBase64,
        sendCardImage: true
      })
    });
    const json = await res.json();
    if (!res.ok || !json.ok) {
      throw new Error(json.error || 'ម៉ាស៊ីនមេមិនអាចផ្ញើចូល Telegram បានទេ។');
    }
    return json;
  }

  async function handleFormSubmit(e) {
    e.preventDefault();
    if (!validateForm()) return;

    const payload = readFormData();

    el.submitTelegramBtn.disabled = true;
    const originalLabel = el.submitBtnLabel.textContent;
    el.submitBtnLabel.textContent = 'កំពុងចុះឈ្មោះ...';

    try {
      const cardCanvas = await buildCardCanvas(payload);
      await sendViaServer(payload, cardCanvas);

      incrementRefSequence();
      resetForm();
      showToast(`បានចុះឈ្មោះ «${payload.fullNameKh}» រួចរាល់!`, 'success');
    } catch (err) {
      showToast(err.message || 'ចុះឈ្មោះមិនបានសម្រេចទេ សូមសាកល្បងម្តងទៀត។', 'error');
    } finally {
      el.submitTelegramBtn.disabled = false;
      el.submitBtnLabel.textContent = originalLabel;
    }
  }

  /* ===========================
     Event Listeners
     =========================== */
  function bindEvents() {
    const liveInputs = [
      el.role,
      el.fullNameKh,
      el.fullNameLat,
      el.civilId,
      el.dobText,
      el.pob,
      el.address,
      el.startDateText,
      el.languages,
      el.salaryGrade,
      el.medals
    ];

    liveInputs.forEach((input) => {
      input.addEventListener('input', () => {
        input.classList.remove('is-invalid');
        renderPreview();
      });
    });

    function bindSelectWithCustom(selectEl, customEl) {
      selectEl.addEventListener('change', () => {
        const isOther = selectEl.value === OTHER_OPTION_VALUE;
        customEl.classList.toggle('hidden', !isOther);
        if (isOther) {
          customEl.focus();
        } else {
          customEl.value = '';
        }
        renderPreview();
      });

      customEl.addEventListener('input', renderPreview);
    }

    bindSelectWithCustom(el.generalEduSelect, el.generalEduCustom);
    bindSelectWithCustom(el.degreeSelect, el.degreeCustom);

    el.form.querySelectorAll('input[name="gender"]').forEach((radio) => {
      radio.addEventListener('change', renderPreview);
    });

    el.autoKhmerDigits.addEventListener('change', renderPreview);
    el.cardPinsToggle.addEventListener('change', () => {
      el.officialCard.classList.toggle('is-framed', el.cardPinsToggle.checked);
    });

    el.dobPicker.addEventListener('change', () => {
      if (!el.dobPicker.value) return;
      el.dobText.value = formatKhmerBirthDate(el.dobPicker.value);
      renderPreview();
    });

    el.startDatePicker.addEventListener('change', () => {
      if (!el.startDatePicker.value) return;
      el.startDateText.value = formatKhmerServiceDate(el.startDatePicker.value);
      renderPreview();
    });

    // Quick chip helpers
    document.querySelectorAll('.quick-chips').forEach((container) => {
      const targetId = container.getAttribute('data-target');
      const targetInput = document.getElementById(targetId);
      if (!targetInput) return;

      container.querySelectorAll('.chip').forEach((chip) => {
        chip.addEventListener('click', () => {
          const val = chip.getAttribute('data-value') || '';
          const parts = targetInput.value
            .trim()
            .split(',')
            .map((p) => p.trim())
            .filter(Boolean);
          if (parts.includes(val)) {
            targetInput.value = parts.filter((p) => p !== val).join(', ');
          } else {
            parts.push(val);
            targetInput.value = parts.join(', ');
          }
          renderPreview();
          targetInput.focus();
        });
      });
    });

    // Photo dropzone events
    el.photoDropzone.addEventListener('click', () => el.photoInput.click());
    el.choosePhotoBtn.addEventListener('click', () => el.photoInput.click());
    el.removePhotoBtn.addEventListener('click', () => setPhoto(''));

    el.photoDropzone.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        el.photoInput.click();
      }
    });

    el.photoInput.addEventListener('change', () => {
      const file = el.photoInput.files && el.photoInput.files[0];
      if (file) compressAndSetImage(file);
    });

    el.photoDropzone.addEventListener('dragover', (e) => {
      e.preventDefault();
      el.photoDropzone.classList.add('is-dragover');
    });

    el.photoDropzone.addEventListener('dragleave', () => {
      el.photoDropzone.classList.remove('is-dragover');
    });

    el.photoDropzone.addEventListener('drop', (e) => {
      e.preventDefault();
      el.photoDropzone.classList.remove('is-dragover');
      const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if (file) compressAndSetImage(file);
    });

    // Form actions
    el.form.addEventListener('submit', handleFormSubmit);
    el.resetBtn.addEventListener('click', () => {
      resetForm();
      showToast('បានសម្អាតទម្រង់រួចរាល់។');
    });

    el.fillSampleBtn.addEventListener('click', toggleSampleRecord);
    el.printCardBtn.addEventListener('click', () => window.print());
    el.downloadPngBtn.addEventListener('click', downloadCardAsPng);

    // Mobile quick navigation active pill
    const quickLinks = document.querySelectorAll('.mobile-quick-nav .quick-nav-link');
    quickLinks.forEach((link) => {
      link.addEventListener('click', () => {
        quickLinks.forEach((item) => item.classList.remove('is-active'));
        link.classList.add('is-active');
      });
    });
  }

  /* ===========================
     Initialize App
     =========================== */
  function init() {
    refSequence = loadRefSequence();
    bindEvents();
    renderPreview();
  }

  init();
})();
