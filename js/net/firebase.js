// เชื่อมต่อ Firebase: ล็อกอินแบบไม่ระบุตัวตน (ผู้เล่นไม่ต้องสมัครอะไร)
// แล้วใช้ Realtime Database เป็น "ตัวกลาง" ของทุกห้อง
import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js';
import { getAuth, signInAnonymously } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js';
import {
  getDatabase, ref, onValue, runTransaction, set, remove, onDisconnect,
} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-database.js';

function authMessage(e) {
  const code = (e && e.code) || '';
  if (code === 'auth/operation-not-allowed' || code === 'auth/admin-restricted-operation') {
    return 'ยังไม่ได้เปิดการล็อกอินแบบ Anonymous ใน Firebase (ดูคู่มือขั้นที่ 3)';
  }
  if (code.startsWith('auth/invalid-api-key') || code.startsWith('auth/api-key-not-valid')) {
    return 'ค่า apiKey ใน js/config.js ไม่ถูกต้อง ลองก๊อปจาก Firebase มาใหม่ (คู่มือขั้นที่ 4)';
  }
  if (code === 'auth/unauthorized-domain') {
    return 'Firebase ยังไม่อนุญาตเว็บนี้ ให้เพิ่มโดเมนใน Authentication > Settings > Authorized domains';
  }
  if (code === 'auth/network-request-failed') return 'เชื่อมต่ออินเทอร์เน็ตไม่ได้ ลองรีเฟรชหน้าอีกครั้ง';
  return 'ล็อกอิน Firebase ไม่สำเร็จ: ' + ((e && e.message) || e);
}

function localStore() {
  let ls = null;
  try {
    ls = window.localStorage;
    ls.setItem('__bgh_check__', '1');
    ls.removeItem('__bgh_check__');
  } catch (e) {
    ls = null;
  }
  const mem = new Map();
  return {
    get: k => (ls ? ls.getItem('bgh:' + k) : (mem.get(k) ?? null)),
    set: (k, v) => { if (ls) ls.setItem('bgh:' + k, v); else mem.set(k, v); },
  };
}

export async function createFirebaseNet(config) {
  const app = initializeApp(config);
  const auth = getAuth(app);
  try {
    await auth.authStateReady();
    if (!auth.currentUser) await signInAnonymously(auth);
  } catch (e) {
    console.error(e);
    throw new Error(authMessage(e));
  }
  const uid = auth.currentUser.uid;
  const db = getDatabase(app, config.databaseURL);
  let presence = null;

  return {
    mode: 'firebase',
    uid,
    store: localStore(),
    watchRoom(code, cb) {
      return onValue(ref(db, 'rooms/' + code), snap => cb(snap.val()), err => {
        console.error(err);
        cb(null, err);
      });
    },
    async tx(code, fn) {
      const res = await runTransaction(ref(db, 'rooms/' + code), fn, { applyLocally: false });
      return { committed: res.committed, room: res.snapshot.val() };
    },
    // บอกคนอื่นว่าเราเปิดห้องนี้อยู่ ถ้าเน็ตหลุดหรือปิดแท็บ Firebase จะลบให้เอง
    async goOnline(code, id) {
      if (presence && presence.code === code) return;
      await this.goOffline();
      const r = ref(db, `rooms/${code}/online/${id}`);
      const unsub = onValue(ref(db, '.info/connected'), snap => {
        if (snap.val() !== true) return;
        onDisconnect(r).remove().then(() => set(r, true)).catch(e => console.error(e));
      });
      presence = { code, r, unsub };
    },
    async goOffline() {
      if (!presence) return;
      const p = presence;
      presence = null;
      p.unsub();
      try {
        await onDisconnect(p.r).cancel();
        await remove(p.r);
      } catch (e) {
        console.error(e);
      }
    },
  };
}
