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
} from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../../firebase';
import { useAuth, type UserProfile } from '../../contexts/AuthContext';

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

export const AdminDashboardView: React.FC = () => {
  const { authReady, user, isAdmin, loginWithGoogle, authBusy } = useAuth();
  const [activeTab, setActiveTab] = useState<'users' | 'auth' | 'inspections'>('users');
  const [searchQuery, setSearchQuery] = useState('');
  const [authFilter, setAuthFilter] = useState<'all' | 'login' | 'logout'>('all');
  const [moduleFilter, setModuleFilter] = useState<string>('all');

  const [usersList, setUsersList] = useState<UserProfile[]>([]);
  const [authEvents, setAuthEvents] = useState<AuthEventDoc[]>([]);
  const [inspectionLogs, setInspectionLogs] = useState<InspectionLogDoc[]>([]);
  const [counts, setCounts] = useState({
    totalUsers: 0,
    onlineUsers: 0,
    totalLogins: 0,
    totalLogouts: 0,
    totalInspections: 0,
  });
  const [loading, setLoading] = useState(false);
  const [actionMsg, setActionMsg] = useState<string | null>(null);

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

  const manualRefresh = useCallback(async () => {
    if (!authReady || !user || !isAdmin) return;
    setLoading(true);
    try {
      await loadCounts();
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
  }, [authReady, user, isAdmin, loadCounts]);

  useEffect(() => {
    if (!authReady || !user || !isAdmin) return;
    loadCounts();

    const unsubUsers = onSnapshot(
      query(collection(db, 'users'), orderBy('lastLoginAt', 'desc'), limit(50)),
      (snap) => {
        setUsersList(snap.docs.map((d) => d.data() as UserProfile));
        loadCounts();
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
  }, [authReady, user, isAdmin, loadCounts]);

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
            Sign in with your administrator Google account to inspect login, logout, and DSA activity records.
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
              Admin Audit & Inspection Dashboard
            </h1>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Monitor live authentication sessions, login/logout counts, and all DSA workspace inspections.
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
          <div className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setActiveTab('users')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'users'
                  ? 'bg-cyan-600 text-white'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Users ({usersList.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('auth')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'auth'
                  ? 'bg-cyan-600 text-white'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Login & Logout Logs ({authEvents.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('inspections')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'inspections'
                  ? 'bg-cyan-600 text-white'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Inspection Logs ({inspectionLogs.length})
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2 flex-1 justify-end min-w-[220px]">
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
                <option value="all">All Modules</option>
                <option value="arrays">Arrays</option>
                <option value="stack">Stack</option>
                <option value="queue">Queue</option>
                <option value="linked-list">Linked List</option>
                <option value="trees">Trees</option>
                <option value="sorting">Sorting</option>
                <option value="searching">Searching</option>
                <option value="dashboard">Dashboard</option>
                <option value="settings">Settings</option>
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
        </div>

        {actionMsg && (
          <div className="px-4 py-2 text-xs font-medium text-cyan-700 dark:text-cyan-300 bg-cyan-500/10 border-b border-cyan-500/20">
            {actionMsg}
          </div>
        )}

        {/* Data Tables */}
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
        </div>
      </div>
    </div>
  );
};
