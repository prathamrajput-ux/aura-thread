/**
 * ============================================================================
 * PRATHOMIX COMMAND CENTER - CORE LOGIC (Aura Threads)
 * Architecture: Enterprise Grade (Smart URL Edition)
 * ============================================================================
 */

import { db, auth, storage } from "./firebase-config.js";
import { 
    collection, addDoc, getDocs, deleteDoc, doc, updateDoc, serverTimestamp, orderBy, query 
} from "https://www.gstatic.com/firebasejs/10.8.1/firebase-firestore.js";
import { 
    signInWithEmailAndPassword, onAuthStateChanged, signOut 
} from "https://www.gstatic.com/firebasejs/10.8.1/firebase-auth.js";
import { 
    ref, getDownloadURL, deleteObject 
} from "https://www.gstatic.com/firebasejs/10.8.1/firebase-storage.js";

// --- 1. SYSTEM CONFIGURATION ---
const ADMIN_EMAIL = "prathamsinghujjain@gmail.com"; 
let globalInventory = [];

// --- 2. UI/UX NOTIFICATION ENGINE ---
window.adminToast = (msg, type = "success") => {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.style.borderLeftColor = type === "error" ? "var(--danger)" : "var(--accent)";
    toast.innerHTML = `<strong>${type === "error" ? "🚨 System Alert" : "✅ Action Executed"}</strong> | ${msg}`;
    container.appendChild(toast);
    setTimeout(() => toast.remove(), 4000);
}

// --- 3. ADVANCED AUTHENTICATION (Session Memory) ---
console.log("🚀 Prathomix Security Protocol Initiated.");

// Persistent Session Check
onAuthStateChanged(auth, (user) => {
    if (user && user.email === ADMIN_EMAIL) {
        document.getElementById("loginScreen").style.display = "none";
        document.getElementById("dashboard").style.display = "flex";
        adminToast("Welcome back, Admin. Session restored.");
        fetchInventory();
    } else {
        document.getElementById("loginScreen").style.display = "flex";
        document.getElementById("dashboard").style.display = "none";
    }
});

// CRASH-PROOF MANUAL LOGIN LOGIC
const loginBtn = document.getElementById("loginBtn");

if (loginBtn) {
    loginBtn.addEventListener("click", async (e) => {
        e.preventDefault(); 
        console.log("✅ Authenticate Button Clicked!"); 

        const emailEl = document.getElementById("authEmail");
        const passEl = document.getElementById("authPass");

        if (!emailEl || !passEl) {
            console.error("Critical: Form IDs missing in HTML!");
            return adminToast("System Error: Check HTML IDs.", "error");
        }

        const email = emailEl.value.trim();
        const pass = passEl.value;

        if (!email || !pass) return adminToast("Credentials required.", "error");
        if (email !== ADMIN_EMAIL) return adminToast("Unrecognized Signature. Access Denied.", "error");

        loginBtn.innerText = "Authenticating Network...";
        try {
            await signInWithEmailAndPassword(auth, email, pass);
            loginBtn.innerText = "Access Granted";
        } catch (error) {
            console.error("Auth Fail:", error);
            adminToast("Invalid Passcode.", "error");
            loginBtn.innerText = "Authenticate Access";
        }
    });
} else {
    console.error("🚨 'loginBtn' ID not found in HTML.");
}

// Secure Logout Option
window.secureLogout = async () => {
    await signOut(auth);
    adminToast("Logged out successfully.");
    window.location.reload();
}

// --- 4. CLOUD DEPLOYMENT ENGINE (Smart URL Method) ---
const uploadForm = document.getElementById("uploadForm");
if (uploadForm) {
    uploadForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const btn = document.getElementById("deployBtn");
        btn.innerText = "Deploying to Cloud...";
        btn.disabled = true;

        try {
            // NAYA: File ki jagah URL Input se seedha link utha rahe hain
            const imageUrl = document.getElementById("pImageURL").value;
            const name = document.getElementById("pName").value;
            const mrp = Number(document.getElementById("pMrp").value);
            const price = Number(document.getElementById("pPrice").value);
            const cat = document.getElementById("pCat").value;
            const stock = document.getElementById("pStock").value;

            adminToast("Registering Asset in Database...");
            
            // Firebase Firestore mein save ho raha hai
            await addDoc(collection(db, "products"), {
                name: name,
                originalPrice: mrp,
                price: price,
                category: cat,
                stockStatus: stock,
                mainImage: imageUrl, 
                storagePath: "external_url", // Dummy path kyuki photo bahar (Postimages) save hai
                timestamp: serverTimestamp()
            });

            adminToast("Deployment 100% Successful!");
            uploadForm.reset();
            fetchInventory(); 
        } catch (err) {
            console.error(err);
            adminToast("Deployment Error. Check Console.", "error");
        } finally {
            btn.innerText = "EXECUTE DEPLOYMENT TO CLOUD";
            btn.disabled = false;
        }
    });
}

