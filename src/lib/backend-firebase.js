import { initializeApp } from 'firebase/app';
import {
  initializeFirestore, persistentLocalCache, persistentMultipleTabManager, connectFirestoreEmulator,
  doc, collection, getDoc, setDoc, onSnapshot, query, orderBy, limit, deleteField,
} from 'firebase/firestore';
import { firebaseConfig } from '../config.js';

const emu = import.meta.env.VITE_EMULATOR;
const db = initializeFirestore(initializeApp(emu ? { projectId: 'demo-watchlist', apiKey: 'x' } : firebaseConfig), {
  localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
});
if (emu) connectFirestoreEmulator(db, '127.0.0.1', +emu);

const G = (g, ...p) => doc(db, 'groups', g, ...p);
// Hors ligne, Firestore garde l'écriture et l'envoie au retour du réseau : on n'attend jamais sa promesse.
const put = (ref, data, onError) => { setDoc(ref, data, { merge: true }).catch(onError); };

const each = (o, fn) => Object.fromEntries(Object.entries(o ?? {}).map(([k, v]) => [k, fn(v)]));

export function connect(gid, on) {
  const fail = (e) => on('error', e);
  const w = (ref, data) => put(ref, data, fail);
  const off = [
    onSnapshot(G(gid), (s) => (s.exists() ? on('group', s.data()) : !s.metadata.fromCache && on('missing')), fail),
    onSnapshot(collection(G(gid), 'libs'), (s) => {
      // Une fiche vue = une chaîne JSON : un document par personne, donc très peu de lectures facturées.
      const libs = {};
      s.forEach((d) => { libs[d.id] = Object.fromEntries(Object.entries(d.data().e ?? {}).map(([k, v]) => [k, JSON.parse(v)])); });
      on('libs', libs);
    }, fail),
    onSnapshot(query(collection(G(gid), 'recos'), orderBy('at', 'desc'), limit(100)), (s) =>
      on('recos', s.docs.map((d) => ({ ...d.data(), id: d.id, t: JSON.parse(d.data().t) }))), fail),
    onSnapshot(query(collection(G(gid), 'nights'), orderBy('at', 'desc'), limit(60)), (s) =>
      on('nights', s.docs.map((d) => ({ ...d.data(), id: d.id, deck: JSON.parse(d.data().deck), cards: each(d.data().cards, JSON.parse) }))), fail),
  ];
  return {
    stop: () => off.forEach((f) => f()),
    group: (patch) => w(G(gid), patch),
    entry: (mid, k, e) => w(G(gid, 'libs', mid), { e: { [k]: e ? JSON.stringify(e) : deleteField() } }),
    reco: (id, r) => w(G(gid, 'recos', id), r.t ? { ...r, t: JSON.stringify(r.t) } : r),
    night: (id, n) => w(G(gid, 'nights', id), { ...n, deck: JSON.stringify(n.deck), ...(n.cards && { cards: each(n.cards, JSON.stringify) }) }),
  };
}
export const createGroup = (gid, data) => setDoc(G(gid), data);
export const groupExists = async (gid) => (await getDoc(G(gid))).exists();
