import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

export interface NotificationPrefs {
  enabled: boolean;
  sound: boolean;
  leadMinutes: 0 | 5 | 15 | 30 | 60;
  quietHours: boolean;
}

export interface LocalUserPrefs {
  alias: string;
  roleLabel: string;
  deviceLabel: string;
}

interface StoredPinRecord {
  saltHex: string;
  hashHex: string;
}

interface SecurityState {
  pin: StoredPinRecord | null;
  biometricCredId: string | null;
  lockedPageIds: string[];
}

interface SecurityContextValue {
  hasPin: boolean;
  isBiometricSupported: boolean;
  hasBiometric: boolean;
  lockedPageIds: string[];
  notifPrefs: NotificationPrefs;
  userPrefs: LocalUserPrefs;
  setNotifPrefs: (patch: Partial<NotificationPrefs>) => void;
  setUserPrefs: (patch: Partial<LocalUserPrefs>) => void;
  resetNotifPrefs: () => void;
  setPin: (pinCode: string) => Promise<void>;
  verifyPin: (pinCode: string) => Promise<boolean>;
  removePin: () => void;
  registerBiometric: (userEmail: string, displayName: string) => Promise<{ ok: boolean; message: string }>;
  removeBiometric: () => void;
  verifyBiometric: () => Promise<{ ok: boolean; message: string }>;
  isPageLockedSetting: (pageId: string) => boolean;
  isPageCurrentlyLocked: (pageId: string) => boolean;
  lockPage: (pageId: string) => void;
  relockPage: (pageId: string) => void;
  relockAllPages: () => void;
  unlockPageTemporarily: (pageId: string) => void;
  removePageLock: (pageId: string) => void;
  resetSecurity: () => void;
}

const SEC_KEY = 'vela-security-v1';
const NOTIF_KEY = 'vela-notif-v1';
const USER_PREFS_KEY = 'vela-user-prefs-v1';

const DEFAULT_NOTIF: NotificationPrefs = {
  enabled: false,
  sound: true,
  leadMinutes: 15,
  quietHours: false,
};

const DEFAULT_USER_PREFS: LocalUserPrefs = {
  alias: '',
  roleLabel: 'Propietario',
  deviceLabel: '',
};

