(function (global) {
  const SCREEN_META = {
    "01-choose-role": { group: "student", label: "01 · Choose role", nav: "none" },
    "02-student-signup": { group: "student", label: "02 · Student sign up", nav: "none" },
    "03-student-login": { group: "student", label: "03 · Student login", nav: "none" },
    "04-student-home": { group: "student", label: "04 · Student home", nav: "student", tab: "home" },
    "05-student-scan": { group: "student", label: "05 · Student QR scan", nav: "student", tab: "scan" },
    "06-student-identity": { group: "student", label: "06 · Student identity check", nav: "student", tab: "scan" },
    "07-student-success": { group: "student", label: "07 · Attendance success", nav: "student", tab: "home" },
    "08-student-history": { group: "student", label: "08 · Attendance history", nav: "student", tab: "history" },
    "student-profile": { group: "student", label: "Student profile", nav: "student", tab: "profile", hiddenInList: true },

    "09-prof-login": { group: "professor", label: "09 · Professor login", nav: "none" },
    "10-prof-dashboard": { group: "professor", label: "10 · Professor dashboard", nav: "professor", tab: "home" },
    "11-prof-create": { group: "professor", label: "11 · Create session", nav: "professor", tab: "sessions" },
    "12-prof-qr": { group: "professor", label: "12 · Session QR display", nav: "professor", tab: "sessions" },
    "13-prof-roster": { group: "professor", label: "13 · Live attendance roster", nav: "professor", tab: "sessions" },
    "14-prof-manage": { group: "professor", label: "14 · Manage records", nav: "professor", tab: "sessions" },
    "15-prof-report-filters": { group: "professor", label: "15 · Report filters", nav: "professor", tab: "reports" },
    "16-prof-report-results": { group: "professor", label: "16 · Report results", nav: "professor", tab: "reports" },
    "prof-profile": { group: "professor", label: "Professor profile", nav: "professor", tab: "profile", hiddenInList: true }
  };

  let toastTimer = null;

  function showToast(msg) {
    const el = document.getElementById("toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("visible");
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("visible"), 2600);
  }

  function closeModal() {
    const backdrop = document.getElementById("modal-backdrop");
    if (backdrop) backdrop.hidden = true;
  }

  function openModal(html) {
    const backdrop = document.getElementById("modal-backdrop");
    const sheet = document.getElementById("modal-sheet");
    if (!backdrop || !sheet) return;
    sheet.innerHTML = html;
    backdrop.hidden = false;
  }

  const PUBLIC_SCREENS = {
    "01-choose-role": true,
    "02-student-signup": true,
    "03-student-login": true,
    "09-prof-login": true
  };

  function navigate(screenId) {
    const state = global.AttendlyStore.getState();
    if (!SCREEN_META[screenId]) return;
    if (!PUBLIC_SCREENS[screenId]) {
      const group = SCREEN_META[screenId].group;
      if (!global.AttendlyStore.isAuthenticated() || state.role !== group) {
        screenId = group === "professor" ? "09-prof-login" : "03-student-login";
      }
    }
    state.currentScreen = screenId;
    global.AttendlyStore.save();
    if (window.location.hash !== `#${screenId}`) {
      history.replaceState(null, "", `#${screenId}`);
    }
    render();
    const viewport = document.getElementById("screen-viewport");
    if (viewport) viewport.scrollTop = 0;
  }

  function renderBottomNav(meta) {
    const navEl = document.getElementById("bottom-nav");
    if (!navEl) return;

    if (meta.nav === "none") {
      navEl.className = "bottom-nav indicator-only";
      navEl.innerHTML = `<div class="home-indicator"></div>`;
      return;
    }

    if (meta.nav === "student") {
      const t = meta.tab;
      navEl.className = "bottom-nav";
      navEl.innerHTML = `
        <button type="button" class="nav-tab ${t === "home" ? "active-student" : ""}" data-nav="04-student-home">
          <img src="assets/icons/${t === "home" ? "nav-home-blue.svg" : "nav-home-muted.svg"}" alt="" />
          <span>Home</span>
        </button>
        <button type="button" class="nav-tab ${t === "history" ? "active-student" : ""}" data-nav="08-student-history">
          <img src="assets/icons/${t === "history" ? "nav-history-blue.svg" : "nav-history-muted.svg"}" alt="" />
          <span>History</span>
        </button>
        <button type="button" class="nav-tab ${t === "scan" ? "active-student" : ""}" data-nav="05-student-scan">
          <img src="assets/icons/${t === "scan" ? "nav-scan-blue.svg" : "nav-scan-muted.svg"}" alt="" />
          <span>Scan QR</span>
        </button>
        <button type="button" class="nav-tab ${t === "profile" ? "active-student" : ""}" data-nav="student-profile">
          <img src="assets/icons/${t === "profile" ? "nav-user-blue.svg" : "nav-user-muted.svg"}" alt="" />
          <span>Profile</span>
        </button>
        <div class="home-indicator"></div>
      `;
      return;
    }

    if (meta.nav === "professor") {
      const t = meta.tab;
      navEl.className = "bottom-nav";
      navEl.innerHTML = `
        <button type="button" class="nav-tab ${t === "home" ? "active-prof" : ""}" data-nav="10-prof-dashboard">
          <img src="assets/icons/${t === "home" ? "nav-home-purple.svg" : "nav-home-muted.svg"}" alt="" />
          <span>Home</span>
        </button>
        <button type="button" class="nav-tab ${t === "sessions" ? "active-prof" : ""}" data-nav="12-prof-qr">
          <img src="assets/icons/${t === "sessions" ? "nav-sessions-purple.svg" : "nav-sessions-muted.svg"}" alt="" />
          <span>Sessions</span>
        </button>
        <button type="button" class="nav-tab ${t === "reports" ? "active-prof" : ""}" data-nav="15-prof-report-filters">
          <img src="assets/icons/${t === "reports" ? "nav-reports-purple.svg" : "nav-reports-muted.svg"}" alt="" />
          <span>Reports</span>
        </button>
        <button type="button" class="nav-tab ${t === "profile" ? "active-prof" : ""}" data-nav="prof-profile">
          <img src="assets/icons/${t === "profile" ? "nav-user-purple.svg" : "nav-user-muted.svg"}" alt="" />
          <span>Profile</span>
        </button>
        <div class="home-indicator"></div>
      `;
    }
  }

  function renderCompanionPanel(currentScreen) {
    const sList = document.getElementById("nav-student-list");
    const pList = document.getElementById("nav-professor-list");
    if (!sList || !pList) return;

    const entries = Object.entries(SCREEN_META).filter(([, m]) => !m.hiddenInList);

    sList.innerHTML = entries
      .filter(([, m]) => m.group === "student")
      .map(
        ([id, m]) => `
        <button type="button" class="companion-nav-item ${id === currentScreen ? "active-student" : ""}" data-nav="${id}">
          <span>${m.label}</span>
        </button>
      `
      )
      .join("");

    pList.innerHTML = entries
      .filter(([, m]) => m.group === "professor")
      .map(
        ([id, m]) => `
        <button type="button" class="companion-nav-item ${id === currentScreen ? "active-professor" : ""}" data-nav="${id}">
          <span>${m.label}</span>
        </button>
      `
      )
      .join("");
  }

  function renderBoot(title, message) {
    const viewport = document.getElementById("screen-viewport");
    if (!viewport) return;
    const safe = String(message || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
    viewport.innerHTML = `<div class="boot-screen"><h1 class="page-title">${title}</h1><p>${safe}</p></div>`;
    renderBottomNav({ nav: "none" });
  }

  function render() {
    const state = global.AttendlyStore.getState();
    if (state.loading) {
      renderBoot("Attendly", "Loading your account from the server…");
      return;
    }
    if (state.apiError && !state.role && !state.courses.length) {
      renderBoot("Server offline", state.apiError);
      return;
    }
    const screenId = state.currentScreen;
    const meta = SCREEN_META[screenId] || SCREEN_META["01-choose-role"];
    const viewport = document.getElementById("screen-viewport");

    const renderer =
      global.AttendlyAuthScreens[screenId] ||
      global.AttendlyStudentScreens[screenId] ||
      global.AttendlyProfessorScreens[screenId] ||
      global.AttendlyAuthScreens["01-choose-role"];

    viewport.innerHTML = renderer(state);
    renderBottomNav(meta);
    renderCompanionPanel(screenId);
    bindScreenListeners(screenId);
  }

  function formatNowTime() {
    const d = new Date();
    return d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  }

  async function performStudentCheckIn(session) {
    await global.AttendlyStore.checkIn(session.code ? { code: session.code } : { sessionId: session.id });
    navigate("07-student-success");
  }

  async function exportCSVReport() {
    const state = global.AttendlyStore.getState();
    const blob = await global.AttendlyStore.downloadReportCsv();
    const courseCode = state.reportFilters.course.split("·")[0].trim().toLowerCase();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `attendly-${courseCode}-report.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    const count = state.report && state.report.rows ? state.report.rows.length : 0;
    showToast(`Downloaded CSV (${count} records)`);
  }

  function exportPDFReport() {
    const state = global.AttendlyStore.getState();
    const session = global.AttendlyStore.getActiveSession();
    const report = state.report;
    const stats = report
      ? {
          rate: report.rate,
          checkedIn: report.attended,
          total: report.total,
          presentCount: report.present,
          lateCount: report.late,
          pendingCount: report.absent
        }
      : global.AttendlyStore.getRosterStats(session);
    const rows = report && report.rows ? report.rows : session.roster;
    const f = state.reportFilters;

    const printableHtml = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Attendly Report — ${session.courseCode}</title>
  <style>
    body { font-family: Inter, Arial, sans-serif; color: #14213d; padding: 32px; }
    h1 { margin: 0 0 4px; }
    p.sub { color: #66758d; margin: 0 0 20px; }
    .summary { background: #f1eaff; border-radius: 12px; padding: 16px; margin-bottom: 24px; }
    table { width: 100%; border-collapse: collapse; font-size: 13px; }
    th, td { border-bottom: 1px solid #e2e8f1; padding: 8px 10px; text-align: left; }
    th { background: #f8fafd; }
  </style>
</head>
<body>
  <h1>Attendly · Attendance Report</h1>
  <p class="sub">${f.course} · ${f.period} · ${f.student}</p>
  <div class="summary">
    <strong>Attendance Rate: ${stats.rate}%</strong> (${stats.checkedIn} of ${stats.total} attended — ${stats.presentCount} present, ${stats.lateCount} late, ${stats.pendingCount} absent/pending)
  </div>
  <table>
    <thead><tr><th>Student ID</th><th>Name</th><th>Status</th><th>Time</th></tr></thead>
    <tbody>
      ${rows
        .map((r) => `<tr><td>${r.id}</td><td>${r.name}</td><td>${r.status}</td><td>${r.time}</td></tr>`)
        .join("")}
    </tbody>
  </table>
</body>
</html>`;

    const win = window.open("", "_blank");
    if (win) {
      win.document.write(printableHtml);
      win.document.close();
      win.focus();
      setTimeout(() => win.print(), 250);
      showToast("Opened printable PDF report view");
    } else {
      const blob = new Blob([printableHtml], { type: "text/html;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `attendly-report-${session.courseCode.toLowerCase()}.html`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast("Downloaded printable HTML/PDF report");
    }
  }

  function bindScreenListeners(screenId) {
    const state = global.AttendlyStore.getState();

    // Student Sign Up Form
    const signupForm = document.getElementById("student-signup-form");
    if (signupForm) {
      const consentInput = document.getElementById("signup-consent");
      const consentVisual = document.getElementById("signup-consent-visual");
      consentInput.addEventListener("change", () => {
        consentVisual.classList.toggle("checked", consentInput.checked);
      });

      signupForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const fullName = signupForm.fullName.value.trim();
        const studentId = signupForm.studentId.value.trim();
        const email = signupForm.email.value.trim();
        const pw = signupForm.password.value;
        const err = document.getElementById("signup-error");

        if (!fullName || !studentId || !email.includes("@")) {
          err.textContent = "Please enter your name, student ID, and valid university email.";
          err.hidden = false;
          return;
        }
        if (pw.length < 8) {
          err.textContent = "Password must be at least 8 characters.";
          err.hidden = false;
          return;
        }
        if (!consentInput.checked) {
          err.textContent = "Please agree to the Terms and Privacy Notice.";
          err.hidden = false;
          return;
        }

        global.AttendlyStore.signup({ fullName, studentId, email, password: pw })
          .then(() => {
            const next = global.AttendlyStore.getState();
            showToast(`Welcome to Attendly, ${next.student.firstName}!`);
            navigate("04-student-home");
          })
          .catch((error) => {
            err.textContent = error.message;
            err.hidden = false;
          });
      });
    }

    // Student Login Form
    const sloginForm = document.getElementById("student-login-form");
    if (sloginForm) {
      sloginForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const email = sloginForm.email.value.trim();
        const pw = sloginForm.password.value;
        const err = document.getElementById("slogin-error");
        if (!email.includes("@") || pw.length < 4) {
          err.textContent = "Enter a valid university email and password.";
          err.hidden = false;
          return;
        }
        global.AttendlyStore.login(email, pw)
          .then((next) => {
            if (next.role !== "student") {
              err.textContent = "That account is not a student account.";
              err.hidden = false;
              return global.AttendlyStore.logout();
            }
            showToast(`Signed in as ${next.student.firstName}`);
            navigate("04-student-home");
          })
          .catch((error) => {
            err.textContent = error.message;
            err.hidden = false;
          });
      });
    }

    // Professor Login Form
    const ploginForm = document.getElementById("prof-login-form");
    if (ploginForm) {
      ploginForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const email = ploginForm.email.value.trim();
        const pw = ploginForm.password.value;
        const err = document.getElementById("plogin-error");
        if (!email.includes("@") || pw.length < 4) {
          err.textContent = "Enter a valid professor email and password.";
          err.hidden = false;
          return;
        }
        global.AttendlyStore.login(email, pw)
          .then((next) => {
            if (next.role !== "professor") {
              err.textContent = "That account is not a professor account.";
              err.hidden = false;
              return global.AttendlyStore.logout();
            }
            showToast(`Welcome back, ${next.professor.name}`);
            navigate("10-prof-dashboard");
          })
          .catch((error) => {
            err.textContent = error.message;
            err.hidden = false;
          });
      });
    }

    // History Filters (Screen 08)
    const monthFilter = document.getElementById("history-month-filter");
    const courseFilter = document.getElementById("history-course-filter");
    if (monthFilter) {
      monthFilter.addEventListener("change", () => {
        state.historyFilters.month = monthFilter.value;
        global.AttendlyStore.save();
        render();
      });
    }
    if (courseFilter) {
      courseFilter.addEventListener("change", () => {
        state.historyFilters.course = courseFilter.value;
        global.AttendlyStore.save();
        render();
      });
    }

    // Create Session Form (Screen 11)
    const createForm = document.getElementById("create-session-form");
    if (createForm) {
      createForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const courseCode = createForm.courseCode.value;
        const course = state.courses.find((c) => c.code === courseCode) || state.courses[0];
        const body = {
          courseCode,
          sessionTitle: createForm.sessionTitle.value.trim() || "Lecture Session",
          date: createForm.date.value.trim() || "12 May 2025",
          startTime: createForm.startTime.value.trim() || "10:00 AM",
          endTime: createForm.endTime.value.trim() || "11:00 AM",
          location: createForm.location.value.trim() || (course ? course.room : ""),
          windowMinutes: state.draftWindowMinutes || 15
        };
        global.AttendlyStore.createSession(body)
          .then(() => {
            const created = global.AttendlyStore.getActiveSession();
            showToast(`Created session ${created.code}`);
            navigate("12-prof-qr");
          })
          .catch((error) => showToast(error.message));
      });
    }

    // Live Roster Search (Screen 13)
    const rosterSearch = document.getElementById("roster-search-input");
    if (rosterSearch) {
      rosterSearch.addEventListener("input", () => {
        const pos = rosterSearch.selectionStart;
        state.rosterFilter.query = rosterSearch.value;
        global.AttendlyStore.save();
        render();
        const nextInput = document.getElementById("roster-search-input");
        if (nextInput) {
          nextInput.focus();
          if (pos !== null) nextInput.setSelectionRange(pos, pos);
        }
      });
    }

    // Manage Records selects (Screen 14)
    const manageSessionSelect = document.getElementById("manage-session-select");
    if (manageSessionSelect) {
      manageSessionSelect.addEventListener("change", () => {
        state.activeSessionId = manageSessionSelect.value;
        state.manageDraftStatus = undefined;
        state.manageDraftReason = undefined;
        global.AttendlyStore.save();
        render();
      });
    }
    const manageStudentSelect = document.getElementById("manage-student-select");
    if (manageStudentSelect) {
      manageStudentSelect.addEventListener("change", () => {
        state.selectedRosterStudentId = manageStudentSelect.value;
        state.manageDraftStatus = undefined;
        state.manageDraftReason = undefined;
        global.AttendlyStore.save();
        render();
      });
    }

    // Report Filters Form (Screen 15)
    const reportForm = document.getElementById("report-filters-form");
    if (reportForm) {
      reportForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const filters = {
          course: reportForm.course.value,
          period: reportForm.period.value,
          student: reportForm.student.value,
          reportType: reportForm.reportType.value,
          exportFormat: reportForm.exportFormat.value
        };
        global.AttendlyStore.loadReport(filters)
          .then(() => navigate("16-prof-report-results"))
          .catch((error) => showToast(error.message));
      });
    }

    // Focus code input if modal opened
    if (screenId === "05-student-scan") {
      // Nothing extra needed on render
    }
  }

  async function handleGlobalClick(e) {
    const state = global.AttendlyStore.getState();

    // Password eye toggle
    const eyeBtn = e.target.closest("[data-toggle-pw]");
    if (eyeBtn) {
      const input = document.getElementById(eyeBtn.getAttribute("data-toggle-pw"));
      if (input) {
        input.type = input.type === "password" ? "text" : "password";
      }
      return;
    }

    // Roster filter tab
    const rosterTabBtn = e.target.closest("[data-roster-tab]");
    if (rosterTabBtn) {
      state.rosterFilter.tab = rosterTabBtn.getAttribute("data-roster-tab");
      global.AttendlyStore.save();
      render();
      return;
    }

    // Direct navigation attribute
    const navBtn = e.target.closest("[data-nav]");
    if (navBtn) {
      closeModal();
      navigate(navBtn.getAttribute("data-nav"));
      return;
    }

    // Action handlers
    const actionEl = e.target.closest("[data-action]");
    if (!actionEl) return;
    const action = actionEl.getAttribute("data-action");

    switch (action) {
      case "choose-student":
        navigate("03-student-login");
        break;
      case "choose-professor":
        navigate("09-prof-login");
        break;
      case "switch-to-professor":
        await global.AttendlyStore.login("aya@due.com", "password123");
        showToast("Signed in as Dr. Aya");
        navigate("10-prof-dashboard");
        break;
      case "switch-to-student":
        await global.AttendlyStore.login("omar@gmail.com", "password123");
        showToast("Signed in as omar");
        navigate("04-student-home");
        break;
      case "logout":
        await global.AttendlyStore.logout();
        showToast("Signed out");
        navigate("01-choose-role");
        break;
      case "brand-easter":
        showToast("Attendly · Smart Campus Attendance");
        break;
      case "forgot-password": {
        const isProf = actionEl.getAttribute("data-role") === "professor";
        openModal(`
          <h3 style="margin:0;font-size:18px;font-weight:700;">Reset password</h3>
          <p style="margin:6px 0 14px;font-size:13px;color:var(--text-secondary);">
            Enter your university email to receive a password reset link.
          </p>
          <div class="input-box">
            <img class="input-icon" src="assets/icons/mail-muted.svg" alt="" />
            <input class="input-control" id="reset-email-input" type="email" value="${isProf ? state.professor.email : state.student.email}" />
          </div>
          <div style="display:flex;gap:10px;margin-top:16px;">
            <button type="button" class="btn-secondary" data-action="close-modal">Cancel</button>
            <button type="button" class="btn-primary ${isProf ? "prof" : ""}" data-action="send-reset-link">Send link</button>
          </div>
        `);
        break;
      }
      case "send-reset-link": {
        const emailInput = document.getElementById("reset-email-input");
        const email = emailInput ? emailInput.value.trim() : "";
        await global.AttendlyStore.forgotPassword(email);
        closeModal();
        showToast("If that email is registered, a reset request was saved.");
        break;
      }
      case "close-modal":
        closeModal();
        break;
      case "open-notifications": {
        const role = actionEl.getAttribute("data-role");
        const items = state.notifications.filter((n) => n.role === role);
        openModal(`
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:14px;">
            <h3 style="margin:0;font-size:18px;font-weight:700;">Notifications</h3>
            <button type="button" class="text-link-${role === "professor" ? "prof" : "student"}" data-action="close-modal">Done</button>
          </div>
          <div style="display:flex;flex-direction:column;gap:10px;">
            ${items
              .map(
                (n) => `
              <div class="card-14" style="padding:12px 14px;">
                <div style="display:flex;justify-content:space-between;gap:8px;">
                  <strong style="font-size:13px;">${n.title}</strong>
                  <span style="font-size:10px;color:var(--text-secondary);">${n.time}</span>
                </div>
                <p style="margin:4px 0 0;font-size:12px;color:var(--text-secondary);">${n.body}</p>
              </div>
            `
              )
              .join("")}
          </div>
        `);
        break;
      }
      case "simulate-qr-scan": {
        const active = global.AttendlyStore.getActiveSession();
        if (!active.id || active.status !== "live") {
          showToast("There is no live session to check in to.");
          return;
        }
        state.pendingScanSessionId = active.id;
        global.AttendlyStore.save();
        showToast(`QR recognized: ${active.code}`);
        navigate("06-student-identity");
        break;
      }
      case "open-session-code-modal": {
        const active = global.AttendlyStore.getActiveSession();
        openModal(`
          <h3 style="margin:0;font-size:18px;font-weight:700;">Enter session code</h3>
          <p style="margin:6px 0 14px;font-size:13px;color:var(--text-secondary);">
            Type the code displayed by your professor (e.g. <strong>${active.code}</strong>).
          </p>
          <div class="input-box">
            <input class="input-control" id="manual-session-code" type="text" value="${active.code}" placeholder="ALG-0512" style="text-transform:uppercase;font-weight:600;letter-spacing:0.06em;" />
          </div>
          <p class="field-error" id="manual-code-err" hidden></p>
          <div style="display:flex;gap:10px;margin-top:16px;">
            <button type="button" class="btn-secondary" data-action="close-modal">Cancel</button>
            <button type="button" class="btn-primary" data-action="submit-session-code">Continue</button>
          </div>
        `);
        break;
      }
      case "submit-session-code": {
        const input = document.getElementById("manual-session-code");
        const err = document.getElementById("manual-code-err");
        const entered = (input ? input.value : "").trim().toUpperCase();
        const found = state.sessions.find((s) => s.code.toUpperCase() === entered);
        if (!found) {
          if (err) {
            err.textContent = `No session found for "${entered}".`;
            err.hidden = false;
          }
          return;
        }
        if (found.status !== "live") {
          if (err) {
            err.textContent = `Session ${found.code} is not open for check-in.`;
            err.hidden = false;
          }
          return;
        }
        state.pendingScanSessionId = found.id;
        global.AttendlyStore.save();
        closeModal();
        navigate("06-student-identity");
        break;
      }
      case "confirm-student-checkin": {
        const session =
          state.sessions.find((s) => s.id === state.pendingScanSessionId) ||
          global.AttendlyStore.getActiveSession();
        await performStudentCheckIn(session);
        break;
      }
      case "cycle-checkin-window": {
        const options = [10, 15, 20, 30];
        const curr = state.draftWindowMinutes || 15;
        state.draftWindowMinutes = options[(options.indexOf(curr) + 1) % options.length];
        global.AttendlyStore.save();
        render();
        break;
      }
      case "copy-session-code": {
        const code = actionEl.getAttribute("data-code");
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(code).catch(() => {});
        }
        showToast(`Copied session code ${code}`);
        break;
      }
      case "toggle-session-status": {
        const session = global.AttendlyStore.getActiveSession();
        const next = session.status === "live" ? "ended" : "live";
        await global.AttendlyStore.setSessionStatus(session.id, next);
        showToast(next === "live" ? "Session reopened" : "Session ended");
        render();
        break;
      }
      case "select-roster-student": {
        state.selectedRosterStudentId = actionEl.getAttribute("data-student-id");
        state.manageDraftStatus = undefined;
        state.manageDraftReason = undefined;
        global.AttendlyStore.save();
        navigate("14-prof-manage");
        break;
      }
      case "choose-manage-status": {
        state.manageDraftStatus = actionEl.getAttribute("data-status");
        const reasonEl = document.getElementById("manage-reason-input");
        if (reasonEl) state.manageDraftReason = reasonEl.value;
        render();
        break;
      }
      case "save-manage-correction": {
        const session = global.AttendlyStore.getActiveSession();
        const student =
          session.roster.find((r) => r.id === state.selectedRosterStudentId) ||
          session.roster.find((r) => r.id === "812747923") ||
          session.roster[0];
        if (!student) {
          showToast("No student record to update.");
          return;
        }
        const nextStatus =
          state.manageDraftStatus ||
          (student.status === "Pending" || student.status === "Absent" ? "Late" : student.status);
        const reasonInput = document.getElementById("manage-reason-input");
        const reason = reasonInput ? reasonInput.value.trim() : "Confirmed in class.";
        await global.AttendlyStore.correctRoster({
          sessionId: session.id,
          studentId: student.id,
          status: nextStatus,
          reason: reason || "Manual correction"
        });
        state.manageDraftStatus = undefined;
        state.manageDraftReason = undefined;
        showToast(`Updated ${student.name} → ${nextStatus}`);
        render();
        break;
      }
      case "export-csv":
        await exportCSVReport();
        break;
      case "export-pdf":
        exportPDFReport();
        break;
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    document.body.addEventListener("click", (event) => {
      handleGlobalClick(event).catch((error) => showToast(error.message || "Something went wrong"));
    });

    const backdrop = document.getElementById("modal-backdrop");
    if (backdrop) {
      backdrop.addEventListener("click", (e) => {
        if (e.target === backdrop) closeModal();
      });
    }

    document.querySelectorAll("[data-quick-role]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const role = btn.getAttribute("data-quick-role");
        const creds = role === "professor"
          ? ["aya@due.com", "password123"]
          : ["omar@gmail.com", "password123"];
        global.AttendlyStore.login(creds[0], creds[1])
          .then(() => navigate(role === "professor" ? "10-prof-dashboard" : "04-student-home"))
          .catch((error) => showToast(error.message));
      });
    });

    const resetBtn = document.getElementById("reset-demo-btn");
    if (resetBtn) {
      resetBtn.addEventListener("click", () => {
        global.AttendlyStore.reset()
          .then(() => {
            showToast("Database reset");
            navigate("01-choose-role");
          })
          .catch((error) => showToast(error.message));
      });
    }

    const hashScreen = window.location.hash ? window.location.hash.slice(1) : "";
    global.AttendlyStore.init().then(() => {
      const state = global.AttendlyStore.getState();
      if (hashScreen && SCREEN_META[hashScreen]) {
        navigate(hashScreen);
        return;
      }
      const saved = state.currentScreen;
      const savedMeta = SCREEN_META[saved];
      if (state.role && savedMeta && savedMeta.group === state.role) {
        navigate(saved);
      } else if (state.role === "professor") {
        navigate("10-prof-dashboard");
      } else if (state.role === "student") {
        navigate("04-student-home");
      } else {
        state.currentScreen = "01-choose-role";
        render();
      }
    });
  });

  global.AttendlyApp = { navigate, render, showToast };
})(window);
