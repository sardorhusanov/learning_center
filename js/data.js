/* Demo ma'lumotlar qatlami: seed, localStorage va umumiy yordamchi funksiyalar. */
(function () {
  'use strict';
  const KEY = 'ieltszone-crm-v1';

  const COURSES = {
    'IELTS Intensive': 850000,
    'Pre-IELTS': 650000,
    'CEFR': 700000,
    'General English': 600000,
    'Kids English': 500000
  };
  const STAGES = [
    { id: 'new', name: 'Yangi lid', hint: "Hali qo'ng'iroq qilinmagan" },
    { id: 'contact', name: "Bog'lanildi", hint: 'Suhbat o\'tkazilgan' },
    { id: 'trial', name: 'Sinov darsi', hint: 'Darsga taklif qilingan' },
    { id: 'deal', name: 'Shartnoma', hint: 'Guruhga qo\'shishga tayyor' }
  ];
  const SOURCES = ['Instagram', 'Telegram', 'Web-sayt', 'Tavsiya', "Qo'ng'iroq"];
  const METHODS = ['Naqd', 'Karta', 'Payme', 'Click'];
  const ROOMS = ['102-xona', '104-xona', '201-xona', '203-xona'];
  const MONTHS = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'];
  const DAYS = ['Yakshanba', 'Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba'];
  const DAYS_SHORT = ['Yak', 'Dush', 'Sesh', 'Chor', 'Pay', 'Jum', 'Shan'];

  const pad = n => String(n).padStart(2, '0');
  const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const today = () => iso(new Date());
  const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
  const uid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

  function rng(seed) {
    return () => {
      seed = (seed + 0x6D2B79F5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* Guruhning berilgan sanagacha bo'lgan oxirgi n ta dars kuni */
  function lessonDates(group, n, until) {
    const out = [];
    let d = until || today();
    for (let i = 0; i < 60 && out.length < n; i++, d = addDays(d, -1)) {
      if (group.days.includes(parse(d).getDay())) out.unshift(d);
    }
    return out;
  }

  function seed() {
    const r = rng(2026), now = today(), dayOfMonth = parse(now).getDate();
    const pick = a => a[Math.floor(r() * a.length)];
    const phone = () => `+998 ${pick(['90', '91', '93', '94', '97', '99'])} ${100 + Math.floor(r() * 899)} ${10 + Math.floor(r() * 89)} ${10 + Math.floor(r() * 89)}`;
    const men = ['Sardor', 'Jasur', 'Bobur', 'Islom', 'Aziz', 'Farrux', 'Temur', 'Javohir', 'Ulug\'bek', 'Doston', 'Sanjar', 'Akmal', 'Humoyun', 'Kamron', 'Bilol', 'Mirzo'];
    const women = ['Dilnoza', 'Gulnora', 'Shahzoda', 'Zilola', 'Mohira', 'Laylo', 'Kamola', 'Nigora', 'Feruza', 'Iroda', 'Sabina', 'Robiya', 'Munisa', 'Oysha', 'Durdona', 'Nozima'];
    const sur = ['Alimov', 'Yusupov', 'Tursunov', 'Ergashev', 'Qodirov', 'Saidov', 'Nazarov', 'Rahimov', 'Mirzayev', 'Sobirov', 'Hamidov', 'Ortiqov', 'Jo\'rayev', 'Normatov', 'Sharipov'];
    const used = new Set();
    const person = () => {
      for (;;) {
        const f = r() < 0.5;
        const n = `${pick(f ? women : men)} ${pick(sur)}${f ? 'a' : ''}`;
        if (!used.has(n)) { used.add(n); return n; }
      }
    };

    const teachers = [
      { id: 't1', name: 'Bekzod Mahmudov', band: '9.0', course: 'IELTS Intensive', rate: 96 },
      { id: 't2', name: 'Malika Davronova', band: '8.5', course: 'Pre-IELTS, CEFR', rate: 92 },
      { id: 't3', name: 'Jamshid Rasulov', band: '8.0', course: 'General English', rate: 89 },
      { id: 't4', name: 'Zarina Umarova', band: '8.0', course: 'Kids English', rate: 94 }
    ];
    const odd = [1, 3, 5], even = [2, 4, 6];
    const G = (id, course, teacherId, days, start, end, room, capacity) => ({ id, name: id, course, teacherId, days, start, end, room, capacity });
    const groups = [
      G('IELTS Int-1', 'IELTS Intensive', 't1', odd, '14:00', '16:00', '201-xona', 16),
      G('IELTS Int-2', 'IELTS Intensive', 't1', even, '16:00', '18:00', '201-xona', 16),
      G('Pre-IELTS-2', 'Pre-IELTS', 't2', odd, '16:30', '18:00', '203-xona', 16),
      G('CEFR-B2', 'CEFR', 't2', even, '14:00', '15:30', '203-xona', 14),
      G('GenEng-A2', 'General English', 't3', odd, '09:00', '10:30', '104-xona', 15),
      G('GenEng-B1', 'General English', 't3', even, '10:00', '12:00', '104-xona', 15),
      G('Kids-1', 'Kids English', 't4', odd, '10:30', '12:00', '102-xona', 12),
      G('Kids-2', 'Kids English', 't4', even, '09:00', '10:30', '102-xona', 12)
    ];
    const fill = [14, 12, 15, 9, 13, 11, 10, 8];
    const known = {
      'IELTS Int-1': [['Diyorbek Rustamov', '+998 90 123 45 67', 1], ['Nilufar Toshmatova', '+998 91 222 33 44', 0], ['Otabek Xolmatov', '+998 90 777 88 99', 0, 'Muzlatilgan']],
      'Pre-IELTS-2': [['Madina Karimova', '+998 93 456 78 90', 1]],
      'GenEng-B1': [['Shohruh Ismoilov', '+998 99 887 65 43', 0.5]],
      'CEFR-B2': [["Asadbek Yo'ldoshev", '+998 94 555 66 77', 0, 'Sinov darsi']],
      'Kids-1': [['Sevara Abdullayeva', '+998 97 333 22 11', 1]]
    };

    const students = [], txns = [], attendance = {};
    let sid = 1;
    groups.forEach((g, gi) => {
      const k = known[g.id] || [];
      const frozen = k.filter(x => x[3] === 'Muzlatilgan').length;
      for (let i = 0; i < fill[gi] + frozen; i++) {
        const p = k[i];
        const roll = r();
        const share = p ? p[2] : roll < 0.74 ? 1 : roll < 0.87 ? 0.5 : 0;
        const status = (p && p[3]) || 'Faol';
        const fee = COURSES[g.course];
        const joined = r() < 0.12 ? Math.floor(r() * dayOfMonth) : 20 + Math.floor(r() * 260);
        const s = {
          id: 's' + sid++, name: p ? p[0] : person(), phone: p ? p[1] : phone(), parent: phone(),
          course: g.course, groupId: g.id, status, date: addDays(now, status === 'Sinov darsi' ? -3 : -joined),
          fee, paid: status === 'Faol' ? fee * share : 0, note: ''
        };
        students.push(s);
        if (s.paid) txns.push({ id: 'x' + s.id, studentId: s.id, amount: s.paid, method: pick(METHODS), date: addDays(now, -Math.floor(r() * dayOfMonth)) });
      }
      attendance[g.id] = {};
      lessonDates(g, 9).filter(d => d !== now).forEach(d => {
        const day = attendance[g.id][d] = {};
        students.filter(s => s.groupId === g.id && s.status === 'Faol').forEach(s => {
          const x = r(); day[s.id] = x < 0.86 ? 'p' : x < 0.93 ? 'l' : 'a';
        });
      });
    });

    const L = (stage, course, source, ago, note) => ({ id: 'l' + (++lid), name: person(), phone: phone(), course, source, stage, date: addDays(now, -ago), note: note || '' });
    let lid = 0;
    const leads = [
      L('new', 'IELTS Intensive', 'Instagram', 0), L('new', 'Kids English', 'Web-sayt', 0), L('new', 'Pre-IELTS', 'Telegram', 1), L('new', 'General English', "Qo'ng'iroq", 2),
      L('contact', 'IELTS Intensive', 'Tavsiya', 2, 'Kechki guruh kerak, 18:00 dan keyin'), L('contact', 'CEFR', 'Telegram', 3, 'Ertaga qayta qo\'ng\'iroq qilish'), L('contact', 'General English', 'Instagram', 4),
      L('trial', 'Pre-IELTS', 'Instagram', 5, 'Juma kungi darsga keladi'), L('trial', 'IELTS Intensive', 'Web-sayt', 6),
      L('deal', 'General English', 'Tavsiya', 8, 'Shartnomaga rozi, B1 darajasi')
    ];
    txns.sort((a, b) => b.date.localeCompare(a.date));
    return { month: now.slice(0, 7), students, teachers, groups, leads, attendance, txns, history: [32, 38, 41, 39, 44] };
  }

  const DB = {
    state: null,
    load() {
      let s = null;
      try { s = JSON.parse(localStorage.getItem(KEY)); } catch (e) { /* buzilgan yoki yopiq xotira */ }
      // Demo ma'lumotlar joriy oyga bog'langan, shuning uchun yangi oyda qayta yaratiladi
      if (!s || s.month !== today().slice(0, 7)) { s = seed(); this.state = s; this.save(); }
      this.state = s;
      return s;
    },
    save() { try { localStorage.setItem(KEY, JSON.stringify(this.state)); } catch (e) { /* maxfiy rejim */ } },
    reset() { this.state = seed(); this.save(); }
  };

  const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const num = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0');
  const phoneDigits = v => { let d = v.replace(/\D/g, ''); if (d.startsWith('998')) d = d.slice(3); return d.slice(0, 9); };
  const fmtPhone = v => { const d = phoneDigits(v); return ('+998 ' + [d.slice(0, 2), d.slice(2, 5), d.slice(5, 7), d.slice(7, 9)].filter(Boolean).join(' ')).trim(); };

  document.addEventListener('input', e => {
    if (!e.target.matches || !e.target.matches('input[type=tel]')) return;
    const el = e.target;
    if (el.selectionStart === el.value.length) el.value = phoneDigits(el.value) ? fmtPhone(el.value) : el.value.replace(/[^+\d ]/g, '');
    el.setCustomValidity(phoneDigits(el.value).length === 9 ? '' : "Telefon raqamini to'liq kiriting: +998 90 123 45 67");
  });

  window.CRM = { KEY, DB, COURSES, STAGES, SOURCES, METHODS, ROOMS, MONTHS, DAYS, DAYS_SHORT, iso, parse, today, addDays, uid, lessonDates, esc, num, fmtPhone };
})();
