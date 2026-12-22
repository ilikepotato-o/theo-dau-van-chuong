// ===== Hàm đọc dữ liệu tác phẩm dùng chung (Thành viên 2) =====
import { db, collection, doc, getDoc, getDocs } from './firebase-config.js';

// Đổi kết quả truy vấn thành mảng object có kèm id: [{ id, ...dữ liệu }]
export function listOf(snapshot) {
  return snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
}

// Toàn bộ tác phẩm, xếp theo tên (bảng chữ cái tiếng Việt)
export async function fetchWorks() {
  const snapshot = await getDocs(collection(db, 'works'));
  return listOf(snapshot).sort((a, b) => a.title.localeCompare(b.title, 'vi'));
}

// Một tác phẩm theo id; không tồn tại thì trả về null
export async function fetchWork(id) {
  const snap = await getDoc(doc(db, 'works', id));
  return snap.exists() ? { id: snap.id, ...snap.data() } : null;
}
