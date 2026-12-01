/* =========================================================
   SAHAH Admin — الواجهة (المرحلة 1)
   ========================================================= */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
const LOC = 'ar-u-nu-latn';
const ago = t => { if (!t) return '—'; const s = (Date.now() - t) / 1e3;
  if (s < 60) return 'الحين'; if (s < 3600) return `قبل ${Math.floor(s/60)} دقيقة`;
  if (s < 86400) return `قبل ${Math.floor(s/3600)} ساعة`; return `قبل ${Math.floor(s/86400)} يوم`; };
const fmtDate = t => new Date(t).toLocaleString(LOC, { day:'numeric', month:'short', hour:'2-digit', minute:'2-digit' });
const fmtSize = b => b >= 1048576 ? (b/1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b/1024)) + ' KB';
const opts = (o, sel) => Object.entries(o).map(([k,t]) => `<option value="${k}"${k === sel ? ' selected' : ''}>${t}</option>`).join('');
const empty = (t, extra = '') => `<div class="empty"><div class="empty-ic">🗂️</div><p>${t}</p>${extra}</div>`;

/* ---------- ثوابت ---------- */
const DIFF = { easy:'🟢 سهل', medium:'🟡 متوسط', hard:'🔴 صعب' };
const CATS_Q = { general:'معلومات عامة', islamic:'إسلاميات', gulf:'الخليج العربي', saudi:'السعودية', football:'كرة قدم', history:'تاريخ', geo:'سياحة وسفر', science:'علوم' };
const CATS_CHAR = { celebs:'مشاهير', football:'كرة القدم', anime:'الأنمي', games:'الألعاب', movies:'الأفلام', cartoon:'الشخصيات الكرتونية' };
const CATS_SONG = { gulf:'خليجي', arabic:'عربي', classic:'طرب قديم', intl:'أجنبي', shilat:'شيلات وأناشيد', tv:'شارات مسلسلات' };
const GAME_TYPES = { quiz:'مسابقة أسئلة', builtin:'لعبة أساسية', characters:'خمن الشخصية', songs:'خمن الأغنية' };
const MEDIA_GAMES = { characters:'خمن الشخصية', songs:'خمن الأغنية', questions:'أسئلة المسابقات', general:'عام' };
const PERMS = { questions:'❓ أسئلة المسابقات', characters:'🎭 خمن الشخصية', songs:'🎵 خمن الأغنية', media:'🗂️ الملفات' };
const LOG_TYPES = { login:['🔑','تسجيل دخول'], q_add:['➕','إضافة سؤال'], q_edit:['✏️','تعديل سؤال'], q_del:['🗑️','حذف سؤال'],
  img_up:['🖼️','رفع صورة'], song_up:['🎵','رفع أغنية'], media_del:['🧹','حذف ملف'], admin_add:['👤','إضافة مشرف'],
  admin_del:['🚫','حذف مشرف'], role:['🛡️','تغيير صلاحيات'], game:['🎮','إدارة الألعاب'], settings:['⚙️','الإعدادات'] };
const NAV = [
  { id:'dashboard', i:'📊', t:'الرئيسية' },
  { id:'games', i:'🎮', t:'الألعاب' },
  { id:'questions', i:'❓', t:'أسئلة المسابقات', perm:'questions' },
  { id:'characters', i:'🎭', t:'خمن الشخصية', perm:'characters' },
  { id:'songs', i:'🎵', t:'خمن الأغنية', perm:'songs' },
  { id:'media', i:'🗂️', t:'الملفات', perm:'media' },
  { sep:'المالك' },
  { id:'admins', i:'🛡️', t:'المشرفين', owner:1 },
  { id:'logs', i:'📜', t:'سجل النشاط', owner:1 },
  { id:'settings', i:'⚙️', t:'الإعدادات', owner:1 }
];

const PUB = { k:'published', l:'منشور بالموقع', t:'switch', d:true };
const TYPES = {
  questions: { col:'questions', icon:'❓', title:'أسئلة المسابقات', one:'سؤال', newT:'سؤال جديد', cats:CATS_Q,
    logAdd:'q_add', logEdit:'q_edit', logDel:'q_del', label:d => String(d.question || '').slice(0, 50),
    fields:[
      { k:'question', l:'نص السؤال', t:'textarea', req:1 },
      { k:'answers', l:'الإجابات المقبولة', t:'list', req:1, full:1, hint:'افصل بفاصلة. أول إجابة تنعرض كحل، والباقي صيغ مقبولة (مثل: الرياض، رياض)' },
      { k:'category', l:'القسم', t:'select', o:CATS_Q },
      { k:'difficulty', l:'الصعوبة', t:'select', o:DIFF },
      { k:'points', l:'النقاط', t:'number', d:100, min:10 }, PUB ],
    card:d => ({ title:d.question, sub:'✅ ' + (d.answers || [])[0], chips:[CATS_Q[d.category], DIFF[d.difficulty], `⭐ ${d.points}`] }) },
  characters: { col:'characters', icon:'🎭', title:'خمن الشخصية', one:'شخصية', newT:'شخصية جديدة', cats:CATS_CHAR, auto:'name',
    logAdd:'q_add', logEdit:'q_edit', logDel:'q_del', label:d => d.name,
    fields:[
      { k:'image', l:'صورة الشخصية', t:'image', req:1 },
      { k:'name', l:'اسم الشخصية', req:1 },
      { k:'answers', l:'الإجابات المقبولة', t:'list', hint:'افصل بفاصلة. لو تركته فاضي ينقبل الاسم فقط' },
      { k:'hints', l:'التلميحات', t:'lines', hint:'كل تلميح بسطر — تنكشف بالترتيب، فخل الأصعب أول' },
      { k:'category', l:'التصنيف', t:'select', o:CATS_CHAR },
      { k:'difficulty', l:'الصعوبة', t:'select', o:DIFF },
      { k:'points', l:'النقاط', t:'number', d:120, min:10 }, PUB ],
    card:d => ({ img:(d.image && d.image.url) || '', title:d.name, sub:`💡 ${(d.hints || []).length} تلميح · ✅ ${(d.answers || []).length} إجابة`, chips:[CATS_CHAR[d.category], DIFF[d.difficulty]] }) },
  songs: { col:'songs', icon:'🎵', title:'خمن الأغنية', one:'أغنية', newT:'أغنية جديدة', cats:CATS_SONG, auto:'title', audioKey:'audio',
    logAdd:'q_add', logEdit:'q_edit', logDel:'q_del', label:d => `${d.title} — ${d.artist}`,
    fields:[
      { k:'audio', l:'ملف الأغنية', t:'audio', req:1, tryClip:1 },
      { k:'title', l:'اسم الأغنية', req:1 },
      { k:'artist', l:'اسم الفنان', req:1 },
      { k:'answers', l:'الإجابات المقبولة', t:'list', full:1, hint:'افصل بفاصلة. لو تركته فاضي ينقبل اسم الأغنية فقط' },
      { k:'start', l:'بداية المقطع (ثانية)', t:'number', d:0 },
      { k:'clip', l:'مدة المقطع (ثانية)', t:'number', d:10, min:3, max:60 },
      { k:'category', l:'التصنيف', t:'select', o:CATS_SONG },
      { k:'difficulty', l:'الصعوبة', t:'select', o:DIFF },
      { k:'points', l:'النقاط', t:'number', d:150, min:10 }, PUB ],
    card:d => ({ audio:1, title:d.title, sub:`🎤 ${d.artist} · ⏱️ ${d.clip} ث`, chips:[CATS_SONG[d.category], DIFF[d.difficulty]] }) }
};
const GAME_FIELDS = [
  { k:'icon', l:'الأيقونة (إيموجي)', req:1, d:'🎮' },
  { k:'name', l:'اسم اللعبة', req:1 },
  { k:'key', l:'المعرّف (بالإنجليزي)', req:1, ltr:1, hint:'حروف إنجليزية صغيرة وأرقام و - فقط. الموقع يربط اللعبة فيه' },
  { k:'type', l:'نوع اللعبة', t:'select', o:GAME_TYPES },
  { k:'desc', l:'الوصف', t:'textarea', req:1 },
  { k:'order', l:'ترتيب الظهور', t:'number', d:1, min:1 },
  { k:'enabled', l:'مفعّلة بالموقع', t:'switch', d:true }
];
const SET_FIELDS = [
  { k:'siteName', l:'اسم الموقع', req:1 },
  { k:'quizTime', l:'وقت سؤال المسابقة الافتراضي (ثانية)', t:'number', min:10, max:120 },
  { k:'detTime', l:'وقت قضية المحققون الافتراضي (ثانية)', t:'number', min:10, max:180 },
  { k:'liveSync', l:'نشر المحتوى بالموقع مباشرة', t:'switch' }
];

