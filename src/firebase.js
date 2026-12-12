// O Aniquimator não usa mais o Firebase. Este arquivo mantém os mesmos nomes
// exportados para as telas, mas tudo aponta para o banco SQLite local
// (veja src/local-db).
import { initializeApp } from "@local-db/app";
import { getFirestore } from "@local-db/firestore";
import { getAuth, GoogleAuthProvider } from "@local-db/auth";

const app = initializeApp();
export const firestore = getFirestore(app);
export const auth = getAuth(app);
export const googleAuthProvider = new GoogleAuthProvider();
