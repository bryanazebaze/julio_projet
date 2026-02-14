import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyDPonNerRSoKz8rDCmWurBSqIAXW5kPFpk",
  authDomain: "decoration-julio.firebaseapp.com",
  projectId: "decoration-julio",
  storageBucket: "decoration-julio.firebasestorage.app",
  messagingSenderId: "824794045586",
  appId: "1:824794045586:web:19a996292cc59a70025a4b"
};


// Initialisation
const app = initializeApp(firebaseConfig);

// Export des services pour les utiliser ailleurs
export const auth = getAuth(app);
export const db = getFirestore(app);