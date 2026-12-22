// ===== Cấu hình Firebase dùng chung cho toàn bộ website (Thành viên 1) =====
// Mọi trang đều import Firebase từ file này, nên khi đổi phiên bản SDK chỉ cần sửa MỘT chỗ.
import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-app.js';
import { getAuth } from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-auth.js';
import { getFirestore } from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-firestore.js';

// Lấy tại Firebase Console → Project settings → Your apps → Web app (xem Phần H).
// apiKey của Firebase web KHÔNG phải mật khẩu: nó chỉ cho biết web đang dùng project nào.
// Dữ liệu được bảo vệ bằng Security Rules (firestore.rules) và giới hạn tên miền cho key.
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyCpm7Hbeffkse-b6GMaHugGa7qyKE-Xj5c",
  authDomain: "vietnamliteraturemap.firebaseapp.com",
  projectId: "vietnamliteraturemap",
  storageBucket: "vietnamliteraturemap.firebasestorage.app",
  messagingSenderId: "354826107048",
  appId: "1:354826107048:web:aa92565681e64b93246a9d",
  measurementId: "G-1PWN6LPSB7"
};

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app); // dịch vụ đăng nhập
export const db = getFirestore(app); // cơ sở dữ liệu Firestore

// Xuất lại các hàm hay dùng để các trang import từ một nơi duy nhất
export {
  onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut, updateProfile,
} from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-auth.js';
export {
  collection, doc, getDoc, getDocs, addDoc, setDoc, updateDoc, deleteDoc, query, where, orderBy, limit,
  writeBatch, arrayUnion, arrayRemove, serverTimestamp, Timestamp, getCountFromServer,
} from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-firestore.js';
