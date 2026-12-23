/* IELTS Zone CRM: ko'rinishlar va amallar. */
(function () {
  'use strict';
  const { DB, COURSES, STAGES, SOURCES, METHODS, ROOMS, MONTHS, DAYS, DAYS_SHORT, parse, today, addDays, uid, lessonDates, esc, num, fmtPhone } = window.CRM;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  DB.load();
  const S = () => DB.state;

  /* ---------- Interfeys holati ---------- */
  const ui = {
    view: 'home',
    stu: { q: '', status: 'all', course: 'all', sort: 'name', dir: 1, page: 1 },
    pay: { filter: 'debt', q: '' },
    att: { group: null, date: null },
    grp: { mode: 'rooms', day: null },
    revTable: false
  };
  const PAGE = 12;

  const VIEWS = {
    home: { name: 'Bosh sahifa', icon: 'home', short: 'Bosh' },
    leads: { name: 'Lidlar', icon: 'leads' },
    students: { name: "O'quvchilar", icon: 'users' },
    attendance: { name: 'Davomat', icon: 'check' },
    payments: { name: "To'lovlar", icon: 'wallet' },
    groups: { name: 'Guruhlar va jadval', icon: 'grid', short: 'Jadval' },
    website: { name: 'Web-sayt', icon: 'globe' }
  };

  /* ---------- Hisoblar ---------- */
  const som = n => num(n) + "\u00a0so'm";
  const mln = n => (n / 1e6).toFixed(1).replace('.0', '').replace('.', ',');
  const fmtDate = s => { const d = parse(s); return `${d.getDate()}-${MONTHS[d.getMonth()]}`; };
  const ago = s => { const n = Math.round((parse(today()) - parse(s)) / 864e5); return n <= 0 ? 'Bugun' : n === 1 ? 'Kecha' : n + ' kun oldin'; };
  const debt = s => s.status === 'Faol' ? Math.max(0, s.fee - s.paid) : 0;
  const student = id => S().students.find(s => s.id === id);
  const group = id => S().groups.find(g => g.id === id);
  const teacher = id => S().teachers.find(t => t.id === id) || { name: 'Tayinlanmagan', band: '' };
  const members = gid => S().students.filter(s => s.groupId === gid && s.status !== 'Muzlatilgan');
  const revenue = () => S().txns.filter(t => t.date.startsWith(today().slice(0, 7))).reduce((a, t) => a + t.amount, 0);
  const totalDebt = () => S().students.reduce((a, s) => a + debt(s), 0);
  const dayLabel = g => g.days.map(d => DAYS_SHORT[d]).join(', ');
  const mins = t => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
  const initials = n => n.split(/\s+/).map(w => w[0]).slice(0, 2).join('').toUpperCase();
  const lessonsOn = day => S().groups.filter(g => g.days.includes(day)).sort((a, b) => mins(a.start) - mins(b.start));
  const attOf = (gid, date) => (S().attendance[gid] || {})[date] || {};
  const attDone = (gid, date) => { const m = members(gid), a = attOf(gid, date); return m.length > 0 && m.every(s => a[s.id]); };
  function attRate(list) {
    let yes = 0, all = 0;
    list.forEach(s => Object.values(S().attendance[s.groupId] || {}).forEach(d => { if (d[s.id]) { all++; if (d[s.id] !== 'a') yes++; } }));
    return all ? Math.round(yes / all * 100) : null;
  }

  /* ---------- Kichik bo'laklar ---------- */
  const avatar = n => `<span class="ava" aria-hidden="true">${esc(initials(n))}</span>`;
  const TONE = { 'Faol': 'good', 'Sinov darsi': 'info', 'Muzlatilgan': 'mute', "To'langan": 'good', 'Qisman': 'warn', 'Qarzdor': 'bad' };
  const pill = t => `<span class="pill ${TONE[t] || 'mute'}">${esc(t)}</span>`;
  const payStatus = s => s.status !== 'Faol' ? null : debt(s) === 0 ? "To'langan" : s.paid > 0 ? 'Qisman' : 'Qarzdor';
  const btn = (act, label, o = {}) => `<button type="button" class="btn ${o.cls || ''}" data-act="${act}"${o.id ? ` data-id="${esc(o.id)}"` : ''}${o.k ? ` data-k="${esc(o.k)}"` : ''}>${o.icon ? ic(o.icon, 17) : ''}${label}</button>`;
  const iconBtn = (act, icon, label, id, extra = '') => `<button type="button" class="ibtn" data-act="${act}"${id ? ` data-id="${esc(id)}"` : ''} aria-label="${esc(label)}" title="${esc(label)}" ${extra}>${ic(icon)}</button>`;
  const meter = (v, tone = '') => `<span class="meter ${tone}"><i style="width:${Math.min(100, v)}%"></i></span>`;
  const empty = (title, text, action = '') => `<div class="empty"><b>${title}</b><p>${text}</p>${action}</div>`;
  const opts = (list, cur) => list.map(o => { const [v, l] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(v)}"${v === cur ? ' selected' : ''}>${esc(l)}</option>`; }).join('');
  const field = (label, html, hint) => `<label class="field"><span>${label}</span>${html}${hint ? `<small>${hint}</small>` : ''}</label>`;
  const head = (title, sub, actions = '') => `<div class="head"><div><h1>${title}</h1>${sub ? `<p>${sub}</p>` : ''}</div><div class="actions">${actions}</div></div>`;

  /* ---------- Xabarlar va o'zgarishlar ---------- */
  function toast(msg, undo) {
    const t = document.createElement('div');
    t.className = 'toast';
    const span = document.createElement('span');
    span.textContent = msg;
    t.append(span);
    if (undo) {
      const b = document.createElement('button');
      b.type = 'button'; b.textContent = 'Bekor qilish';
      b.onclick = () => { undo(); t.remove(); };
      t.append(b);
    }
    $('#toasts').append(t);
    while ($('#toasts').children.length > 3) $('#toasts').firstChild.remove();
    setTimeout(() => t.remove(), undo ? 6500 : 4000);
  }
  /* Har bir o'zgarish saqlanadi va bitta bosish bilan qaytariladi */
  function mutate(fn, msg) {
    const before = JSON.stringify(S());
    fn(S());
    DB.save();
    render();
    if (msg) toast(msg, () => { DB.state = JSON.parse(before); DB.save(); render(); });
  }

  /* ---------- Karkas ---------- */
  function renderShell() {
    const newLeads = S().leads.filter(l => l.stage === 'new').length;
    const link = id => {
      const v = VIEWS[id];
      return `<a href="#${id}" class="nav${ui.view === id ? ' on' : ''}"${ui.view === id ? ' aria-current="page"' : ''}>${ic(v.icon)}<span>${v.name}</span>${id === 'leads' && newLeads ? `<b class="count" aria-label="${newLeads} ta yangi">${newLeads}</b>` : ''}</a>`;
    };
    $('#side').innerHTML = `
      <div class="brand"><img src="favicon.svg" width="34" height="34" alt=""><div><b>IELTS Zone</b><small>O'quv markazi CRM</small></div>${iconBtn('menu-close', 'x', 'Menyuni yopish')}</div>
      <nav>${['home', 'leads', 'students', 'attendance', 'payments', 'groups'].map(link).join('')}<hr>${link('website')}</nav>
      <div class="demo"><b>Demo rejim</b><p>O'zgarishlar faqat shu brauzerda saqlanadi.</p><button type="button" class="link" data-act="reset">${ic('reset', 15)}Boshidan boshlash</button></div>
      <div class="me">${avatar('Aziz Karimov')}<div><b>Aziz Karimov</b><small>Bosh administrator</small></div></div>`;
    const dark = document.documentElement.dataset.theme === 'dark';
    $('#top').innerHTML = `
      ${iconBtn('menu', 'menu', 'Menyu')}
      <button type="button" class="find" data-act="cmd">${ic('search')}<span>O'quvchi, lid yoki guruhni qidirish</span><kbd>Ctrl K</kbd></button>
      ${iconBtn('theme', dark ? 'sun' : 'moon', dark ? "Yorug' mavzu" : "Qorong'i mavzu")}
      ${btn('student-new', "<span>O'quvchi qo'shish</span>", { cls: 'primary add', icon: 'plus' })}`;
    $('#tabbar').innerHTML = ['home', 'leads', 'students', 'attendance', 'payments'].map(id => `<a href="#${id}"${ui.view === id ? ' class="on" aria-current="page"' : ''}>${ic(VIEWS[id].icon, 21)}<span>${VIEWS[id].short || VIEWS[id].name}</span></a>`).join('');
  }

  function render() {
    const key = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.k : null;
    renderShell();
    $('#main').innerHTML = R[ui.view]();
    if (AFTER[ui.view]) AFTER[ui.view]();
    if (key) { const el = $(`[data-k="${CSS.escape(key)}"]`); if (el) el.focus({ preventScroll: true }); }
  }
  function route() {
    const v = location.hash.slice(1);
    ui.view = VIEWS[v] ? v : 'home';
    document.title = `${VIEWS[ui.view].name} · IELTS Zone CRM`;
    document.body.classList.remove('menu-open');
    render();
    window.scrollTo(0, 0);
  }

  const R = {}, AFTER = {};

  /* ---------- 1. Bosh sahifa ---------- */
  R.home = () => {
    const st = S(), now = parse(today()), active = st.students.filter(s => s.status === 'Faol');
    const rev = revenue(), prev = st.history[st.history.length - 1] * 1e6;
    const diff = Math.round((rev - prev) / prev * 100);
    const debtors = active.filter(debt), fresh = st.leads.filter(l => l.stage === 'new');
    const lessons = lessonsOn(now.getDay());
    const todo = lessons.filter(g => !attDone(g.id, today()));
    const joined = st.students.filter(s => s.date.startsWith(today().slice(0, 7))).length;
    const rate = attRate(active);
    const trial = st.leads.filter(l => l.stage === 'deal');

    const tasks = [
      fresh.length && ['leads', 'phone', `${fresh.length} ta yangi lidga qo'ng'iroq qiling`, `Eng yangisi: ${esc(fresh[0].name)}`],
      todo.length && ['attendance', 'check', `${todo.length} ta guruhda davomat belgilanmagan`, todo.slice(0, 3).map(g => esc(g.name)).join(', ')],
      debtors.length && ['payments', 'wallet', `${debtors.length} ta o'quvchida qarzdorlik bor`, `Jami ${som(totalDebt())}`],
      trial.length && ['leads', 'flask', `${trial.length} ta lid guruhga qo'shishga tayyor`, trial.slice(0, 2).map(l => esc(l.name)).join(', ')]
    ].filter(Boolean);

    const byCourse = Object.keys(COURSES).map(c => [c, active.filter(s => s.course === c).length]).sort((a, b) => b[1] - a[1]);
    const max = Math.max(1, ...byCourse.map(x => x[1]));

    return head('Xayrli kun, Aziz', `${DAYS[now.getDay()]}, ${fmtDate(today())}. Bugun ${lessons.length} ta dars bor.`) + `
    <section class="kpis" aria-label="Asosiy ko'rsatkichlar">
      <a class="kpi" href="#payments"><span>Shu oy tushumi</span><strong>${mln(rev)} <small>mln so'm</small></strong><em class="${diff >= 0 ? 'up' : 'dn'}">${ic(diff >= 0 ? 'up' : 'down', 15)}${diff > 0 ? '+' : ''}${diff}% o'tgan oyga nisbatan</em></a>
      <a class="kpi" href="#payments"><span>Qarzdorlik</span><strong>${mln(totalDebt())} <small>mln so'm</small></strong><em>${debtors.length} ta o'quvchi</em></a>
      <a class="kpi" href="#students"><span>Faol o'quvchilar</span><strong>${active.length}</strong><em>Shu oy ${joined} ta yangi</em></a>
      <a class="kpi" href="#attendance"><span>O'rtacha davomat</span><strong>${rate == null ? '–' : rate + '%'}</strong><em>Oxirgi darslar bo'yicha</em></a>
    </section>
    <div class="cols a">
      <section class="card"><h2>E'tibor kerak</h2>
        ${tasks.length ? `<ul class="tasks">${tasks.map(t => `<li><a href="#${t[0]}"><span class="tic">${ic(t[1])}</span><span><b>${t[2]}</b><small>${t[3]}</small></span>${ic('chevron')}</a></li>`).join('')}</ul>` : empty('Hammasi bajarilgan', "Yangi vazifa paydo bo'lsa, shu yerda ko'rinadi.")}
      </section>
      <section class="card"><div class="ch"><h2>Bugungi darslar</h2><a class="link" href="#groups">Jadval</a></div>
        ${lessons.length ? `<ul class="lessons">${lessons.map(g => `<li><time>${g.start}</time><span><b>${esc(g.name)}</b><small>${esc(teacher(g.teacherId).name)}, ${esc(g.room)}</small></span>${attDone(g.id, today()) ? pill("Belgilandi").replace('mute', 'good') : `<button type="button" class="btn sm" data-act="att-open" data-id="${esc(g.id)}">Davomat</button>`}</li>`).join('')}</ul>` : empty("Bugun dars yo'q", "Keyingi darslarni jadvaldan ko'rishingiz mumkin.")}
      </section>
    </div>
    <div class="cols b">
      <section class="card"><div class="ch"><div><h2>Oylik tushum</h2><p>So'nggi 6 oy, mln so'm</p></div><button type="button" class="btn sm" data-act="rev-table" data-k="revt" aria-pressed="${ui.revTable}">${ic('table', 16)}${ui.revTable ? 'Grafik' : 'Jadval'}</button></div><div id="rev"></div></section>
      <section class="card"><h2>Kurslar bo'yicha o'quvchilar</h2>
        <ul class="bars">${byCourse.map(([c, n]) => `<li><span>${c}</span><span class="bar"><i style="width:${n / max * 100}%"></i></span><b>${n}</b></li>`).join('')}</ul></section>
    </div>
    <section class="card flush"><h2>O'qituvchilar samaradorligi</h2>
      <table class="tbl"><thead><tr><th>O'qituvchi</th><th>IELTS</th><th>Yo'nalish</th><th class="r">Guruhlar</th><th class="r">O'quvchilar</th><th>Samaradorlik</th></tr></thead><tbody>
      ${st.teachers.map(t => { const gs = st.groups.filter(g => g.teacherId === t.id); return `<tr><td class="main"><span class="who">${avatar(t.name)}<b>${esc(t.name)}</b></span></td><td data-l="IELTS">${t.band}</td><td data-l="Yo'nalish">${esc(t.course)}</td><td class="r" data-l="Guruhlar">${gs.length}</td><td class="r" data-l="O'quvchilar">${gs.reduce((a, g) => a + members(g.id).length, 0)}</td><td data-l="Samaradorlik"><span class="mrow">${meter(t.rate)}<b>${t.rate}%</b></span></td></tr>`; }).join('')}
      </tbody></table></section>`;
  };

  function revSeries() {
    const m = parse(today()).getMonth();
    return [...S().history, revenue() / 1e6].map((v, i) => ({ l: MONTHS[(m - 5 + i + 12) % 12], v: Math.round(v * 10) / 10 }));
  }
  AFTER.home = () => {
    const box = $('#rev'), d = revSeries();
    if (ui.revTable) {
      box.innerHTML = `<table class="tbl mini"><thead><tr><th>Oy</th><th class="r">Tushum, mln so'm</th></tr></thead><tbody>${d.map(x => `<tr><td>${x.l}</td><td class="r">${String(x.v).replace('.', ',')}</td></tr>`).join('')}</tbody></table>`;
      return;
    }
    const W = Math.max(300, box.clientWidth), H = 230, L = 34, Rr = 34, T = 24, B = 28;
    const top = Math.max(20, Math.ceil(Math.max(...d.map(x => x.v)) / 20) * 20);
    const x = i => L + i * (W - L - Rr) / (d.length - 1), y = v => T + (1 - v / top) * (H - T - B);
    const pts = d.map((p, i) => `${x(i)},${y(p.v)}`).join(' ');
    const ticks = [0, 1, 2, 3, 4].map(i => top / 4 * i), last = d.length - 1;
    box.innerHTML = `<svg class="chart" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" tabindex="0" aria-label="Oylik tushum: ${d.map(p => `${p.l} ${p.v}`).join(', ')} mln so'm">
      ${ticks.map(t => `<line class="gl" x1="${L}" x2="${W - Rr}" y1="${y(t)}" y2="${y(t)}"/><text x="${L - 10}" y="${y(t) + 4}" text-anchor="end">${t}</text>`).join('')}
      <polygon class="area" points="${x(0)},${y(0)} ${pts} ${x(last)},${y(0)}"/><polyline class="line" points="${pts}"/>
      ${d.map((p, i) => `<text x="${x(i)}" y="${H - 6}" text-anchor="middle">${p.l}</text>`).join('')}
      <line class="cross" y1="${T}" y2="${H - B}" visibility="hidden"/>
      <circle class="dot" cx="${x(last)}" cy="${y(d[last].v)}" r="5"/><text class="end" x="${x(last)}" y="${y(d[last].v) - 12}" text-anchor="middle">${String(d[last].v).replace('.', ',')}</text></svg>`;
    const svg = $('svg', box), cross = $('.cross', svg), dot = $('.dot', svg), tip = $('#tip');
    let cur = last;
    const show = i => {
      cur = i;
      cross.setAttribute('x1', x(i)); cross.setAttribute('x2', x(i)); cross.setAttribute('visibility', 'visible');
      dot.setAttribute('cx', x(i)); dot.setAttribute('cy', y(d[i].v));
      tip.innerHTML = '<b></b><span></span>';
      tip.firstChild.textContent = String(d[i].v).replace('.', ',') + " mln so'm";
      tip.lastChild.textContent = d[i].l;
      tip.hidden = false;
      const r = svg.getBoundingClientRect();
      tip.style.left = Math.min(innerWidth - tip.offsetWidth - 8, Math.max(8, r.left + x(i) - tip.offsetWidth / 2)) + 'px';
      tip.style.top = r.top + y(d[i].v) - tip.offsetHeight - 14 + 'px';
      $('.end', svg).setAttribute('visibility', 'hidden');
    };
    const hide = () => {
      tip.hidden = true; cross.setAttribute('visibility', 'hidden'); $('.end', svg).setAttribute('visibility', 'visible');
      dot.setAttribute('cx', x(last)); dot.setAttribute('cy', y(d[last].v));
    };
    svg.onpointermove = e => { const px = e.clientX - svg.getBoundingClientRect().left; show(Math.max(0, Math.min(last, Math.round((px - L) / ((W - L - Rr) / last))))); };
    svg.onpointerleave = svg.onblur = hide;
    svg.onfocus = () => { if (svg.matches(':focus-visible')) show(last); };
    svg.onkeydown = e => { if (e.key === 'ArrowLeft') show(Math.max(0, cur - 1)); if (e.key === 'ArrowRight') show(Math.min(last, cur + 1)); if (e.key === 'Escape') hide(); };
  };

  /* ---------- 2. Lidlar ---------- */
  R.leads = () => {
    const ls = S().leads;
    return head('Lidlar', "Kartani keyingi bosqichga suring yoki o'q tugmasini bosing.", btn('lead-new', "Lid qo'shish", { cls: 'primary', icon: 'plus' })) + `
    <div class="board">${STAGES.map((st, i) => {
      const list = ls.filter(l => l.stage === st.id);
      return `<section class="lane" data-stage="${st.id}" aria-label="${esc(st.name)}"><header><h2>${esc(st.name)}</h2><b>${list.length}</b></header>
      <div class="cards">${list.map(l => `<article class="lead" draggable="true" data-id="${l.id}">
        <button type="button" class="lname" data-act="lead-open" data-id="${l.id}" data-k="ln${l.id}">${esc(l.name)}</button>
        <p>${esc(l.course)}</p>${l.note ? `<p class="note">${esc(l.note)}</p>` : ''}
        <footer><small>${esc(l.source)}, ${ago(l.date).toLowerCase()}</small><span>
        <a class="ibtn" href="tel:${esc(l.phone.replace(/\s/g, ''))}" aria-label="${esc(l.name)}ga qo'ng'iroq" title="${esc(l.phone)}">${ic('phone', 17)}</a>
        ${i < STAGES.length - 1 ? iconBtn('lead-next', 'right', `${STAGES[i + 1].name} bosqichiga o'tkazish`, l.id) : iconBtn('lead-enroll', 'userplus', "Guruhga qo'shish", l.id)}</span></footer></article>`).join('') || `<p class="hint">${esc(st.hint)}. Hozircha bo'sh.</p>`}</div></section>`;
    }).join('')}</div>`;
  };
  AFTER.leads = () => {
    let drag = null;
    $$('.lead').forEach(c => {
      c.ondragstart = e => { drag = c.dataset.id; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', drag); requestAnimationFrame(() => c.classList.add('drag')); };
      c.ondragend = () => { c.classList.remove('drag'); $$('.lane').forEach(l => l.classList.remove('over')); };
    });
    $$('.lane').forEach(l => {
      l.ondragover = e => { if (drag) { e.preventDefault(); l.classList.add('over'); } };
      l.ondragleave = e => { if (!l.contains(e.relatedTarget)) l.classList.remove('over'); };
      l.ondrop = e => { e.preventDefault(); if (drag) moveLead(drag, l.dataset.stage); };
    });
  };
  function moveLead(id, stage) {
    const l = S().leads.find(x => x.id === id);
    if (!l || l.stage === stage) return render();
    mutate(() => { l.stage = stage; }, `${l.name}: ${STAGES.find(s => s.id === stage).name}`);
  }

  /* ---------- 3. O'quvchilar ---------- */
  function stuRows() {
    const f = ui.stu, q = f.q.trim().toLowerCase(), qd = q.replace(/\D/g, '');
    const val = { name: s => s.name, group: s => s.groupId || '', date: s => s.date, debt };
    return S().students.filter(s =>
      (!q || s.name.toLowerCase().includes(q) || (s.groupId || '').toLowerCase().includes(q) || (qd.length > 2 && s.phone.replace(/\D/g, '').includes(qd))) &&
      (f.status === 'all' || s.status === f.status) && (f.course === 'all' || s.course === f.course)
    ).sort((a, b) => { const x = val[f.sort](a), y = val[f.sort](b); return (typeof x === 'number' ? x - y : x.localeCompare(y)) * f.dir; });
  }
  function stuTable() {
    const f = ui.stu, rows = stuRows(), pages = Math.max(1, Math.ceil(rows.length / PAGE));
    f.page = Math.min(f.page, pages);
    if (!rows.length) return empty("Hech kim topilmadi", "Qidiruv so'zini yoki filtrlarni o'zgartirib ko'ring.", btn('stu-clear', 'Filtrlarni tozalash'));
    const th = (k, l, c = '') => `<th class="${c}" aria-sort="${f.sort === k ? (f.dir > 0 ? 'ascending' : 'descending') : 'none'}"><button type="button" data-act="sort" data-id="${k}" data-k="so${k}">${l}${ic('sort', 13)}</button></th>`;
    return `<table class="tbl"><thead><tr>${th('name', "O'quvchi")}<th>Telefon</th>${th('group', 'Guruh')}<th>Holat</th>${th('debt', 'Qarz', 'r')}${th('date', "Qo'shilgan")}</tr></thead><tbody>
    ${rows.slice((f.page - 1) * PAGE, f.page * PAGE).map(s => `<tr data-act="stu-open" data-id="${s.id}"><td class="main"><button type="button" class="who" data-act="stu-open" data-id="${s.id}">${avatar(s.name)}<span><b>${esc(s.name)}</b><small>${esc(s.course)}</small></span></button></td><td data-l="Telefon" class="nw">${esc(s.phone)}</td><td data-l="Guruh">${esc(s.groupId || 'Guruhsiz')}</td><td data-l="Holat">${pill(s.status)}</td><td data-l="Qarz" class="r nw">${debt(s) ? som(debt(s)) : '<span class="dim">0</span>'}</td><td data-l="Qo'shilgan" class="nw">${fmtDate(s.date)}</td></tr>`).join('')}
    </tbody></table>
    <div class="pager"><span>${rows.length} tadan ${(f.page - 1) * PAGE + 1}–${Math.min(rows.length, f.page * PAGE)}</span><span>${iconBtn('page', 'left', 'Oldingi sahifa', '-1', f.page === 1 ? 'disabled' : '')}${iconBtn('page', 'chevron', 'Keyingi sahifa', '1', f.page === pages ? 'disabled' : '')}</span></div>`;
  }
  R.students = () => {
    const f = ui.stu, c = s => S().students.filter(x => s === 'all' || x.status === s).length;
    return head("O'quvchilar", 'Profilni ochish uchun qatorni bosing.', btn('csv', 'Excelga yuklash', { icon: 'download' })) + `
    <div class="tools"><label class="search">${ic('search')}<input type="search" id="stuQ" data-k="stuQ" value="${esc(f.q)}" placeholder="Ism, telefon yoki guruh" aria-label="O'quvchi qidirish"></label>
      <div class="seg" role="group" aria-label="Holat">${[['all', 'Hammasi'], ['Faol', 'Faol'], ['Sinov darsi', 'Sinov'], ['Muzlatilgan', 'Muzlatilgan']].map(([v, l]) => `<button type="button" data-act="stu-status" data-id="${v}" data-k="ss${v}" aria-pressed="${f.status === v}">${l} <small>${c(v)}</small></button>`).join('')}</div>
      <select id="stuCourse" data-k="stuCourse" aria-label="Kurs">${opts([['all', 'Barcha kurslar'], ...Object.keys(COURSES)], f.course)}</select></div>
    <section class="card flush" id="stuBox">${stuTable()}</section>`;
  };

  function openStudent(id) {
    const s = student(id); if (!s) return;
    const g = group(s.groupId), tx = S().txns.filter(t => t.studentId === id), rate = attRate([s]), ps = payStatus(s);
    const log = Object.entries(S().attendance[s.groupId] || {}).filter(([, d]) => d[id]).sort((a, b) => a[0].localeCompare(b[0])).slice(-10);
    const A = { p: ['Keldi', 'good'], l: ['Kechikdi', 'warn'], a: ['Kelmadi', 'bad'] };
    const d = $('#drawer');
    d.innerHTML = `<header class="dh"><h2 id="drawerTitle">${esc(s.name)}</h2>${iconBtn('close', 'x', 'Yopish')}</header><div class="db">
      <div class="phead">${pill(s.status)}<span>${esc(s.course)}</span></div>
      <div class="pacts"><a class="btn" href="tel:${esc(s.phone.replace(/\s/g, ''))}">${ic('phone', 17)}Qo'ng'iroq</a>${btn('stu-edit', 'Tahrirlash', { icon: 'edit', id })}${btn('stu-freeze', s.status === 'Muzlatilgan' ? 'Faollashtirish' : 'Muzlatish', { icon: s.status === 'Muzlatilgan' ? 'ok' : 'snow', id })}</div>
      ${ps ? `<section class="paybox ${debt(s) ? 'due' : ''}"><div><span>${debt(s) ? 'Qarz' : "Shu oy to'langan"}</span><strong>${som(debt(s) || s.paid)}</strong><small>Oylik to'lov ${som(s.fee)}</small></div>${debt(s) ? btn('pay', "To'lov olish", { cls: 'primary', id }) : pill("To'langan")}</section>` : ''}
      <h3>Ma'lumotlar</h3><dl><dt>Telefon</dt><dd>${esc(s.phone)}</dd><dt>Ota-onasi</dt><dd>${esc(s.parent || 'Kiritilmagan')}</dd><dt>Guruh</dt><dd>${g ? `${esc(g.name)}<small>${dayLabel(g)}, ${g.start}–${g.end}</small>` : 'Guruhsiz'}</dd><dt>O'qituvchi</dt><dd>${g ? esc(teacher(g.teacherId).name) : '–'}</dd><dt>Qo'shilgan</dt><dd>${fmtDate(s.date)}</dd></dl>
      <h3>Davomat${rate == null ? '' : `: ${rate}%`}</h3>${log.length ? `<ol class="log">${log.map(([dt, v]) => `<li class="${A[v[id]][1]}" title="${fmtDate(dt)}: ${A[v[id]][0]}"><b>${{ p: '✓', l: '!', a: '✕' }[v[id]]}</b><small>${parse(dt).getDate()}</small><span class="sr">${A[v[id]][0]}</span></li>`).join('')}</ol>` : '<p class="dim">Hali davomat belgilanmagan.</p>'}
      <h3>To'lovlar tarixi</h3>${tx.length ? `<ul class="hist">${tx.map(t => `<li><span>${fmtDate(t.date)}<small>${esc(t.method)}</small></span><b>${som(t.amount)}</b></li>`).join('')}</ul>` : '<p class="dim">Shu oyda to\'lov yo\'q.</p>'}
      <h3>Izoh</h3><textarea id="stuNote" data-id="${id}" rows="3" aria-label="Izoh" placeholder="Masalan: imtihon sanasi, maqsad ball">${esc(s.note)}</textarea>
      <button type="button" class="link danger" data-act="stu-del" data-id="${id}">${ic('trash', 16)}O'quvchini o'chirish</button></div>`;
    if (!d.open) d.showModal();
    d.scrollTop = 0;
  }

  /* ---------- 4. Davomat ---------- */
  R.attendance = () => {
    const f = ui.att, now = today(), wd = parse(now).getDay();
    const gs = [...S().groups].sort((a, b) => (b.days.includes(wd) - a.days.includes(wd)) || mins(a.start) - mins(b.start));
    if (!gs.length) return head('Davomat') + empty("Guruhlar yo'q", 'Avval guruh yarating.');
    if (!group(f.group)) f.group = gs[0].id;
    const g = group(f.group), dates = lessonDates(g, 8);
    if (!dates.includes(f.date)) f.date = dates[dates.length - 1];
    const di = dates.indexOf(f.date), list = members(g.id), a = attOf(g.id, f.date);
    const n = v => list.filter(s => a[s.id] === v).length, marked = list.filter(s => a[s.id]).length;
    const missed = list.filter(s => a[s.id] === 'a').length;
    return head('Davomat', 'Har bir belgi avtomatik saqlanadi.') + `
    <div class="att"><nav class="glist" aria-label="Guruhlar">${gs.map(x => {
      const td = x.days.includes(wd), done = attDone(x.id, now);
      return `<button type="button" data-act="att-group" data-id="${esc(x.id)}" data-k="ag${esc(x.id)}" aria-pressed="${x.id === g.id}"><b>${esc(x.name)}</b><small>${td ? `Bugun ${x.start}${done ? ', belgilandi' : ''}` : `${dayLabel(x)} ${x.start}`}</small></button>`;
    }).join('')}</nav>
    <section class="card flush"><div class="atth"><div><h2>${esc(g.name)}</h2><p>${esc(teacher(g.teacherId).name)}, ${esc(g.room)}, ${g.start}–${g.end}</p></div>
      <div class="dnav">${iconBtn('att-date', 'left', 'Oldingi dars', dates[di - 1], di <= 0 ? 'disabled' : '')}<b>${f.date === now ? 'Bugun' : `${DAYS_SHORT[parse(f.date).getDay()]}, ${fmtDate(f.date)}`}</b>${iconBtn('att-date', 'chevron', 'Keyingi dars', dates[di + 1], di >= dates.length - 1 ? 'disabled' : '')}</div></div>
      ${list.length ? `<div class="sum"><span><b>${marked}</b>/${list.length} belgilandi</span><span class="t good"><b>${n('p')}</b> keldi</span><span class="t warn"><b>${n('l')}</b> kechikdi</span><span class="t bad"><b>${missed}</b> kelmadi</span>${marked < list.length ? btn('att-all', 'Qolganlari keldi', { cls: 'sm', icon: 'ok', k: 'attall' }) : ''}</div>
      <ul class="roster">${list.map(s => `<li><button type="button" class="who" data-act="stu-open" data-id="${s.id}">${avatar(s.name)}<span><b>${esc(s.name)}</b><small>${esc(s.phone)}</small></span></button>
        <div class="mark" role="group" aria-label="${esc(s.name)}">${[['p', 'Keldi', 'good'], ['l', 'Kechikdi', 'warn'], ['a', 'Kelmadi', 'bad']].map(([v, l, t]) => `<button type="button" class="${t}" data-act="att-set" data-id="${s.id}" data-v="${v}" data-k="m${s.id}${v}" aria-pressed="${a[s.id] === v}">${l}</button>`).join('')}</div></li>`).join('')}</ul>
      <div class="foot"><p>${missed ? `${missed} ta o'quvchi kelmadi. Ota-onalarini xabardor qiling.` : "Kelmagan o'quvchi belgilanmagan."}</p>${missed ? btn('att-notify', 'Ota-onalarga xabar', { icon: 'send', cls: 'primary' }) : ''}</div>` : empty("Guruhda o'quvchi yo'q", "O'quvchi qo'shganingizda shu yerda ko'rinadi.")}
    </section></div>`;
  };

  /* ---------- 5. To'lovlar ---------- */
  function payTable() {
    const f = ui.pay, q = f.q.trim().toLowerCase();
    if (f.filter === 'txn') {
      const tx = S().txns.filter(t => !q || ((student(t.studentId) || {}).name || '').toLowerCase().includes(q));
      return tx.length ? `<table class="tbl"><thead><tr><th>O'quvchi</th><th>Sana</th><th>Usul</th><th class="r">Summa</th><th></th></tr></thead><tbody>${tx.slice(0, 40).map(t => { const s = student(t.studentId); return `<tr><td class="main"><b>${esc(s ? s.name : "O'chirilgan o'quvchi")}</b></td><td data-l="Sana">${fmtDate(t.date)}</td><td data-l="Usul">${esc(t.method)}</td><td data-l="Summa" class="r nw"><b>${som(t.amount)}</b></td><td class="r act">${iconBtn('receipt', 'print', 'Chekni ochish', t.id)}</td></tr>`; }).join('')}</tbody></table>${tx.length > 40 ? `<div class="pager"><span>Oxirgi 40 ta to'lov ko'rsatilgan, jami ${tx.length} ta</span></div>` : ''}` : empty("To'lov topilmadi", "Qidiruv so'zini o'zgartirib ko'ring.");
    }
    const rows = S().students.filter(s => s.status === 'Faol' && (f.filter === 'debt' ? debt(s) > 0 : !debt(s)) && (!q || s.name.toLowerCase().includes(q))).sort((a, b) => debt(b) - debt(a) || a.name.localeCompare(b.name));
    if (!rows.length) return empty(f.filter === 'debt' && !q ? "Qarzdor o'quvchi yo'q" : 'Hech kim topilmadi', f.filter === 'debt' && !q ? "Barcha to'lovlar o'z vaqtida olingan." : "Qidiruv so'zini o'zgartirib ko'ring.");
    return `<table class="tbl"><thead><tr><th>O'quvchi</th><th>Holat</th><th class="r">To'langan</th><th class="r">Qarz</th><th></th></tr></thead><tbody>${rows.map(s => `<tr><td class="main"><button type="button" class="who" data-act="stu-open" data-id="${s.id}">${avatar(s.name)}<span><b>${esc(s.name)}</b><small>${esc(s.groupId || s.course)}</small></span></button></td><td data-l="Holat">${pill(payStatus(s))}</td><td data-l="To'langan" class="r nw">${som(s.paid)}</td><td data-l="Qarz" class="r nw"><b>${som(debt(s))}</b></td><td class="r act">${debt(s) ? iconBtn('remind', 'send', 'Eslatma yuborish', s.id) + btn('pay', "To'lov olish", { cls: 'sm', id: s.id }) : ''}</td></tr>`).join('')}</tbody></table>`;
  }
  R.payments = () => {
    const st = S(), f = ui.pay, rev = revenue(), due = totalDebt(), day = st.txns.filter(t => t.date === today()).reduce((a, t) => a + t.amount, 0);
    const act = st.students.filter(s => s.status === 'Faol'), nd = act.filter(debt).length, plan = act.reduce((a, s) => a + s.fee, 0), pct = plan ? Math.round((plan - due) / plan * 100) : 0;
    return head("To'lovlar", `${MONTHS[parse(today()).getMonth()].replace(/^./, c => c.toUpperCase())} oyi hisobi`, nd ? btn('remind-all', 'Hammaga eslatma', { icon: 'send' }) : '') + `
    <section class="card collect"><div><span>Yig'ilgan</span><strong>${som(rev)}</strong></div><div><span>Qarzdorlik</span><strong>${som(due)}</strong></div><div><span>Bugun tushdi</span><strong>${som(day)}</strong></div><div class="wide">${meter(pct)}<small>Oylik rejaning ${pct}% qismi yig'ildi</small></div></section>
    <div class="tools"><div class="seg" role="group" aria-label="Ko'rinish">${[['debt', 'Qarzdorlar', nd], ['paid', "To'laganlar", act.length - nd], ['txn', 'Tarix', st.txns.length]].map(([v, l, c]) => `<button type="button" data-act="pay-filter" data-id="${v}" data-k="pf${v}" aria-pressed="${f.filter === v}">${l} <small>${c}</small></button>`).join('')}</div>
    <label class="search">${ic('search')}<input type="search" id="payQ" data-k="payQ" value="${esc(f.q)}" placeholder="Ism bo'yicha qidirish" aria-label="To'lov qidirish"></label></div>
    <section class="card flush" id="payBox">${payTable()}</section>`;
  };

  /* ---------- 6. Guruhlar ---------- */
  R.groups = () => {
    const f = ui.grp; if (f.day == null) f.day = parse(today()).getDay() || 1;
    const rooms = [...new Set([...ROOMS, ...S().groups.map(g => g.room)])].sort(), H0 = 8, H1 = 20, span = (H1 - H0) * 60;
    const seats = S().groups.reduce((a, g) => a + Math.max(0, g.capacity - members(g.id).length), 0);
    const pos = g => { const l = Math.max(0, mins(g.start) - H0 * 60), r = Math.min(span, mins(g.end) - H0 * 60); return `left:${l / span * 100}%;width:${(r - l) / span * 100}%`; };
    const grid = `<div class="tools"><div class="seg" role="group" aria-label="Hafta kuni">${[1, 2, 3, 4, 5, 6].map(d => `<button type="button" data-act="grp-day" data-id="${d}" data-k="gd${d}" aria-pressed="${f.day === d}">${DAYS_SHORT[d]}</button>`).join('')}</div></div>
      <section class="card flush sched"><div class="sgrid"><div class="srow shead"><span>Xona</span><div>${Array.from({ length: H1 - H0 }, (_, i) => `<i>${H0 + i}:00</i>`).join('')}</div></div>
      ${rooms.map(rm => `<div class="srow"><span>${esc(rm)}</span><div>${Array.from({ length: H1 - H0 }, (_, i) => `<button type="button" class="slot" data-act="grp-slot" data-room="${esc(rm)}" data-h="${H0 + i}" aria-label="${esc(rm)}, ${H0 + i}:00 da guruh ochish" title="Guruh ochish">${ic('plus', 15)}</button>`).join('')}${lessonsOn(f.day).filter(g => g.room === rm).map(g => `<button type="button" class="ev" style="${pos(g)}" data-act="grp-open" data-id="${esc(g.id)}" title="${esc(g.name)}, ${g.start}–${g.end}"><b>${esc(g.name)}</b><small>${g.start}–${g.end}</small></button>`).join('')}</div></div>`).join('')}</div></section><p class="hint">Bo'sh katakni bosib, shu xona va vaqtga guruh oching.</p>`;
    const cards = `<div class="gcards">${S().groups.map(g => { const n = members(g.id).length, free = g.capacity - n; return `<article class="card gcard"><header><button type="button" class="lname" data-act="grp-open" data-id="${esc(g.id)}">${esc(g.name)}</button>${pill(free > 0 ? `${free} ta bo'sh joy` : "To'lgan").replace('mute', free > 0 ? 'good' : 'warn')}</header><p>${esc(teacher(g.teacherId).name)}</p><ul><li>${ic('clock', 16)}${dayLabel(g)}, ${g.start}–${g.end}</li><li>${ic('door', 16)}${esc(g.room)}</li></ul><div class="mrow">${meter(n / g.capacity * 100)}<b>${n}/${g.capacity}</b></div></article>`; }).join('')}</div>`;
    return head('Guruhlar va jadval', `${S().groups.length} ta guruh, ${seats} ta bo'sh joy`, `<div class="seg" role="group" aria-label="Ko'rinish">${[['rooms', 'Xonalar'], ['cards', 'Guruhlar']].map(([v, l]) => `<button type="button" data-act="grp-mode" data-id="${v}" data-k="gm${v}" aria-pressed="${f.mode === v}">${l}</button>`).join('')}</div>${btn('grp-new', 'Guruh ochish', { cls: 'primary', icon: 'plus' })}`) + (f.mode === 'rooms' ? grid : cards);
  };

  /* ---------- 7. Web-sayt ---------- */
  R.website = () => head('Web-sayt', "Saytdagi ariza shu zahoti Lidlar bo'limiga tushadi.", `<a class="btn" href="site.html" target="_blank" rel="noopener">${ic('external', 17)}Yangi oynada ochish</a>`) + `<div class="frame"><iframe src="site.html" title="IELTS Zone web-sayti"></iframe></div>`;

  /* ---------- Dialoglar ---------- */
  function dialog(title, body, submit, onSubmit) {
    const d = $('#dlg');
    d.innerHTML = `<form><header class="dh"><h2 id="dlgTitle">${title}</h2>${iconBtn('close', 'x', 'Yopish')}</header><div class="db">${body}<p class="err" role="alert" hidden></p></div>${submit ? `<footer class="df">${btn('close', 'Bekor qilish')}<button class="btn primary">${submit}</button></footer>` : ''}</form>`;
    $('form', d).onsubmit = e => {
      e.preventDefault();
      const err = onSubmit(Object.fromEntries(new FormData(e.target)), e.target);
      if (err) { const p = $('.err', d); p.textContent = err; p.hidden = false; } else d.close();
    };
    if (!d.open) d.showModal();
    const first = $('.db input:not([type=radio]), .db select', d); if (first) first.focus();
  }
  const groupOpts = (course, cur) => opts([['', 'Hozircha guruhsiz'], ...S().groups.filter(g => g.course === course || g.id === cur).map(g => [g.id, `${g.name}: ${dayLabel(g)} ${g.start}, ${Math.max(0, g.capacity - members(g.id).length)} ta joy`])], cur || '');
  const isFull = (gid, sid) => { const g = group(gid); return g && members(gid).filter(s => s.id !== sid).length >= g.capacity; };

  function studentForm(s, lead) {
    const v = s || lead || {}, course = v.course || 'IELTS Intensive';
    dialog(s ? "O'quvchini tahrirlash" : lead ? "Guruhga qo'shish" : "O'quvchi qo'shish", `
      ${field('Ism va familiya', `<input name="name" required maxlength="60" autocomplete="off" value="${esc(v.name || '')}" placeholder="Sardor Alimov">`)}
      <div class="two">${field('Telefon', `<input name="phone" type="tel" required value="${esc(v.phone || '')}" placeholder="+998 90 123 45 67">`)}
      ${field('Ota-onasi telefoni', `<input name="parent" value="${esc(v.parent || '')}" maxlength="20" inputmode="tel" placeholder="Ixtiyoriy">`)}</div>
      <div class="two">${field('Kurs', `<select name="course">${opts(Object.keys(COURSES), course)}</select>`)}
      ${field('Holat', `<select name="status">${opts(['Faol', 'Sinov darsi', 'Muzlatilgan'], v.status || 'Faol')}</select>`)}</div>
      ${field('Guruh', `<select name="groupId">${groupOpts(course, v.groupId)}</select>`, `Oylik to'lov: <b id="feeHint">${som(COURSES[course])}</b>`)}`, 'Saqlash', o => {
      o.name = o.name.trim(); if (!o.name) return 'Ismni kiriting.';
      if (o.groupId && o.status !== 'Muzlatilgan' && isFull(o.groupId, s && s.id)) return "Bu guruhda bo'sh joy qolmagan. Boshqa guruhni tanlang.";
      o.phone = fmtPhone(o.phone);
      if (s) { mutate(() => { if (o.course !== s.course) o.fee = COURSES[o.course]; Object.assign(s, o); }, "Ma'lumotlar saqlandi"); if ($('#drawer').open) openStudent(s.id); return; }
      mutate(st => {
        st.students.push({ id: uid('s'), ...o, date: today(), fee: COURSES[o.course], paid: 0, note: lead ? lead.note : '' });
        if (lead) st.leads = st.leads.filter(l => l.id !== lead.id);
      }, `${o.name} o'quvchilarga qo'shildi`);
    });
    const f = $('#dlg form');
    f.course.onchange = () => { f.groupId.innerHTML = groupOpts(f.course.value); $('#feeHint').textContent = som(COURSES[f.course.value]); };
  }

  function leadForm(l) {
    const v = l || { stage: 'new', source: 'Instagram', course: 'IELTS Intensive' };
    dialog(l ? 'Lid' : "Lid qo'shish", `
      ${field('Ism va familiya', `<input name="name" required maxlength="60" autocomplete="off" value="${esc(v.name || '')}">`)}
      <div class="two">${field('Telefon', `<input name="phone" type="tel" required value="${esc(v.phone || '')}" placeholder="+998 90 123 45 67">`)}${field('Kurs', `<select name="course">${opts(Object.keys(COURSES), v.course)}</select>`)}</div>
      <div class="two">${field('Qayerdan keldi', `<select name="source">${opts(SOURCES, v.source)}</select>`)}${field('Bosqich', `<select name="stage">${opts(STAGES.map(s => [s.id, s.name]), v.stage)}</select>`)}</div>
      ${field('Izoh', `<textarea name="note" rows="3" maxlength="300" placeholder="Qulay vaqt, daraja, maqsad">${esc(v.note || '')}</textarea>`)}
      ${l ? `<div class="pacts">${btn('lead-enroll', "Guruhga qo'shish", { icon: 'userplus', id: l.id })}${btn('lead-lost', 'Rad etdi', { icon: 'x', id: l.id })}</div>` : ''}`, 'Saqlash', o => {
      o.name = o.name.trim(); if (!o.name) return 'Ismni kiriting.';
      o.phone = fmtPhone(o.phone);
      mutate(st => { if (l) Object.assign(l, o); else st.leads.unshift({ id: uid('l'), ...o, date: today() }); }, l ? 'Lid saqlandi' : `${o.name} lidlarga qo'shildi`);
    });
  }

  function payForm(id) {
    const s = student(id), due = debt(s);
    dialog("To'lov olish", `<p class="lead-in"><b>${esc(s.name)}</b>, qarz ${som(due)}</p>
      ${field("Summa, so'm", `<input name="amount" inputmode="numeric" required value="${num(due)}">`)}
      <div class="quick"><button type="button" data-amt="${due}">To'liq: ${num(due)}</button><button type="button" data-amt="${Math.round(due / 2)}">Yarmi: ${num(due / 2)}</button></div>
      <fieldset class="field"><legend>To'lov usuli</legend><div class="radios">${METHODS.map((m, i) => `<label><input type="radio" name="method" value="${m}"${i ? '' : ' checked'}><span>${m}</span></label>`).join('')}</div></fieldset>`, "To'lovni qabul qilish", o => {
      const amount = Number(o.amount.replace(/\D/g, ''));
      if (!amount) return 'Summani kiriting.';
      if (amount > due) return `Summa qarzdan ko'p. Eng ko'pi ${som(due)}.`;
      mutate(st => { s.paid += amount; st.txns.unshift({ id: uid('x'), studentId: id, amount, method: o.method, date: today() }); }, `${s.name}: ${som(amount)} qabul qilindi`);
      if ($('#drawer').open) openStudent(id);
    });
    const a = $('#dlg [name=amount]');
    a.oninput = () => { const d = a.value.replace(/\D/g, ''); a.value = d ? num(Number(d)) : ''; };
    $$('#dlg [data-amt]').forEach(b => { b.onclick = () => { a.value = num(b.dataset.amt); }; });
  }

  function groupForm(pre = {}) {
    const p2 = n => String(n).padStart(2, '0'), even = pre.day && pre.day % 2 === 0;
    dialog('Guruh ochish', `
      <div class="two">${field('Guruh nomi', '<input name="name" required maxlength="24" placeholder="IELTS Int-3">')}${field('Kurs', `<select name="course">${opts(Object.keys(COURSES))}</select>`)}</div>
      ${field("O'qituvchi", `<select name="teacherId">${opts(S().teachers.map(t => [t.id, `${t.name} (${t.band})`]))}</select>`)}
      ${field('Dars kunlari', `<select name="days">${opts([['1,3,5', 'Dushanba, chorshanba, juma'], ['2,4,6', 'Seshanba, payshanba, shanba']], even ? '2,4,6' : '1,3,5')}</select>`)}
      <div class="two">${field('Boshlanishi', `<input type="time" name="start" required min="08:00" max="19:30" value="${p2(pre.h || 18)}:00">`)}${field('Tugashi', `<input type="time" name="end" required min="08:30" max="20:00" value="${p2(Math.min(20, (pre.h || 18) + 2))}:00">`)}</div>
      <div class="two">${field('Xona', `<select name="room">${opts(ROOMS, pre.room)}</select>`)}${field("O'rinlar soni", '<input type="number" name="capacity" required min="5" max="30" value="16">')}</div>`, 'Guruhni ochish', o => {
      o.name = o.name.trim(); o.days = o.days.split(',').map(Number); o.capacity = Number(o.capacity);
      if (!o.name) return 'Guruh nomini kiriting.';
      if (group(o.name)) return 'Bunday nomli guruh bor. Boshqa nom tanlang.';
      if (mins(o.end) <= mins(o.start)) return 'Tugash vaqti boshlanishdan keyin bo\'lishi kerak.';
      const hit = S().groups.find(g => g.days.some(d => o.days.includes(d)) && mins(g.start) < mins(o.end) && mins(o.start) < mins(g.end) && (g.room === o.room || g.teacherId === o.teacherId));
      if (hit) return hit.room === o.room ? `${o.room} bu vaqtda band: ${hit.name}, ${hit.start}–${hit.end}.` : `O'qituvchi bu vaqtda band: ${hit.name}, ${hit.start}–${hit.end}.`;
      mutate(st => { st.groups.push({ id: o.name, ...o }); st.attendance[o.name] = {}; }, `${o.name} guruhi ochildi`);
    });
  }

  function openGroup(id) {
    const g = group(id), m = members(id), r = attRate(m);
    dialog(esc(g.name), `<dl><dt>Kurs</dt><dd>${esc(g.course)}</dd><dt>O'qituvchi</dt><dd>${esc(teacher(g.teacherId).name)}</dd><dt>Jadval</dt><dd>${dayLabel(g)}, ${g.start}–${g.end}</dd><dt>Xona</dt><dd>${esc(g.room)}</dd><dt>O'quvchilar</dt><dd>${m.length}/${g.capacity}</dd><dt>Davomat</dt><dd>${r == null ? 'Hali belgilanmagan' : r + '%'}</dd></dl>
      <div class="pacts">${btn('att-open', 'Davomatni ochish', { icon: 'check', id })}</div>
      ${m.length ? `<ul class="hist">${m.map(s => `<li><button type="button" class="link" data-act="stu-open" data-id="${s.id}">${esc(s.name)}</button>${debt(s) ? pill('Qarzdor') : ''}</li>`).join('')}</ul>` : '<p class="dim">Guruhda hali o\'quvchi yo\'q.</p>'}`, '', () => {});
  }

  function receipt(id) {
    const t = S().txns.find(x => x.id === id), s = student(t.studentId);
    dialog("To'lov cheki", `<div class="receipt"><b>IELTS Zone</b><small>Demo chek</small><dl><dt>O'quvchi</dt><dd>${esc(s ? s.name : "O'chirilgan")}</dd><dt>Kurs</dt><dd>${esc(s ? s.course : '–')}</dd><dt>Sana</dt><dd>${fmtDate(t.date)}</dd><dt>Usul</dt><dd>${esc(t.method)}</dd><dt>Summa</dt><dd><b>${som(t.amount)}</b></dd></dl></div><div class="pacts">${btn('print', 'Chop etish', { icon: 'print' })}</div>`, '', () => {});
  }

  function confirmBox(title, text, yes, fn) { dialog(title, `<p>${text}</p>`, yes, () => { fn(); }); }

  /* ---------- Tezkor qidiruv ---------- */
  function openCmd() {
    const d = $('#cmd');
    d.innerHTML = `<label class="search">${ic('search')}<input type="text" placeholder="Ism, telefon, guruh yoki amal" aria-label="Qidiruv" role="combobox" aria-expanded="true" aria-controls="cmdl" autocomplete="off"></label><ul id="cmdl" role="listbox"></ul>`;
    const inp = $('input', d), ul = $('ul', d); let items = [], cur = 0;
    const paint = () => {
      ul.innerHTML = items.map((x, i) => `<li role="option" id="ci${i}" aria-selected="${i === cur}" data-i="${i}">${ic(x.icon)}<span>${esc(x.t)}</span><small>${esc(x.s)}</small></li>`).join('') || `<li class="none">Hech narsa topilmadi</li>`;
      inp.setAttribute('aria-activedescendant', 'ci' + cur);
      const on = $('[aria-selected=true]', ul); if (on) on.scrollIntoView({ block: 'nearest' });
    };
    const search = () => {
      const q = inp.value.trim().toLowerCase(), qd = q.replace(/\D/g, '');
      const hit = (n, p) => n.toLowerCase().includes(q) || (qd.length > 2 && (p || '').replace(/\D/g, '').includes(qd));
      const base = [
        { icon: 'userplus', t: "O'quvchi qo'shish", s: 'Amal', go: () => studentForm() }, { icon: 'plus', t: "Lid qo'shish", s: 'Amal', go: () => leadForm() }, { icon: 'grid', t: 'Guruh ochish', s: 'Amal', go: () => groupForm() },
        ...Object.entries(VIEWS).map(([id, v]) => ({ icon: v.icon, t: v.name, s: "Bo'lim", go: () => { location.hash = id; } }))
      ].filter(x => !q || x.t.toLowerCase().includes(q));
      items = q ? [
        ...S().students.filter(s => hit(s.name, s.phone)).slice(0, 6).map(s => ({ icon: 'users', t: s.name, s: s.groupId || s.course, go: () => openStudent(s.id) })),
        ...S().leads.filter(l => hit(l.name, l.phone)).slice(0, 4).map(l => ({ icon: 'leads', t: l.name, s: 'Lid', go: () => leadForm(l) })),
        ...S().groups.filter(g => hit(g.name)).slice(0, 4).map(g => ({ icon: 'grid', t: g.name, s: `${dayLabel(g)} ${g.start}`, go: () => openGroup(g.id) })), ...base] : base;
      cur = 0; paint();
    };
    const run = i => { if (items[i]) { d.close(); items[i].go(); } };
    inp.oninput = search;
    inp.onkeydown = e => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (items.length) { cur = (cur + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length; paint(); } }
      if (e.key === 'Enter') { e.preventDefault(); run(cur); }
    };
    ul.onclick = e => { const li = e.target.closest('[data-i]'); if (li) run(+li.dataset.i); };
    search(); d.showModal(); inp.focus();
  }

  function csv() {
    // Excel formulaga aylanib ketmasligi uchun xavfli belgilar oldiga apostrof qo'yiladi
    const cell = v => { v = String(v); if (/^[=+\-@\t]/.test(v) && !/^\+998[\d ]+$/.test(v)) v = "'" + v; return `"${v.replace(/"/g, '""')}"`; };
    const rows = [['Ism', 'Telefon', 'Ota-onasi', 'Kurs', 'Guruh', 'Holat', "To'langan", 'Qarz', "Qo'shilgan"], ...stuRows().map(s => [s.name, s.phone, s.parent || '', s.course, s.groupId || '', s.status, s.paid, debt(s), s.date])];
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['\ufeff' + rows.map(r => r.map(cell).join(';')).join('\r\n')], { type: 'text/csv' }));
    a.download = `oquvchilar-${today()}.csv`; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    toast(`${rows.length - 1} ta o'quvchi yuklab olindi`);
  }

  /* ---------- Amallar ---------- */
  const lead = id => S().leads.find(l => l.id === id);
  const closeAll = () => $$('dialog[open]').forEach(d => d.close());
  const ACT = {
    menu: () => document.body.classList.add('menu-open'),
    'menu-close': () => document.body.classList.remove('menu-open'),
    theme: () => { const t = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'; document.documentElement.dataset.theme = t; try { localStorage.setItem('ieltszone-theme', t); } catch (e) { /* maxfiy rejim */ } renderShell(); $('[data-act=theme]').focus(); },
    cmd: openCmd, csv, print: () => window.print(),
    close: el => el.closest('dialog').close(),
    reset: () => confirmBox('Boshidan boshlash', "Siz kiritgan barcha o'zgarishlar o'chadi va demo ma'lumotlar qayta tiklanadi.", 'Boshidan boshlash', () => { DB.reset(); document.body.classList.remove('menu-open'); render(); toast("Demo ma'lumotlar tiklandi"); }),
    'rev-table': () => { ui.revTable = !ui.revTable; render(); },
    'lead-new': () => leadForm(), 'lead-open': el => leadForm(lead(el.dataset.id)),
    'lead-next': el => { const l = lead(el.dataset.id); moveLead(l.id, STAGES[STAGES.findIndex(s => s.id === l.stage) + 1].id); },
    'lead-enroll': el => studentForm(null, lead(el.dataset.id)),
    'lead-lost': el => { const l = lead(el.dataset.id); closeAll(); mutate(st => { st.leads = st.leads.filter(x => x.id !== l.id); }, `${l.name} lidlardan olib tashlandi`); },
    'student-new': () => studentForm(),
    'stu-open': el => { if ($('#dlg').open) $('#dlg').close(); openStudent(el.dataset.id); },
    'stu-edit': el => studentForm(student(el.dataset.id)),
    'stu-freeze': el => {
      const s = student(el.dataset.id), on = s.status === 'Muzlatilgan';
      if (on && s.groupId && isFull(s.groupId, s.id)) return toast(`${s.groupId} guruhida bo'sh joy yo'q. Avval guruhini almashtiring.`);
      mutate(() => { s.status = on ? 'Faol' : 'Muzlatilgan'; }, on ? `${s.name} faollashtirildi` : `${s.name} muzlatildi`); $('#drawer').close();
    },
    'stu-del': el => { const s = student(el.dataset.id); confirmBox("O'quvchini o'chirish", `${esc(s.name)} ro'yxatdan o'chiriladi. To'lovlar tarixi saqlanib qoladi.`, "O'chirish", () => { $('#drawer').close(); mutate(st => { st.students = st.students.filter(x => x.id !== s.id); }, `${s.name} o'chirildi`); }); },
    'stu-status': el => { ui.stu.status = el.dataset.id; ui.stu.page = 1; render(); },
    'stu-clear': () => { Object.assign(ui.stu, { q: '', status: 'all', course: 'all', page: 1 }); render(); },
    sort: el => { const f = ui.stu, k = el.dataset.id; f.dir = f.sort === k ? -f.dir : k === 'debt' || k === 'date' ? -1 : 1; f.sort = k; f.page = 1; render(); },
    page: el => { ui.stu.page += +el.dataset.id; $('#stuBox').innerHTML = stuTable(); },
    'att-open': el => { closeAll(); ui.att.group = el.dataset.id; ui.att.date = null; if (location.hash === '#attendance') render(); else location.hash = 'attendance'; },
    'att-group': el => { ui.att.group = el.dataset.id; ui.att.date = null; render(); },
    'att-date': el => { ui.att.date = el.dataset.id; render(); },
    'att-set': el => { const { group: g, date } = ui.att, { id, v } = el.dataset; mutate(st => { const d = (st.attendance[g] = st.attendance[g] || {})[date] = attOf(g, date); if (d[id] === v) delete d[id]; else d[id] = v; }); },
    'att-all': () => { const { group: g, date } = ui.att; mutate(st => { const d = (st.attendance[g] = st.attendance[g] || {})[date] = attOf(g, date); members(g).forEach(s => { d[s.id] = d[s.id] || 'p'; }); }, 'Qolgan o\'quvchilar "Keldi" deb belgilandi'); },
    'att-notify': () => { const { group: g, date } = ui.att, a = attOf(g, date); toast(`Demo: ${members(g).filter(s => a[s.id] === 'a').length} ta ota-onaga xabar tayyorlandi, SMS yuborilmaydi`); },
    pay: el => payForm(el.dataset.id), receipt: el => receipt(el.dataset.id),
    'pay-filter': el => { ui.pay.filter = el.dataset.id; render(); },
    remind: el => toast(`Demo: ${student(el.dataset.id).name} uchun eslatma tayyorlandi, SMS yuborilmaydi`),
    'remind-all': () => toast(`Demo: ${S().students.filter(debt).length} ta eslatma tayyorlandi, SMS yuborilmaydi`),
    'grp-mode': el => { ui.grp.mode = el.dataset.id; render(); }, 'grp-day': el => { ui.grp.day = +el.dataset.id; render(); },
    'grp-new': () => groupForm(), 'grp-slot': el => groupForm({ room: el.dataset.room, h: +el.dataset.h, day: ui.grp.day }), 'grp-open': el => openGroup(el.dataset.id)
  };

  document.addEventListener('click', e => {
    if (e.target.matches('dialog')) { // tashqariga bosilganda yopish
      const r = e.target.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) e.target.close();
      return;
    }
    const el = e.target.closest('[data-act]');
    if (el && !el.disabled) ACT[el.dataset.act](el);
  });
  document.addEventListener('input', e => {
    if (e.target.id === 'stuQ') { ui.stu.q = e.target.value; ui.stu.page = 1; $('#stuBox').innerHTML = stuTable(); }
    if (e.target.id === 'payQ') { ui.pay.q = e.target.value; $('#payBox').innerHTML = payTable(); }
  });
  document.addEventListener('change', e => {
    if (e.target.id === 'stuCourse') { ui.stu.course = e.target.value; ui.stu.page = 1; $('#stuBox').innerHTML = stuTable(); }
    if (e.target.id === 'stuNote') { const s = student(e.target.dataset.id); if (s) { s.note = e.target.value; DB.save(); toast('Izoh saqlandi'); } }
  });
  document.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); if (!$('dialog[open]')) openCmd(); }
    if (e.key === 'Escape') document.body.classList.remove('menu-open');
  });
  /* Saytdan yoki boshqa oynadan kelgan o'zgarishlar */
  window.addEventListener('storage', e => {
    if (e.key !== window.CRM.KEY || !e.newValue) return;
    const had = new Set(S().leads.map(l => l.id));
    DB.load();
    const fresh = S().leads.find(l => !had.has(l.id) && l.source === 'Web-sayt');
    if (ui.view === 'website') renderShell(); else if (!$('dialog[open]')) render();
    if (fresh) toast(`Saytdan yangi lid: ${fresh.name}`);
  });
  let rz; window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (ui.view === 'home') AFTER.home(); }, 150); });
  window.addEventListener('scroll', () => { $('#tip').hidden = true; }, { passive: true });
  window.addEventListener('hashchange', route);
  route();
})();
