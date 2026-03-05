// firebase-config.js - Clean Architecture (Analytics Removed)
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-app.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-firestore.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-auth.js";
import { getStorage } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-storage.js";

const firebaseConfig = {
  apiKey: "AIzaSyCwKWP4mn4KXgPxN6AUzYwHI3BmVtEhu5Y",
  authDomain: "clothing-store-37310.firebaseapp.com",
  projectId: "clothing-store-37310",
  storageBucket: "clothing-store-37310.firebasestorage.app",
  messagingSenderId: "338008553803",
  appId: "1:338008553803:web:d51466ffc1e560713850ce",
  measurementId: "G-K2SGMDZ1VG"
};


const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);
export const storage = getStorage(app);