/* ---------- صلاحيات الواجهة (الحماية الحقيقية بقواعد Firebase بالمرحلة 3) ---------- */
const isOwner = () => Store.user && Store.user.role === 'owner';
function can(page){
  const u = Store.user, n = NAV.find(x => x.id === page);
  if (!u || !n) return false;
  if (u.role === 'owner') return true;
  if (n.owner) return false;
  return n.perm ? u.perms.includes(n.perm) : true;
}

/* ---------- تنبيهات ---------- */
function toast(msg, type = 'ok'){
  const d = document.createElement('div');
  d.className = 'toast ' + type;
  d.innerHTML = `<i>${type === 'err' ? '⚠️' : type === 'warn' ? '🔔' : '✅'}</i><span>${esc(msg)}</span>`;
  $('#toasts').appendChild(d);
  setTimeout(() => { d.classList.add('out'); setTimeout(() => d.remove(), 300); }, 3400);
}

/* ---------- مشغل الصوت ---------- */
let player = null, pBtn = null;
function closeAudio(){
  if (player){ player.pause(); player = null; }
  if (pBtn){ pBtn.classList.remove('playing'); pBtn.textContent = pBtn.dataset.t || '▶'; pBtn = null; }
}
function playClip(btn, url, start = 0, len = 0){
  if (pBtn === btn){ closeAudio(); return; }
  closeAudio();
  if (!url){ toast('ما فيه ملف صوت', 'err'); return; }
  const a = new Audio(url); player = a; pBtn = btn;
  btn.dataset.t = btn.dataset.t || btn.textContent; btn.classList.add('playing'); btn.textContent = '⏸';
  a.addEventListener('loadedmetadata', () => { if (start) a.currentTime = Math.min(start, a.duration || start); }, { once:true });
  a.ontimeupdate = () => { if (len && a.currentTime >= start + len && player === a) closeAudio(); };
  a.onended = () => { if (player === a) closeAudio(); };
  a.play().catch(() => { if (player === a){ closeAudio(); toast('تعذّر التشغيل — ملفات المعاينة تنتهي إذا حدّثت الصفحة', 'err'); } });
}

/* ---------- النوافذ ---------- */
let modalCleanup = null;
function openModal(html, cls = ''){
  closeAudio();
  const b = $('#modal-box');
  b.className = 'modal-box ' + cls; b.onclick = null; b.innerHTML = html; b.scrollTop = 0;
  $('#modal').classList.add('show'); document.body.classList.add('lock');
  return b;
}
function closeModal(){
  $('#modal').classList.remove('show'); document.body.classList.remove('lock');
  $$('#modal-box audio').forEach(a => a.pause()); closeAudio();
  if (modalCleanup){ const f = modalCleanup; modalCleanup = null; f(); }
}
function confirmBox(title, text, ok = 'حذف'){
  return new Promise(res => {
    let done = false; const fin = v => { if (!done){ done = true; res(v); } };
    const b = openModal(`<div class="confirm"><div class="confirm-ic">⚠️</div><h3>${esc(title)}</h3><p>${esc(text)}</p>
      <div class="row-end"><button class="btn btn-ghost" data-c="0">إلغاء</button><button class="btn btn-danger" data-c="1">${ok}</button></div></div>`, 'sm');
    modalCleanup = () => fin(false);
    b.onclick = e => { const c = e.target.closest('[data-c]'); if (!c) return; fin(c.dataset.c === '1'); closeModal(); };
  });
}

