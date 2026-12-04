(function (global) {
  const TOKEN_KEY = "attendly_token";
  const UI_KEY = "attendly_ui_v2";
  const API_BASE = global.location.protocol === "file:" ? "http://127.0.0.1:8080" : "";

  function emptyStudent() {
    return {
      firstName: "",
      fullName: "",
      studentId: "",
      displayBadgeId: "",
      email: "",
      university: "Northbridge University"
    };
  }

  function emptyProfessor() {
    return {
      name: "",
      email: "",
      department: "",
      university: "Northbridge University"
    };
  }

  function createInitialState() {
    return {
      currentScreen: "01-choose-role",
      role: null,
      student: emptyStudent(),
      professor: emptyProfessor(),
      courses: [],
      sessions: [],
      activeSessionId: null,
      selectedRosterStudentId: null,
      pendingScanSessionId: null,
      lastCheckInReceipt: null,
      studentHistory: [],
      studentStats: { attended: 0, total: 0, absent: 0, rate: 0 },
      historyFilters: { month: "May 2025", course: "All courses" },
      rosterFilter: { query: "", tab: "all" },
      reportFilters: {
        course: "CS201 · software engineering",
        period: "12 May 2025",
        student: "All students",
        reportType: "Session summary",
        exportFormat: "PDF document"
      },
      report: null,
      auditLog: [],
      notifications: [],
      dashboard: { sessionsToday: 0, enrolledStudents: 0 },
      trend: [],
      campusDate: "MONDAY, 12 MAY",
      draftWindowMinutes: 15,
      loading: true,
      apiError: ""
    };
  }

  let state = createInitialState();

  function authHeaders() {
    const token = global.localStorage.getItem(TOKEN_KEY);
    return token ? { Authorization: "Bearer " + token } : {};
  }

  async function request(path, options) {
    const opts = options || {};
    let response;
    try {
      response = await fetch(API_BASE + path, {
        method: opts.method || "GET",
        headers: Object.assign({ "Content-Type": "application/json" }, authHeaders(), opts.headers || {}),
        body: opts.body ? JSON.stringify(opts.body) : undefined
      });
    } catch (_err) {
      const error = new Error("Cannot reach the Attendly server. Start it with: py -3 backend/server.py");
      error.offline = true;
      throw error;
    }
    if (response.status === 204) return {};
    const data = await response.json().catch(() => ({}));
    if (response.status === 401) {
      global.localStorage.removeItem(TOKEN_KEY);
    }
    if (!response.ok) {
      throw new Error(data.error || "Request failed.");
    }
    return data;
  }

  function applyDomain(payload, options) {
    if (!payload) return;
    const keepActive = options && options.keepActive;
    const previousActive = state.activeSessionId;
    const ui = {
      currentScreen: state.currentScreen,
      historyFilters: state.historyFilters,
      rosterFilter: state.rosterFilter,
      reportFilters: state.reportFilters,
      report: state.report,
      draftWindowMinutes: state.draftWindowMinutes,
      selectedRosterStudentId: state.selectedRosterStudentId,
      pendingScanSessionId: state.pendingScanSessionId,
      manageDraftStatus: state.manageDraftStatus,
      manageDraftReason: state.manageDraftReason,
      loading: false,
      apiError: ""
    };
    state.role = payload.role || null;
    state.student = payload.student || emptyStudent();
    state.professor = payload.professor || emptyProfessor();
    state.courses = payload.courses || [];
    state.sessions = payload.sessions || [];
    state.activeSessionId = payload.activeSessionId || null;
    state.studentHistory = payload.studentHistory || [];
    state.studentStats = payload.studentStats || { attended: 0, total: 0, absent: 0, rate: 0 };
    state.auditLog = payload.auditLog || [];
    state.notifications = payload.notifications || [];
    state.dashboard = payload.dashboard || { sessionsToday: 0, enrolledStudents: 0 };
    state.trend = payload.trend || [];
    state.campusDate = payload.campusDate || state.campusDate;
    state.lastCheckInReceipt = payload.lastCheckInReceipt || null;
    Object.assign(state, ui);
    if (options && options.activeSessionId) {
      state.activeSessionId = options.activeSessionId;
    } else if (keepActive && previousActive && state.sessions.some((s) => s.id === previousActive)) {
      state.activeSessionId = previousActive;
    }
    if (state.selectedRosterStudentId == null) {
      const session = getActiveSession();
      const flagged = session.roster.find((r) => r.id === "812747923");
      state.selectedRosterStudentId = flagged ? flagged.id : session.roster[0] ? session.roster[0].id : null;
    }
  }

  function saveUi() {
    try {
      global.sessionStorage.setItem(
        UI_KEY,
        JSON.stringify({
          currentScreen: state.currentScreen,
          historyFilters: state.historyFilters,
          rosterFilter: state.rosterFilter,
          reportFilters: state.reportFilters,
          draftWindowMinutes: state.draftWindowMinutes,
          selectedRosterStudentId: state.selectedRosterStudentId,
          pendingScanSessionId: state.pendingScanSessionId,
          activeSessionId: state.activeSessionId
        })
      );
    } catch (_err) {
      /* ignore private mode */
    }
  }

  function restoreUi() {
    try {
      const raw = global.sessionStorage.getItem(UI_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw);
      if (saved.historyFilters) state.historyFilters = saved.historyFilters;
      if (saved.rosterFilter) state.rosterFilter = saved.rosterFilter;
      if (saved.reportFilters) state.reportFilters = saved.reportFilters;
      if (saved.draftWindowMinutes) state.draftWindowMinutes = saved.draftWindowMinutes;
      if (saved.selectedRosterStudentId) state.selectedRosterStudentId = saved.selectedRosterStudentId;
      if (saved.pendingScanSessionId) state.pendingScanSessionId = saved.pendingScanSessionId;
      if (saved.activeSessionId) state.activeSessionId = saved.activeSessionId;
      if (saved.currentScreen) state.currentScreen = saved.currentScreen;
    } catch (_err) {
      /* ignore broken session data */
    }
  }

  async function init() {
    restoreUi();
    try {
      const data = await request("/api/state");
      const preferred = state.activeSessionId;
      applyDomain(data.state, { keepActive: true, activeSessionId: preferred && data.state.sessions.some((s) => s.id === preferred) ? preferred : null });
      state.apiError = "";
    } catch (err) {
      state.loading = false;
      state.apiError = err.message;
    }
    state.loading = false;
    return state;
  }

  async function login(email, password) {
    const data = await request("/api/auth/login", { method: "POST", body: { email, password } });
    global.localStorage.setItem(TOKEN_KEY, data.token);
    applyDomain(data.state);
    saveUi();
    return state;
  }

  async function signup(body) {
    const data = await request("/api/auth/signup", { method: "POST", body });
    global.localStorage.setItem(TOKEN_KEY, data.token);
    applyDomain(data.state);
    saveUi();
    return state;
  }

  async function logout() {
    try {
      await request("/api/auth/logout", { method: "DELETE" });
    } catch (_err) {
      /* token may already be gone */
    }
    global.localStorage.removeItem(TOKEN_KEY);
    const screen = "01-choose-role";
    state = createInitialState();
    state.loading = false;
    state.currentScreen = screen;
    try {
      const data = await request("/api/state");
      applyDomain(data.state);
      state.currentScreen = screen;
    } catch (err) {
      state.apiError = err.message;
    }
    saveUi();
    return state;
  }

  async function forgotPassword(email) {
    return request("/api/auth/forgot-password", { method: "POST", body: { email } });
  }

  async function createSession(body) {
    const data = await request("/api/sessions", { method: "POST", body });
    applyDomain(data.state, { activeSessionId: data.state.activeSessionId });
    saveUi();
    return state;
  }

  async function setSessionStatus(sessionId, status) {
    const data = await request("/api/sessions/status", {
      method: "POST",
      body: { sessionId, status }
    });
    applyDomain(data.state, { keepActive: true });
    return state;
  }

  async function checkIn(body) {
    const data = await request("/api/checkins", { method: "POST", body });
    applyDomain(data.state);
    saveUi();
    return state;
  }

  async function correctRoster(body) {
    const data = await request("/api/roster/corrections", { method: "POST", body });
    applyDomain(data.state, { keepActive: true });
    return state;
  }

  async function loadReport(filters) {
    const params = new URLSearchParams({
      course: filters.course,
      period: filters.period,
      student: filters.student
    });
    const data = await request("/api/reports?" + params.toString());
    state.report = data.report;
    state.reportFilters = filters;
    saveUi();
    return data.report;
  }

  async function downloadReportCsv() {
    const filters = state.reportFilters;
    const params = new URLSearchParams({
      course: filters.course,
      period: filters.period,
      student: filters.student
    });
    const response = await fetch(API_BASE + "/api/reports.csv?" + params.toString(), { headers: authHeaders() });
    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      throw new Error(data.error || "Could not download the report.");
    }
    return response.blob();
  }

  async function resetDatabase() {
    global.localStorage.removeItem(TOKEN_KEY);
    const data = await request("/api/dev/reset", { method: "POST", body: {} });
    state = createInitialState();
    applyDomain(data.state);
    state.currentScreen = "01-choose-role";
    state.loading = false;
    saveUi();
    return state;
  }

  function getActiveSession() {
    if (!state.sessions.length) {
      return {
        id: "",
        courseCode: "",
        courseTitle: "No session yet",
        sessionTitle: "",
        date: "",
        startTime: "",
        endTime: "",
        closesAt: "",
        windowMinutes: 15,
        location: "",
        code: "",
        status: "ended",
        roster: []
      };
    }
    return state.sessions.find((s) => s.id === state.activeSessionId) || state.sessions[0];
  }

  function getRosterStats(session) {
    const roster = session ? session.roster : [];
    const total = roster.length;
    const presentCount = roster.filter((r) => r.status === "Present").length;
    const lateCount = roster.filter((r) => r.status === "Late").length;
    const checkedIn = presentCount + lateCount;
    const pendingCount = total - checkedIn;
    const absentCount = roster.filter((r) => r.status === "Absent" || r.status === "Pending").length;
    const rate = total > 0 ? Math.round((checkedIn / total) * 100) : 0;
    return { total, presentCount, lateCount, checkedIn, pendingCount, absentCount, rate };
  }

  function getStudentAttendanceStats() {
    if (state.studentStats) return state.studentStats;
    return { attended: 0, total: 0, absent: 0, rate: 0 };
  }

  function isAuthenticated() {
    return Boolean(global.localStorage.getItem(TOKEN_KEY) && state.role);
  }

  global.AttendlyStore = {
    getState: () => state,
    save: saveUi,
    init,
    login,
    signup,
    logout,
    forgotPassword,
    createSession,
    setSessionStatus,
    checkIn,
    correctRoster,
    loadReport,
    downloadReportCsv,
    reset: resetDatabase,
    getActiveSession,
    getRosterStats,
    getStudentAttendanceStats,
    isAuthenticated,
    apiBase: API_BASE
  };
})(window);