const DEFAULT_SECURITY: SecurityState = {
  pin: null,
  biometricCredId: null,
  lockedPageIds: [],
};

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function bufferToBase64Url(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToBuffer(base64url: string): ArrayBuffer {
  const base64 = base64url.replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

async function hashPin(pin: string, saltHex: string): Promise<string> {
  const enc = new TextEncoder();
  const data = enc.encode(`${saltHex}:${pin}:vela-local-lock`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return bytesToHex(new Uint8Array(digest));
}

function detectDeviceLabel(): string {
  if (typeof navigator === 'undefined') return 'Navegador';
  const ua = navigator.userAgent;
  if (/iPad/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) return 'iPad';
  if (/iPhone/i.test(ua)) return 'iPhone';
  if (/Windows/i.test(ua)) return 'Windows';
  if (/Mac/i.test(ua)) return 'Mac';
  if (/Android/i.test(ua)) return 'Android';
  return 'Dispositivo actual';
}

const SecurityContext = createContext<SecurityContextValue | null>(null);

export const SecurityProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [security, setSecurity] = useState<SecurityState>(() => {
    try {
      const raw = localStorage.getItem(SEC_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<SecurityState>;
        return {
          pin: parsed.pin || null,
          biometricCredId: parsed.biometricCredId || null,
          lockedPageIds: Array.isArray(parsed.lockedPageIds) ? parsed.lockedPageIds : [],
        };
      }
    } catch {
      // ignore storage errors
    }
    return DEFAULT_SECURITY;
  });

  const [notifPrefs, setNotifPrefsState] = useState<NotificationPrefs>(() => {
    try {
      const raw = localStorage.getItem(NOTIF_KEY);
      if (raw) return { ...DEFAULT_NOTIF, ...JSON.parse(raw) };
    } catch {
      // ignore
    }
    return DEFAULT_NOTIF;
  });

  const [userPrefs, setUserPrefsState] = useState<LocalUserPrefs>(() => {
    try {
      const raw = localStorage.getItem(USER_PREFS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<LocalUserPrefs>;
        return {
          alias: parsed.alias || '',
          roleLabel: parsed.roleLabel || 'Propietario',
          deviceLabel: parsed.deviceLabel || detectDeviceLabel(),
        };
      }
    } catch {
      // ignore
    }
    return { ...DEFAULT_USER_PREFS, deviceLabel: detectDeviceLabel() };
  });

  const [unlockedSession, setUnlockedSession] = useState<Record<string, boolean>>({});
  const [isBiometricSupported, setIsBiometricSupported] = useState(false);

  useEffect(() => {
    let active = true;
    const check = async () => {
      try {
        if (
          typeof window !== 'undefined' &&
          'PublicKeyCredential' in window &&
          typeof PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable === 'function'
        ) {
          const ok = await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
          if (active) setIsBiometricSupported(ok);
        }
      } catch {
        if (active) setIsBiometricSupported(false);
      }
    };
    check();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(SEC_KEY, JSON.stringify(security));
    } catch {
      // ignore
    }
  }, [security]);

  useEffect(() => {
    try {
      localStorage.setItem(NOTIF_KEY, JSON.stringify(notifPrefs));
    } catch {
      // ignore
    }
  }, [notifPrefs]);

  useEffect(() => {
    try {
      localStorage.setItem(USER_PREFS_KEY, JSON.stringify(userPrefs));
    } catch {
      // ignore
    }
  }, [userPrefs]);

  const setNotifPrefs = useCallback((patch: Partial<NotificationPrefs>) => {
    setNotifPrefsState((prev) => ({ ...prev, ...patch }));
  }, []);

  const resetNotifPrefs = useCallback(() => {
    setNotifPrefsState(DEFAULT_NOTIF);
  }, []);

  const setUserPrefs = useCallback((patch: Partial<LocalUserPrefs>) => {
    setUserPrefsState((prev) => ({ ...prev, ...patch }));
  }, []);

  const setPin = useCallback(async (pinCode: string) => {
    const clean = pinCode.trim();
    if (!/^\d{4,6}$/.test(clean)) return;
    const salt = new Uint8Array(16);
    crypto.getRandomValues(salt);
    const saltHex = bytesToHex(salt);
    const hashHex = await hashPin(clean, saltHex);
    setSecurity((prev) => ({ ...prev, pin: { saltHex, hashHex } }));
  }, []);

  const verifyPin = useCallback(
    async (pinCode: string): Promise<boolean> => {
      if (!security.pin) return false;
      const candidate = await hashPin(pinCode.trim(), security.pin.saltHex);
      return candidate === security.pin.hashHex;
    },
    [security.pin]
  );

  const removePin = useCallback(() => {
    setSecurity({ pin: null, biometricCredId: null, lockedPageIds: [] });
    setUnlockedSession({});
  }, []);

  const registerBiometric = useCallback(
    async (userEmail: string, displayName: string): Promise<{ ok: boolean; message: string }> => {
      try {
        if (!window.PublicKeyCredential || !navigator.credentials?.create) {
          return { ok: false, message: 'Tu navegador no soporta autenticación biométrica.' };
        }
        const challenge = new Uint8Array(32);
        crypto.getRandomValues(challenge);
        const userId = new Uint8Array(16);
        crypto.getRandomValues(userId);

        const cred = (await navigator.credentials.create({
          publicKey: {
            challenge,
            rp: { name: 'Vela Agenda' },
            user: {
              id: userId,
              name: userEmail || 'usuario@vela',
              displayName: displayName || 'Usuario Vela',
            },
            pubKeyCredParams: [
              { type: 'public-key', alg: -7 }, // ES256
              { type: 'public-key', alg: -257 }, // RS256
            ],
            authenticatorSelection: {
              authenticatorAttachment: 'platform',
              userVerification: 'required',
              residentKey: 'preferred',
            },
            timeout: 60000,
          },
        })) as PublicKeyCredential | null;

        if (!cred) {
          return { ok: false, message: 'No se completó el registro de huella.' };
        }
        const credId = bufferToBase64Url(cred.rawId);
        setSecurity((prev) => ({ ...prev, biometricCredId: credId }));
        return { ok: true, message: 'Desbloqueo con huella activado en este dispositivo.' };
      } catch {
        return {
          ok: false,
          message: 'No se pudo activar la huella aquí (usa código PIN como alternativa).',
        };
      }
    },
    []
  );

  const removeBiometric = useCallback(() => {
    setSecurity((prev) => ({ ...prev, biometricCredId: null }));
  }, []);

  const verifyBiometric = useCallback(async (): Promise<{ ok: boolean; message: string }> => {
    if (!security.biometricCredId) {
      return { ok: false, message: 'No hay huella configurada en este dispositivo.' };
    }
    try {
      const challenge = new Uint8Array(32);
      crypto.getRandomValues(challenge);
      const assertion = await navigator.credentials.get({
        publicKey: {
          challenge,
          allowCredentials: [
            {
              type: 'public-key',
              id: base64UrlToBuffer(security.biometricCredId),
            },
          ],
          userVerification: 'required',
          timeout: 60000,
        },
      });
      if (!assertion) {
        return { ok: false, message: 'Verificación cancelada.' };
      }
      return { ok: true, message: 'Verificación correcta.' };
    } catch {
      return { ok: false, message: 'No se pudo verificar la huella. Ingresa tu código PIN.' };
    }
  }, [security.biometricCredId]);

  const isPageLockedSetting = useCallback(
    (pageId: string) => security.lockedPageIds.includes(pageId),
    [security.lockedPageIds]
  );

  const isPageCurrentlyLocked = useCallback(
    (pageId: string) =>
      security.lockedPageIds.includes(pageId) && !unlockedSession[pageId],
    [security.lockedPageIds, unlockedSession]
  );

  const lockPage = useCallback((pageId: string) => {
    setSecurity((prev) => ({
      ...prev,
      lockedPageIds: prev.lockedPageIds.includes(pageId)
        ? prev.lockedPageIds
        : [...prev.lockedPageIds, pageId],
    }));
    setUnlockedSession((prev) => {
      const next = { ...prev };
      delete next[pageId];
      return next;
    });
  }, []);

  const relockPage = useCallback((pageId: string) => {
    setUnlockedSession((prev) => {
      const next = { ...prev };
      delete next[pageId];
      return next;
    });
  }, []);

  const relockAllPages = useCallback(() => {
    setUnlockedSession({});
  }, []);

  const unlockPageTemporarily = useCallback((pageId: string) => {
    setUnlockedSession((prev) => ({ ...prev, [pageId]: true }));
  }, []);

  const removePageLock = useCallback((pageId: string) => {
    setSecurity((prev) => ({
      ...prev,
      lockedPageIds: prev.lockedPageIds.filter((id) => id !== pageId),
    }));
    setUnlockedSession((prev) => {
      const next = { ...prev };
      delete next[pageId];
      return next;
    });
  }, []);

  const resetSecurity = useCallback(() => {
    setSecurity(DEFAULT_SECURITY);
    setUnlockedSession({});
  }, []);

  const value = useMemo<SecurityContextValue>(
    () => ({
      hasPin: !!security.pin,
      isBiometricSupported,
      hasBiometric: !!security.biometricCredId,
      lockedPageIds: security.lockedPageIds,
      notifPrefs,
      userPrefs,
      setNotifPrefs,
      setUserPrefs,
      resetNotifPrefs,
      setPin,
      verifyPin,
      removePin,
      registerBiometric,
      removeBiometric,
      verifyBiometric,
      isPageLockedSetting,
      isPageCurrentlyLocked,
      lockPage,
      relockPage,
      relockAllPages,
      unlockPageTemporarily,
      removePageLock,
      resetSecurity,
    }),
    [
      isBiometricSupported,
      isPageCurrentlyLocked,
      isPageLockedSetting,
      lockPage,
      notifPrefs,
      registerBiometric,
      relockAllPages,
      relockPage,
      removeBiometric,
      removePageLock,
      removePin,
      resetNotifPrefs,
      resetSecurity,
      security.biometricCredId,
      security.lockedPageIds,
      security.pin,
      setNotifPrefs,
      setPin,
      setUserPrefs,
      unlockPageTemporarily,
      userPrefs,
      verifyBiometric,
      verifyPin,
    ]
  );

  return <SecurityContext.Provider value={value}>{children}</SecurityContext.Provider>;
};

export function useSecurity() {
  const ctx = useContext(SecurityContext);
  if (!ctx) throw new Error('useSecurity must be used within SecurityProvider');
  return ctx;
}
