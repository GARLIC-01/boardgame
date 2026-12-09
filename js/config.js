// =============================================================
//  ตั้งค่าเว็บ: ไฟล์เดียวที่ต้องแก้ตอนติดตั้ง
// =============================================================

// ชื่อเว็บ เปลี่ยนเป็นชื่อที่ชอบได้เลย
export const siteName = 'โต๊ะบอร์ดเกม';

// ค่าจาก Firebase (โปรเจกต์ boardgame-2aad8)
// ค่าพวกนี้ไม่ใช่รหัสผ่าน อยู่ในเว็บสาธารณะได้ ความปลอดภัยมาจาก Rules ของฐานข้อมูล
// ถ้าลบ apiKey ออกจนว่าง เว็บจะกลับไปทำงานใน "โหมดทดสอบ"
export const firebaseConfig = {
  apiKey: 'AIzaSyA9NcDORSgrLT_MgITfMzJdt7uprn-8DcE',
  authDomain: 'boardgame-2aad8.firebaseapp.com',
  databaseURL: 'https://boardgame-2aad8-default-rtdb.asia-southeast1.firebasedatabase.app',
  projectId: 'boardgame-2aad8',
  storageBucket: 'boardgame-2aad8.firebasestorage.app',
  messagingSenderId: '598367654817',
  appId: '1:598367654817:web:d471958c5e090938d2b1e0',
};
