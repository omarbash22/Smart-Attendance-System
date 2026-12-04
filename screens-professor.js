(function (global) {
  function esc(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function renderTopBar(backTarget) {
    return `
      <div class="top-bar">
        <button type="button" class="back-btn" data-nav="${backTarget}" aria-label="Go back">
          <img src="assets/icons/back.svg" alt="" />
        </button>
        <span class="top-brand-title">Attendly</span>
      </div>
    `;
  }

  function statusPillClass(status) {
    if (status === "Present") return "pill-success";
    if (status === "Late") return "pill-warning";
    if (status === "Pending") return "pill-warning";
    return "pill-danger";
  }

  function renderProfessorDashboard(state) {
    const activeSession = global.AttendlyStore.getActiveSession();
    const stats = global.AttendlyStore.getRosterStats(activeSession);
    const sessionsTodayCount = state.dashboard ? state.dashboard.sessionsToday : state.sessions.length;
    const enrolledStudents = state.dashboard ? state.dashboard.enrolledStudents : 0;

    return `
      <div class="home-header">
        <div>
          <p class="home-date">${esc(state.campusDate || "MONDAY, 12 MAY")}</p>
          <h1 class="home-greeting prof">Hello, ${esc(state.professor.name)}</h1>
        </div>
        <button type="button" class="bell-btn" data-action="open-notifications" data-role="professor" aria-label="Notifications">
          <img src="assets/icons/bell.svg" alt="" />
          <span class="bell-dot prof"></span>
        </button>
      </div>

      <div class="prof-welcome-card">
        <h2 class="prof-welcome-title">A great day to teach.</h2>
        <p class="prof-welcome-sub">${sessionsTodayCount} lectures on your schedule today</p>
      </div>

      <div class="metrics-grid">
        <div class="card-16 metric-card">
          <p class="metric-value">${sessionsTodayCount}</p>
          <p class="metric-label">Sessions today</p>
        </div>
        <div class="card-16 metric-card">
          <p class="metric-value">${enrolledStudents}</p>
          <p class="metric-label">Enrolled students</p>
        </div>
      </div>

      <div class="section-heading-row">
        <h3 class="section-heading">Current session</h3>
        <span class="pill ${activeSession.status === "live" ? "pill-success" : "pill-neutral"}">
          ${activeSession.status === "live" ? "LIVE" : activeSession.status === "scheduled" ? "SCHEDULED" : "ENDED"}
        </span>
      </div>

      <div class="card active-session-card">
        <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px;">
          <p style="margin: 0; font-size: 14px; font-weight: 600; color: var(--text-primary);">${esc(activeSession.courseTitle)}</p>
          <button type="button" class="pill pill-prof" data-nav="12-prof-qr">${esc(activeSession.code)}</button>
        </div>
        <p style="margin: 8px 0 0; font-size: 12px; color: var(--text-secondary);">
          ${esc(activeSession.courseCode)} · ${esc(activeSession.location)} · ${esc(activeSession.startTime.replace(" AM", ""))}–${esc(activeSession.endTime.replace(" AM", ""))}
        </p>

        <div class="active-session-bottom">
          <div>
            <p style="margin: 0; font-size: 25px; font-weight: 700; color: var(--prof-primary); line-height: 1.2;">
              ${stats.checkedIn} / ${stats.total}
            </p>
            <p style="margin: 2px 0 0; font-size: 10px; color: var(--text-secondary);">checked in</p>
          </div>
          <button type="button" class="roster-link-btn" data-nav="13-prof-roster">
            <span>View roster</span>
            <img src="assets/icons/chevron-purple-sm.svg" alt="" />
          </button>
        </div>
      </div>

      <button type="button" class="btn-primary prof" style="margin-top: 20px;" data-nav="11-prof-create">
        Create attendance session
        <img class="btn-right-icon" src="assets/icons/plus-white.svg" alt="" />
      </button>

      <div class="note-box prof" style="margin-top: 20px;">
        <p>Counts come from sessions and student accounts in the database.</p>
      </div>
    `;
  }

  function renderCreateSession(state) {
    const windowVal = state.draftWindowMinutes || 15;
    return `
      ${renderTopBar("10-prof-dashboard")}

      <div class="prof-theme">
        <h1 class="page-title">Create session</h1>
        <p class="page-subtitle">Set up a check-in for your next lecture.</p>

        <form id="create-session-form" class="form-stack" style="margin-top: 22px;" novalidate>
          <div class="field-group">
            <label class="field-label" for="cs-course">Course</label>
            <div class="input-box">
              <select class="input-control" id="cs-course" name="courseCode">
                ${state.courses
                  .map(
                    (c) =>
                      `<option value="${esc(c.code)}">${esc(c.title)} (${esc(c.code)})</option>`
                  )
                  .join("")}
              </select>
              <img class="input-icon-sm" src="assets/icons/down-muted.svg" alt="" />
            </div>
          </div>

          <div class="field-group">
            <label class="field-label" for="cs-title">Session title</label>
            <div class="input-box">
              <input class="input-control" id="cs-title" name="sessionTitle" type="text" value="Lecture 12 · Graph algorithms" required />
              <img class="input-icon-sm" src="assets/icons/edit-muted.svg" alt="" />
            </div>
          </div>

          <div class="field-group">
            <label class="field-label" for="cs-date">Date</label>
            <div class="input-box">
              <input class="input-control" id="cs-date" name="date" type="text" value="12 May 2025" required />
              <img class="input-icon-sm" src="assets/icons/calendar-muted.svg" alt="" />
            </div>
          </div>

          <div class="field-row-2">
            <div class="field-group">
              <label class="field-label" for="cs-start">Start time</label>
              <div class="input-box">
                <input class="input-control" id="cs-start" name="startTime" type="text" value="10:00 AM" required />
                <img class="input-icon-sm" src="assets/icons/clock-muted.svg" alt="" />
              </div>
            </div>
            <div class="field-group">
              <label class="field-label" for="cs-end">End time</label>
              <div class="input-box">
                <input class="input-control" id="cs-end" name="endTime" type="text" value="11:00 AM" required />
                <img class="input-icon-sm" src="assets/icons/clock-muted.svg" alt="" />
              </div>
            </div>
          </div>

          <div class="field-group">
            <label class="field-label" for="cs-location">Location</label>
            <div class="input-box">
              <input class="input-control" id="cs-location" name="location" type="text" value="Room B204" required />
              <img class="input-icon-sm" src="assets/icons/edit-muted.svg" alt="" />
            </div>
          </div>

          <div style="margin-top: 2px;">
            <button type="button" class="pill pill-prof" data-action="cycle-checkin-window" title="Tap to change check-in window">
              Check-in window: ${windowVal} minutes
            </button>
          </div>

          <button type="submit" class="btn-primary prof" style="margin-top: 2px;">
            Generate session QR
            <img class="btn-right-icon" src="assets/icons/arrow-white.svg" alt="" />
          </button>
        </form>
      </div>
    `;
  }

  function renderSessionQRDisplay(state) {
    const session = global.AttendlyStore.getActiveSession();
    const stats = global.AttendlyStore.getRosterStats(session);
    const qrSvg = global.AttendlyQR.renderQRMatrixSvg(session.code, 182);

    return `
      ${renderTopBar("11-prof-create")}

      <h1 class="page-title">Session ready</h1>
      <p class="page-subtitle">${esc(session.courseTitle)} · ${esc(session.courseCode)}</p>

      <div style="display: flex; align-items: center; justify-content: space-between; margin-top: 22px; gap: 10px;">
        <span class="pill pill-prof">${session.status === "live" ? "LIVE SESSION" : "SESSION " + esc(session.status.toUpperCase())}</span>
        <span class="pill pill-neutral">Closes at ${esc(session.closesAt)}</span>
      </div>

      <div class="card session-qr-card">
        <div class="session-qr-box">
          ${qrSvg}
        </div>
        <p style="margin: 12px 0 0; font-size: 14px; font-weight: 600; color: var(--text-primary);">
          Scan to join this lecture
        </p>
        <div class="session-code-row">
          <span style="font-size: 10px; font-weight: 600; color: var(--text-secondary); letter-spacing: 0.04em;">
            SESSION CODE
          </span>
          <div style="display: flex; align-items: center; gap: 12px;">
            <span style="font-size: 22px; font-weight: 700; color: var(--prof-primary);">${esc(session.code)}</span>
            <button type="button" data-action="copy-session-code" data-code="${esc(session.code)}" aria-label="Copy session code" style="display:flex;align-items:center;">
              <img src="assets/icons/copy-purple.svg" alt="" style="width: 20px; height: 20px;" />
            </button>
          </div>
        </div>
      </div>

      <button type="button" class="live-roster-entry" data-nav="13-prof-roster">
        <div>
          <p style="margin: 0; font-size: 16px; font-weight: 700; color: var(--prof-primary);">
            ${stats.checkedIn} of ${stats.total} checked in
          </p>
          <p style="margin: 4px 0 0; font-size: 11px; font-weight: 500; color: var(--text-secondary);">
            Open live attendance roster
          </p>
        </div>
        <img src="assets/icons/chevron-purple-20.svg" alt="" style="width: 20px; height: 20px;" />
      </button>

      <p style="margin: 14px 0 0; font-size: 10px; color: var(--text-secondary); text-align: center;">
        Live session code · Students can enter ${esc(session.code)} to check in
      </p>

      <div style="text-align: center; margin-top: 10px;">
        <button type="button" data-action="toggle-session-status" style="font-size: 11px; font-weight: 600; color: ${session.status === "live" ? "var(--danger)" : "var(--prof-primary)"};">
          ${session.status === "live" ? "End session" : "Reopen session"}
        </button>
      </div>
    `;
  }

  function renderLiveRoster(state) {
    const session = global.AttendlyStore.getActiveSession();
    const stats = global.AttendlyStore.getRosterStats(session);
    const { query, tab } = state.rosterFilter;
    const q = (query || "").trim().toLowerCase();

    const filtered = session.roster.filter((s) => {
      const matchesTab =
        tab === "all" ||
        (tab === "checked" && (s.status === "Present" || s.status === "Late")) ||
        (tab === "pending" && (s.status === "Pending" || s.status === "Absent"));
      const matchesQuery =
        !q || s.name.toLowerCase().includes(q) || s.id.toLowerCase().includes(q);
      return matchesTab && matchesQuery;
    });

    const visibleLimit = q || tab !== "all" ? 48 : 12;
    const shown = filtered.slice(0, visibleLimit);

    return `
      ${renderTopBar("10-prof-dashboard")}

      <div class="prof-theme">
        <h1 class="page-title">Live attendance</h1>
        <p class="page-subtitle">${esc(session.courseCode)} · ${esc(session.sessionTitle.split("·")[0].trim())} · ${esc(session.location)}</p>

        <div style="display: flex; align-items: center; justify-content: space-between; margin-top: 20px;">
          <span class="pill ${session.status === "live" ? "pill-success" : "pill-neutral"}">
            ${session.status === "live" ? "LIVE" : "ENDED"}
          </span>
          <span style="font-size: 10px; color: var(--text-secondary);">Loaded from the server</span>
        </div>

        <div class="checkin-summary-card">
          <div>
            <p style="margin: 0; font-size: 31px; font-weight: 700; line-height: 1.2;">
              ${stats.checkedIn} / ${stats.total}
            </p>
            <p style="margin: 4px 0 0; font-size: 12px; font-weight: 500; color: var(--prof-muted);">
              Students checked in
            </p>
          </div>
          <button type="button" class="pill pill-white-prof" data-roster-tab="pending">
            ${stats.pendingCount} pending
          </button>
        </div>

        <div class="input-box compact" style="margin-top: 18px;">
          <img class="input-icon-sm" src="assets/icons/search-muted.svg" alt="" />
          <input class="input-control" id="roster-search-input" type="search" value="${esc(query)}" placeholder="Search name or student ID" style="font-size: 12px;" />
        </div>

        <div style="display: flex; align-items: center; gap: 8px; margin-top: 16px; overflow-x: auto;">
          <button type="button" class="pill ${tab === "all" ? "pill-prof" : "pill-neutral"}" data-roster-tab="all">
            All (${stats.total})
          </button>
          <button type="button" class="pill ${tab === "checked" ? "pill-prof" : "pill-neutral"}" data-roster-tab="checked">
            Checked in (${stats.checkedIn})
          </button>
          <button type="button" class="pill ${tab === "pending" ? "pill-prof" : "pill-neutral"}" data-roster-tab="pending">
            Pending (${stats.pendingCount})
          </button>
        </div>

        <div class="history-list" style="margin-top: 16px;">
          ${
            shown.length
              ? shown
                  .map(
                    (student) => `
            <button type="button" class="roster-row" data-action="select-roster-student" data-student-id="${esc(student.id)}">
              <div>
                <p style="margin: 0; font-size: 13px; font-weight: 600; color: var(--text-primary);">${esc(student.name)}</p>
                <p style="margin: 3px 0 0; font-size: 10px; color: var(--text-secondary);">${esc(student.id)} · ${esc(student.time)}</p>
              </div>
              <span class="pill ${statusPillClass(student.status)}">${esc(student.status)}</span>
            </button>
          `
                  )
                  .join("")
              : `<div class="note-box prof">No students match "${esc(query)}".</div>`
          }
        </div>

        <p style="margin: 14px 0 0; font-size: 10px; color: var(--text-secondary);">
          Showing ${shown.length} of ${filtered.length} students · Tap a student to manage record
        </p>
      </div>
    `;
  }

  function renderManageRecords(state) {
    const session = global.AttendlyStore.getActiveSession();
    const student =
      session.roster.find((r) => r.id === state.selectedRosterStudentId) ||
      session.roster.find((r) => r.id === "812747923") ||
      session.roster[0];

    const draftStatus = state.manageDraftStatus || (student.status === "Pending" ? "Late" : student.status === "Absent" ? "Late" : student.status);
    const draftReason =
      state.manageDraftReason !== undefined
        ? state.manageDraftReason
        : student.note || "Arrived at 10:18 AM; confirmed in class.";

    return `
      ${renderTopBar("13-prof-roster")}

      <div class="prof-theme">
        <h1 class="page-title">Manage records</h1>
        <p class="page-subtitle">Review and correct attendance for this session.</p>

        <div class="card-14" style="margin-top: 22px; padding: 12px 16px; display: flex; align-items: center; justify-content: space-between; gap: 10px;">
          <div style="flex: 1; min-width: 0;">
            <select id="manage-session-select" class="input-control" style="font-size: 14px; font-weight: 500; width: 100%;" aria-label="Select session">
              ${state.sessions
                .map(
                  (s) =>
                    `<option value="${esc(s.id)}" ${s.id === session.id ? "selected" : ""}>${esc(s.courseTitle)}</option>`
                )
                .join("")}
            </select>
            <p style="margin: 4px 0 0; font-size: 11px; color: var(--text-secondary);">
              ${esc(session.date)} · ${session.roster.length} student records
            </p>
          </div>
          <img src="assets/icons/down-muted.svg" alt="" style="width: 18px; height: 18px; flex-shrink: 0;" />
        </div>

        <div style="display: flex; align-items: center; justify-content: space-between; margin-top: 20px;">
          <label class="field-label" style="color: var(--text-secondary);" for="manage-student-select">Selected student</label>
          <select id="manage-student-select" style="border: none; background: transparent; font-size: 11px; font-weight: 600; color: var(--prof-primary); cursor: pointer;">
            ${session.roster
              .slice(0, 15)
              .map(
                (r) =>
                  `<option value="${esc(r.id)}" ${r.id === student.id ? "selected" : ""}>${esc(r.name)} (${esc(r.status)})</option>`
              )
              .join("")}
          </select>
        </div>

        <div class="card-16" style="margin-top: 8px; padding: 16px 18px; display: flex; align-items: center; justify-content: space-between;">
          <div>
            <p style="margin: 0; font-size: 17px; font-weight: 700; color: var(--text-primary);">${esc(student.name)}</p>
            <p style="margin: 6px 0 0; font-size: 12px; color: var(--text-secondary);">${esc(student.id)}</p>
          </div>
          <span class="pill ${statusPillClass(student.status)}">${esc(student.status)}</span>
        </div>

        <p style="margin: 20px 0 0; font-size: 13px; font-weight: 600; color: var(--text-primary);">
          Change attendance status
        </p>

        <div class="choice-grid-3">
          ${["Present", "Late", "Absent"]
            .map(
              (choice) => `
            <button type="button" class="choice-btn ${draftStatus === choice ? "selected" : ""}" data-action="choose-manage-status" data-status="${choice}">
              ${choice}
            </button>
          `
            )
            .join("")}
        </div>

        <div class="field-group" style="margin-top: 18px;">
          <label class="field-label" for="manage-reason-input">Reason for correction</label>
          <div class="textarea-box">
            <textarea class="textarea-control" id="manage-reason-input" rows="2">${esc(draftReason)}</textarea>
          </div>
        </div>

        <div class="note-box prof" style="margin-top: 12px;">
          <p>Every correction is stored with the editor, time, and reason. (${state.auditLog.length} logged)</p>
        </div>

        <button type="button" class="btn-primary prof" style="margin-top: 12px;" data-action="save-manage-correction">
          Save correction
          <img class="btn-right-icon" src="assets/icons/check-white-20.svg" alt="" />
        </button>
      </div>
    `;
  }

  function renderReportFilters(state) {
    const f = state.reportFilters;
    const courseOptions = state.courses.map((c) => `${c.code} · ${c.title}`);
    const periodOptions = ["12 May 2025", "May 2025 (All)", "Spring 2025"];
    const studentOptions = [
      "All students",
      ...global.AttendlyStore.getActiveSession().roster.slice(0, 6).map((s) => s.name)
    ];
    const reportTypes = ["Session summary", "Course trend", "Individual transcript"];
    const exportFormats = ["PDF document", "CSV spreadsheet"];

    return `
      ${renderTopBar("10-prof-dashboard")}

      <div class="prof-theme">
        <h1 class="page-title">Build a report</h1>
        <p class="page-subtitle">Choose what you’d like to understand.</p>

        <form id="report-filters-form" class="form-stack" style="margin-top: 20px;">
          <div class="field-group">
            <label class="field-label" for="rf-course">Course</label>
            <div class="input-box">
              <select class="input-control" id="rf-course" name="course">
                ${courseOptions
                  .map((o) => `<option value="${esc(o)}" ${o === f.course ? "selected" : ""}>${esc(o)}</option>`)
                  .join("")}
              </select>
              <img class="input-icon-sm" src="assets/icons/down-muted.svg" alt="" />
            </div>
          </div>

          <div class="field-group">
            <label class="field-label" for="rf-period">Period</label>
            <div class="input-box">
              <select class="input-control" id="rf-period" name="period">
                ${periodOptions
                  .map((o) => `<option value="${esc(o)}" ${o === f.period ? "selected" : ""}>${esc(o)}</option>`)
                  .join("")}
              </select>
              <img class="input-icon-sm" src="assets/icons/calendar-muted.svg" alt="" />
            </div>
          </div>

          <div class="field-group">
            <label class="field-label" for="rf-student">Student</label>
            <div class="input-box">
              <select class="input-control" id="rf-student" name="student">
                ${studentOptions
                  .map((o) => `<option value="${esc(o)}" ${o === f.student ? "selected" : ""}>${esc(o)}</option>`)
                  .join("")}
              </select>
              <img class="input-icon-sm" src="assets/icons/down-muted.svg" alt="" />
            </div>
          </div>

          <div class="field-group">
            <label class="field-label" for="rf-type">Report type</label>
            <div class="input-box">
              <select class="input-control" id="rf-type" name="reportType">
                ${reportTypes
                  .map((o) => `<option value="${esc(o)}" ${o === f.reportType ? "selected" : ""}>${esc(o)}</option>`)
                  .join("")}
              </select>
              <img class="input-icon-sm" src="assets/icons/down-muted.svg" alt="" />
            </div>
          </div>

          <div class="field-group">
            <label class="field-label" for="rf-format">Export format</label>
            <div class="input-box">
              <select class="input-control" id="rf-format" name="exportFormat">
                ${exportFormats
                  .map((o) => `<option value="${esc(o)}" ${o === f.exportFormat ? "selected" : ""}>${esc(o)}</option>`)
                  .join("")}
              </select>
              <img class="input-icon-sm" src="assets/icons/down-muted.svg" alt="" />
            </div>
          </div>

          <button type="submit" class="btn-primary prof" style="margin-top: 12px;">
            Generate report
            <img class="btn-right-icon" src="assets/icons/arrow-white.svg" alt="" />
          </button>

          <p style="margin: 4px 0 0; text-align: center; font-size: 10px; color: var(--text-secondary);">
            The report is built from attendance records in the database.
          </p>
        </form>
      </div>
    `;
  }

  function renderReportResults(state) {
    const f = state.reportFilters;
    const courseCode = f.course.split("·")[0].trim();
    const report = state.report;
    const activeSession = global.AttendlyStore.getActiveSession();
    const stats = global.AttendlyStore.getRosterStats(activeSession);

    const present = report ? report.present : stats.presentCount;
    const late = report ? report.late : stats.lateCount;
    const absent = report ? report.absent : stats.pendingCount;
    const total = report ? report.total : stats.total;
    const attended = report ? report.attended : present + late;
    const rate = report ? report.rate : total > 0 ? Math.round((attended / total) * 100) : 0;
    const trend = (report && report.trend) || state.trend || [];

    return `
      ${renderTopBar("15-prof-report-filters")}

      <h1 class="page-title">Attendance report</h1>
      <p class="page-subtitle">${esc(courseCode)} · ${esc(f.period)} · ${esc(f.student)}</p>

      <div style="display: flex; align-items: center; justify-content: space-between; margin-top: 20px;">
        <span class="pill pill-prof">REPORT</span>
        <button type="button" class="text-link-prof" data-nav="15-prof-report-filters">Edit filters</button>
      </div>

      <div class="report-summary-card">
        <p style="margin: 0; font-size: 36px; font-weight: 700; line-height: 1.2;">${rate}%</p>
        <p style="margin: 6px 0 0; font-size: 12px; font-weight: 500; color: var(--prof-muted);">
          Attendance rate · ${attended} of ${total} attended
        </p>
        <p style="margin: 14px 0 0; font-size: 12px; font-weight: 600; display: flex; gap: 18px;">
          <span>${present} present</span>
          <span>${late} late</span>
          <span>${absent} absent</span>
        </p>
      </div>

      <div class="card-18 trend-chart-card">
        <p style="margin: 0; font-size: 15px; font-weight: 700; color: var(--text-primary);">Course attendance trend</p>
        <p style="margin: 4px 0 0; font-size: 10px; color: var(--text-secondary);">Last 5 sessions · Includes late arrivals</p>

        <div class="chart-canvas">
          <div class="chart-gridlines">
            <div class="chart-gridline-row"><span class="chart-y-label">100</span></div>
            <div class="chart-gridline-row"><span class="chart-y-label">50</span></div>
            <div class="chart-gridline-row"><span class="chart-y-label">0</span></div>
          </div>

          <div class="chart-bars">
            ${trend
              .map((b) => {
                const h = Math.round((b.pct / 100) * 78);
                return `
                  <div class="chart-bar-col" style="position: relative;">
                    <span class="chart-bar-val ${b.latest ? "latest" : ""}">${b.pct}%</span>
                    <div class="chart-bar ${b.latest ? "latest" : ""}" style="height: ${h}px;" title="${b.label}: ${b.pct}%"></div>
                    <span class="chart-bar-label">${b.label}</span>
                  </div>
                `;
              })
              .join("")}
          </div>
        </div>
      </div>

      <button type="button" class="btn-primary prof" style="margin-top: 14px;" data-action="export-pdf">
        Export PDF
        <img class="btn-right-icon" src="assets/icons/download-white.svg" alt="" />
      </button>

      <button type="button" class="btn-secondary" style="margin-top: 12px;" data-action="export-csv">
        Export CSV
        <img class="btn-right-icon" src="assets/icons/download-dark.svg" alt="" />
      </button>

      <p style="margin: 12px 0 0; font-size: 10px; color: var(--text-secondary);">
        CSV is downloaded from the API. PDF opens a printable view of the same rows.
      </p>
    `;
  }

  function renderProfessorProfile(state) {
    return `
      <div class="prof-theme" style="margin-top: 24px;">
        <span class="pill pill-prof">PROFESSOR PROFILE</span>
        <h1 class="page-title" style="margin-top: 12px;">${esc(state.professor.name)}</h1>
        <p class="page-subtitle">${esc(state.professor.email)} · ${esc(state.professor.department)}</p>

        <div class="card identity-card" style="margin-top: 20px;">
          <div class="identity-top">
            <div class="identity-emblem" style="background: var(--prof-soft);">
              <img src="assets/icons/user-purple.svg" alt="" />
            </div>
            <div>
              <p class="identity-name">${esc(state.professor.university)}</p>
              <p class="identity-id">${state.courses.length} active courses · ${state.sessions.length} live session(s)</p>
            </div>
          </div>
        </div>

        <div class="section-heading-row">
          <h3 class="section-heading">Recent audit log</h3>
          <span class="section-meta">${state.auditLog.length} entries</span>
        </div>

        <div class="history-list">
          ${state.auditLog
            .slice(0, 4)
            .map(
              (a) => `
            <div class="card-14 history-row">
              <div class="history-info">
                <p class="history-course">${esc(a.studentName)} (${esc(a.studentId)})</p>
                <p class="history-sub">${esc(a.fromStatus)} → ${esc(a.toStatus)} · ${esc(a.reason)}</p>
              </div>
              <span class="pill pill-prof">${esc(a.toStatus)}</span>
            </div>
          `
            )
            .join("")}
        </div>

        <button type="button" class="btn-secondary" style="margin-top: 22px;" data-action="switch-to-student">
          Open student demo
        </button>

        <button type="button" class="btn-secondary" style="margin-top: 10px; color: var(--danger);" data-action="logout">
          Log out
        </button>
      </div>
    `;
  }

  global.AttendlyProfessorScreens = {
    "10-prof-dashboard": renderProfessorDashboard,
    "11-prof-create": renderCreateSession,
    "12-prof-qr": renderSessionQRDisplay,
    "13-prof-roster": renderLiveRoster,
    "14-prof-manage": renderManageRecords,
    "15-prof-report-filters": renderReportFilters,
    "16-prof-report-results": renderReportResults,
    "prof-profile": renderProfessorProfile
  };
})(window);
