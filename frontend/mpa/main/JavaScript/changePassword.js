/* Changes the signed-in user's password. Accounts with an emailed password are sent here first. */
(async () => {
    const form = document.getElementById('changePasswordForm');
    const [current, next, confirmation] = ['currentPassword', 'newPassword', 'confirmPassword'].map(id => document.getElementById(id));
    const error = document.getElementById('loginError');
    const toggle = document.getElementById('passwordToggle');
    const submit = form.querySelector('button[type="submit"]');
    const exit = document.getElementById('changePasswordExit');

    toggle.addEventListener('click', () => {
        const visible = next.type === 'password';
        [current, next, confirmation].forEach(input => { input.type = visible ? 'text' : 'password'; });
        toggle.textContent = visible ? 'Hide' : 'Show';
        toggle.setAttribute('aria-label', visible ? 'Hide password' : 'Show password');
        toggle.setAttribute('aria-pressed', String(visible));
    });

    form.addEventListener('submit', async event => {
        event.preventDefault();
        error.textContent = '';
        if (next.value !== confirmation.value) {
            error.textContent = 'The new passwords do not match.';
            confirmation.focus();
            return;
        }
        submit.disabled = true;
        form.setAttribute('aria-busy', 'true');
        try {
            const session = await AAIR.request('/profile/password', {
                method: 'PUT', json: { currentPassword: current.value, newPassword: next.value },
            });
            AAIR.saveSession(null, session.user);
            location.assign(AAIR.home(session.user.role));
        } catch (reason) {
            error.textContent = reason.message;
        } finally {
            submit.disabled = false;
            form.removeAttribute('aria-busy');
        }
    });

    try {
        const user = await AAIR.request('/auth/me');
        if (user.mustChangePassword) {
            document.getElementById('changePasswordIntro').textContent = 'You signed in with a temporary password. Choose your own password to continue.';
            exit.textContent = 'Log out';
            exit.addEventListener('click', event => { event.preventDefault(); AAIR.logout(); });
        } else {
            exit.href = AAIR.home(user.role);
        }
    } catch (reason) {
        error.textContent = reason.message;
    }
})();
