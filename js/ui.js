// ===== Hàm dựng giao diện dùng chung (Thành viên 2) =====

// Tạo thẻ HTML an toàn: el('a', { href: '...', className: 'card' }, 'chữ', thẻCon)
// Chữ được thêm bằng append() nên trình duyệt coi là văn bản thuần, không chạy được mã độc (chống XSS).
export function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (key.startsWith('on')) node.addEventListener(key.slice(2), value); // onclick → sự kiện click
    else if (key in node) node[key] = value; // thuộc tính có sẵn: className, href, value, disabled...
    else node.setAttribute(key, value); // thuộc tính khác: aria-label, data-id...
  }
  node.append(...children.filter((child) => child !== null && child !== undefined));
  return node;
}

// Hiện trạng thái 'loading' | 'empty' | 'error' trong một khung; onRetry tạo nút "Thử lại"
export function showState(container, type, message, onRetry) {
  const box = el('div', { className: `state state-${type}`, role: type === 'error' ? 'alert' : 'status' });
  if (type === 'loading') box.append(el('span', { className: 'spinner' }));
  box.append(el('span', {}, message));
  if (onRetry) box.append(el('button', { className: 'btn btn-outline btn-sm', type: 'button', onclick: onRetry }, 'Thử lại'));
  container.replaceChildren(box);
}

// Thông báo nhanh ở góc màn hình, tự biến mất sau 3 giây. type: 'info' | 'success' | 'error'
export function toast(message, type = 'info') {
  document.querySelectorAll('.toast').forEach((old) => old.remove()); // chỉ giữ thông báo mới nhất
  const box = el('div', { className: `toast toast-${type}`, role: 'status' }, message);
  document.body.append(box);
  setTimeout(() => box.remove(), 3000);
}

// Khóa nút khi đang gửi dữ liệu để người dùng không bấm hai lần
export function setBusy(button, busy, busyText = 'Đang xử lý…') {
  if (busy) {
    button.dataset.label = button.textContent;
    button.textContent = busyText;
  } else if (button.dataset.label) {
    button.textContent = button.dataset.label;
  }
  button.disabled = busy;
}

// Ghi lỗi vào <small class="field-error"> nằm cùng <label class="field"> với ô nhập
export function setFieldError(input, message) {
  const box = input.closest('.field')?.querySelector('.field-error');
  if (box) box.textContent = message;
  input.setAttribute('aria-invalid', message ? 'true' : 'false');
}

export function clearFieldErrors(form) {
  form.querySelectorAll('.field-error').forEach((box) => { box.textContent = ''; });
  form.querySelectorAll('[aria-invalid]').forEach((input) => input.removeAttribute('aria-invalid'));
}

// Hiện lỗi theo tên ô, ví dụ { title: 'Nhập tên tác phẩm.' }. Trả về true nếu không có lỗi nào.
export function showErrors(form, errors) {
  clearFieldErrors(form);
  Object.entries(errors).forEach(([name, message]) => setFieldError(form.elements[name], message));
  return Object.keys(errors).length === 0;
}

// Đọc mọi ô có thuộc tính name thành object: checkbox → true/false, ô số → Number hoặc null, chữ → bỏ khoảng trắng thừa
export function readForm(form) {
  const data = {};
  for (const input of form.elements) {
    if (!input.name) continue; // bỏ qua nút bấm
    if (input.type === 'checkbox') data[input.name] = input.checked;
    else if (input.type === 'number') data[input.name] = input.value === '' ? null : Number(input.value);
    else data[input.name] = input.value.trim();
  }
  return data;
}

// Đổ dữ liệu có sẵn vào form (ngược lại với readForm), dùng khi chuyển sang chế độ Sửa
export function fillForm(form, data) {
  for (const input of form.elements) {
    if (!input.name || !(input.name in data)) continue;
    if (input.type === 'checkbox') input.checked = Boolean(data[input.name]);
    else input.value = data[input.name] ?? '';
  }
}

// Dựng bảng: headers là mảng tiêu đề cột, mỗi phần tử của rows là mảng ô (chữ, số hoặc phần tử DOM)
export function dataTable(headers, rows) {
  const head = el('tr', {}, ...headers.map((text) => el('th', {}, text)));
  const body = rows.map((cells) => el('tr', {}, ...cells.map((cell) => el('td', {}, cell))));
  return el('table', { className: 'table' }, el('thead', {}, head), el('tbody', {}, ...body));
}

// Đổ danh sách lựa chọn vào thẻ <select>; placeholder là dòng đầu có value rỗng
export function fillSelect(select, items, placeholder) {
  const options = items.map((item) => el('option', { value: item }, item));
  if (placeholder) options.unshift(el('option', { value: '' }, placeholder));
  select.replaceChildren(...options);
}

// Đổi mã lỗi Firestore thành câu tiếng Việt; vẫn in lỗi gốc ra Console để nhóm gỡ lỗi
const FIRESTORE_ERRORS = {
  'permission-denied': 'Bạn không có quyền thực hiện thao tác này.',
  unavailable: 'Mất kết nối tới máy chủ, vui lòng thử lại.',
  'not-found': 'Dữ liệu không tồn tại hoặc đã bị xóa.',
};
export function errorMessage(error) {
  console.error(error);
  return FIRESTORE_ERRORS[error?.code] || 'Có lỗi xảy ra, vui lòng thử lại.';
}