/* ---------- بناء النماذج ---------- */
function fieldHTML(f, v, ro){
  const val = v !== undefined ? v : (f.d !== undefined ? f.d : '');
  const full = ['textarea','image','audio','media','lines','checks'].includes(f.t) || f.full;
  const head = `<label class="lbl">${f.l}${f.req ? '<i>*</i>' : ''}</label>`;
  const hint = f.hint ? `<small class="hint">${f.hint}</small>` : '';
  const attrs = `name="${f.k}"${ro ? ' readonly' : ''}${f.ltr ? ' dir="ltr"' : ''}`;
  let inner;
  switch (f.t){
    case 'textarea': inner = `<textarea class="input" rows="3" ${attrs}>${esc(val)}</textarea>`; break;
    case 'lines': inner = `<textarea class="input" rows="4" ${attrs}>${esc((val || []).join('\n'))}</textarea>`; break;
    case 'list': inner = `<input class="input" ${attrs} value="${esc((val || []).join('، '))}">`; break;
    case 'select': inner = `<select class="input" ${attrs}>${opts(f.o, String(val))}</select>`; break;
    case 'number': inner = `<input class="input" type="number" inputmode="numeric" min="${f.min ?? 0}"${f.max ? ` max="${f.max}"` : ''} ${attrs} value="${esc(val)}">`; break;
    case 'email': inner = `<input class="input" type="email" dir="ltr" ${attrs} value="${esc(val)}">`; break;
    case 'switch': return `<div class="field"><label class="switch"><input type="checkbox" ${attrs} ${val ? 'checked' : ''}><span></span><b>${f.l}</b></label>${hint}</div>`;
    case 'checks': inner = `<div class="checks">${Object.entries(f.o).map(([k,t]) =>
        `<label class="check"><input type="checkbox" name="${f.k}" value="${k}" ${(val || []).includes(k) ? 'checked' : ''}><span>${t}</span></label>`).join('')}</div>`; break;
    case 'image': case 'audio': case 'media': {
      const k = f.t, has = val && val.url;
      const acc = k === 'image' ? 'image/png,image/jpeg,image/webp,image/gif' : k === 'audio' ? 'audio/mpeg,.mp3' : 'image/png,image/jpeg,image/webp,image/gif,audio/mpeg,.mp3';
      const prev = has
        ? (k === 'audio' ? `<audio controls preload="none" src="${esc(val.url)}"></audio><small class="dur">${esc(val.name || '')}</small>` : `<img src="${esc(val.url)}" alt="">`)
        : `<b>${k === 'audio' ? '🎵' : k === 'image' ? '🖼️' : '📁'}</b><span>اضغط لاختيار ملف أو اسحبه هنا</span><small>${k === 'audio' ? 'MP3 — حتى 10MB' : k === 'image' ? 'PNG · JPG · WEBP — حتى 5MB' : 'صورة أو MP3'}</small>`;
      inner = `<div class="drop${has ? ' has' : ''}" data-drop="${f.k}"><input type="file" accept="${acc}" hidden><div class="drop-prev">${prev}</div></div>`
        + (has ? '<small class="hint">اضغط على المربع لاستبدال الملف</small>' : '')
        + (f.tryClip ? '<div><button type="button" class="btn btn-ghost btn-sm" data-try>🎧 جرّب المقطع المحدد</button></div>' : '');
      break; }
    default: inner = `<input class="input" ${attrs} value="${esc(val)}">`;
  }
  return `<div class="field${full ? ' full' : ''}">${head}${inner}${hint}</div>`;
}

function checkFile(file, kind){
  const isImg = /^image\/(png|jpe?g|webp|gif)$/.test(file.type);
  const isMp3 = /^audio\/(mpeg|mp3)$/.test(file.type) || /\.mp3$/i.test(file.name);
  if (kind === 'image' || (kind === 'media' && isImg)){
    if (!isImg) return 'الصورة لازم تكون PNG أو JPG أو WEBP أو GIF';
    if (file.size > 5 * 1048576) return 'حجم الصورة أكبر من 5MB';
  } else {
    if (!isMp3) return kind === 'media' ? 'الملف لازم يكون صورة أو MP3' : 'الملف لازم يكون MP3';
    if (file.size > 10 * 1048576) return 'حجم الملف الصوتي أكبر من 10MB';
  }
  return '';
}

function bindFiles(box, fields, pending){
  fields.filter(f => ['image','audio','media'].includes(f.t)).forEach(f => {
    const drop = $(`[data-drop="${f.k}"]`, box); if (!drop) return;
    const inp = $('input[type=file]', drop), prev = $('.drop-prev', drop);
    const take = file => {
      if (!file) return;
      const err = checkFile(file, f.t); if (err){ toast(err, 'err'); return; }
      pending[f.k] = file;
      const url = URL.createObjectURL(file); pending['_url_' + f.k] = url;
      const isImg = file.type.startsWith('image/');
      prev.innerHTML = isImg ? `<img src="${url}" alt="">` : `<audio controls src="${url}"></audio><small class="dur">${esc(file.name)} · ${fmtSize(file.size)}</small>`;
      drop.classList.add('has');
      if (!isImg){ const a = $('audio', prev); a.onloadedmetadata = () => { $('.dur', prev).textContent = `⏱️ ${Math.round(a.duration)} ثانية · ${fmtSize(file.size)}`; }; }
    };
    drop.onclick = e => { if (!e.target.closest('audio')) inp.click(); };
    inp.onchange = () => { take(inp.files[0]); inp.value = ''; };
    drop.ondragover = e => { e.preventDefault(); drop.classList.add('over'); };
    drop.ondragleave = () => drop.classList.remove('over');
    drop.ondrop = e => { e.preventDefault(); drop.classList.remove('over'); take(e.dataTransfer.files[0]); };
  });
}

function readForm(form, fields, pending, old = {}){
  const data = {}, errs = [];
  for (const f of fields){
    let v;
    if (['image','audio','media'].includes(f.t)) v = pending[f.k] ? { file:pending[f.k] } : (old[f.k] || null);
    else if (f.t === 'checks') v = $$(`[name="${f.k}"]:checked`, form).map(x => x.value);
    else {
      const el = $(`[name="${f.k}"]`, form);
      if (f.t === 'list') v = el.value.split(/[,،\n]/).map(s => s.trim()).filter(Boolean);
      else if (f.t === 'lines') v = el.value.split('\n').map(s => s.trim()).filter(Boolean);
      else if (f.t === 'number'){ v = Number(el.value) || 0; if (f.min != null) v = Math.max(f.min, v); if (f.max) v = Math.min(f.max, v); }
      else if (f.t === 'switch') v = el.checked;
      else v = el.value.trim();
    }
    if (f.req && (v == null || v === '' || (Array.isArray(v) && !v.length))) errs.push(f.l);
    data[f.k] = v;
  }
  return { data, errs };
}

function openForm({ title, fields, value = {}, ro = [], submit, wide }){
  const pending = {};
  const b = openModal(`<div class="m-head"><h3>${title}</h3><button class="icon-btn" data-close>✕</button></div>
    <form class="form" novalidate><div class="form-grid">${fields.map(f => fieldHTML(f, value[f.k], ro.includes(f.k))).join('')}</div>
    <div class="m-foot"><button type="button" class="btn btn-ghost" data-close>إلغاء</button><button type="submit" class="btn btn-pri">💾 حفظ</button></div></form>`, wide ? 'wide' : '');
  bindFiles(b, fields, pending);
  const form = $('form', b);
  b.onclick = e => {
    const t = e.target.closest('[data-try]'); if (!t) return;
    const url = pending._url_audio || (value.audio && value.audio.url);
    playClip(t, url, Number($('[name=start]', form)?.value) || 0, Number($('[name=clip]', form)?.value) || 0);
  };
  form.onsubmit = async e => {
    e.preventDefault();
    const { data, errs } = readForm(form, fields, pending, value);
    if (errs.length){ toast('عبّ الحقول المطلوبة: ' + errs.join('، '), 'err'); return; }
    const btn = $('[type=submit]', form); btn.disabled = true; btn.innerHTML = '<span class="spin"></span> جاري الحفظ...';
    try { await submit(data); closeModal(); }
    catch (err){ toast(err.message || 'صار خطأ، جرّب مرة ثانية', 'err'); btn.disabled = false; btn.innerHTML = '💾 حفظ'; }
  };
}

