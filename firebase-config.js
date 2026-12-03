/* ============================================================
   FIREBASE CONFIG — paste here (front-end file, not hidden)
   ------------------------------------------------------------
   Rio: paste your Firebase web config values between the quotes.
   Example shape (do NOT use these example words):
     apiKey: "AIza...",
     authDomain: "your-project.firebaseapp.com",
     projectId: "your-project",
     storageBucket: "your-project.appspot.com",
     messagingSenderId: "1234567890",
     appId: "1:1234567890:web:abcdef"

   Until apiKey + projectId are filled, Firebase Save/Load in the
   admin panel stay disabled. Draft saving in this browser and
   Export/Import JSON still work without Firebase.
   ============================================================ */
window.FIREBASE_CONFIG = {
  apiKey: "FAKE_API_KEY_REPLACE_ME",
  authDomain: "FAKE_PROJECT.firebaseapp.com",
  projectId: "FAKE_PROJECT_ID",
  storageBucket: "FAKE_PROJECT.appspot.com",
  messagingSenderId: "0000000000",
  appId: "1:0000000000:web:FAKE_APP_ID"
};

/* Where the book content will live in Firestore later. */
window.FIREBASE_BOOK_DOC = { collection: "book", document: "content" };
