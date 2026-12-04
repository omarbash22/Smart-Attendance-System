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

  function renderChooseRole() {
    return `
      <div class="choose-header-row">
        <span class="pill pill-student">SMART CAMPUS</span>
        <button type="button" class="brand-mark-pill" data-action="brand-easter">Attendly</button>
      </div>

      <h1 class="hero-headline">Attendance,<br />made effortless.</h1>
      <p class="hero-subline">One classroom. Everyone connected.</p>

      <h2 class="role-prompt">How will you use Attendly?</h2>

      <button type="button" class="role-card student" data-action="choose-student">
        <div class="role-icon-tile student">
          <img src="assets/icons/book-blue.svg" alt="" />
        </div>
        <div class="role-card-body">
          <p class="role-card-title">Student</p>
          <p class="role-card-desc">Scan in. Stay on track.</p>
        </div>
        <img class="role-chevron" src="assets/icons/chevron-blue.svg" alt="" />
      </button>

      <button type="button" class="role-card professor" data-action="choose-professor">
        <div class="role-icon-tile professor">
          <img src="assets/icons/user-purple.svg" alt="" />
        </div>
        <div class="role-card-body">
          <p class="role-card-title">Professor</p>
          <p class="role-card-desc">Start sessions. See the bigger picture.</p>
        </div>
        <img class="role-chevron" src="assets/icons/chevron-purple.svg" alt="" />
      </button>

      <div class="note-box student" style="margin-top: 38px;">
        <p style="font-weight: 600;">Campus accounts</p>
        <p>Sign in with a student or professor account stored in the Attendly database.</p>
      </div>
    `;
  }

  function renderStudentSignup(state) {
    return `
      ${renderTopBar("01-choose-role")}

      <h1 class="page-title">Create your account</h1>
      <p class="page-subtitle">Your next chapter starts here.</p>

      <form id="student-signup-form" class="form-stack" style="margin-top: 26px;" novalidate>
        <div class="field-group">
          <label class="field-label" for="signup-name">Full name</label>
          <div class="input-box">
            <img class="input-icon" src="assets/icons/user-muted.svg" alt="" />
            <input class="input-control" id="signup-name" name="fullName" type="text" value="" placeholder="Full name" required />
          </div>
        </div>

        <div class="field-group">
          <label class="field-label" for="signup-id">Student ID</label>
          <div class="input-box">
            <img class="input-icon" src="assets/icons/id-muted.svg" alt="" />
            <input class="input-control" id="signup-id" name="studentId" type="text" value="" placeholder="e.g. 81274723" required />
          </div>
        </div>

        <div class="field-group">
          <label class="field-label" for="signup-email">University email</label>
          <div class="input-box">
            <img class="input-icon" src="assets/icons/mail-muted.svg" alt="" />
            <input class="input-control" id="signup-email" name="email" type="email" value="" placeholder="name@university.edu" required />
          </div>
        </div>

        <div class="field-group">
          <label class="field-label" for="signup-password">Password</label>
          <div class="input-box">
            <img class="input-icon" src="assets/icons/lock-muted.svg" alt="" />
            <input class="input-control" id="signup-password" name="password" type="password" value="" minlength="8" placeholder="At least 8 characters" required />
            <button type="button" class="eye-btn" data-toggle-pw="signup-password" aria-label="Toggle password visibility">
              <img src="assets/icons/eye-muted.svg" alt="" />
            </button>
          </div>
          <p class="field-hint">Use at least 8 characters.</p>
        </div>

        <label class="checkbox-row" style="margin-top: 2px;">
          <input type="checkbox" id="signup-consent" checked hidden />
          <span class="checkbox-visual checked" id="signup-consent-visual">
            <img src="assets/icons/check-white-sm.svg" alt="" />
          </span>
          <span class="checkbox-label">I agree to the Terms and Privacy Notice.</span>
        </label>

        <p class="field-error" id="signup-error" hidden></p>

        <button type="submit" class="btn-primary" style="margin-top: 6px;">
          Create student account
        </button>

        <div style="text-align: center; margin-top: 4px;">
          <button type="button" class="text-link-student" data-nav="03-student-login">
            Already have an account?&nbsp;&nbsp;Log in
          </button>
        </div>
      </form>
    `;
  }

  function renderStudentLogin(state) {
    return `
      ${renderTopBar("01-choose-role")}

      <h1 class="page-title">welcome back${state.student.firstName ? ", " + esc(state.student.firstName) : ""}</h1>
      <p class="page-subtitle">Log in to your student account.</p>

      <div style="margin-top: 24px;">
        <span class="pill pill-student">STUDENT</span>
      </div>

      <form id="student-login-form" class="form-stack" style="margin-top: 20px;" novalidate>
        <div class="field-group">
          <label class="field-label" for="slogin-email">University email</label>
          <div class="input-box">
            <img class="input-icon" src="assets/icons/mail-muted.svg" alt="" />
            <input class="input-control" id="slogin-email" name="email" type="email" value="${esc(state.student.email || "omar@gmail.com")}" required />
          </div>
        </div>

        <div class="field-group">
          <label class="field-label" for="slogin-password">Password</label>
          <div class="input-box">
            <img class="input-icon" src="assets/icons/lock-muted.svg" alt="" />
            <input class="input-control" id="slogin-password" name="password" type="password" value="password123" required />
            <button type="button" class="eye-btn" data-toggle-pw="slogin-password" aria-label="Toggle password visibility">
              <img src="assets/icons/eye-muted.svg" alt="" />
            </button>
          </div>
          <div style="text-align: right; margin-top: 4px;">
            <button type="button" class="text-link-student" data-action="forgot-password" data-role="student">
              Forgot password?
            </button>
          </div>
        </div>

        <p class="field-error" id="slogin-error" hidden></p>

        <button type="submit" class="btn-primary" style="margin-top: 12px;">
          Log in
        </button>

        <div style="text-align: center; margin-top: 8px;">
          <button type="button" class="text-link-student" data-nav="02-student-signup">
            New to Attendly?&nbsp;&nbsp;Create account
          </button>
        </div>
      </form>

      <div class="note-box student" style="margin-top: 28px;">
        <p style="font-weight: 600;">Demo student account</p>
        <p>omar@gmail.com · password123. New accounts are saved in the database.</p>
      </div>
    `;
  }

  function renderProfessorLogin(state) {
    return `
      ${renderTopBar("01-choose-role")}

      <div class="prof-theme">
        <h1 class="page-title">Hello, Professor</h1>
        <p class="page-subtitle">Your classroom, at a glance.</p>

        <div style="margin-top: 24px;">
          <span class="pill pill-prof">PROFESSOR</span>
        </div>

        <form id="prof-login-form" class="form-stack" style="margin-top: 20px;" novalidate>
          <div class="field-group">
            <label class="field-label" for="plogin-email">University email</label>
            <div class="input-box">
              <input class="input-control" id="plogin-email" name="email" type="email" value="${esc(state.professor.email || "aya@due.com")}" required />
              <img class="input-icon-sm" src="assets/icons/mail-muted.svg" alt="" />
            </div>
          </div>

          <div class="field-group">
            <label class="field-label" for="plogin-password">Password</label>
            <div class="input-box">
              <input class="input-control" id="plogin-password" name="password" type="password" value="password123" required />
              <button type="button" class="eye-btn" data-toggle-pw="plogin-password" aria-label="Toggle password visibility">
                <img src="assets/icons/eye-muted.svg" alt="" />
              </button>
            </div>
            <div style="text-align: right; margin-top: 4px;">
              <button type="button" class="text-link-prof" data-action="forgot-password" data-role="professor">
                Forgot password?
              </button>
            </div>
          </div>

          <p class="field-error" id="plogin-error" hidden></p>

          <button type="submit" class="btn-primary prof" style="margin-top: 12px;">
            Log in
          </button>

          <p style="text-align: center; font-size: 12px; color: var(--text-secondary); margin: 8px 0 0;">
            Need access? Contact your administrator
          </p>
        </form>

        <div class="note-box prof" style="margin-top: 28px;">
          <p style="font-weight: 600;">Demo professor account</p>
          <p>aya@due.com · password123. Sessions and roster changes are stored in the database.</p>
        </div>
      </div>
    `;
  }

  global.AttendlyAuthScreens = {
    "01-choose-role": renderChooseRole,
    "02-student-signup": renderStudentSignup,
    "03-student-login": renderStudentLogin,
    "09-prof-login": renderProfessorLogin
  };
})(window);