async function resolveFiles(data, fields, game){
  for (const f of fields){
    if (['image','audio'].includes(f.t) && data[f.k] && data[f.k].file){
      const file = data[f.k].file;
      data[f.k] = await Store.upload(file, { kind:f.t, game });
      Store.log(f.t === 'image' ? 'img_up' : 'song_up', `${file.name} → ${MEDIA_GAMES[game] || game}`);
    }
  }
}

/* ---------- عناصر مشتركة ---------- */
function logRow(l, full){
  const t = LOG_TYPES[l.type] || ['•', l.type];
  return `<div class="log"><span class="log-ic">${t[0]}</span><div class="log-t"><b>${esc(t[1])}</b><small>${esc(l.text)}</small></div>
    <div class="log-m"><span>${esc(l.by)}</span><small>${full ? fmtDate(l.at) : ago(l.at)}</small></div></div>`;
}
function countUp(root){
  $$('[data-n]', root).forEach(el => {
    const n = +el.dataset.n, t0 = performance.now();
    (function f(t){ const p = Math.min(1, (t - t0) / 900); el.textContent = Math.round(n * (1 - Math.pow(1 - p, 3))).toLocaleString('en'); if (p < 1) requestAnimationFrame(f); })(t0);
  });
}
function chart(days, c){
  const max = Math.max(1, ...c), W = 560, H = 200, bw = 48, gap = (W - bw * 7) / 6;
  return `<svg class="chart" viewBox="0 0 ${W} ${H + 30}"><defs><linearGradient id="cg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b083ff"/><stop offset="1" stop-color="#8b3dff" stop-opacity=".35"/></linearGradient></defs>`
    + c.map((n, i) => { const h = Math.max(4, n / max * (H - 24)), x = i * (bw + gap), y = H - h;
      return `<rect class="bar" x="${x}" y="${y}" width="${bw}" height="${h}" rx="10" fill="url(#cg)" style="animation-delay:${i * 60}ms"/>
        <text class="cv" x="${x + bw/2}" y="${y - 8}" text-anchor="middle">${n}</text>
        <text class="cl" x="${x + bw/2}" y="${H + 22}" text-anchor="middle">${days[i].toLocaleDateString(LOC, { weekday:'short' })}</text>`; }).join('') + '</svg>';
}

/* =========================================================
   الصفحات
   ========================================================= */
async function pageDashboard(v){
  const [games, qs, chars, songs, media, admins, logs] = await Promise.all(['games','questions','characters','songs','media','admins','logs'].map(c => Store.list(c)));
  const imgs = media.filter(m => m.kind === 'image').length, auds = media.filter(m => m.kind === 'audio').length;
  const total = qs.length + chars.length + songs.length;
  const mods = admins.filter(a => a.role === 'moderator');
  const stats = [
    ['🎮','الألعاب', games.length, `${games.filter(g => g.enabled).length} مفعّلة`, '#8b3dff'],
    ['❓','الأسئلة', total, `${[...qs,...chars,...songs].filter(x => x.published).length} منشور`, '#ec4899'],
    ['🖼️','الصور', imgs, 'بمكتبة الملفات', '#22d3ee'],
    ['🎵','المقاطع الصوتية', auds, 'بمكتبة الملفات', '#53fc18'],
    ['🛡️','المشرفين', mods.length, `${mods.filter(a => a.status === 'active').length} نشط`, '#fbbf24']
  ];
  const days = [...Array(7)].map((_, i) => { const d = new Date(); d.setHours(0,0,0,0); d.setDate(d.getDate() - 6 + i); return d; });
  const counts = days.map(d => logs.filter(l => l.at >= +d && l.at < +d + 864e5).length);
  const feed = (isOwner() ? logs : logs.filter(l => l.uid === Store.user.uid)).slice(0, 7);
  const dist = [['❓ المسابقات', qs.length], ['🎭 الشخصيات', chars.length], ['🎵 الأغاني', songs.length]];
  const hr = new Date().getHours();
  const quick = [['questions','❓ سؤال'], ['characters','🎭 شخصية'], ['songs','🎵 أغنية']].filter(([k]) => can(k));

  v.innerHTML = `
  <div class="hello"><div><h1>${hr < 12 ? 'صباح الخير' : 'مساء الخير'} يا ${esc(Store.user.name)} 👋</h1><p>هذي نظرة سريعة على «ساحة» اليوم</p></div>
    <div class="quick">${quick.map(([k,t]) => `<button class="btn btn-ghost btn-sm" data-quick="${k}">➕ ${t.split(' ')[1]}</button>`).join('')}</div></div>
  <div class="stats">${stats.map(([i,l,n,s,c]) => `<div class="stat" style="--c:${c}"><div class="stat-ic">${i}</div><div class="stat-n" data-n="${n}">0</div><div class="stat-l">${l}</div><div class="stat-s">${s}</div></div>`).join('')}</div>
  <div class="dash-grid">
    <div class="panel"><div class="panel-h"><h3>📈 النشاط آخر 7 أيام</h3><span class="chip">${counts.reduce((a,b) => a + b, 0)} عملية</span></div>${chart(days, counts)}</div>
    <div class="panel"><div class="panel-h"><h3>🕒 ${isOwner() ? 'آخر العمليات' : 'آخر عملياتك'}</h3>${isOwner() ? '<a href="#logs" class="link">عرض الكل ←</a>' : ''}</div>
      <div class="feed">${feed.map(l => logRow(l)).join('') || empty('ما فيه عمليات للحين')}</div></div>
  </div>
  <div class="panel"><div class="panel-h"><h3>📦 توزيع المحتوى</h3><span class="chip">${total} عنصر</span></div>
    <div class="dist">${dist.map(([t,n]) => `<div class="dist-row"><span>${t}</span><div class="track"><i style="width:${total ? n / total * 100 : 0}%"></i></div><span>${n}</span></div>`).join('')}</div></div>`;
  countUp(v);
  v.onclick = e => { const q = e.target.closest('[data-quick]'); if (q) editItem(q.dataset.quick); };
}

