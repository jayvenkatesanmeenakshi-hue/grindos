import { db } from '../firebase'; 
import { doc, setDoc, getDoc, getDocFromServer, serverTimestamp } from 'firebase/firestore';

export const syncEcosystemUser = async (user: any, appName: string) => {
  if (!user) return;
  const docRef = doc(db, 'users', user.uid);
  try {
    // Try server first, but fallback to cache if offline
    let docSnap;
    try {
      docSnap = await getDocFromServer(docRef);
    } catch (serverError: any) {
      console.warn('Server fetch failed, falling back to cache:', serverError.message);
      docSnap = await getDoc(docRef);
    }
    
    const existingData = docSnap.exists() ? docSnap.data() : null;
    const existingApps = Array.isArray(existingData?.appsUsed) ? existingData.appsUsed : [];
    const appsUsed = existingApps.includes(appName) ? existingApps : [...existingApps, appName];

    const payload: Record<string, any> = {
      uid: user.uid,
      lastActive: serverTimestamp(),
      appsUsed
    };

    if (user.email) payload.email = user.email;
    if (user.displayName) payload.displayName = user.displayName;
    if (user.photoURL) payload.photoURL = user.photoURL;

    await setDoc(docRef, payload, { merge: true });
  } catch (error) {
    console.error('Ecosystem Sync Failed:', error);
  }
};
