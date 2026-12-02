import { useEffect, useState } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import { onAuthStateChanged } from 'firebase/auth';
import { auth, db } from '../firebase';

export type Plan = 'free' | 'premium';

// Founders are grandfathered premium; everyone else is gated by an
// entitlements/{uid} doc (SM-42). Mirrors firestore.rules isPremium().
export const FOUNDER_EMAILS = ['crnarendran@gmail.com', 'mvsaikishore@gmail.com'];
// Admins (Monitor tab + Admin plans panel) are a strict subset of founders.
const ADMIN_EMAILS = ['crnarendran@gmail.com'];
// Data editors may use the manual price-entry tool (SM-57) only — a narrow
// grant, distinct from full admin. Mirror functions/src/config/roles.ts.
const DATA_EDITOR_EMAILS = [
  'crnarendran@gmail.com', 'mvsaikishore@gmail.com',
];

/**
 * The signed-in user's plan (SM-42). Premium unlocks creating your own
 * companies/materials; free users only view companies shared with them.
 * Reads entitlements/{uid}; founders resolve to premium without a doc.
 * @returns {{ plan: Plan; premium: boolean; loading: boolean }} Active plan,
 *   premium flag, and loading status until auth and entitlements settle.
 */
export function usePlan(): {
  plan: Plan;
  premium: boolean;
  loading: boolean;
} {
  const [uid, setUid] = useState<string | null>(
    auth.currentUser?.uid ?? null
  );
  const [email, setEmail] = useState<string | null>(
    auth.currentUser?.email ?? null
  );
  const [authReady, setAuthReady] = useState<boolean>(
    () => Boolean(auth.currentUser)
  );
  const [settledUid, setSettledUid] = useState<string | null | undefined>(
    undefined
  );
  const [plan, setPlan] = useState<Plan>('free');

  useEffect(
    () =>
      onAuthStateChanged(auth, (u) => {
        setUid(u?.uid ?? null);
        setEmail(u?.email ?? null);
        setAuthReady(true);
      }),
    []
  );

  useEffect(() => {
    if (!authReady) return;
    if (!uid) {
      setPlan('free');
      setSettledUid(null);
      return;
    }
    if (email && FOUNDER_EMAILS.includes(email.toLowerCase())) {
      setPlan('premium');
      setSettledUid(uid);
      return;
    }
    return onSnapshot(
      doc(db, 'entitlements', uid),
      (snap) => {
        setPlan(
          snap.exists() && snap.data().plan === 'premium' ? 'premium' : 'free'
        );
        setSettledUid(uid);
      },
      () => {
        setPlan('free');
        setSettledUid(uid);
      }
    );
  }, [authReady, uid, email]);

  const loading = !authReady || settledUid !== uid;
  const effectivePlan: Plan = loading ? 'free' : plan;
  return {
    plan: effectivePlan,
    premium: effectivePlan === 'premium',
    loading,
  };
}

/** True when the signed-in user is a founder/admin (SM-42 admin panel). */
export function useIsAdmin(): boolean {
  const [email, setEmail] = useState<string | null>(
    auth.currentUser?.email ?? null
  );
  useEffect(
    () => onAuthStateChanged(auth, (u) => setEmail(u?.email ?? null)),
    []
  );
  return !!email && ADMIN_EMAILS.includes(email.toLowerCase());
}

/** True when the signed-in user may use manual price entry (SM-57). */
export function useIsDataEditor(): boolean {
  const [email, setEmail] = useState<string | null>(
    auth.currentUser?.email ?? null
  );
  useEffect(
    () => onAuthStateChanged(auth, (u) => setEmail(u?.email ?? null)),
    []
  );
  return !!email && DATA_EDITOR_EMAILS.includes(email.toLowerCase());
}
