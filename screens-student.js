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

  function renderStudentHome(state) {
    const activeSession = global.AttendlyStore.getActiveSession();
    const stats = global.AttendlyStore.getStudentAttendanceStats();
    const courseInfo = state.courses.find((c) => c.code === activeSession.courseCode) || state.courses[0];

    return `
      <div class="home-header">
        <div>
          <p class="home-date">${esc(state.campusDate || "MONDAY, 12 MAY")}</p>
          <h1 class="home-greeting">Good morning, ${esc(state.student.firstName)}</h1>
        </div>
        <button type="button" class="bell-btn" data-action="open-notifications" data-role="student" aria-label="Notifications">
          <img src="assets/icons/bell.svg" alt="" />
          <span class="bell-dot"></span>
        </button>
      </div>

      <div class="lecture-hero-card">
        <div>
          <span class="pill pill-white-student">UP NEXT · ${esc(activeSession.startTime)}</span>
        </div>
        <h2 class="lecture-hero-title">${esc(activeSession.courseTitle)}</h2>
        <p class="lecture-hero-meta">${esc(activeSession.courseCode)} &nbsp;•&nbsp; ${esc(courseInfo.instructor)}</p>
        <div class="lecture-hero-room">
          <img src="assets/icons/calendar-white.svg" alt="" />
          <span>${esc(activeSession.location)} &nbsp;·&nbsp; ${esc(activeSession.startTime)}–${esc(activeSession.endTime)}</span>
        </div>
      </div>

      <div class="section-heading-row">
        <h3 class="section-heading">Your attendance</h3>
        <span class="section-meta">This semester</span>
      </div>

      <div class="card-18 overview-card">
        <div class="overview-top">
          <span class="stat-big-blue">${stats.rate}%</span>
          <span class="pill ${stats.rate >= 75 ? "pill-success" : "pill-warning"}">
            ${stats.rate >= 75 ? "On track" : "Needs focus"}
          </span>
        </div>
        <p class="overview-sub">${stats.attended} of ${stats.total} lectures attended</p>
        <div class="progress-track">
          <div class="progress-fill" style="width: ${Math.min(100, stats.rate)}%;"></div>
        </div>
      </div>

      <button type="button" class="btn-primary" style="margin-top: 24px;" data-nav="05-student-scan">
        Scan QR to mark attendance
        <img class="btn-right-icon" src="assets/icons/scan-white.svg" alt="" />
      </button>

      <div class="note-box student" style="margin-top: 20px;">
        <p>Attendance totals are loaded from your account on the server.</p>
      </div>
    `;
  }

  function renderStudentScan(state) {
    const activeSession = global.AttendlyStore.getActiveSession();
    const qrSvg = global.AttendlyQR.renderQRMatrixSvg(activeSession.code, 176);

    return `
      ${renderTopBar("04-student-home")}

      <h1 class="page-title">Scan session QR</h1>
      <p class="page-subtitle">Point your camera at your professor’s QR.</p>

      <div class="scanner-box" data-action="simulate-qr-scan" role="button" tabindex="0" aria-label="Simulate scanning active session QR code">
        <span class="scan-corner tl"></span>
        <span class="scan-corner tr"></span>
        <span class="scan-corner bl"></span>
        <span class="scan-corner br"></span>
        <div class="scan-line"></div>

        <div class="qr-card-inner">
          ${qrSvg}
        </div>

        <span class="camera-sample-pill">TAP TO CHECK IN · ${esc(activeSession.code)}</span>
      </div>

      <p style="text-align: center; font-size: 12px; font-weight: 500; color: var(--text-secondary); margin: 16px 0 14px;">
        Keep the code inside the frame
      </p>

      <button type="button" class="btn-secondary" data-action="open-session-code-modal">
        Enter session code instead
      </button>

      <div class="note-box student" style="margin-top: 16px;">
        <p>Tap the frame to check in with <strong>${esc(activeSession.code || "a live code")}</strong>, or enter the code your professor is showing.</p>
      </div>
    `;
  }

  function renderStudentIdentity(state) {
    const session = state.sessions.find((s) => s.id === state.pendingScanSessionId) || global.AttendlyStore.getActiveSession();

    return `
      ${renderTopBar("05-student-scan")}

      <h1 class="page-title">Confirm it’s you</h1>
      <p class="page-subtitle">Check your identity before recording attendance.</p>

      <div style="margin-top: 20px;">
        <span class="pill pill-student">STEP 2 OF 2</span>
      </div>

      <div class="card identity-card">
        <div class="identity-top">
          <div class="identity-emblem">
            <img src="assets/icons/id-blue.svg" alt="" />
          </div>
          <div>
            <p class="identity-name">${esc(state.student.fullName)}</p>
            <p class="identity-id">${esc(state.student.displayBadgeId)}</p>
          </div>
        </div>
        <div class="identity-footer">
          <span style="font-size: 12px; color: var(--text-secondary);">${esc(state.student.university)}</span>
          <span class="pill pill-student">Student</span>
        </div>
      </div>

      <div class="card-18 session-details-card">
        <p style="margin: 0; font-size: 14px; font-weight: 600; color: var(--text-primary);">${esc(session.courseTitle)}</p>
        <p style="margin: 0; font-size: 12px; color: var(--text-secondary);">${esc(session.courseCode)} &nbsp;·&nbsp; ${esc(session.location)}</p>
        <p style="margin: 0; font-size: 12px; color: var(--text-secondary);">${esc(session.date)} &nbsp;·&nbsp; ${esc(session.startTime)}–${esc(session.endTime)}</p>
      </div>

      <div class="note-box student" style="margin-top: 18px;">
        <p style="font-weight: 600;">Identity check</p>
        <p>Confirm the account that will be written to this session’s roster.</p>
      </div>

      <button type="button" class="btn-primary" style="margin-top: 18px;" data-action="confirm-student-checkin">
        Confirm identity &amp; continue
        <img class="btn-right-icon" src="assets/icons/shield-white.svg" alt="" />
      </button>
    `;
  }

  function renderStudentSuccess(state) {
    const r = state.lastCheckInReceipt;
    return `
      <div class="success-center">
        <span class="pill pill-success">CHECKED IN</span>

        <div class="success-halo">
          <div class="success-emblem">
            <img src="assets/icons/check-white-lg.svg" alt="" />
          </div>
        </div>

        <h1 class="page-title" style="margin-top: 24px;">You’re checked in!</h1>
        <p class="page-subtitle">You’re ready for today’s lecture.</p>

        <div class="card receipt-card">
          <p style="margin: 0; font-size: 18px; font-weight: 700; color: var(--text-primary);">${esc(r.courseTitle)}</p>
          <p style="margin: 6px 0 0; font-size: 12px; color: var(--text-secondary);">${esc(r.courseCode)} &nbsp;·&nbsp; ${esc(r.room)}</p>

          <div class="receipt-row">
            <span style="color: var(--text-secondary);">Recorded at</span>
            <span style="font-weight: 600; color: var(--text-primary);">${esc(r.recordedAt)}</span>
          </div>

          <div class="receipt-row" style="margin-top: 16px;">
            <span style="color: var(--text-secondary);">Identity status</span>
            <span class="pill pill-success">${esc(r.identityStatus)}</span>
          </div>
        </div>

        <button type="button" class="btn-primary" style="margin-top: 24px;" data-nav="08-student-history">
          View attendance history
        </button>

        <div class="note-box student" style="margin-top: 18px; text-align: left;">
          <p>This check-in is saved in the database and appears on the professor roster.</p>
        </div>
      </div>
    `;
  }

  function renderStudentHistory(state) {
    const { month, course } = state.historyFilters;
    const months = ["All months", ...new Set(state.studentHistory.map((item) => item.month))];
    const courses = ["All courses", ...state.courses.map((c) => c.title)];

    const filtered = state.studentHistory.filter((item) => {
      const monthOk = month === "All months" || item.month === month;
      const courseOk =
        course === "All courses" ||
        item.courseTitle.toLowerCase() === course.toLowerCase();
      return monthOk && courseOk;
    });

    const stats =
      month === "May 2025" && course === "All courses"
        ? global.AttendlyStore.getStudentAttendanceStats()
        : {
            attended: filtered.filter((i) => i.status === "Present" || i.status === "Late").length,
            absent: filtered.filter((i) => i.status === "Absent").length,
            total: filtered.length,
            rate: filtered.length
              ? Math.round(
                  (filtered.filter((i) => i.status === "Present" || i.status === "Late").length /
                    filtered.length) *
                    100
                )
              : 0
          };

    const pillClass = (st) => {
      if (st === "Present") return "pill-success";
      if (st === "Late") return "pill-warning";
      return "pill-danger";
    };

    return `
      <div style="margin-top: 24px;">
        <h1 class="page-title">Attendance history</h1>
        <p class="page-subtitle">A clear view of your learning journey.</p>
      </div>

      <div class="filter-pills-row">
        <select class="filter-select-pill active-student" id="history-month-filter" aria-label="Filter by month">
          ${months
            .map((m) => `<option value="${esc(m)}" ${m === month ? "selected" : ""}>${esc(m)} ⌄</option>`)
            .join("")}
        </select>
        <select class="filter-select-pill idle" id="history-course-filter" aria-label="Filter by course">
          ${courses
            .map((c) => `<option value="${esc(c)}" ${c === course ? "selected" : ""}>${esc(c)} ⌄</option>`)
            .join("")}
        </select>
      </div>

      <div class="card-18 monthly-overview-card">
        <div>
          <p style="margin: 0; font-size: 30px; font-weight: 700; color: var(--student-primary); line-height: 1.2;">
            ${stats.rate}%
          </p>
          <p style="margin: 4px 0 0; font-size: 11px; color: var(--text-secondary);">Attendance rate</p>
        </div>
        <div style="text-align: left; min-width: 110px;">
          <p style="margin: 0; font-size: 14px; font-weight: 600; color: var(--success);">${stats.attended} present</p>
          <p style="margin: 10px 0 0; font-size: 12px; font-weight: 500; color: var(--danger);">${stats.absent} absent</p>
        </div>
      </div>

      <div class="section-heading-row" style="margin-top: 22px;">
        <h3 class="section-heading">Recent lectures</h3>
      </div>

      <div class="history-list">
        ${
          filtered.length
            ? filtered
                .map(
                  (row) => `
          <div class="card-14 history-row">
            <span class="history-date">${esc(row.dateLabel)}</span>
            <div class="history-info">
              <p class="history-course">${esc(row.courseTitle)}</p>
              <p class="history-sub">${esc(row.timeLabel)}</p>
            </div>
            <span class="pill ${pillClass(row.status)}">${esc(row.status)}</span>
          </div>
        `
                )
                .join("")
            : `<div class="note-box student">No lecture records match the selected filters.</div>`
        }
      </div>

      <p style="margin: 16px 0 0; font-size: 10px; color: var(--text-secondary);">
        Showing ${filtered.length} records · ${esc(month)}
      </p>
    `;
  }

  function renderStudentProfile(state) {
    const stats = global.AttendlyStore.getStudentAttendanceStats();
    return `
      <div style="margin-top: 24px;">
        <span class="pill pill-student">STUDENT PROFILE</span>
        <h1 class="page-title" style="margin-top: 12px;">${esc(state.student.fullName)}</h1>
        <p class="page-subtitle">${esc(state.student.email)} · ${esc(state.student.university)}</p>
      </div>

      <div class="card identity-card" style="margin-top: 20px;">
        <div class="identity-top">
          <div class="identity-emblem">
            <img src="assets/icons/id-blue.svg" alt="" />
          </div>
          <div>
            <p class="identity-name">${esc(state.student.displayBadgeId)}</p>
            <p class="identity-id">Account ID: ${esc(state.student.studentId)}</p>
          </div>
        </div>
        <div class="identity-footer">
          <span style="font-size: 12px; color: var(--text-secondary);">Overall attendance</span>
          <span class="pill pill-success">${stats.rate}% · On track</span>
        </div>
      </div>

      <div class="section-heading-row">
        <h3 class="section-heading">Enrolled courses</h3>
      </div>

      <div class="history-list">
        ${state.courses
          .map(
            (c) => `
          <div class="card-14 history-row">
            <span class="pill pill-student">${esc(c.code)}</span>
            <div class="history-info">
              <p class="history-course">${esc(c.title)}</p>
              <p class="history-sub">${esc(c.instructor)} · ${esc(c.room)}</p>
            </div>
          </div>
        `
          )
          .join("")}
      </div>

      <button type="button" class="btn-secondary" style="margin-top: 22px;" data-action="switch-to-professor">
        Open professor demo
      </button>

      <button type="button" class="btn-secondary" style="margin-top: 10px; color: var(--danger);" data-action="logout">
        Log out
      </button>
    `;
  }

  global.AttendlyStudentScreens = {
    "04-student-home": renderStudentHome,
    "05-student-scan": renderStudentScan,
    "06-student-identity": renderStudentIdentity,
    "07-student-success": renderStudentSuccess,
    "08-student-history": renderStudentHistory,
    "student-profile": renderStudentProfile
  };
})(window);
