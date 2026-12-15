
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js";


// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyA40o1ZqS7xtqwaNRsDXgONZmS-EAM1mNY",
  authDomain: "kuj-student-market-place-2026.firebaseapp.com",
  projectId: "kuj-student-market-place-2026",
  storageBucket: "kuj-student-market-place-2026.firebasestorage.app",
  messagingSenderId: "303261244424",
  appId: "1:303261244424:web:67a5437fbb7526f81345bd",
  measurementId: "G-SXE7MV7LX0"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);