/* ----- الألعاب ----- */
async function pageGames(v){
  const owner = isOwner();
  const games = (await Store.list('games')).sort((a,b) => a.order - b.order);
  v.innerHTML = `<div class="page-head"><div><h1>🎮 الألعاب</h1><p>${games.length} لعبة · ${games.filter(g => g.enabled).length} مفعّلة</p></div>${owner ? '<button class="btn btn-pri" data-act="add">➕ لعبة جديدة</button>' : ''}</div>
    ${owner ? '' : '<div class="note">👀 عرض فقط — إضافة وتعديل الألعاب للمالك.</div>'}
    <div class="toolbar"><input class="input grow" id="gq" placeholder="🔍 ابحث عن لعبة..."><select class="input" id="gt"><option value="">كل الأنواع</option>${opts(GAME_TYPES)}</select></div>
    <div class="games" id="glist"></div>`;
  const card = g => `<div class="game ${g.enabled ? '' : 'off'}" data-id="${g.id}"><div class="game-ic">${esc(g.icon)}</div>
    <div class="game-b"><div class="game-h"><b>${esc(g.name)}</b><span class="chip">${GAME_TYPES[g.type] || g.type}</span></div><p>${esc(g.desc)}</p><div class="game-m"><code>${esc(g.key)}</code><span>الترتيب #${g.order}</span></div></div>
    <div class="game-a">${owner ? `<label class="switch"><input type="checkbox" data-act="toggle" ${g.enabled ? 'checked' : ''}><span></span></label>
      <div class="btns"><button class="icon-btn" data-act="up" title="قدّمها">▲</button><button class="icon-btn" data-act="down" title="أخّرها">▼</button><button class="icon-btn" data-act="edit" title="تعديل">✏️</button><button class="icon-btn danger" data-act="del" title="حذف">🗑️</button></div>`
      : `<span class="chip ${g.enabled ? 'ok' : 'mute'}">${g.enabled ? 'مفعّلة' : 'معطّلة'}</span>`}</div></div>`;
  const draw = () => { const q = $('#gq').value.trim(), t = $('#gt').value;
    const list = games.filter(g => (!t || g.type === t) && (!q || (g.name + g.desc + g.key).includes(q)));
    $('#glist').innerHTML = list.length ? list.map(card).join('') : empty('ما فيه ألعاب مطابقة'); };
  draw(); $('#gq').oninput = draw; $('#gt').oninput = draw;
  if (!owner) return;

  v.onchange = async e => {
    const t = e.target.closest('[data-act="toggle"]'); if (!t) return;
    const g = games.find(x => x.id === t.closest('[data-id]').dataset.id);
    await Store.update('games', g.id, { enabled:t.checked }); g.enabled = t.checked;
    Store.log('game', `${t.checked ? 'تفعيل' : 'تعطيل'} «${g.name}»`);
    toast(t.checked ? `«${g.name}» صارت مفعّلة` : `«${g.name}» انخفت من الموقع`); t.closest('.game').classList.toggle('off', !t.checked);
  };
  v.onclick = async e => {
    const b = e.target.closest('[data-act]'); if (!b || b.dataset.act === 'toggle') return;
    const g = games.find(x => x.id === b.closest('[data-id]')?.dataset.id);
    const move = async dir => { const arr = games.slice(), i = arr.indexOf(g), j = i + dir; if (j < 0 || j >= arr.length) return;
      [arr[i], arr[j]] = [arr[j], arr[i]];
      await Promise.all(arr.map((x, k) => x.order !== k + 1 ? Store.update('games', x.id, { order:k + 1 }) : null));
      Store.log('game', `تغيير ترتيب «${g.name}»`); route(); };
    switch (b.dataset.act){
      case 'add': editGame(null, games); break;
      case 'edit': editGame(g, games); break;
      case 'up': move(-1); break;
      case 'down': move(1); break;
      case 'del':
        if (await confirmBox('حذف لعبة', g.type === 'builtin' || g.type === 'quiz' ? `«${g.name}» لعبة أساسية بالموقع. حذفها يخفيها من الموقع (كودها ما ينحذف). متأكد؟` : `متأكد تبي تحذف «${g.name}»؟`)){
          await Store.remove('games', g.id); Store.log('game', `حذف لعبة «${g.name}»`); toast('انحذفت اللعبة'); route(); }
    }
  };
}
function editGame(g, games){
  const ro = g && (g.type === 'builtin' || g.type === 'quiz') ? ['key'] : [];
  openForm({ title:g ? '✏️ تعديل لعبة' : '➕ لعبة جديدة', fields:GAME_FIELDS, value:g || { order:games.length + 1 }, ro,
    submit:async data => {
      if (!/^[a-z0-9-]{2,30}$/.test(data.key)) throw new Error('المعرّف لازم حروف إنجليزية صغيرة وأرقام و - (من 2 إلى 30)');
      if (games.some(x => x.key === data.key && (!g || x.id !== g.id))) throw new Error('المعرّف مستخدم للعبة ثانية');
      if (g){ await Store.update('games', g.id, data); Store.log('game', `تعديل لعبة «${data.name}»`); }
      else { await Store.add('games', data); Store.log('game', `إضافة لعبة «${data.name}»`); }
      toast('تم الحفظ ✅'); route();
    } });
}

