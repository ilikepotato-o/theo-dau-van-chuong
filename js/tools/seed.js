// ===== Công cụ nạp dữ liệu mẫu (Thành viên 1): đọc data/*.json → kiểm tra → ghi Firestore bằng writeBatch =====
import { db, doc, writeBatch, serverTimestamp } from '../firebase-config.js';
import { initLayout } from '../components/navbar.js';
import { requireAdmin } from '../auth-guard.js';
import { GENRES, PERIODS, PROVINCES, EXCERPT_MAX } from '../constants.js';
import { el, showState, toast, setBusy, dataTable, errorMessage } from '../ui.js';
import { isInVietnam, pageUrl } from '../utils.js';

const FILES = ['seed.json', 'seed-tv1.json', 'seed-tv2.json', 'seed-tv3.json']; // mỗi thành viên một file riêng
const tableBox = document.getElementById('table-box');
const importBtn = document.getElementById('import-btn');
let session = null;
let works = [];

// Bỏ các trường bắt đầu bằng "_" (ghi chú cho người nhập liệu, không lưu vào Firestore)
const clean = (obj) => Object.fromEntries(Object.entries(obj).filter(([key]) => !key.startsWith('_')));

// Đọc lần lượt từng file JSON; file chưa có thì bỏ qua, file sai cú pháp thì báo rõ tên file
async function readFiles() {
  const all = [];
  for (const name of FILES) {
    const response = await fetch(pageUrl(`data/${name}`), { cache: 'no-store' });
    if (!response.ok) continue;
    let json;
    try {
      json = await response.json();
    } catch {
      throw new Error(`File data/${name} sai cú pháp JSON (thường do thiếu hoặc thừa dấu phẩy, dấu ngoặc).`);
    }
    (json.works || []).forEach((work) => all.push({ ...work, _file: name }));
  }
  return all;
}

// Lỗi: phải sửa mới nạp được. Cảnh báo: vẫn nạp được nhưng cần bổ sung trước khi nộp bài.
function inspect(work) {
  const errors = [];
  const warnings = [];
  if (!/^[a-z0-9-]+$/.test(work.id || '')) errors.push('id chỉ gồm chữ thường không dấu, số và dấu -');
  if (!work.title || !work.author) errors.push('thiếu tên tác phẩm hoặc tác giả');
  if (!GENRES.includes(work.genre)) errors.push(`thể loại "${work.genre}" không có trong danh mục`);
  if (!PERIODS.includes(work.period)) errors.push(`giai đoạn "${work.period}" không có trong danh mục`);
  for (const p of work.places || []) {
    const name = p.storyName || 'địa danh chưa có tên';
    if (!PROVINCES.includes(p.province)) errors.push(`${name}: "${p.province}" không thuộc 34 tỉnh, thành`);
    if (!isInVietnam(p.lat, p.lng)) errors.push(`${name}: tọa độ nằm ngoài khung lãnh thổ`);
    if ((p.excerpt || '').length > EXCERPT_MAX) errors.push(`${name}: trích đoạn quá ${EXCERPT_MAX} ký tự`);
    if (!p.excerpt) warnings.push(`${name}: chưa có trích đoạn`);
    if (!p.source || p.source.startsWith('CẦN BỔ SUNG')) warnings.push(`${name}: chưa ghi nguồn`);
    if (p.accuracy === 'approx') warnings.push(`${name}: tọa độ ước lượng`);
  }
  return { errors, warnings };
}

const bulletList = (items, className) =>
  (items.length ? el('ul', { className }, ...items.map((text) => el('li', {}, text))) : '—');

// Bước 1: đọc và kiểm tra, hiện bảng kết quả; còn lỗi thì khóa nút nạp
async function check() {
  importBtn.disabled = true;
  showState(tableBox, 'loading', 'Đang đọc các file dữ liệu…');
  try {
    works = await readFiles();
  } catch (error) {
    return showState(tableBox, 'error', error.message);
  }
  const seenIds = new Set();
  let errorCount = 0;
  const rows = works.map((work) => {
    const { errors, warnings } = inspect(work);
    if (seenIds.has(work.id)) errors.push('trùng id với tác phẩm khác');
    seenIds.add(work.id);
    if (errors.length) errorCount += 1;
    return [work._file, work.id, work.title, (work.places || []).length, bulletList(errors, 'text-danger'), bulletList(warnings, 'muted')];
  });
  document.getElementById('summary').textContent = `Đọc được ${works.length} tác phẩm, ${errorCount} tác phẩm có lỗi phải sửa.`;
  if (!works.length) return showState(tableBox, 'empty', 'Chưa có tác phẩm nào trong các file dữ liệu.');
  tableBox.replaceChildren(dataTable(['File', 'id', 'Tác phẩm', 'Địa danh', 'Lỗi', 'Cảnh báo'], rows));
  importBtn.disabled = errorCount > 0;
}

// Bước 2: ghi tất cả trong MỘT batch (Firestore cho tối đa 500 thao tác mỗi batch, đủ cho vài chục tác phẩm)
async function importAll() {
  if (!confirm(`Nạp ${works.length} tác phẩm vào Firestore? Tác phẩm cùng id sẽ bị ghi đè.`)) return;
  setBusy(importBtn, true, 'Đang nạp…');
  try {
    const batch = writeBatch(db);
    const uid = session.user.uid;
    for (const work of works) {
      const { id, ...data } = clean(work);
      const places = (data.places || []).map((p) => ({ ...clean(p), requestId: null, addedBy: uid }));
      const meta = { createdBy: uid, createdAt: serverTimestamp(), updatedAt: serverTimestamp() };
      batch.set(doc(db, 'works', id), { ...data, coverUrl: data.coverUrl || '', year: data.year ?? null, places, ...meta });
    }
    await batch.commit();
    toast(`Đã nạp ${works.length} tác phẩm. Mở trang Khám phá để xem.`, 'success');
  } catch (error) {
    toast(errorMessage(error), 'error');
  } finally {
    setBusy(importBtn, false);
  }
}

async function main() {
  await initLayout();
  session = await requireAdmin();
  const checkBtn = document.getElementById('check-btn');
  checkBtn.addEventListener('click', check);
  checkBtn.disabled = false; // chỉ mở nút sau khi xác nhận là quản trị viên
  importBtn.addEventListener('click', importAll);
}
main();