// --- 5. REAL-TIME DATA & ANALYTICS FETCH ---
async function fetchInventory() {
    const list = document.getElementById("inventoryList");
    if (!list) return;
    
    list.innerHTML = "<div style='text-align:center; padding:20px;'><div class='loader'></div><p style='color:#888; margin-top:10px;'>Syncing Data...</p></div>";
    
    try {
        const q = query(collection(db, "products"), orderBy("timestamp", "desc"));
        const snap = await getDocs(q);
        
        globalInventory = [];
        list.innerHTML = "";
        
        let totalStoreValue = 0;
        let outOfStockCount = 0;

        if (snap.empty) {
            list.innerHTML = "<p style='color:var(--accent); text-align:center;'>Database is clean. Ready for deployment.</p>";
            updateAnalytics(0, 0, 0);
            return;
        }

        snap.forEach(doc => {
            const p = doc.data();
            const id = doc.id;
            globalInventory.push({ id, ...p });
            
            totalStoreValue += Number(p.price);
            if(p.stockStatus === 'Out of Stock') outOfStockCount++;

            const isOOS = p.stockStatus === 'Out of Stock';
            list.innerHTML += `
                <div style="display:flex; justify-content:space-between; align-items:center; background:rgba(255,255,255,0.03); padding:15px; border-radius:12px; border:1px solid #333; margin-bottom:12px; transition:0.3s;">
                    <div style="display:flex; align-items:center; gap:15px;">
                        <img src="${p.mainImage}" style="width:60px; height:60px; object-fit:cover; border-radius:8px; opacity: ${isOOS ? '0.5' : '1'};">
                        <div>
                            <h4 style="margin:0; font-size:1rem; color:${isOOS ? '#888' : '#fff'};">${p.name}</h4>
                            <p style="margin:5px 0 0 0; font-size:0.85rem; color:var(--accent);">₹${p.price} <span style="color:#666;">| ${p.category}</span></p>
                        </div>
                    </div>
                    <div style="display:flex; gap:10px; flex-direction:column;">
                        <span style="font-size:0.75rem; padding:4px 8px; border-radius:20px; text-align:center; background:${isOOS ? '#450a0a' : '#064e3b'}; color:${isOOS ? '#f87171' : '#34d399'};">
                            ${p.stockStatus}
                        </span>
                        <button onclick="deleteProduct('${id}', '${p.storagePath}')" style="background:transparent; border:1px solid var(--danger); color:var(--danger); padding:4px 8px; border-radius:5px; cursor:pointer; font-size:0.8rem; transition:0.3s;">Delete</button>
                    </div>
                </div>`;
        });

        updateAnalytics(globalInventory.length, totalStoreValue, outOfStockCount);

    } catch (error) {
        console.error("Sync Failed:", error);
        list.innerHTML = "<p style='color:var(--danger); text-align:center;'>Database Connection Failed.</p>";
    }
}

// --- 6. DASHBOARD ANALYTICS INJECTOR ---
function updateAnalytics(totalItems, totalValue, oosCount) {
    const listContainer = document.getElementById("inventoryList");
    if (!listContainer) return;
    const statsHTML = `
        <div style="display:flex; justify-content:space-between; background:#111; padding:15px; border-radius:10px; margin-bottom:20px; border:1px solid #333;">
            <div style="text-align:center;">
                <p style="font-size:0.7rem; color:#888; text-transform:uppercase;">Total Assets</p>
                <h3 style="color:var(--text-main);">${totalItems}</h3>
            </div>
            <div style="text-align:center;">
                <p style="font-size:0.7rem; color:#888; text-transform:uppercase;">Store Value</p>
                <h3 style="color:var(--accent);">₹${totalValue.toLocaleString('en-IN')}</h3>
            </div>
            <div style="text-align:center;">
                <p style="font-size:0.7rem; color:#888; text-transform:uppercase;">Out of Stock</p>
                <h3 style="color:var(--danger);">${oosCount}</h3>
            </div>
        </div>
    `;
    listContainer.insertAdjacentHTML('afterbegin', statsHTML);
}

// --- 7. DESTRUCTIVE ACTIONS (Delete Item) ---
window.deleteProduct = async (docId, storagePath) => {
    const confirmDelete = confirm("Warning: This will permanently delete the asset from Aura Cloud. Proceed?");
    if (!confirmDelete) return;

    try {
        adminToast("Executing Deletion Protocol...");
        
        // Agar galti se purani Firebase Storage wali file ho toh hi delete ki koshish karega
        if (storagePath && storagePath !== "undefined" && storagePath !== "external_url") {
            const fileRef = ref(storage, storagePath);
            await deleteObject(fileRef).catch(e => console.log("Image already removed or missing."));
        }

        // Database se product hata dega
        await deleteDoc(doc(db, "products", docId));
        
        adminToast("Asset Erased Successfully.");
        fetchInventory(); 
    } catch (error) {
        console.error("Delete Error:", error);
        adminToast("Failed to delete asset.", "error");
    }
}