/* ----- المحتوى (أسئلة / شخصيات / أغاني) ----- */
async function pageList(key, v){
  const T = TYPES[key];
  const all = await Store.list(T.col);
  v.innerHTML = `<div class="page-head"><div><h1>${T.icon} ${T.title}</h1><p id="cnt"></p></div><button class="btn btn-pri" data-act="add">➕ ${T.newT}</button></div>
    <div class="toolbar"><input class="input grow" id="fq" placeholder="🔍 بحث...">
      <select class="input" id="fc"><option value="">كل التصنيفات</option>${opts(T.cats)}</select>
      <select class="input" id="fd"><option value="">كل المستويات</option>${opts(DIFF)}</select>
      <select class="input" id="fp"><option value="">منشور + مسودة</option><option value="1">منشور</option><option value="0">مسودة</option></select></div>
    <div class="items" id="items"></div>`;
  const itemCard = d => { const c = T.card(d);
    return `<article class="item" data-id="${d.id}">
      ${c.img !== undefined ? `<div class="item-img">${c.img ? `<img src="${esc(c.img)}" alt="" loading="lazy" onerror="this.classList.add('x')"><span class="broken-t">🖼️ انتهت معاينة الصورة</span>` : '<span class="broken-t show">🖼️ بدون صورة</span>'}</div>` : ''}
      <div class="item-b">${c.audio ? '<button class="play" data-act="play" title="تشغيل المقطع">▶</button>' : ''}<div class="item-t"><b>${esc(c.title)}</b><small>${esc(c.sub)}</small></div></div>
      <div class="chips">${c.chips.filter(Boolean).map(x => `<span class="chip">${esc(x)}</span>`).join('')}<span class="chip ${d.published ? 'ok' : 'mute'}">${d.published ? '● منشور' : '○ مسودة'}</span></div>
      <div class="item-a"><small>${ago(d.updatedAt)} · ${esc(d.updatedBy || d.createdBy || '')}</small><div class="btns"><button class="icon-btn" data-act="edit" title="تعديل">✏️</button><button class="icon-btn danger" data-act="del" title="حذف">🗑️</button></div></div></article>`; };
  const draw = () => {
    const q = $('#fq').value.trim(), c = $('#fc').value, d = $('#fd').value, p = $('#fp').value;
    const list = all.filter(x => (!c || x.category === c) && (!d || x.difficulty === d) && (!p || String(+!!x.published) === p)
      && (!q || JSON.stringify([x.question, x.name, x.title, x.artist, x.answers]).includes(q)));
    $('#cnt').textContent = `${list.length} من ${all.length} ${T.one}`;
    $('#items').innerHTML = list.length ? list.map(itemCard).join('')
      : empty(all.length ? 'ما فيه نتائج مطابقة' : `ما فيه ${T.one} للحين — ابدأ بإضافة أول وحدة`);
  };
  draw(); ['fq','fc','fd','fp'].forEach(id => $('#' + id).oninput = draw);
  v.onclick = async e => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const d = all.find(x => x.id === b.closest('[data-id]')?.dataset.id);
    if (b.dataset.act === 'add') editItem(key);
    else if (b.dataset.act === 'edit') editItem(key, d);
    else if (b.dataset.act === 'play') playClip(b, d[T.audioKey] && d[T.audioKey].url, d.start || 0, d.clip || 0);
    else if (b.dataset.act === 'del' && await confirmBox(`حذف ${T.one}`, `متأكد تبي تحذف «${T.label(d)}»؟ ما تقدر ترجعه بعدين.`)){
      await Store.remove(T.col, d.id); Store.log(T.logDel, `${T.title}: ${T.label(d)}`); toast('انحذف ✅'); route(); }
  };
}
function editItem(key, d){
  const T = TYPES[key];
  openForm({ title:d ? `✏️ تعديل ${T.one}` : `➕ ${T.newT}`, fields:T.fields, value:d || {}, wide:1,
    submit:async data => {
      if (T.auto && !data.answers.length) data.answers = [data[T.auto]];
      await resolveFiles(data, T.fields, key);
      if (d){ await Store.update(T.col, d.id, data); Store.log(T.logEdit, `${T.title}: ${T.label(data)}`); toast('تم حفظ التعديل ✅'); }
      else { await Store.add(T.col, data); Store.log(T.logAdd, `${T.title}: ${T.label(data)}`); toast(`انضافت ${T.one} ✅`.replace('انضافت سؤال', 'انضاف سؤال')); }
      route();
    } });
}

/* ----- الملفات ----- */
async function pageMedia(v){
  const [media, chars, songs] = await Promise.all([Store.list('media'), Store.list('characters'), Store.list('songs')]);
  const used = new Set([...chars.map(c => c.image && c.image.mediaId), ...songs.map(s => s.audio && s.audio.mediaId)].filter(Boolean));
  let kind = '';
  v.innerHTML = `<div class="page-head"><div><h1>🗂️ الملفات</h1><p>${media.filter(m => m.kind === 'image').length} صورة · ${media.filter(m => m.kind === 'audio').length} مقطع صوتي</p></div><button class="btn btn-pri" data-act="upload">⬆️ رفع ملف</button></div>
    <div class="toolbar"><div class="seg" id="seg"><button class="on" data-k="">الكل</button><button data-k="image">🖼️ صور</button><button data-k="audio">🎵 صوت</button></div>
      <select class="input" id="mg"><option value="">كل الألعاب</option>${opts(MEDIA_GAMES)}</select><input class="input grow" id="mq" placeholder="🔍 اسم الملف..."></div>
    <div class="media" id="ml"></div>`;
  const mcard = m => `<div class="mcard" data-id="${m.id}"><div class="mthumb ${m.kind}">${m.kind === 'image'
      ? `<img src="${esc(m.url)}" alt="" loading="lazy" onerror="this.classList.add('x')"><span class="broken-t">🖼️ انتهت المعاينة</span>` : '<button class="play" data-act="play">▶</button>'}</div>
    <div class="mbody"><b title="${esc(m.name)}">${esc(m.name)}</b><small>${fmtSize(m.size)} · ${ago(m.createdAt)}</small>
      <div class="mfoot"><span class="chip ${used.has(m.id) ? 'ok' : 'mute'}">${used.has(m.id) ? '✓ مستخدم' : MEDIA_GAMES[m.game] || 'عام'}</span><button class="icon-btn danger" data-act="del" title="حذف">🗑️</button></div></div></div>`;
  const draw = () => { const g = $('#mg').value, q = $('#mq').value.trim().toLowerCase();
    const list = media.filter(m => (!kind || m.kind === kind) && (!g || m.game === g) && (!q || m.name.toLowerCase().includes(q)));
    $('#ml').innerHTML = list.length ? list.map(mcard).join('') : empty(media.length ? 'ما فيه ملفات مطابقة' : 'ما فيه ملفات مرفوعة للحين'); };
  draw(); $('#mg').oninput = draw; $('#mq').oninput = draw;
  v.onclick = async e => {
    const s = e.target.closest('#seg button');
    if (s){ kind = s.dataset.k; $$('#seg button').forEach(x => x.classList.toggle('on', x === s)); draw(); return; }
    const b = e.target.closest('[data-act]'); if (!b) return;
    const m = media.find(x => x.id === b.closest('[data-id]')?.dataset.id);
    if (b.dataset.act === 'upload') uploadMedia();
    else if (b.dataset.act === 'play') playClip(b, m.url);
    else if (b.dataset.act === 'del'){
      const msg = used.has(m.id) ? `«${m.name}» مستخدم في محتوى، وحذفه بيخلي المحتوى بدون ${m.kind === 'image' ? 'صورة' : 'صوت'}. متأكد؟` : `متأكد تبي تحذف «${m.name}»؟`;
      if (await confirmBox('حذف الملف', msg)){
        await Store.remove('media', m.id); if (m.url.startsWith('blob:')) URL.revokeObjectURL(m.url);
        Store.log('media_del', m.name); toast('انحذف الملف'); route(); }
    }
  };
}
function uploadMedia(){
  openForm({ title:'⬆️ رفع ملف', fields:[{ k:'file', l:'الملف', t:'media', req:1 }, { k:'game', l:'تابع للعبة', t:'select', o:MEDIA_GAMES }],
    submit:async data => {
      const file = data.file.file, kind = file.type.startsWith('image/') ? 'image' : 'audio';
      await Store.upload(file, { kind, game:data.game });
      Store.log(kind === 'image' ? 'img_up' : 'song_up', `${file.name} → ${MEDIA_GAMES[data.game]}`);
      toast('انرفع الملف ✅'); route();
    } });
}

