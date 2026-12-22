// ===== Thanh điều hướng và chân trang dùng chung cho mọi trang (Thành viên 1) =====
import { getSession, logout, isAdmin } from '../auth-guard.js';
import { el } from '../ui.js';
import { pageUrl } from '../utils.js';

const PUBLIC_LINKS = [['index.html', 'Trang chủ'], ['explore.html', 'Khám phá']];
const USER_LINKS = [['favorites.html', 'Hành trình'], ['manage.html', 'Yêu cầu của tôi']];
const ADMIN_LINKS = [['admin/works.html', 'Quản lý tác phẩm'], ['admin/requests.html', 'Duyệt yêu cầu']];

// Một liên kết menu; tô đậm nếu đó là trang đang mở
function navLink([path, label]) {
  const href = pageUrl(path);
  const current = location.pathname.endsWith('/') ? `${location.pathname}index.html` : location.pathname;
  const active = new URL(href).pathname === current;
  return el('a', { href, className: active ? 'nav-link active' : 'nav-link' }, label);
}

// Phần menu khi đã đăng nhập: tên người dùng dẫn tới trang cá nhân, nút Đăng xuất
function userItems(session) {
  const links = USER_LINKS.map(navLink);
  if (isAdmin(session)) links.push(...ADMIN_LINKS.map(navLink));
  const name = session.profile?.displayName || session.user.displayName || session.user.email;
  const profileLink = el('a', { href: pageUrl('profile.html'), className: 'nav-link nav-user' }, name);
  const logoutBtn = el('button', { className: 'btn btn-sm btn-outline', type: 'button', onclick: logout }, 'Đăng xuất');
  return [...links, profileLink, logoutBtn];
}

function guestItems() {
  return [
    el('a', { className: 'btn btn-sm btn-outline', href: pageUrl('login.html') }, 'Đăng nhập'),
    el('a', { className: 'btn btn-sm', href: pageUrl('register.html') }, 'Đăng ký'),
  ];
}

function renderFooter() {
  const footer = document.getElementById('footer');
  if (!footer) return;
  const text = `© ${new Date().getFullYear()} Theo dấu văn chương · Dữ liệu bản đồ © OpenStreetMap contributors`;
  footer.replaceChildren(el('div', { className: 'container' }, text));
}

// Gọi đầu tiên ở mọi trang. Vẽ menu ngay, rồi chờ biết trạng thái đăng nhập để thêm nút phù hợp.
// Trả về phiên { user, profile } để trang dùng lại, không phải hỏi Firebase thêm lần nữa.
export async function initLayout() {
  const header = document.getElementById('navbar');
  const menu = el('nav', { className: 'nav-menu', id: 'nav-menu' }, ...PUBLIC_LINKS.map(navLink));
  const toggle = el('button', {
    className: 'nav-toggle', type: 'button', 'aria-label': 'Mở menu', 'aria-controls': 'nav-menu',
    onclick: () => menu.classList.toggle('open'), // menu dạng ☰ trên màn hình nhỏ
  }, '☰');
  const brand = el('a', { className: 'brand', href: pageUrl('index.html') }, 'Theo dấu văn chương');
  header.replaceChildren(el('div', { className: 'nav' }, brand, toggle, menu));
  renderFooter();

  const session = await getSession();
  document.body.classList.toggle('signed-in', Boolean(session.user)); // CSS dựa vào đây để ẩn/hiện .user-only, .guest-only
  menu.append(...(session.user ? userItems(session) : guestItems()));
  return session;
}
