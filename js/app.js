/* =========================================================
   SAHAH Admin — طبقة البيانات
   المرحلة 1: معاينة محلية (localStorage)
   المرحلة 2-3: ينستبدل هذا الملف بنسخة Firebase بنفس الدوال
   ========================================================= */
const Store = (() => {
  const KEY = 'sahah_admin_preview_v1';
  const H = 3600e3, D = 24 * H;

  function seed() {
    const now = Date.now();
    const G = (key, name, icon, type, desc, order, enabled = true) =>
      ({ id: key, key, name, icon, type, desc, order, enabled, createdAt: now, updatedAt: now });
    const games = [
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
    ];
    const admins = [
      { id:'u-owner', email:'owner@sahah.app', name:'المالك', role:'owner', status:'active', perms:[], lastActive:now, createdAt:now-30*D },
      { id:'u-mod', email:'mod@sahah.app', name:'مشرف تجريبي', role:'moderator', status:'active', perms:['questions','characters','songs','media'], lastActive:now-5*H, createdAt:now-10*D }
    ];
    const T = ['login','q_add','q_edit','img_up','song_up','q_add','login','q_del'];
    const logs = Array.from({ length: 18 }, (_, i) => ({
      id:'seed'+i, type:T[i % T.length], text:'نشاط تجريبي', at:now - i * 7.3 * H,
      by: i % 3 ? 'مشرف تجريبي' : 'المالك', uid: i % 3 ? 'u-mod' : 'u-owner'
    }));
    return { games, questions:[], characters:[], songs:[], media:[], admins, logs,
      settings:{ siteName:'ساحة', quizTime:30, detTime:45, liveSync:true } };
  }

  function load(){ try{ const d = JSON.parse(localStorage.getItem(KEY)); if (d && d.games) return d; }catch(e){} return seed(); }
  function save(){ try{ localStorage.setItem(KEY, JSON.stringify(db)); }catch(e){ console.warn('تعذّر الحفظ', e); } }
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const clone = o => JSON.parse(JSON.stringify(o));
  const delay = v => new Promise(r => setTimeout(() => r(v), 120));

  let db = load(), user = null;

  function setUser(id){
    const a = db.admins.find(x => x.id === id && x.status === 'active');
    user = a ? { uid:a.id, name:a.name, email:a.email, role:a.role, perms:a.perms || [] } : null;
    return user;
  }
  function touch(){ if(!user) return; const a = db.admins.find(x => x.id === user.uid); if (a) a.lastActive = Date.now(); }

  const api = {
    get user(){ return user; },

    async signIn(id){
      if (!setUser(id)) throw new Error('الحساب غير موجود أو معطّل');
      sessionStorage.setItem('sahah_uid', id); touch(); api.log('login', 'دخل لوحة التحكم');
      return delay(user);
    },
    async restore(){ const id = sessionStorage.getItem('sahah_uid'); if (id) setUser(id); return user; },
    async signOut(){ sessionStorage.removeItem('sahah_uid'); user = null; },

    async list(col){ return delay(clone(db[col] || [])); },
    async add(col, data){
      db[col] = db[col] || [];
      const d = { id:uid(), ...data, createdAt:Date.now(), updatedAt:Date.now(), createdBy:user ? user.name : '' };
      db[col].unshift(d); touch(); save(); return delay(clone(d));
    },
    async update(col, id, data){
      const d = (db[col] || []).find(x => x.id === id);
      if (!d) throw new Error('العنصر غير موجود');
      Object.assign(d, data, { updatedAt:Date.now(), updatedBy:user ? user.name : '' });
      touch(); save(); return delay(clone(d));
    },
    async remove(col, id){ db[col] = (db[col] || []).filter(x => x.id !== id); touch(); save(); return delay(true); },

    async getSettings(){ return delay(clone(db.settings)); },
    async saveSettings(s){ db.settings = { ...db.settings, ...s }; save(); return delay(true); },

    log(type, text){
      db.logs.unshift({ id:uid(), type, text, by:user ? user.name : '—', uid:user ? user.uid : '', at:Date.now() });
      if (db.logs.length > 1000) db.logs.length = 1000;
      save();
    },

    /* المرحلة 4: يصير رفع موقّع على Cloudinary عبر Cloud Function */
    async upload(file, { kind, game }){
      const url = URL.createObjectURL(file);
      const m = await api.add('media', { kind, game, name:file.name, size:file.size, url, temp:true });
      return { url, name:file.name, size:file.size, mediaId:m.id };
    },

    async resetPreview(){ const id = user && user.uid; db = seed(); save(); if (id) setUser(id); return delay(true); }
  };
  return api;
})();
