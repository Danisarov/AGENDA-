import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  auth,
  consumeRedirectResult,
  db,
  handleFirestoreError,
  OperationType,
  signInWithGoogle,
  signInWithGoogleRedirect,
  signOutUser,
} from '../lib/firebase';
import { formatLongDateEs, todayKey } from '../lib/dateUtils';
import { getDaySummary, INLINE_CHECKLIST_META, serializeChecklistItems } from '../lib/dailyContent';
import {
  AgendaPage,
  CanvasBlock,
  CustomTemplate,
  DayClipboard,
  Folder,
  LIMITS,
  makeSafeId,
  PageKind,
  PaperTemplate,
  Reminder,
  ReminderCategory,
  ReminderPriority,
  ReminderRepeat,
  sanitizeId,
  Stroke,
  ThemeMode,
  UserProfile,
} from '../types';

interface AgendaContextValue {
  user: User | null;
  authReady: boolean;
  dataLoading: boolean;
  accessDenied: boolean;
  profile: UserProfile | null;
  folders: Folder[];
  pages: AgendaPage[];
  blocks: CanvasBlock[];
  reminders: Reminder[];
  customTemplates: CustomTemplate[];
  theme: 'light' | 'dark';
  setThemeMode: (mode: ThemeMode) => Promise<void>;
  toggleTheme: () => Promise<void>;
  login: () => Promise<void>;
  loginWithRedirect: () => Promise<void>;
  authError: string | null;
  clearAuthError: () => void;
  logout: () => Promise<void>;
  // Folders
  createFolder: (name: string, color: string, kind?: Folder['kind'], styleJson?: string) => Promise<Folder | null>;
  updateFolder: (folderId: string, patch: Partial<Pick<Folder, 'name' | 'color' | 'styleJson' | 'order'>>) => Promise<void>;
  deleteFolder: (folderId: string) => Promise<void>;
  // Synced design preferences
  saveDesignPreferences: (designJson: string) => Promise<void>;
  // Pages
  ensurePage: (params: {
    id: string;
    title: string;
    kind: PageKind;
    dateKey: string;
    folderId?: string;
    template?: PaperTemplate;
  }) => Promise<AgendaPage | null>;
  createNotePage: (title: string, folderId: string, template?: PaperTemplate, tags?: string[]) => Promise<AgendaPage | null>;
  updatePage: (pageId: string, patch: Partial<Pick<AgendaPage, 'title' | 'folderId' | 'template' | 'tags' | 'contentText' | 'pinned'>>) => Promise<void>;
  deletePage: (pageId: string) => Promise<void>;
  // Blocks
  addBlock: (block: Omit<CanvasBlock, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => Promise<CanvasBlock | null>;
  updateBlock: (blockId: string, patch: Partial<Omit<CanvasBlock, 'id' | 'ownerId' | 'pageId' | 'createdAt' | 'updatedAt'>>) => Promise<void>;
  deleteBlock: (blockId: string) => Promise<void>;
  duplicateBlock: (block: CanvasBlock, targetPageId?: string, targetDateKey?: string) => Promise<CanvasBlock | null>;
  clipboardBlock: CanvasBlock | null;
  setClipboardBlock: (block: CanvasBlock | null) => void;
  // Universal day clipboard (copy & paste text, checklists, reminders, and blocks across all calendars)
  dayClipboard: DayClipboard | null;
  copyDayToClipboard: (dateKey: string) => void;
  pasteDayClipboard: (targetDateKey: string, targetPageId?: string) => Promise<boolean>;
  clearDayClipboard: () => void;
  // Strokes
  saveStroke: (stroke: Omit<Stroke, 'ownerId' | 'createdAt'>) => Promise<void>;
  deleteStroke: (strokeId: string) => Promise<void>;
  clearPageStrokes: (strokes: Stroke[]) => Promise<void>;
  // Reminders
  addReminder: (rem: Omit<Reminder, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => Promise<Reminder | null>;
  updateReminder: (id: string, patch: Partial<Omit<Reminder, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>>) => Promise<void>;
  deleteReminder: (id: string) => Promise<void>;
  // Templates
  saveCustomTemplate: (tpl: Omit<CustomTemplate, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => Promise<CustomTemplate | null>;
  deleteCustomTemplate: (id: string) => Promise<void>;
  // Sync feedback
  lastSyncedAt: Date | null;
  syncState: 'synced' | 'syncing' | 'offline' | 'error';
  syncError: string | null;
  // Clear a full day (from Monthly planner)
  clearDayData: (dateKey: string, includeReminders?: boolean) => Promise<void>;
}

const AgendaContext = createContext<AgendaContextValue | null>(null);

function resolveTheme(mode: ThemeMode): 'light' | 'dark' {
  if (mode === 'dark') return 'dark';
  if (mode === 'light') return 'light';
  if (typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches) {
    return 'dark';
  }
  return 'light';
}

export const AgendaProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [dataLoading, setDataLoading] = useState(false);
  const [accessDenied, setAccessDenied] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [folders, setFolders] = useState<Folder[]>([]);
  const [pages, setPages] = useState<AgendaPage[]>([]);
  const [blocks, setBlocks] = useState<CanvasBlock[]>([]);
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [customTemplates, setCustomTemplates] = useState<CustomTemplate[]>([]);
  const [clipboardBlock, setClipboardBlock] = useState<CanvasBlock | null>(null);
  const [dayClipboard, setDayClipboard] = useState<DayClipboard | null>(() => {
    try {
      const raw = localStorage.getItem('vela-day-clipboard');
      return raw ? (JSON.parse(raw) as DayClipboard) : null;
    } catch {
      return null;
    }
  });
  const [lastSyncedAt, setLastSyncedAt] = useState<Date | null>(null);
  const [pendingOps, setPendingOps] = useState(0);
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [syncError, setSyncError] = useState<string | null>(null);

  useEffect(() => {
    const onOnline = () => {
      setIsOnline(true);
      setSyncError(null);
    };
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const syncState: 'synced' | 'syncing' | 'offline' | 'error' = !isOnline
    ? 'offline'
    : pendingOps > 0
    ? 'syncing'
    : syncError
    ? 'error'
    : 'synced';

  const trackWrite = useCallback(async <T,>(fn: () => Promise<T>): Promise<T> => {
    setPendingOps((c) => c + 1);
    setSyncError(null);
    try {
      const result = await fn();
      setLastSyncedAt(new Date());
      return result;
    } catch (err) {
      setSyncError(
        err instanceof Error ? err.message : 'Error al sincronizar con la nube'
      );
      throw err;
    } finally {
      setPendingOps((c) => Math.max(0, c - 1));
    }
  }, []);

  const [themeMode, setThemeModeState] = useState<ThemeMode>(() => {
    try {
      const saved = localStorage.getItem('vela-theme');
      if (saved === 'dark' || saved === 'light' || saved === 'system') return saved;
    } catch {
      // ignore storage errors
    }
    return 'dark';
  });

  const resolvedTheme = useMemo(() => resolveTheme(themeMode), [themeMode]);

  useEffect(() => {
    const root = document.documentElement;
    if (resolvedTheme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('vela-theme', themeMode);
    } catch {
      // ignore
    }
  }, [resolvedTheme, themeMode]);

  // Auth listener with safety fallback so UI never stalls blank, plus redirect completion
  useEffect(() => {
    const fallbackTimer = window.setTimeout(() => {
      setAuthReady(true);
    }, 3000);

    consumeRedirectResult()
      .then((res) => {
        if (res?.user) {
          setAuthError(null);
        }
      })
      .catch((err) => {
        console.error('Redirect sign-in error:', err);
        const msg = err instanceof Error ? err.message : '';
        if (msg.includes('unauthorized-domain')) {
          setAuthError('Este dominio aún no está autorizado en Firebase Authentication.');
        } else {
          setAuthError('No se pudo completar el acceso por redirección en este navegador. Abre Vela directamente en Safari e intenta de nuevo.');
        }
      });

    const unsub = onAuthStateChanged(
      auth,
      (u) => {
        window.clearTimeout(fallbackTimer);
        setAccessDenied(false);
        if (u) setAuthError(null);
        setUser(u);
        setAuthReady(true);
        if (!u) {
          setProfile(null);
          setFolders([]);
          setPages([]);
          setBlocks([]);
          setReminders([]);
          setCustomTemplates([]);
          setDataLoading(false);
        }
      },
      (err) => {
        console.error('Auth listener error:', err);
        window.clearTimeout(fallbackTimer);
        setAuthReady(true);
        setDataLoading(false);
      }
    );
    return () => {
      window.clearTimeout(fallbackTimer);
      unsub();
    };
  }, []);

  const seededRef = useRef<string | null>(null);

  // Seed initial starter workspace ONCE per user when profile/settings doesn't exist
  const seedStarterWorkspace = useCallback(async (u: User) => {
    if (seededRef.current === u.uid) return;
    seededRef.current = u.uid;
    const profileRef = doc(db, 'users', u.uid, 'profile', 'settings');
    try {
      const snap = await getDoc(profileRef);
      if (snap.exists()) {
        return;
      }

      const batch = writeBatch(db);
      const now = serverTimestamp();

      batch.set(profileRef, {
        ownerId: u.uid,
        displayName: (u.displayName || u.email?.split('@')[0] || 'Mi Pizarra').slice(0, 100),
        theme: themeMode,
        defaultTemplate: 'dots',
        pencilOnlyDefault: false,
        seeded: true,
        updatedAt: now,
      });

      const starterFolders: { id: string; name: string; color: string; kind: Folder['kind']; order: number }[] = [
        { id: 'folder-laboral', name: 'Laboral', color: '#8C622B', kind: 'work', order: 0 },
        { id: 'folder-personal', name: 'Personal', color: '#7D303A', kind: 'personal', order: 1 },
        { id: 'folder-proyectos', name: 'Proyectos', color: '#526B4F', kind: 'custom', order: 2 },
        { id: 'folder-bienestar', name: 'Bienestar', color: '#395573', kind: 'custom', order: 3 },
      ];

      starterFolders.forEach((f) => {
        batch.set(doc(db, 'users', u.uid, 'folders', f.id), {
          id: f.id,
          ownerId: u.uid,
          name: f.name,
          color: f.color,
          kind: f.kind,
          order: f.order,
          createdAt: now,
          updatedAt: now,
        });
      });

      const today = todayKey();
      batch.set(doc(db, 'users', u.uid, 'pages', 'note-bienvenida'), {
        id: 'note-bienvenida',
        ownerId: u.uid,
        title: 'Bienvenida a tu espacio Vela',
        folderId: 'folder-personal',
        kind: 'note',
        dateKey: today,
        template: 'dots',
        tags: ['guia', 'inicio'],
        contentText: 'Escribe con tu Apple Pencil en el iPad y visualiza cada trazo en tiempo real en Windows. Pega imágenes o enlaces con Ctrl+V.',
        pinned: true,
        createdAt: now,
        updatedAt: now,
      });

      batch.set(doc(db, 'users', u.uid, 'reminders', 'rem-bienvenida-1'), {
        id: 'rem-bienvenida-1',
        ownerId: u.uid,
        title: 'Revisar prioridades de la semana',
        notes: 'Organizar cuadernos en Vela.',
        dueDate: today,
        dueTime: '09:30',
        priority: 'medium' as ReminderPriority,
        category: 'work' as ReminderCategory,
        repeat: 'weekly' as ReminderRepeat,
        completed: false,
        tags: ['inicio', 'semana'],
        createdAt: now,
        updatedAt: now,
      });

      batch.set(doc(db, 'users', u.uid, 'templates', 'tpl-reunion-ejecutiva'), {
        id: 'tpl-reunion-ejecutiva',
        ownerId: u.uid,
        name: 'Minuta de Reunión',
        baseStyle: 'ruled',
        sectionsText: 'Objetivo de la reunión\nParticipantes clave\nPuntos tratados\nAcuerdos y próximos pasos',
        accentColor: '#647B6A',
        createdAt: now,
        updatedAt: now,
      });

      await batch.commit();
    } catch (err) {
      seededRef.current = null;
      console.error('Error seeding starter workspace:', err);
    }
  }, [themeMode]);

  // Real-time Firestore listeners once authenticated
  useEffect(() => {
    if (!authReady || !user) return;
    const uid = user.uid;
    setDataLoading(true);

    seedStarterWorkspace(user);

    const unsubs: (() => void)[] = [];

    const profileRef = doc(db, 'users', uid, 'profile', 'settings');
    unsubs.push(
      onSnapshot(
        profileRef,
        (snap) => {
          if (snap.exists()) {
            const data = snap.data() as UserProfile;
            setProfile(data);
            if (data.theme === 'dark' || data.theme === 'light' || data.theme === 'system') {
              setThemeModeState(data.theme);
            }
          }
          setLastSyncedAt(new Date());
        },
        (error) => handleFirestoreError(error, OperationType.GET, `users/${uid}/profile/settings`)
      )
    );

    const foldersQ = query(collection(db, 'users', uid, 'folders'), where('ownerId', '==', uid), limit(50));
    unsubs.push(
      onSnapshot(
        foldersQ,
        (snap) => {
          const list = snap.docs
            .map((d) => d.data() as Folder)
            .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
          setFolders(list);
          setLastSyncedAt(new Date());
        },
        (error) => handleFirestoreError(error, OperationType.LIST, `users/${uid}/folders`)
      )
    );

    const pagesQ = query(collection(db, 'users', uid, 'pages'), where('ownerId', '==', uid), limit(150));
    unsubs.push(
      onSnapshot(
        pagesQ,
        (snap) => {
          const list = snap.docs.map((d) => d.data() as AgendaPage);
          setPages(list);
          setDataLoading(false);
          setLastSyncedAt(new Date());
        },
        (error) => {
          setDataLoading(false);
          handleFirestoreError(error, OperationType.LIST, `users/${uid}/pages`);
        }
      )
    );

    const blocksQ = query(collection(db, 'users', uid, 'blocks'), where('ownerId', '==', uid), limit(250));
    unsubs.push(
      onSnapshot(
        blocksQ,
        (snap) => {
          setBlocks(snap.docs.map((d) => d.data() as CanvasBlock));
          setLastSyncedAt(new Date());
        },
        (error) => handleFirestoreError(error, OperationType.LIST, `users/${uid}/blocks`)
      )
    );

    const remindersQ = query(collection(db, 'users', uid, 'reminders'), where('ownerId', '==', uid), limit(200));
    unsubs.push(
      onSnapshot(
        remindersQ,
        (snap) => {
          setReminders(snap.docs.map((d) => d.data() as Reminder));
          setLastSyncedAt(new Date());
        },
        (error) => handleFirestoreError(error, OperationType.LIST, `users/${uid}/reminders`)
      )
    );

    const templatesQ = query(collection(db, 'users', uid, 'templates'), where('ownerId', '==', uid), limit(50));
    unsubs.push(
      onSnapshot(
        templatesQ,
        (snap) => {
          setCustomTemplates(snap.docs.map((d) => d.data() as CustomTemplate));
          setLastSyncedAt(new Date());
        },
        (error) => handleFirestoreError(error, OperationType.LIST, `users/${uid}/templates`)
      )
    );

    return () => {
      unsubs.forEach((u) => u());
    };
  }, [authReady, user, seedStarterWorkspace]);

  const setThemeMode = useCallback(
    async (mode: ThemeMode) => {
      setThemeModeState(mode);
      if (!user) return;
      const path = `users/${user.uid}/profile/settings`;
      try {
        const patch: Record<string, unknown> = {
          theme: mode,
          updatedAt: serverTimestamp(),
        };
        if (profile?.designJson) {
          try {
            const parsed = JSON.parse(profile.designJson) as Record<string, unknown>;
            parsed.syncedTheme = mode === 'system' ? resolveTheme(mode) : mode;
            patch.designJson = JSON.stringify(parsed).slice(0, LIMITS.designJsonMax);
          } catch {
            // ignore malformed existing designJson
          }
        }
        await updateDoc(doc(db, 'users', user.uid, 'profile', 'settings'), patch);
      } catch {
        // Fallback if profile doc not yet created
        try {
          await setDoc(doc(db, 'users', user.uid, 'profile', 'settings'), {
            ownerId: user.uid,
            displayName: (user.displayName || 'Mi Pizarra').slice(0, 100),
            theme: mode,
            defaultTemplate: 'dots',
            pencilOnlyDefault: false,
            seeded: true,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, path);
        }
      }
    },
    [user, profile?.designJson]
  );

  const toggleTheme = useCallback(async () => {
    await setThemeMode(resolvedTheme === 'dark' ? 'light' : 'dark');
  }, [resolvedTheme, setThemeMode]);

  const login = useCallback(async () => {
    setAuthError(null);
    await signInWithGoogle();
  }, []);

  const loginWithRedirect = useCallback(async () => {
    setAuthError(null);
    await signInWithGoogleRedirect();
  }, []);

  const clearAuthError = useCallback(() => {
    setAuthError(null);
  }, []);

  const logout = useCallback(async () => {
    await signOutUser();
  }, []);

  const saveDesignPreferences = useCallback(
    async (designJson: string) => {
      if (!user) return;
      const safeJson = designJson.slice(0, LIMITS.designJsonMax);
      const path = `users/${user.uid}/profile/settings`;
      try {
        await trackWrite(() =>
          updateDoc(doc(db, 'users', user.uid, 'profile', 'settings'), {
            designJson: safeJson,
            updatedAt: serverTimestamp(),
          })
        );
      } catch {
        try {
          await trackWrite(() =>
            setDoc(doc(db, 'users', user.uid, 'profile', 'settings'), {
              ownerId: user.uid,
              displayName: (user.displayName || 'Mi Pizarra').slice(0, 100),
              theme: themeMode,
              defaultTemplate: 'dots',
              pencilOnlyDefault: false,
              seeded: true,
              designJson: safeJson,
              updatedAt: serverTimestamp(),
            })
          );
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, path);
        }
      }
    },
    [user, themeMode, trackWrite]
  );

  const createFolder = useCallback(
    async (name: string, color: string, kind: Folder['kind'] = 'custom', styleJson?: string) => {
      if (!user) return null;
      const cleanName = name.trim().slice(0, LIMITS.folderNameMax);
      if (!cleanName) return null;
      const id = makeSafeId('folder');
      const data: Folder = {
        id,
        ownerId: user.uid,
        name: cleanName,
        color: color.slice(0, 20),
        kind,
        order: folders.length,
        ...(styleJson ? { styleJson: styleJson.slice(0, LIMITS.folderStyleJsonMax) } : {}),
      };
      try {
        await trackWrite(() =>
          setDoc(doc(db, 'users', user.uid, 'folders', id), {
            ...data,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          })
        );
        return data;
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `users/${user.uid}/folders/${id}`);
      }
    },
    [user, folders.length, trackWrite]
  );

  const updateFolder = useCallback(
    async (folderId: string, patch: Partial<Pick<Folder, 'name' | 'color' | 'styleJson' | 'order'>>) => {
      if (!user) return;
      const safeId = sanitizeId(folderId);
      const cleaned: Record<string, unknown> = { updatedAt: serverTimestamp() };
      if (patch.name !== undefined) {
        const cleanName = patch.name.trim().slice(0, LIMITS.folderNameMax);
        if (cleanName) cleaned.name = cleanName;
      }
      if (patch.color !== undefined) cleaned.color = patch.color.slice(0, 20);
      if (patch.order !== undefined) cleaned.order = Math.min(9999, Math.max(0, Math.round(patch.order)));
      if (patch.styleJson !== undefined) cleaned.styleJson = patch.styleJson.slice(0, LIMITS.folderStyleJsonMax);
      try {
        await trackWrite(() =>
          updateDoc(doc(db, 'users', user.uid, 'folders', safeId), cleaned)
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}/folders/${safeId}`);
      }
    },
    [user, trackWrite]
  );

  const deleteFolder = useCallback(
    async (folderId: string) => {
      if (!user) return;
      try {
        await trackWrite(() =>
          deleteDoc(doc(db, 'users', user.uid, 'folders', folderId))
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `users/${user.uid}/folders/${folderId}`);
      }
    },
    [user, trackWrite]
  );

  const ensurePage = useCallback(
    async (params: {
      id: string;
      title: string;
      kind: PageKind;
      dateKey: string;
      folderId?: string;
      template?: PaperTemplate;
    }): Promise<AgendaPage | null> => {
      if (!user) return null;
      const safeId = sanitizeId(params.id);
      const existing = pages.find((p) => p.id === safeId);
      if (existing) return existing;

      const data: AgendaPage = {
        id: safeId,
        ownerId: user.uid,
        title: params.title.slice(0, LIMITS.pageTitleMax),
        folderId: (params.folderId || folders[0]?.id || 'folder-personal').slice(0, LIMITS.idMax),
        kind: params.kind,
        dateKey: params.dateKey.slice(0, 20),
        template: params.template || 'dots',
        tags: [],
        contentText: '',
        pinned: false,
      };
      try {
        await setDoc(doc(db, 'users', user.uid, 'pages', safeId), {
          ...data,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        return data;
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `users/${user.uid}/pages/${safeId}`);
      }
    },
    [user, pages, folders]
  );

  const createNotePage = useCallback(
    async (title: string, folderId: string, template: PaperTemplate = 'dots', tags: string[] = []) => {
      if (!user) return null;
      const id = makeSafeId('note');
      const data: AgendaPage = {
        id,
        ownerId: user.uid,
        title: (title.trim() || 'Nueva página').slice(0, LIMITS.pageTitleMax),
        folderId: sanitizeId(folderId || folders[0]?.id || 'folder-personal'),
        kind: 'note',
        dateKey: todayKey(),
        template,
        tags: tags.slice(0, LIMITS.maxTags),
        contentText: '',
        pinned: false,
      };
      try {
        await setDoc(doc(db, 'users', user.uid, 'pages', id), {
          ...data,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        return data;
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `users/${user.uid}/pages/${id}`);
      }
    },
    [user, folders]
  );

  const updatePage = useCallback(
    async (
      pageId: string,
      patch: Partial<Pick<AgendaPage, 'title' | 'folderId' | 'template' | 'tags' | 'contentText' | 'pinned'>>
    ) => {
      if (!user) return;
      const safeId = sanitizeId(pageId);
      const cleaned: Record<string, unknown> = { updatedAt: serverTimestamp() };
      if (patch.title !== undefined) cleaned.title = patch.title.slice(0, LIMITS.pageTitleMax);
      if (patch.folderId !== undefined) cleaned.folderId = sanitizeId(patch.folderId);
      if (patch.template !== undefined) cleaned.template = patch.template;
      if (patch.tags !== undefined) cleaned.tags = patch.tags.slice(0, LIMITS.maxTags);
      if (patch.contentText !== undefined) cleaned.contentText = patch.contentText.slice(0, LIMITS.contentTextMax);
      if (patch.pinned !== undefined) cleaned.pinned = patch.pinned;

      const exists = pages.some((p) => p.id === safeId);
      try {
        if (exists) {
          await trackWrite(() =>
            updateDoc(doc(db, 'users', user.uid, 'pages', safeId), cleaned)
          );
        } else {
          const isDailyId = safeId.startsWith('day-');
          const dk = isDailyId
            ? safeId.slice(4, 14)
            : safeId.startsWith('month-')
            ? safeId.slice(6)
            : todayKey();
          const fallbackTitle = isDailyId
            ? formatLongDateEs(dk)
            : safeId.startsWith('week-')
            ? `Semana ${dk}`
            : safeId.startsWith('month-')
            ? `Mes ${dk}`
            : safeId;
          await trackWrite(() =>
            setDoc(doc(db, 'users', user.uid, 'pages', safeId), {
              id: safeId,
              ownerId: user.uid,
              title: (patch.title || fallbackTitle).slice(0, LIMITS.pageTitleMax),
              folderId: sanitizeId(patch.folderId || folders[0]?.id || 'folder-personal'),
              kind: safeId.startsWith('month-') ? 'monthly' : safeId.startsWith('week-') ? 'weekly' : isDailyId ? 'daily' : 'note',
              dateKey: dk,
              template: patch.template || 'dots',
              tags: (patch.tags || []).slice(0, LIMITS.maxTags),
              contentText: (patch.contentText || '').slice(0, LIMITS.contentTextMax),
              pinned: patch.pinned || false,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            })
          );
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}/pages/${safeId}`);
      }
    },
    [user, pages, folders, trackWrite]
  );

  const deletePage = useCallback(
    async (pageId: string) => {
      if (!user) return;
      try {
        await trackWrite(() =>
          deleteDoc(doc(db, 'users', user.uid, 'pages', sanitizeId(pageId)))
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `users/${user.uid}/pages/${pageId}`);
      }
    },
    [user, trackWrite]
  );

  const addBlock = useCallback(
    async (input: Omit<CanvasBlock, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => {
      if (!user) return null;
      const id = makeSafeId('blk');
      const data: CanvasBlock = {
        ...input,
        id,
        ownerId: user.uid,
        pageId: sanitizeId(input.pageId),
        dateKey: input.dateKey.slice(0, 20),
        title: input.title.slice(0, LIMITS.blockTitleMax),
        content: input.content.slice(0, LIMITS.blockContentMax),
        meta: input.meta.slice(0, LIMITS.blockMetaMax),
        color: input.color.slice(0, 32),
        x: Math.min(96, Math.max(0, Number(input.x.toFixed(2)))),
        y: Math.min(96, Math.max(0, Number(input.y.toFixed(2)))),
        w: Math.min(100, Math.max(4, Number(input.w.toFixed(2)))),
        h: Math.min(100, Math.max(4, Number(input.h.toFixed(2)))),
        zIndex: Math.min(10000, Math.max(0, Math.round(input.zIndex))),
        rotation: Math.min(180, Math.max(-180, Number(input.rotation.toFixed(1)))),
      };
      try {
        await trackWrite(() =>
          setDoc(doc(db, 'users', user.uid, 'blocks', id), {
            ...data,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          })
        );
        return data;
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `users/${user.uid}/blocks/${id}`);
      }
    },
    [user, trackWrite]
  );

  const updateBlock = useCallback(
    async (
      blockId: string,
      patch: Partial<Omit<CanvasBlock, 'id' | 'ownerId' | 'pageId' | 'createdAt' | 'updatedAt'>>
    ) => {
      if (!user) return;
      const cleaned: Record<string, unknown> = { updatedAt: serverTimestamp() };
      if (patch.x !== undefined) cleaned.x = Math.min(96, Math.max(0, Number(patch.x.toFixed(2))));
      if (patch.y !== undefined) cleaned.y = Math.min(96, Math.max(0, Number(patch.y.toFixed(2))));
      if (patch.w !== undefined) cleaned.w = Math.min(100, Math.max(4, Number(patch.w.toFixed(2))));
      if (patch.h !== undefined) cleaned.h = Math.min(100, Math.max(4, Number(patch.h.toFixed(2))));
      if (patch.zIndex !== undefined) cleaned.zIndex = Math.min(10000, Math.max(0, Math.round(patch.zIndex)));
      if (patch.rotation !== undefined) cleaned.rotation = Math.min(180, Math.max(-180, Number(patch.rotation.toFixed(1))));
      if (patch.color !== undefined) cleaned.color = patch.color.slice(0, 32);
      if (patch.title !== undefined) cleaned.title = patch.title.slice(0, LIMITS.blockTitleMax);
      if (patch.content !== undefined) cleaned.content = patch.content.slice(0, LIMITS.blockContentMax);
      if (patch.meta !== undefined) cleaned.meta = patch.meta.slice(0, LIMITS.blockMetaMax);

      try {
        await trackWrite(() =>
          updateDoc(doc(db, 'users', user.uid, 'blocks', sanitizeId(blockId)), cleaned)
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}/blocks/${blockId}`);
      }
    },
    [user, trackWrite]
  );

  const deleteBlock = useCallback(
    async (blockId: string) => {
      if (!user) return;
      try {
        await trackWrite(() =>
          deleteDoc(doc(db, 'users', user.uid, 'blocks', sanitizeId(blockId)))
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `users/${user.uid}/blocks/${blockId}`);
      }
    },
    [user, trackWrite]
  );

  const duplicateBlock = useCallback(
    async (block: CanvasBlock, targetPageId?: string, targetDateKey?: string) => {
      return addBlock({
        pageId: targetPageId || block.pageId,
        dateKey: targetDateKey || block.dateKey,
        type: block.type,
        x: Math.min(82, block.x + 3),
        y: Math.min(82, block.y + 3),
        w: block.w,
        h: block.h,
        zIndex: block.zIndex + 1,
        rotation: block.rotation,
        color: block.color,
        title: block.title,
        content: block.content,
        meta: block.meta,
      });
    },
    [addBlock]
  );

  const saveStroke = useCallback(
    async (stroke: Omit<Stroke, 'ownerId' | 'createdAt'>) => {
      if (!user) return;
      const safeId = sanitizeId(stroke.id);
      if (!stroke.points || stroke.points.length > LIMITS.strokePointsMax) return;
      try {
        await trackWrite(() =>
          setDoc(doc(db, 'users', user.uid, 'strokes', safeId), {
            id: safeId,
            ownerId: user.uid,
            pageId: sanitizeId(stroke.pageId),
            tool: stroke.tool,
            color: stroke.color.slice(0, 32),
            width: Math.min(60, Math.max(0.5, Number(stroke.width.toFixed(2)))),
            opacity: Math.min(1, Math.max(0.05, Number(stroke.opacity.toFixed(2)))),
            points: stroke.points,
            createdAt: serverTimestamp(),
          })
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `users/${user.uid}/strokes/${safeId}`);
      }
    },
    [user, trackWrite]
  );

  const deleteStroke = useCallback(
    async (strokeId: string) => {
      if (!user) return;
      try {
        await trackWrite(() =>
          deleteDoc(doc(db, 'users', user.uid, 'strokes', sanitizeId(strokeId)))
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `users/${user.uid}/strokes/${strokeId}`);
      }
    },
    [user, trackWrite]
  );

  const clearPageStrokes = useCallback(
    async (strokesList: Stroke[]) => {
      if (!user || strokesList.length === 0) return;
      try {
        await trackWrite(async () => {
          const chunkSize = 400;
          for (let i = 0; i < strokesList.length; i += chunkSize) {
            const batch = writeBatch(db);
            strokesList.slice(i, i + chunkSize).forEach((s) => {
              batch.delete(doc(db, 'users', user.uid, 'strokes', sanitizeId(s.id)));
            });
            await batch.commit();
          }
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `users/${user.uid}/strokes`);
      }
    },
    [user, trackWrite]
  );

  const clearDayData = useCallback(
    async (dateKey: string, includeReminders = false) => {
      if (!user || !dateKey) return;
      const uid = user.uid;
      const safeKey = sanitizeId(dateKey);
      const dayPageIds = Array.from(
        new Set([
          `day-${safeKey}`,
          ...pages
            .filter((p) => p.kind === 'daily' && p.dateKey === dateKey)
            .map((p) => p.id),
        ])
      );

      try {
        await trackWrite(async () => {
          // Clear text on daily pages for that date
          for (const pid of dayPageIds) {
            const exists = pages.find((p) => p.id === pid);
            if (exists) {
              await updateDoc(doc(db, 'users', uid, 'pages', sanitizeId(pid)), {
                contentText: '',
                updatedAt: serverTimestamp(),
              });
            }
          }

          // Delete blocks tied to those daily pages or directly dated on dateKey
          const blocksToDelete = blocks.filter(
            (b) => dayPageIds.includes(b.pageId)
          );
          if (blocksToDelete.length > 0) {
            const batch = writeBatch(db);
            blocksToDelete.slice(0, 400).forEach((b) => {
              batch.delete(doc(db, 'users', uid, 'blocks', sanitizeId(b.id)));
            });
            await batch.commit();
          }

          // Delete strokes for every daily sheet on that date
          for (const pid of dayPageIds) {
            const q = query(
              collection(db, 'users', uid, 'strokes'),
              where('ownerId', '==', uid),
              where('pageId', '==', sanitizeId(pid)),
              limit(300)
            );
            const snap = await getDocs(q);
            if (!snap.empty) {
              const batch = writeBatch(db);
              snap.docs.forEach((d) => batch.delete(d.ref));
              await batch.commit();
            }
          }

          // Optionally delete reminders on that date
          if (includeReminders) {
            const remsToDelete = reminders.filter((r) => r.dueDate === dateKey);
            if (remsToDelete.length > 0) {
              const batch = writeBatch(db);
              remsToDelete.slice(0, 400).forEach((r) => {
                batch.delete(doc(db, 'users', uid, 'reminders', sanitizeId(r.id)));
              });
              await batch.commit();
            }
          }
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `users/${uid}/pages/day-${safeKey}`);
      }
    },
    [user, pages, blocks, reminders, trackWrite]
  );

  const addReminder = useCallback(
    async (input: Omit<Reminder, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => {
      if (!user) return null;
      const id = makeSafeId('rem');
      const data: Reminder = {
        ...input,
        id,
        ownerId: user.uid,
        title: input.title.trim().slice(0, LIMITS.reminderTitleMax),
        notes: input.notes.slice(0, LIMITS.reminderNotesMax),
        dueDate: input.dueDate.slice(0, 16),
        dueTime: input.dueTime.slice(0, 10),
        tags: input.tags.slice(0, LIMITS.maxTags),
      };
      if (!data.title) return null;
      try {
        await trackWrite(() =>
          setDoc(doc(db, 'users', user.uid, 'reminders', id), {
            ...data,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          })
        );
        return data;
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `users/${user.uid}/reminders/${id}`);
      }
    },
    [user, trackWrite]
  );

  const updateReminder = useCallback(
    async (id: string, patch: Partial<Omit<Reminder, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>>) => {
      if (!user) return;
      const cleaned: Record<string, unknown> = { updatedAt: serverTimestamp() };
      if (patch.title !== undefined) cleaned.title = patch.title.slice(0, LIMITS.reminderTitleMax);
      if (patch.notes !== undefined) cleaned.notes = patch.notes.slice(0, LIMITS.reminderNotesMax);
      if (patch.dueDate !== undefined) cleaned.dueDate = patch.dueDate.slice(0, 16);
      if (patch.dueTime !== undefined) cleaned.dueTime = patch.dueTime.slice(0, 10);
      if (patch.priority !== undefined) cleaned.priority = patch.priority;
      if (patch.category !== undefined) cleaned.category = patch.category;
      if (patch.repeat !== undefined) cleaned.repeat = patch.repeat;
      if (patch.completed !== undefined) cleaned.completed = patch.completed;
      if (patch.tags !== undefined) cleaned.tags = patch.tags.slice(0, LIMITS.maxTags);

      try {
        await trackWrite(() =>
          updateDoc(doc(db, 'users', user.uid, 'reminders', sanitizeId(id)), cleaned)
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}/reminders/${id}`);
      }
    },
    [user, trackWrite]
  );

  const deleteReminder = useCallback(
    async (id: string) => {
      if (!user) return;
      try {
        await trackWrite(() =>
          deleteDoc(doc(db, 'users', user.uid, 'reminders', sanitizeId(id)))
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `users/${user.uid}/reminders/${id}`);
      }
    },
    [user, trackWrite]
  );

  const saveCustomTemplate = useCallback(
    async (tpl: Omit<CustomTemplate, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => {
      if (!user) return null;
      const id = makeSafeId('tpl');
      const data: CustomTemplate = {
        ...tpl,
        id,
        ownerId: user.uid,
        name: tpl.name.trim().slice(0, LIMITS.templateNameMax),
        sectionsText: tpl.sectionsText.slice(0, LIMITS.templateSectionsMax),
        accentColor: tpl.accentColor.slice(0, 20),
      };
      if (!data.name) return null;
      try {
        await trackWrite(() =>
          setDoc(doc(db, 'users', user.uid, 'templates', id), {
            ...data,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          })
        );
        return data;
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `users/${user.uid}/templates/${id}`);
      }
    },
    [user, trackWrite]
  );

  const deleteCustomTemplate = useCallback(
    async (id: string) => {
      if (!user) return;
      try {
        await trackWrite(() =>
          deleteDoc(doc(db, 'users', user.uid, 'templates', sanitizeId(id)))
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `users/${user.uid}/templates/${id}`);
      }
    },
    [user, trackWrite]
  );

  const copyDayToClipboard = useCallback(
    (sourceDateKey: string) => {
      const summary = getDaySummary(sourceDateKey, pages, blocks);
      const dayRems = reminders.filter((r) => r.dueDate === sourceDateKey);
      const payload: DayClipboard = {
        sourceDateKey,
        text: summary.writtenText,
        checklistItems: summary.checklistItems.map((it) => ({ text: it.text, done: false })),
        reminders: dayRems.map((r) => ({
          title: r.title,
          notes: r.notes,
          dueTime: r.dueTime,
          priority: r.priority,
          category: r.category,
        })),
        blocks: summary.floatingBlocks.map(({ id: _i, ownerId: _o, pageId: _p, dateKey: _d, createdAt: _c, updatedAt: _u, ...rest }) => rest),
      };
      setDayClipboard(payload);
      try {
        localStorage.setItem('vela-day-clipboard', JSON.stringify(payload));
      } catch {
        // ignore storage quota errors
      }
      // Also push plain text to system clipboard for convenience
      const textParts: string[] = [];
      if (payload.text) textParts.push(payload.text);
      if (payload.checklistItems.length > 0) {
        textParts.push(payload.checklistItems.map((c) => `[ ] ${c.text}`).join('\n'));
      }
      if (payload.reminders.length > 0) {
        textParts.push(payload.reminders.map((r) => `${r.dueTime ? `${r.dueTime} · ` : ''}${r.title}`).join('\n'));
      }
      if (textParts.length > 0) {
        navigator.clipboard?.writeText(textParts.join('\n\n')).catch(() => {});
      }
    },
    [pages, blocks, reminders]
  );

  const clearDayClipboard = useCallback(() => {
    setDayClipboard(null);
    try {
      localStorage.removeItem('vela-day-clipboard');
    } catch {
      // ignore
    }
  }, []);

  const pasteDayClipboard = useCallback(
    async (targetDateKey: string, targetPageId?: string): Promise<boolean> => {
      if (!user || !dayClipboard) return false;
      const pid = sanitizeId(targetPageId || `day-${targetDateKey}`);
      const isDailyTarget = pid.startsWith('day-');

      // 1. Append written text
      if (dayClipboard.text.trim()) {
        const existingPage = pages.find((p) => p.id === pid);
        const current = (existingPage?.contentText || '').trim();
        const combined = current ? `${current}\n\n${dayClipboard.text.trim()}` : dayClipboard.text.trim();
        await updatePage(pid, { contentText: combined.slice(0, LIMITS.contentTextMax) });
      }

      // 2. Append checklist items (inline for daily, floating checklist for week/month/notebook)
      if (dayClipboard.checklistItems.length > 0) {
        if (isDailyTarget) {
          const existingInline = blocks.find(
            (b) => b.pageId === pid && b.meta === INLINE_CHECKLIST_META
          );
          const appended = serializeChecklistItems(dayClipboard.checklistItems.map((it, idx) => ({ id: `p-${idx}`, text: it.text, done: false })));
          if (existingInline) {
            const next = existingInline.content.trim()
              ? `${existingInline.content.trim()}\n${appended}`
              : appended;
            await updateBlock(existingInline.id, { content: next });
          } else {
            await addBlock({
              pageId: pid,
              dateKey: targetDateKey,
              type: 'checklist',
              x: 4,
              y: 4,
              w: 30,
              h: 24,
              zIndex: 1,
              rotation: 0,
              color: '#FFFFFF',
              title: 'Lista del día',
              content: appended,
              meta: INLINE_CHECKLIST_META,
            });
          }
        } else {
          await addBlock({
            pageId: pid,
            dateKey: targetDateKey,
            type: 'checklist',
            x: 12,
            y: 14,
            w: 32,
            h: 28,
            zIndex: blocks.filter((b) => b.pageId === pid).length + 10,
            rotation: 0,
            color: '#EFF2EC',
            title: `Lista de ${dayClipboard.sourceDateKey}`,
            content: serializeChecklistItems(dayClipboard.checklistItems.map((it, idx) => ({ id: `p-${idx}`, text: it.text, done: false }))),
            meta: '',
          });
        }
      }

      // 3. Copy reminders to targetDateKey
      if (dayClipboard.reminders.length > 0 && /^\d{4}-\d{2}-\d{2}$/.test(targetDateKey)) {
        for (const r of dayClipboard.reminders) {
          await addReminder({
            title: r.title,
            notes: r.notes,
            dueDate: targetDateKey,
            dueTime: r.dueTime,
            priority: r.priority,
            category: r.category,
            repeat: 'none',
            completed: false,
            tags: [],
          });
        }
      }

      // 4. Copy floating blocks (notes, images, stickers, links)
      for (const blk of dayClipboard.blocks) {
        await addBlock({
          ...blk,
          pageId: pid,
          dateKey: targetDateKey,
          x: Math.min(82, blk.x + 2),
          y: Math.min(82, blk.y + 2),
        });
      }

      return true;
    },
    [user, dayClipboard, pages, blocks, updatePage, updateBlock, addBlock, addReminder]
  );

  const value: AgendaContextValue = {
    user,
    authReady,
    dataLoading,
    accessDenied,
    profile,
    folders,
    pages,
    blocks,
    reminders,
    customTemplates,
    theme: resolvedTheme,
    setThemeMode,
    toggleTheme,
    login,
    loginWithRedirect,
    authError,
    clearAuthError,
    logout,
    createFolder,
    updateFolder,
    deleteFolder,
    saveDesignPreferences,
    ensurePage,
    createNotePage,
    updatePage,
    deletePage,
    addBlock,
    updateBlock,
    deleteBlock,
    duplicateBlock,
    clipboardBlock,
    setClipboardBlock,
    dayClipboard,
    copyDayToClipboard,
    pasteDayClipboard,
    clearDayClipboard,
    saveStroke,
    deleteStroke,
    clearPageStrokes,
    addReminder,
    updateReminder,
    deleteReminder,
    saveCustomTemplate,
    deleteCustomTemplate,
    lastSyncedAt,
    syncState,
    syncError,
    clearDayData,
  };

  return <AgendaContext.Provider value={value}>{children}</AgendaContext.Provider>;
};

export function useAgenda() {
  const ctx = useContext(AgendaContext);
  if (!ctx) throw new Error('useAgenda must be used inside AgendaProvider');
  return ctx;
}

/**
 * Real-time stroke listener scoped to a single spread/page.
 * Strokes written on iPad appear immediately on Windows via Firestore onSnapshot.
 */
export function usePageStrokes(pageId: string) {
  const { user, authReady } = useAgenda();
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const uid = user?.uid;

  useEffect(() => {
    if (!authReady || !uid || !pageId) {
      setStrokes([]);
      return;
    }
    const safePageId = sanitizeId(pageId);
    const path = `users/${uid}/strokes`;
    const q = query(
      collection(db, 'users', uid, 'strokes'),
      where('ownerId', '==', uid),
      where('pageId', '==', safePageId),
      limit(300)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => d.data() as Stroke);
        list.sort((a, b) => {
          const ta = (a.createdAt as { toMillis?: () => number } | undefined)?.toMillis?.() ?? 0;
          const tb = (b.createdAt as { toMillis?: () => number } | undefined)?.toMillis?.() ?? 0;
          return ta - tb;
        });
        setStrokes(list);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, path)
    );
    return unsub;
  }, [authReady, uid, pageId]);

  return strokes;
}
