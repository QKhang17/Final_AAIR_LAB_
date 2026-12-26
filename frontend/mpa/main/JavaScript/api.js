/* Shared API client for the original HTML screens. */
window.AAIR = (() => {
    const base = (window.AAIR_API_BASE_URL || 'http://localhost:8080/api').replace(/\/$/, '');
    const homes = {
        ADMIN: 'Admin', MANAGER: 'Manager', USER: 'User/Basic', AI_LABELER: 'User/AILabeling',
        MANUAL_LABELER: 'User/ManualLabeling', REVIEWER: 'User/ManualReview',
        RESULT_ANALYST: 'User/ResultAnalysis', TERMINOLOGY: 'User/Terminology',
    };
    const loginPath = '/main/HTML/Home/signIn.html';
    const changePasswordPath = '/main/HTML/Home/changePassword.html';
    function loginUrl() {
        const returnTo = `${location.pathname}${location.search}${location.hash}`;
        return `${loginPath}?returnTo=${encodeURIComponent(returnTo)}`;
    }
    function csrfCookie() {
        const match = document.cookie.match(/(?:^|; )XSRF-TOKEN=([^;]+)/);
        return match ? decodeURIComponent(match[1]) : null;
    }
    async function csrfToken() {
        const existing = csrfCookie();
        if (existing) return existing;
        const response = await fetch(base + '/auth/csrf', { credentials: 'include' });
        if (!response.ok) throw new Error('Cannot establish a secure request session.');
        const body = await response.json().catch(() => null);
        return csrfCookie() || body?.token || body?.data?.token || null;
    }
    function saveSession(_token, user) {
        // The access token is an HttpOnly cookie. Keep only non-sensitive routing
        // metadata in sessionStorage so every API request is cookie-authenticated.
        sessionStorage.removeItem('aair_access_token');
        localStorage.removeItem('aair_access_token');
        sessionStorage.removeItem('aair_user');
        localStorage.removeItem('aair_user');
        if (user) sessionStorage.setItem('aair_user', JSON.stringify(user));
    }
    function logout() {
        csrfToken().then(token => fetch(base + '/auth/logout', {
            method: 'POST', credentials: 'include',
            headers: token ? { 'X-XSRF-TOKEN': token } : {}, keepalive: true,
        })).catch(() => {});
        sessionStorage.removeItem('aair_access_token');
        sessionStorage.removeItem('aair_user');
        localStorage.removeItem('aair_access_token');
        localStorage.removeItem('aair_user');
        location.assign(loginPath);
    }
    function clearSession() {
        sessionStorage.removeItem('aair_access_token');
        sessionStorage.removeItem('aair_user');
        localStorage.removeItem('aair_access_token');
        localStorage.removeItem('aair_user');
    }
    async function request(path, options = {}) {
        const { json, blob, suppressAuthRedirect, ...init } = options;
        const requestInit = { ...init, credentials: 'include' };
        const headers = new Headers(requestInit.headers);
        if (json !== undefined) {
            headers.set('Content-Type', 'application/json');
            requestInit.body = JSON.stringify(json);
        }
        const method = String(requestInit.method || 'GET').toUpperCase();
        if (!['GET', 'HEAD', 'OPTIONS'].includes(method)) {
            const token = await csrfToken();
            if (token) headers.set('X-XSRF-TOKEN', token);
        }
        let lastResponse;
        let lastBody;
        try { lastResponse = await fetch(base + path, { ...requestInit, headers }); }
        catch { throw new Error('Cannot connect to API server. Please check backend and network connection.'); }
        if (lastResponse.ok) {
            if (blob) return lastResponse.blob();
            const body = await lastResponse.json().catch(() => null);
            return body?.data;
        }
        lastBody = await lastResponse.json().catch(() => null);
        if (lastResponse.status === 401 && path !== '/auth/login' && !suppressAuthRedirect) {
            clearSession();
            location.replace(loginUrl());
        }
        // The account still has the password from the email; the API refuses everything else until it is changed.
        if (lastBody?.code === 'PASSWORD_CHANGE_REQUIRED') location.replace(changePasswordPath);
        const error = new Error(lastBody?.message || `Request failed (${lastResponse?.status || 0}).`);
        error.status = lastResponse?.status;
        error.code = lastBody?.code;
        error.details = lastBody?.details;
        throw error;
    }
    function home(role) {
        if (!homes[role]) throw new Error('Account role is not supported.');
        return `/main/HTML/${homes[role]}/Dashboard.html`;
    }
    function assetUrl(path) {
        if (!path) return '';
        if (/^(?:https?:|data:|blob:)/i.test(path)) return path;
        const apiUrl = new URL(base, location.href);
        return `${apiUrl.origin}${path.startsWith('/') ? path : `/${path}`}`;
    }
    async function guard() {
        const user = await request('/auth/me');
        if (user.mustChangePassword) { location.replace(changePasswordPath); return null; }
        const directory = `/main/HTML/${homes[user.role]}/`;
        if (!location.pathname.startsWith(directory)) { location.replace(home(user.role)); return null; }
        return user;
    }
    return { request, assetUrl, home, homes, changePasswordPath, guard, logout, clearSession, saveSession };
})();