/* ----- المشرفين (المالك فقط) ----- */
const ST = { active:['ok','● نشط'], disabled:['bad','⏸ معطّل'], invited:['warn','✉️ مدعو'] };
async function pageAdmins(v){
  const admins = (await Store.list('admins')).sort((a,b) => (b.role === 'owner') - (a.role === 'owner') || b.createdAt - a.createdAt);
  const mods = admins.filter(a => a.role !== 'owner');
  const row = a => { const own = a.role === 'owner', st = ST[a.status] || ST.active;
    return `<div class="row${own ? ' owner' : ''}" data-id="${a.id}">
      <div class="row-main"><div class="avatar">${esc((a.name || a.email)[0])}</div><div><b>${esc(a.name || 'بدون اسم')} ${a.id === Store.user.uid ? '<span class="chip mute">أنت</span>' : ''}</b><small>${esc(a.email)}</small></div></div>
      <div class="row-meta"><span class="chip">${own ? '👑 مالك' : '🛡️ مشرف'}</span><span class="chip ${st[0]}">${st[1]}</span>
        ${own ? '<span class="chip ok">كل الصلاحيات</span>' : (a.perms || []).map(p => `<span class="chip mute">${PERMS[p] || p}</span>`).join('')}</div>
      <div class="row-last">🕒 ${a.status === 'invited' ? 'ما دخل للحين' : ago(a.lastActive)}</div>
      <div class="btns">${own ? '<span class="chip mute">🔒 محمي</span>' : `<button class="icon-btn" data-act="perms" title="الصلاحيات">🛡️</button>
        <button class="icon-btn" data-act="toggle" title="${a.status === 'disabled' ? 'تفعيل' : 'تعطيل'}">${a.status === 'disabled' ? '▶' : '⏸'}</button>
        <button class="icon-btn danger" data-act="del" title="حذف">🗑️</button>`}</div></div>`; };
  v.innerHTML = `<div class="page-head"><div><h1>🛡️ المشرفين</h1><p>${mods.length} مشرف · ${mods.filter(a => a.status === 'active').length} نشط</p></div><button class="btn btn-pri" data-act="invite">✉️ دعوة مشرف</button></div>
    <div class="rows">${admins.map(row).join('')}</div>`;
  v.onclick = async e => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const a = admins.find(x => x.id === b.closest('[data-id]')?.dataset.id);
    if (a && a.role === 'owner'){ toast('حساب المالك محمي', 'err'); return; }
    switch (b.dataset.act){
      case 'invite':
        openForm({ title:'✉️ دعوة مشرف جديد', fields:[{ k:'email', l:'البريد الإلكتروني', t:'email', req:1 }, { k:'name', l:'الاسم' },
          { k:'perms', l:'الصلاحيات', t:'checks', o:PERMS, d:Object.keys(PERMS) }],
          submit:async data => {
            const email = data.email.toLowerCase();
            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('البريد الإلكتروني غير صحيح');
            if (admins.some(x => x.email.toLowerCase() === email)) throw new Error('هالبريد مضاف من قبل');
            if (!data.perms.length) throw new Error('اختر صلاحية وحدة على الأقل');
            await Store.add('admins', { email, name:data.name || email.split('@')[0], role:'moderator', status:'invited', perms:data.perms, lastActive:0 });
            Store.log('admin_add', `دعوة ${email}`); toast('انضافت الدعوة ✅'); route();
          } });
        break;
      case 'perms':
        openForm({ title:`🛡️ صلاحيات ${esc(a.name)}`, fields:[{ k:'perms', l:'الصلاحيات', t:'checks', o:PERMS }], value:a,
          submit:async data => { if (!data.perms.length) throw new Error('اختر صلاحية وحدة على الأقل');
            await Store.update('admins', a.id, { perms:data.perms }); Store.log('role', `صلاحيات ${a.email}: ${data.perms.map(p => PERMS[p]).join('، ')}`); toast('انحفظت الصلاحيات ✅'); route(); } });
        break;
      case 'toggle': {
        const off = a.status !== 'disabled';
        if (off && !await confirmBox('تعطيل الحساب', `«${a.name}» ما بيقدر يدخل اللوحة لين تفعّله من جديد.`, 'تعطيل')) return;
        await Store.update('admins', a.id, { status:off ? 'disabled' : 'active' });
        Store.log('role', `${off ? 'تعطيل' : 'تفعيل'} حساب ${a.email}`); toast(off ? 'انعطّل الحساب' : 'انفعّل الحساب ✅'); route(); break; }
      case 'del':
        if (await confirmBox('حذف المشرف', `بتنشال كل صلاحيات «${a.name}» نهائياً. متأكد؟`)){
          await Store.remove('admins', a.id); Store.log('admin_del', a.email); toast('انحذف المشرف'); route(); }
    }
  };
}

/* ----- سجل النشاط (المالك فقط) ----- */
async function pageLogs(v){
  const logs = await Store.list('logs'), users = [...new Set(logs.map(l => l.by))];
  v.innerHTML = `<div class="page-head"><div><h1>📜 سجل النشاط</h1><p>${logs.length} عملية مسجلة</p></div></div>
    <div class="note">🔒 السجل للقراءة فقط — ما فيه زر تعديل أو حذف، وبالمرحلة 3 تنقفل الكتابة عليه من قواعد Firebase نفسها، فما أحد يقدر يلعب فيه.</div>
    <div class="toolbar"><select class="input" id="lt"><option value="">كل العمليات</option>${Object.entries(LOG_TYPES).map(([k,[i,t]]) => `<option value="${k}">${i} ${t}</option>`).join('')}</select>
      <select class="input" id="lu"><option value="">كل الأعضاء</option>${users.map(u => `<option>${esc(u)}</option>`).join('')}</select>
      <input class="input grow" id="lq" placeholder="🔍 بحث بالتفاصيل..."></div>
    <div class="panel"><div class="feed" id="ll"></div></div>`;
  const draw = () => { const t = $('#lt').value, u = $('#lu').value, q = $('#lq').value.trim();
    const list = logs.filter(l => (!t || l.type === t) && (!u || l.by === u) && (!q || l.text.includes(q)));
    $('#ll').innerHTML = list.length ? list.slice(0, 300).map(l => logRow(l, true)).join('') : empty('ما فيه عمليات مطابقة'); };
  ['lt','lu','lq'].forEach(i => $('#' + i).oninput = draw); draw();
}

