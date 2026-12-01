/* =========================================================
   SAHAH Admin — طبقة البيانات (Firebase Firestore)
   ========================================================= */
const Store = (() => {
  const CFG = {
    apiKey: "AIzaSyCqnWASA7vQDgoQGopz8d8mk-bI5g-edvE",
    authDomain: "sahah-game.firebaseapp.com",
    projectId: "sahah-game",
    storageBucket: "sahah-game.firebasestorage.app",
    messagingSenderId: "636659017541",
    appId: "1:636659017541:web:d51659a08bfffb0f96002c"
  };
  const V = '10.12.2', OLD = 'sahah_admin_preview_v1';
  const H = 3600e3, D = 24 * H;
  const clean = o => JSON.parse(JSON.stringify(o));
  let ready = null, user = null;
  const fb = () => ready || (ready = init());

  async function init(){
    const [{ initializeApp }, fs] = await Promise.all([
      import(`https://www.gstatic.com/firebasejs/${V}/firebase-app.js`),
      import(`https://www.gstatic.com/firebasejs/${V}/firebase-firestore.js`)
    ]);
    const f = { ...fs, db: fs.getFirestore(initializeApp(CFG)) };
    await seed(f);
    return f;
  }

  function seedData(){
    const now = Date.now();
    const G = (key, name, icon, type, desc, order, enabled = true) =>
      ({ id:key, key, name, icon, type, desc, order, enabled, createdAt:now, updatedAt:now });
    return {
      games: [
        G('general','معلومات عامة','💡','quiz','أسئلة متنوعة تختبر سرعة البديهة',1),
        G('islamic','إسلاميات','📖','quiz','القرآن والسيرة والأنبياء',2),
        G('gulf','الخليج العربي','⛵','quiz','دول الخليج: عملات ومدن وتراث',3),
        G('saudi','السعودية','🌴','quiz','المملكة وتاريخها وأنديتها',4),
        G('football','كرة قدم','⚽','quiz','لاعبين وأندية وبطولات',5),
        G('history','تاريخ','📜','quiz','أحداث ومعارك وشخصيات',6),
        G('geo','سياحة وسفر','✈️','quiz','وجهات ومعالم ودول',7),
        G('science','علوم','🔬','quiz','فيزياء وكيمياء وأحياء وفضاء',8),
        G('flags','أعلام','🏳️','builtin','علم دولة والشات يكتب اسمها',9),
        G('capitals','عواصم','🏙️','builtin','الشات يكتب عاصمة الدولة',10),
        G('emoji','خمن بالإيموجي','😂','builtin','إيموجيات تعبر عن فلم أو كلمة',11),
        G('scramble','رتب الحروف','🔤','builtin','حروف مخربطة والشات يرتبها',12),
        G('typing','أسرع كتابة','⌨️','builtin','أسرع واحد يكتبها صح',13),
        G('math','سرعة حساب','➗','builtin','عمليات حسابية سريعة',14),
        G('mix','مكس شامل','🎲','builtin','خليط من كل الأقسام',15),
        G('roulette','روليت','🎡','builtin','روليت إقصاء تفاعلية',16),
        G('number','خمن الرقم','🔢','builtin','رقم سري والشات يخمن',17),
        G('wyr','وش تفضل','⚖️','builtin','الشات يصوّت بـ 1 أو 2',18),
        G('d-murder','من القاتل؟','🔪','builtin','قصة جريمة وأربعة مشتبهين',19),
        G('d-hidden','الدليل المخفي','🔍','builtin','دليل مخبّا بالصورة',20),
        G('d-liar','من الكاذب؟','🤥','builtin','إفادات تناقض الأدلة',21),
        G('d-spot','اكتشف الخطأ','🖼️','builtin','شي مستحيل بالصورة',22),
        G('d-print','صاحب البصمة','🖐️','builtin','طابق البصمة بعينك',23),
        G('d-order','رتّب الجريمة','🧩','builtin','رتّب أحداث الجريمة',24),
        G('characters','خمن الشخصية','🎭','characters','صورة شخصية والشات يخمن',25,false),
        G('songs','خمن الأغنية','🎵','songs','مقطع صوتي والشات يخمن',26,false)
      ],
      admins: [
        { id:'u-owner', email:'owner@sahah.app', name:'المالك', role:'owner', status:'active', perms:[], lastActive:now, createdAt:now-30*D },
        { id:'u-mod', email:'mod@sahah.app', name:'مشرف تجريبي', role:'moderator', status:'active', perms:['questions','characters','songs','media'], lastActive:now-5*H, createdAt:now-10*D }
      ],
      settings: { siteName:'ساحة', quizTime:30, detTime:45, liveSync:true }
    };
  }

  /* أول مرة فقط: يجهّز القاعدة وينقل أي أسئلة كانت محفوظة بهالجهاز */
  async function seed(f){
    const { db, doc, getDoc, writeBatch } = f;
    const flag = doc(db, 'config', 'seeded');
    if ((await getDoc(flag)).exists()) return;
    let local = null; try { local = JSON.parse(localStorage.getItem(OLD)); } catch(e){}
    const s = seedData(), b = writeBatch(db);
    const games = (local && local.games) || s.games, admins = (local && local.admins) || s.admins;
    games.forEach(g => b.set(doc(db, 'games', g.id), clean(g)));
    admins.forEach(a => b.set(doc(db, 'admins', a.id), clean(a)));
    ((local && local.questions) || []).slice(0, 400).forEach(q => b.set(doc(db, 'questions', q.id), clean(q)));
    b.set(doc(db, 'config', 'settings'), clean((local && local.settings) || s.settings));
    b.set(flag, { at: Date.now() });
    await b.commit();
  }

  async function loadUser(id){
    const f = await fb(), snap = await f.getDoc(f.doc(f.db, 'admins', id));
    const a = snap.exists() ? { ...snap.data(), id: snap.id } : null;
    user = a && a.status === 'active' ? { uid:a.id, name:a.name, email:a.email, role:a.role, perms:a.perms || [] } : null;
    return user;
  }
  function touch(){
    if (!user) return;
    fb().then(f => f.updateDoc(f.doc(f.db, 'admins', user.uid), { lastActive: Date.now() })).catch(() => {});
  }

  const api = {
    get user(){ return user; },

    async signIn(id){
      if (!await loadUser(id)) throw new Error('الحساب غير موجود أو معطّل');
      sessionStorage.setItem('sahah_uid', id); touch(); api.log('login', 'دخل لوحة التحكم');
      return user;
    },
    async restore(){ const id = sessionStorage.getItem('sahah_uid'); if (id) await loadUser(id); return user; },
    async signOut(){ sessionStorage.removeItem('sahah_uid'); user = null; },

    async list(col){
      const f = await fb();
      const ref = col === 'logs'
        ? f.query(f.collection(f.db, 'logs'), f.orderBy('at', 'desc'), f.limit(500))
        : f.collection(f.db, col);
      const arr = (await f.getDocs(ref)).docs.map(d => ({ ...d.data(), id: d.id }));
      if (col !== 'logs') arr.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      return arr;
    },
    async add(col, data){
      const f = await fb(), ref = f.doc(f.collection(f.db, col));
      const d = clean({ ...data, createdAt: Date.now(), updatedAt: Date.now(), createdBy: user ? user.name : '' });
      delete d.id;
      await f.setDoc(ref, d); touch();
      return { ...d, id: ref.id };
    },
    async update(col, id, data){
      const f = await fb();
      const d = clean({ ...data, updatedAt: Date.now(), updatedBy: user ? user.name : '' });
      delete d.id;
      await f.updateDoc(f.doc(f.db, col, id), d); touch();
      return { ...d, id };
    },
    async remove(col, id){ const f = await fb(); await f.deleteDoc(f.doc(f.db, col, id)); touch(); return true; },

    async getSettings(){
      const f = await fb(), s = await f.getDoc(f.doc(f.db, 'config', 'settings'));
      return s.exists() ? s.data() : seedData().settings;
    },
    async saveSettings(s){ const f = await fb(); await f.setDoc(f.doc(f.db, 'config', 'settings'), clean(s), { merge: true }); return true; },

    log(type, text){
      const e = { type, text, by: user ? user.name : '—', uid: user ? user.uid : '', at: Date.now() };
      fb().then(f => f.addDoc(f.collection(f.db, 'logs'), e)).catch(() => {});
    },

    /* الصور والصوت للحين مؤقتة — رفعها الحقيقي بالمرحلة 4 (Cloudinary) */
    async upload(file, { kind, game }){
      const url = URL.createObjectURL(file);
      const m = await api.add('media', { kind, game, name: file.name, size: file.size, url, temp: true });
      return { url, name: file.name, size: file.size, mediaId: m.id };
    },

    async resetPreview(){ throw new Error('إعادة الضبط معطّلة بعد الربط بـ Firebase عشان ما تنمسح بياناتك'); }
  };
  return api;
})();
