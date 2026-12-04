import { useCallback, useEffect, useRef, useState } from 'react';
import api from '../api/axios';
import { getUserData, onUserTypeChange, saveUserType } from '../utils/storage';

export type UserType = 'rider' | 'owner' | 'both';

/** The server can promote a user to "both" (they list a vehicle, or an owner books one). Ask again at most every 30 seconds. */
let lastRefresh = 0;
export async function refreshUserType(force = false) {
  if (!force && Date.now() - lastRefresh < 30000) return;
  lastRefresh = Date.now();
  try {
    const { data } = await api.get('/users/profile');
    if (data?.user_type) await saveUserType(data.user_type);
  } catch { /* keep the stored value */ }
}

/** Lets a renter-only or owner-only user switch on the other side of the same account. */
export async function enableBoth() {
  await api.patch('/users/profile/user-type', { user_type: 'both' });
  await saveUserType('both');
}

export function useUserType() {
  const [type, setType] = useState<UserType | null>(null);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    getUserData().then((u) => alive.current && setType((u?.user_type as UserType) || 'rider'));
    const off = onUserTypeChange((t: UserType) => alive.current && setType(t));
    refreshUserType(true);
    return () => { alive.current = false; off(); };
  }, []);
  const refresh = useCallback(() => refreshUserType(), []);
  return { type, refresh };
}