/* ----- الإعدادات (المالك فقط) ----- */
async function pageSettings(v){
  const s = await Store.getSettings();
  v.innerHTML = `<div class="page-head"><div><h1>⚙️ الإعدادات</h1><p>إعدادات النظام العامة</p></div></div>
    <div class="panel"><form id="sf" class="form" novalidate><div class="form-grid">${SET_FIELDS.map(f => fieldHTML(f, s[f.k])).join('')}</div>
      <div class="row-end" style="margin-top:16px"><button class="btn btn-pri">💾 حفظ الإعدادات</button></div></form></div>
    <div class="panel"><div class="panel-h"><h3>🔌 حالة الربط</h3></div>
      <div class="conn"><span>🔥 Firebase (الدخول وقاعدة البيانات)</span><span class="chip warn">⏳ المرحلة 2–3</span></div>
      <div class="conn"><span>☁️ Cloudinary (الصور والصوت)</span><span class="chip warn">⏳ المرحلة 4</span></div>
      <div class="conn"><span>🌐 موقع ساحة الأساسي</span><span class="chip warn">⏳ المرحلة 5</span></div></div>
    <div class="panel danger-zone"><h3>⚠️ منطقة الخطر</h3><p>يرجّع كل بيانات المعاينة اللي بمتصفحك للبداية. ما يأثر على الموقع الأساسي.</p>
      <button class="btn btn-danger" data-act="reset">🔄 إعادة ضبط بيانات المعاينة</button></div>`;
  $('#sf').onsubmit = async e => { e.preventDefault();
    const { data, errs } = readForm(e.target, SET_FIELDS, {}, s);
    if (errs.length){ toast('عبّ: ' + errs.join('، '), 'err'); return; }
    await Store.saveSettings(data); Store.log('settings', 'تحديث الإعدادات العامة'); toast('انحفظت الإعدادات ✅'); };
  v.onclick = async e => {
    if (!e.target.closest('[data-act="reset"]')) return;
    if (await confirmBox('إعادة الضبط', 'بتنمسح كل البيانات اللي أضفتها بالمعاينة. متأكد؟', 'إعادة ضبط')){
      await Store.resetPreview(); renderSide(); toast('رجعت البيانات للبداية'); route(); }
  };
}

/* =========================================================
   التشغيل والتنقل
   ========================================================= */
const PAGES = { dashboard:pageDashboard, games:pageGames, questions:v => pageList('questions', v), characters:v => pageList('characters', v),
  songs:v => pageList('songs', v), media:pageMedia, admins:pageAdmins, logs:pageLogs, settings:pageSettings };
const closeNav = () => document.body.classList.remove('nav-open');

async function route(){
  if (!Store.user) return;
  const id = (location.hash || '#dashboard').slice(1);
  if (!PAGES[id]){ location.hash = '#dashboard'; return; }
  closeAudio(); closeNav();
  $$('#nav a').forEach(a => a.classList.toggle('active', a.dataset.id === id));
  $('#page-title').textContent = (NAV.find(x => x.id === id) || {}).t || '';
  const v = $('#view'); v.onclick = null; v.onchange = null;
  if (!can(id)){ v.innerHTML = '<div class="empty"><div class="empty-ic">🔒</div><p>ما عندك صلاحية لهالصفحة</p></div>'; return; }
  v.innerHTML = '<div class="loader"><i></i><i></i><i></i></div>';
  try { await PAGES[id](v); }
  catch (e){ console.error(e); v.innerHTML = `<div class="empty"><div class="empty-ic">⚠️</div><p>صار خطأ: ${esc(e.message)}</p></div>`; }
  v.classList.remove('enter'); void v.offsetWidth; v.classList.add('enter');
}

function renderSide(){
  const u = Store.user;
  $('#nav').innerHTML = NAV.filter(n => n.sep ? isOwner() : can(n.id)).map(n => n.sep ? `<div class="nav-sep">${n.sep}</div>`
    : `<a href="#${n.id}" data-id="${n.id}"><span class="ni">${n.i}</span><span>${n.t}</span></a>`).join('');
  $('#me').innerHTML = `<div class="avatar">${esc(u.name[0])}</div><div class="me-t"><b>${esc(u.name)}</b><small>${u.role === 'owner' ? '👑 مالك' : '🛡️ مشرف'}</small></div>
    <button class="icon-btn" id="logout" title="تسجيل الخروج">⎋</button>`;
}

function showLogin(){
  $('#shell').classList.add('hidden');
  const L = $('#login'); L.classList.remove('hidden');
  L.innerHTML = `<div class="login-card"><div class="logo">ساحة<small>لوحة التحكم</small></div>
    <div class="pill">🧪 وضع المعاينة — الدخول الحقيقي بالمرحلة 2</div>
    <p>اختر الحساب اللي تبي تجرّب فيه اللوحة:</p>
    <button class="login-opt" data-uid="u-owner"><span>👑</span><div><b>دخول كمالك</b><small>كل الصلاحيات</small></div></button>
    <button class="login-opt" data-uid="u-mod"><span>🛡️</span><div><b>دخول كمشرف</b><small>إدارة المحتوى فقط</small></div></button></div>`;
  L.onclick = async e => { const b = e.target.closest('[data-uid]'); if (!b) return;
    try { await Store.signIn(b.dataset.uid); enter(); } catch (err){ toast(err.message, 'err'); } };
}

function enter(){
  $('#login').classList.add('hidden'); $('#shell').classList.remove('hidden');
  renderSide();
  if (!location.hash) history.replaceState(null, '', '#dashboard');
  route();
}

async function boot(){
  window.addEventListener('hashchange', route);
  $('#menu-btn').onclick = () => document.body.classList.toggle('nav-open');
  $('#scrim').onclick = closeNav;
  $('#modal').addEventListener('click', e => { if (e.target.id === 'modal' || e.target.closest('[data-close]')) closeModal(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });
  $('#side').addEventListener('click', async e => {
    if (!e.target.closest('#logout')) return;
    if (await confirmBox('تسجيل الخروج', 'تبي تطلع من لوحة التحكم؟', 'خروج')){ await Store.signOut(); closeAudio(); showLogin(); }
  });
  (await Store.restore()) ? enter() : showLogin();
}
boot();
