import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  getCountFromServer,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Timestamp,
} from 'firebase/firestore';
import {
  ShieldCheck,
  Users,
  LogIn,
  LogOut,
  Activity,
  RefreshCw,
  Search,
  Download,
  Lock,
  ShieldAlert,
  BarChart3,
  FilePlus2,
  Trash2,
} from 'lucide-react';
import { createSafeId, db, handleFirestoreError, OperationType, sanitizeString } from '../../firebase';
import { useAuth, type UserProfile } from '../../contexts/AuthContext';
import { useToast } from '../common/ToastContext';

interface AuthEventDoc {
  id: string;
  uid: string;
  userEmail: string;
  displayName: string;
  eventType: 'login' | 'logout';
  provider: string;
  userAgent: string;
  createdAt?: Timestamp | null;
}

interface InspectionLogDoc {
  id: string;
  uid: string;
  userEmail: string;
  displayName: string;
  moduleId: string;
  action: string;
  details: string;
  createdAt?: Timestamp | null;
}

interface AdminContentDoc {
  id: string;
  contentType: 'announcement' | 'mcq' | 'challenge';
  title: string;
  topic: string;
  body: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  published: boolean;
  authorUid: string;
  createdAt?: Timestamp | null;
}

function formatTs(ts?: Timestamp | null): string {
  if (!ts) return '—';
  try {
    return ts.toDate().toLocaleString([], {
      month: 'short',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  } catch {
    return '—';
  }
}

function shortBrowser(ua: string): string {
  if (!ua) return 'Browser';
  if (ua.includes('Edg/')) return 'Edge';
  if (ua.includes('Chrome/')) return 'Chrome';
  if (ua.includes('Firefox/')) return 'Firefox';
  if (ua.includes('Safari/')) return 'Safari';
  return ua.slice(0, 24);
}

const MODULE_OPTIONS = [
  'all',
  'arrays',
  'strings',
  'stack',
  'queue',
  'linked-list',
  'trees',
  'graphs',
  'heap',
  'hashing',
  'trie',
  'segment-tree',
  'fenwick-tree',
  'dsu',
  'sorting',
  'searching',
  'recursion',
  'dp',
  'greedy',
  'memory-lab',
  'race-arena',
  'dry-run',
  'debug-arena',
  'puzzle-arena',
  'playground',
  'placement',
  'ai-hub',
  'mock-interview',
  'roadmap',
  'gamification',
  'battle',
  'profile',
  'student-dashboard',
  'dashboard',
  'settings',
];

export const AdminDashboardView: React.FC = () => {
  const { authReady, user, isAdmin, loginWithGoogle, authBusy } = useAuth();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<'users' | 'auth' | 'inspections' | 'analytics' | 'cms'>('users');
  const [searchQuery, setSearchQuery] = useState('');
  const [authFilter, setAuthFilter] = useState<'all' | 'login' | 'logout'>('all');
  const [moduleFilter, setModuleFilter] = useState<string>('all');

  const [usersList, setUsersList] = useState<UserProfile[]>([]);
  const [authEvents, setAuthEvents] = useState<AuthEventDoc[]>([]);
  const [inspectionLogs, setInspectionLogs] = useState<InspectionLogDoc[]>([]);
  const [cmsItems, setCmsItems] = useState<AdminContentDoc[]>([]);
  const [counts, setCounts] = useState({
    totalUsers: 0,
    onlineUsers: 0,
    totalLogins: 0,
    totalLogouts: 0,
    totalInspections: 0,
  });
  const [loading, setLoading] = useState(false);
  const [actionMsg, setActionMsg] = useState<string | null>(null);

  // CMS Form State
  const [cmsType, setCmsType] = useState<'announcement' | 'mcq' | 'challenge'>('announcement');
  const [cmsTitle, setCmsTitle] = useState('');
  const [cmsTopic, setCmsTopic] = useState('graphs');
  const [cmsDifficulty, setCmsDifficulty] = useState<'Easy' | 'Medium' | 'Hard'>('Medium');
  const [cmsBody, setCmsBody] = useState('');
  const [cmsSaving, setCmsSaving] = useState(false);

  const loadCounts = useCallback(async () => {
    if (!authReady || !user || !isAdmin) return;
    try {
      const [uCount, onlineCount, loginCount, logoutCount, inspCount] = await Promise.all([
        getCountFromServer(collection(db, 'users')),
        getCountFromServer(query(collection(db, 'users'), where('status', '==', 'online'))),
        getCountFromServer(query(collection(db, 'authEvents'), where('eventType', '==', 'login'))),
        getCountFromServer(query(collection(db, 'authEvents'), where('eventType', '==', 'logout'))),
        getCountFromServer(collection(db, 'inspectionLogs')),
      ]);
      setCounts({
        totalUsers: uCount.data().count,
        onlineUsers: onlineCount.data().count,
        totalLogins: loginCount.data().count,
        totalLogouts: logoutCount.data().count,
        totalInspections: inspCount.data().count,
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'admin_aggregate_counts');
    }
  }, [authReady, user, isAdmin]);

  const loadCms = useCallback(async () => {
    if (!authReady || !user || !isAdmin) return;
    try {
      const snap = await getDocs(
        query(collection(db, 'adminContent'), orderBy('createdAt', 'desc'), limit(40)),
      );
      setCmsItems(
        snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AdminContentDoc, 'id'>) })),
      );
    } catch {
      // May be empty or unavailable on initial load
    }
  }, [authReady, user, isAdmin]);

  const manualRefresh = useCallback(async () => {
    if (!authReady || !user || !isAdmin) return;
    setLoading(true);
    try {
      await Promise.all([loadCounts(), loadCms()]);
      const [uSnap, aSnap, iSnap] = await Promise.all([
        getDocs(query(collection(db, 'users'), orderBy('lastLoginAt', 'desc'), limit(50))),
        getDocs(query(collection(db, 'authEvents'), orderBy('createdAt', 'desc'), limit(60))),
        getDocs(query(collection(db, 'inspectionLogs'), orderBy('createdAt', 'desc'), limit(80))),
      ]);
      setUsersList(uSnap.docs.map((d) => d.data() as UserProfile));
      setAuthEvents(aSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AuthEventDoc, 'id'>) })));
      setInspectionLogs(
        iSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<InspectionLogDoc, 'id'>) })),
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'admin_manual_refresh');
    } finally {
      setLoading(false);
    }
  }, [authReady, user, isAdmin, loadCounts, loadCms]);

  useEffect(() => {
    if (!authReady || !user || !isAdmin) return;
    void loadCounts();
    void loadCms();

    const unsubUsers = onSnapshot(
      query(collection(db, 'users'), orderBy('lastLoginAt', 'desc'), limit(50)),
      (snap) => {
        setUsersList(snap.docs.map((d) => d.data() as UserProfile));
        void loadCounts();
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'users'),
    );

    const unsubAuth = onSnapshot(
      query(collection(db, 'authEvents'), orderBy('createdAt', 'desc'), limit(60)),
      (snap) => {
        setAuthEvents(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AuthEventDoc, 'id'>) })),
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'authEvents'),
    );

    const unsubInsp = onSnapshot(
      query(collection(db, 'inspectionLogs'), orderBy('createdAt', 'desc'), limit(80)),
      (snap) => {
        setInspectionLogs(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<InspectionLogDoc, 'id'>) })),
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'inspectionLogs'),
    );

    return () => {
      unsubUsers();
      unsubAuth();
      unsubInsp();
    };
  }, [authReady, user, isAdmin, loadCounts, loadCms]);

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return usersList;
    return usersList.filter(
      (u) =>
        u.displayName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.status.toLowerCase().includes(q),
    );
  }, [usersList, searchQuery]);

  const filteredAuthEvents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return authEvents.filter((ev) => {
      if (authFilter !== 'all' && ev.eventType !== authFilter) return false;
      if (!q) return true;
      return (
        ev.displayName.toLowerCase().includes(q) ||
        ev.userEmail.toLowerCase().includes(q) ||
        ev.eventType.toLowerCase().includes(q)
      );
    });
  }, [authEvents, authFilter, searchQuery]);

  const filteredInspections = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return inspectionLogs.filter((log) => {
      if (moduleFilter !== 'all' && log.moduleId !== moduleFilter) return false;
      if (!q) return true;
      return (
        log.displayName.toLowerCase().includes(q) ||
        log.userEmail.toLowerCase().includes(q) ||
        log.action.toLowerCase().includes(q) ||
        log.details.toLowerCase().includes(q) ||
        log.moduleId.toLowerCase().includes(q)
      );
    });
  }, [inspectionLogs, moduleFilter, searchQuery]);

  const moduleBreakdown = useMemo(() => {
    const map: Record<string, number> = {};
    for (const log of inspectionLogs) {
      map[log.moduleId] = (map[log.moduleId] || 0) + 1;
    }
    return Object.entries(map)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10);
  }, [inspectionLogs]);

  async function handleToggleAdminRole(target: UserProfile) {
    if (!user || target.uid === user.uid) return;
    const nextRole = target.role === 'admin' ? 'user' : 'admin';
    setActionMsg(null);
    try {
      await updateDoc(doc(db, 'users', target.uid), {
        role: nextRole,
        updatedAt: serverTimestamp(),
      });
      if (nextRole === 'admin') {
        await setDoc(doc(db, 'admins', target.uid), {
          uid: target.uid,
          email: target.email,
          grantedBy: user.uid,
          createdAt: serverTimestamp(),
        });
      } else {
        await deleteDoc(doc(db, 'admins', target.uid));
      }
      setActionMsg(`Updated ${target.displayName}'s role to ${nextRole}.`);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${target.uid}`);
    }
  }

  async function handleSaveCmsItem(e: React.FormEvent) {
    e.preventDefault();
    if (!user || !cmsTitle.trim() || !cmsBody.trim()) {
      showToast('Missing fields', 'Enter both title and content body.', 'warning');
      return;
    }
    setCmsSaving(true);
    try {
      const id = createSafeId('cms');
      await setDoc(doc(db, 'adminContent', id), {
        contentType: cmsType,
        title: sanitizeString(cmsTitle, 140, 'Untitled'),
        topic: sanitizeString(cmsTopic, 60, 'general'),
        difficulty: cmsDifficulty,
        body: sanitizeString(cmsBody, 2000, ''),
        published: true,
        authorUid: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setCmsTitle('');
      setCmsBody('');
      await loadCms();
      showToast('Published CMS item', `Saved ${cmsType} to Firestore.`, 'success');
    } catch (err) {
      showToast('CMS write failed', err instanceof Error ? err.message : 'Unable to save item.', 'error');
    } finally {
      setCmsSaving(false);
    }
  }

  async function handleDeleteCmsItem(itemId: string) {
    try {
      await deleteDoc(doc(db, 'adminContent', itemId));
      setCmsItems((prev) => prev.filter((item) => item.id !== itemId));
      showToast('CMS item deleted', itemId, 'info');
    } catch (err) {
      showToast('Delete failed', err instanceof Error ? err.message : 'Unable to delete item.', 'error');
    }
  }

  function handleExportCsv() {
    let rows: string[][] = [];
    let filename = 'dsa-visualizer-audit.csv';
    if (activeTab === 'users') {
      filename = 'users-report.csv';
      rows = [
        ['Name', 'Email', 'Role', 'Status', 'Logins', 'Logouts', 'Inspections', 'Last Login', 'Last Logout'],
        ...filteredUsers.map((u) => [
          u.displayName,
          u.email,
          u.role,
          u.status,
          String(u.loginCount),
          String(u.logoutCount),
          String(u.inspectionCount),
          formatTs(u.lastLoginAt),
          formatTs(u.lastLogoutAt),
        ]),
      ];
    } else if (activeTab === 'auth') {
      filename = 'login-logout-events.csv';
      rows = [
        ['Time', 'Event', 'Name', 'Email', 'Provider', 'Browser'],
        ...filteredAuthEvents.map((e) => [
          formatTs(e.createdAt),
          e.eventType.toUpperCase(),
          e.displayName,
          e.userEmail,
          e.provider,
          shortBrowser(e.userAgent),
        ]),
      ];
    } else {
      filename = 'inspection-logs.csv';
      rows = [
        ['Time', 'Name', 'Email', 'Module', 'Action', 'Details'],
        ...filteredInspections.map((l) => [
          formatTs(l.createdAt),
          l.displayName,
          l.userEmail,
          l.moduleId,
          l.action,
          l.details,
        ]),
      ];
    }
    const csv = rows
      .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  if (!authReady) {
    return (
      <div className="flex-1 flex items-center justify-center p-8">
        <p className="text-sm text-slate-500 dark:text-slate-400">Checking authentication...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex-1 flex items-center justify-center p-6">
        <div className="max-w-md w-full p-6 rounded-2xl border border-slate-200 dark:border-cyan-500/25 bg-white dark:bg-[#080e1f] text-center space-y-4">
          <Lock className="w-10 h-10 text-cyan-500 mx-auto" />
          <h1 className="font-display font-bold text-xl text-slate-900 dark:text-white">
            Admin Sign-In Required
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Sign in with your administrator Google account to inspect login, logout, analytics, and CMS records.
          </p>
          <button
            type="button"
            onClick={loginWithGoogle}
            disabled={authBusy}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold bg-cyan-600 hover:bg-cyan-500 text-white transition-colors cursor-pointer"
          >
            <LogIn className="w-4 h-4" />
            <span>Sign in with Google</span>
          </button>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="flex-1 flex items-center justify-center p-6">
        <div className="max-w-md w-full p-6 rounded-2xl border border-rose-500/30 bg-white dark:bg-[#080e1f] text-center space-y-3">
          <ShieldAlert className="w-10 h-10 text-rose-500 mx-auto" />
          <h1 className="font-display font-bold text-xl text-slate-900 dark:text-white">
            Administrator Access Only
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Signed in as <span className="font-mono">{user.email}</span>. Your account does not currently have admin privileges.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-cyan-500" />
            <h1 className="font-display font-bold text-2xl text-slate-900 dark:text-white">
              Admin Audit, Analytics & CMS
            </h1>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Monitor live authentication sessions, inspection trails, platform analytics, and custom learning content.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={manualRefresh}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-cyan-500 transition-colors cursor-pointer whitespace-nowrap"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-cyan-600 hover:bg-cyan-500 text-white transition-colors cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#080e1f]">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Total Users</span>
            <Users className="w-4 h-4 text-cyan-500" />
          </div>
          <div className="text-2xl font-mono font-bold text-slate-900 dark:text-white mt-1.5 tabular-nums">
            {counts.totalUsers}
          </div>
        </div>

        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#080e1f]">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Online Now</span>
            <span className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400">ACTIVE</span>
          </div>
          <div className="text-2xl font-mono font-bold text-emerald-600 dark:text-emerald-400 mt-1.5 tabular-nums">
            {counts.onlineUsers}
          </div>
        </div>

        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#080e1f]">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Total Logins</span>
            <LogIn className="w-4 h-4 text-blue-500" />
          </div>
          <div className="text-2xl font-mono font-bold text-blue-600 dark:text-blue-400 mt-1.5 tabular-nums">
            {counts.totalLogins}
          </div>
        </div>

        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#080e1f]">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Total Logouts</span>
            <LogOut className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl font-mono font-bold text-amber-600 dark:text-amber-400 mt-1.5 tabular-nums">
            {counts.totalLogouts}
          </div>
        </div>

        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#080e1f] col-span-2 md:col-span-1">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>All Inspections</span>
            <Activity className="w-4 h-4 text-purple-500" />
          </div>
          <div className="text-2xl font-mono font-bold text-purple-600 dark:text-purple-400 mt-1.5 tabular-nums">
            {counts.totalInspections}
          </div>
        </div>
      </div>

      {/* Tabs & Filters */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#080e1f] overflow-hidden">
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex flex-wrap p-1 gap-1 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            {[
              { id: 'users', label: `Users (${usersList.length})` },
              { id: 'auth', label: `Login/Logout (${authEvents.length})` },
              { id: 'inspections', label: `Inspections (${inspectionLogs.length})` },
              { id: 'analytics', label: 'Platform Analytics' },
              { id: 'cms', label: `Content CMS (${cmsItems.length})` },
            ].map((tabItem) => (
              <button
                key={tabItem.id}
                type="button"
                onClick={() => setActiveTab(tabItem.id as typeof activeTab)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  activeTab === tabItem.id
                    ? 'bg-cyan-600 text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {tabItem.label}
              </button>
            ))}
          </div>

          {(activeTab === 'users' || activeTab === 'auth' || activeTab === 'inspections') && (
            <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto flex-1 justify-end min-w-0">
              {activeTab === 'auth' && (
                <select
                  value={authFilter}
                  onChange={(e) => setAuthFilter(e.target.value as 'all' | 'login' | 'logout')}
                  aria-label="Filter auth event type"
                  className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200"
                >
                  <option value="all">All Events</option>
                  <option value="login">Logins Only</option>
                  <option value="logout">Logouts Only</option>
                </select>
              )}

              {activeTab === 'inspections' && (
                <select
                  value={moduleFilter}
                  onChange={(e) => setModuleFilter(e.target.value)}
                  aria-label="Filter module"
                  className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200"
                >
                  {MODULE_OPTIONS.map((m) => (
                    <option key={m} value={m}>
                      {m === 'all' ? 'All Modules' : m}
                    </option>
                  ))}
                </select>
              )}

              <div className="relative w-full sm:w-64">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter by user, email, action..."
                  aria-label="Search audit records"
                  className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-cyan-500"
                />
              </div>
            </div>
          )}
        </div>

        {actionMsg && (
          <div className="px-4 py-2 text-xs font-medium text-cyan-700 dark:text-cyan-300 bg-cyan-500/10 border-b border-cyan-500/20">
            {actionMsg}
          </div>
        )}

        {/* Data Tables & Analytics & CMS */}
        <div className="overflow-x-auto">
          {activeTab === 'users' && (
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-900/70 text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="py-3 px-4 font-semibold">User</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold text-right">Logins</th>
                  <th className="py-3 px-4 font-semibold text-right">Logouts</th>
                  <th className="py-3 px-4 font-semibold text-right">Inspections</th>
                  <th className="py-3 px-4 font-semibold">Last Login</th>
                  <th className="py-3 px-4 font-semibold">Last Logout</th>
                  <th className="py-3 px-4 font-semibold text-right">Role</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {filteredUsers.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-8 text-center text-slate-500 dark:text-slate-400">
                      No user accounts recorded yet.
                    </td>
                  </tr>
                ) : (
                  filteredUsers.map((u) => (
                    <tr key={u.uid} className="hover:bg-slate-50 dark:hover:bg-slate-900/40">
                      <td className="py-2.5 px-4">
                        <div className="font-medium text-slate-900 dark:text-white">{u.displayName}</div>
                        <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">{u.email}</div>
                      </td>
                      <td className="py-2.5 px-4">
                        <span
                          className={`font-mono font-semibold ${
                            u.status === 'online'
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {u.status === 'online' ? 'Online' : 'Offline'}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-blue-600 dark:text-blue-400">
                        {u.loginCount}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-amber-600 dark:text-amber-400">
                        {u.logoutCount}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-purple-600 dark:text-purple-400">
                        {u.inspectionCount}
                      </td>
                      <td className="py-2.5 px-4 font-mono text-slate-600 dark:text-slate-300 whitespace-nowrap">
                        {formatTs(u.lastLoginAt)}
                      </td>
                      <td className="py-2.5 px-4 font-mono text-slate-600 dark:text-slate-300 whitespace-nowrap">
                        {formatTs(u.lastLogoutAt)}
                      </td>
                      <td className="py-2.5 px-4 text-right">
                        {u.uid === user.uid ? (
                          <span className="font-mono font-semibold text-cyan-600 dark:text-cyan-400">
                            {u.role} (you)
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleToggleAdminRole(u)}
                            className="px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 font-mono text-[11px] hover:border-cyan-500 transition-colors cursor-pointer"
                          >
                            {u.role} · Switch
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}

          {activeTab === 'auth' && (
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-900/70 text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="py-3 px-4 font-semibold">Timestamp</th>
                  <th className="py-3 px-4 font-semibold">Event</th>
                  <th className="py-3 px-4 font-semibold">User</th>
                  <th className="py-3 px-4 font-semibold">Provider</th>
                  <th className="py-3 px-4 font-semibold">Browser</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {filteredAuthEvents.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-500 dark:text-slate-400">
                      No login or logout events match your filter.
                    </td>
                  </tr>
                ) : (
                  filteredAuthEvents.map((ev) => (
                    <tr key={ev.id} className="hover:bg-slate-50 dark:hover:bg-slate-900/40">
                      <td className="py-2.5 px-4 font-mono text-slate-600 dark:text-slate-300 whitespace-nowrap">
                        {formatTs(ev.createdAt)}
                      </td>
                      <td className="py-2.5 px-4">
                        <span
                          className={`inline-flex items-center gap-1 font-mono font-semibold ${
                            ev.eventType === 'login'
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-amber-600 dark:text-amber-400'
                          }`}
                        >
                          {ev.eventType === 'login' ? (
                            <LogIn className="w-3.5 h-3.5" />
                          ) : (
                            <LogOut className="w-3.5 h-3.5" />
                          )}
                          <span>{ev.eventType === 'login' ? 'LOGIN' : 'LOGOUT'}</span>
                        </span>
                      </td>
                      <td className="py-2.5 px-4">
                        <div className="font-medium text-slate-900 dark:text-white">{ev.displayName}</div>
                        <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">{ev.userEmail}</div>
                      </td>
                      <td className="py-2.5 px-4 font-mono text-slate-600 dark:text-slate-300">
                        {ev.provider}
                      </td>
                      <td className="py-2.5 px-4 font-mono text-slate-500 dark:text-slate-400">
                        {shortBrowser(ev.userAgent)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}

          {activeTab === 'inspections' && (
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-900/70 text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="py-3 px-4 font-semibold">Timestamp</th>
                  <th className="py-3 px-4 font-semibold">User</th>
                  <th className="py-3 px-4 font-semibold">Module</th>
                  <th className="py-3 px-4 font-semibold">Action</th>
                  <th className="py-3 px-4 font-semibold">Inspection Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {filteredInspections.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-500 dark:text-slate-400">
                      No inspection logs match your filter yet.
                    </td>
                  </tr>
                ) : (
                  filteredInspections.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-50 dark:hover:bg-slate-900/40">
                      <td className="py-2.5 px-4 font-mono text-slate-600 dark:text-slate-300 whitespace-nowrap">
                        {formatTs(log.createdAt)}
                      </td>
                      <td className="py-2.5 px-4">
                        <div className="font-medium text-slate-900 dark:text-white">{log.displayName}</div>
                        <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">{log.userEmail}</div>
                      </td>
                      <td className="py-2.5 px-4 font-mono text-cyan-600 dark:text-cyan-400 whitespace-nowrap">
                        {log.moduleId}
                      </td>
                      <td className="py-2.5 px-4 font-semibold text-slate-800 dark:text-slate-200 whitespace-nowrap">
                        {log.action}
                      </td>
                      <td className="py-2.5 px-4 text-slate-600 dark:text-slate-300 max-w-md truncate">
                        {log.details}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}

          {activeTab === 'analytics' && (
            <div className="p-5 grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-900/60 p-4 space-y-3">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-cyan-500" />
                  Most Active DSA Modules (Recent 80 Logs)
                </h3>
                {moduleBreakdown.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400 py-6 text-center">
                    No inspection telemetry captured yet.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {moduleBreakdown.map(([mod, count]) => {
                      const maxC = moduleBreakdown[0][1] || 1;
                      const pct = Math.round((count / maxC) * 100);
                      return (
                        <div key={mod} className="space-y-1 text-xs">
                          <div className="flex items-center justify-between">
                            <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">{mod}</span>
                            <span className="font-mono text-cyan-600 dark:text-cyan-400 tabular-nums">{count} events</span>
                          </div>
                          <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                            <div className="h-full bg-cyan-500" style={{ width: `${pct}%` }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-900/60 p-4 space-y-3">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Session & Engagement Summary
                </h3>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-950 p-3">
                    <p className="text-slate-500 dark:text-slate-400">Avg Logins / User</p>
                    <p className="text-lg font-mono font-bold text-slate-900 dark:text-white mt-1 tabular-nums">
                      {counts.totalUsers > 0 ? (counts.totalLogins / counts.totalUsers).toFixed(1) : '0.0'}
                    </p>
                  </div>
                  <div className="rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-950 p-3">
                    <p className="text-slate-500 dark:text-slate-400">Avg Inspections / User</p>
                    <p className="text-lg font-mono font-bold text-purple-500 mt-1 tabular-nums">
                      {counts.totalUsers > 0 ? (counts.totalInspections / counts.totalUsers).toFixed(1) : '0.0'}
                    </p>
                  </div>
                  <div className="rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-950 p-3">
                    <p className="text-slate-500 dark:text-slate-400">Active Online Ratio</p>
                    <p className="text-lg font-mono font-bold text-emerald-500 mt-1 tabular-nums">
                      {counts.totalUsers > 0 ? `${Math.round((counts.onlineUsers / counts.totalUsers) * 100)}%` : '0%'}
                    </p>
                  </div>
                  <div className="rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-950 p-3">
                    <p className="text-slate-500 dark:text-slate-400">CMS Published Items</p>
                    <p className="text-lg font-mono font-bold text-cyan-500 mt-1 tabular-nums">
                      {cmsItems.length}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'cms' && (
            <div className="p-5 grid grid-cols-1 lg:grid-cols-12 gap-6">
              <form
                onSubmit={handleSaveCmsItem}
                className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-900/60 p-4 space-y-3"
              >
                <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <FilePlus2 className="w-4 h-4 text-cyan-500" />
                  Create Platform Announcement or Practice Prompt
                </h3>

                <div className="grid grid-cols-3 gap-2">
                  <select
                    value={cmsType}
                    onChange={(e) => setCmsType(e.target.value as typeof cmsType)}
                    className="rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs"
                  >
                    <option value="announcement">Announcement</option>
                    <option value="mcq">Practice MCQ</option>
                    <option value="challenge">Challenge Note</option>
                  </select>
                  <input
                    type="text"
                    value={cmsTopic}
                    onChange={(e) => setCmsTopic(e.target.value)}
                    placeholder="Topic (e.g. graphs)"
                    className="rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs"
                  />
                  <select
                    value={cmsDifficulty}
                    onChange={(e) => setCmsDifficulty(e.target.value as typeof cmsDifficulty)}
                    className="rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs"
                  >
                    <option value="Easy">Easy</option>
                    <option value="Medium">Medium</option>
                    <option value="Hard">Hard</option>
                  </select>
                </div>

                <input
                  type="text"
                  value={cmsTitle}
                  onChange={(e) => setCmsTitle(e.target.value)}
                  placeholder="Title (e.g. Weekly Segment Tree Contest)"
                  className="w-full rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                />

                <textarea
                  value={cmsBody}
                  onChange={(e) => setCmsBody(e.target.value)}
                  rows={4}
                  placeholder="Write announcement details, MCQ question + answer explanation, or challenge brief..."
                  className="w-full rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-950 px-3 py-2 text-xs resize-y"
                />

                <button
                  type="submit"
                  disabled={cmsSaving}
                  className="w-full rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white py-2 text-xs font-bold cursor-pointer disabled:opacity-50"
                >
                  {cmsSaving ? 'Publishing...' : 'Publish to Firestore CMS'}
                </button>
              </form>

              <div className="lg:col-span-7 space-y-3">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Published CMS Entries ({cmsItems.length})
                </h3>
                {cmsItems.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400 py-8 text-center rounded-xl border border-dashed border-slate-200 dark:border-white/10">
                    No CMS content published yet. Use the form on the left to add announcements or practice notes.
                  </p>
                ) : (
                  <div className="space-y-2.5 max-h-96 overflow-y-auto pr-1">
                    {cmsItems.map((item) => (
                      <div
                        key={item.id}
                        className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-900/60 p-3.5 flex items-start justify-between gap-3"
                      >
                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
                            <span className="uppercase font-bold text-cyan-600 dark:text-cyan-400">
                              {item.contentType}
                            </span>
                            <span className="text-slate-400">· {item.topic} · {item.difficulty}</span>
                          </div>
                          <p className="text-xs font-bold text-slate-900 dark:text-white">{item.title}</p>
                          <p className="text-xs text-slate-600 dark:text-slate-300 whitespace-pre-wrap">
                            {item.body}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteCmsItem(item.id)}
                          aria-label={`Delete ${item.title}`}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
