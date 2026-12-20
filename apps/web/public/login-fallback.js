/* Progressive login if React fails to hydrate. No-ops when data-login-hydrated=1. */
(function () {
  function bind() {
    if (document.documentElement.dataset.loginHydrated === '1') return;
    var form = document.getElementById('sumesh-login-form');
    if (!form || form.dataset.bound === '1') return;
    form.dataset.bound = '1';
    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      var err = document.getElementById('sumesh-login-error');
      var btn = form.querySelector('button[type="submit"]');
      var fd = new FormData(form);
      var email = String(fd.get('email') || '');
      var password = String(fd.get('password') || '');
      if (err) {
        err.textContent = '';
        err.classList.add('hidden');
      }
      if (btn) {
        btn.disabled = true;
        btn.textContent = 'Signing in…';
      }
      try {
        var res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: email, password: password }),
        });
        var data = await res.json().catch(function () {
          return {};
        });
        if (!res.ok) {
          throw new Error(
            (Array.isArray(data.message) ? data.message.join(', ') : data.message) || 'Login failed',
          );
        }
        if (data.accessToken) {
          localStorage.setItem('sumesh_token', data.accessToken);
          document.cookie =
            'sumesh_token=' +
            encodeURIComponent(data.accessToken) +
            '; Path=/; SameSite=Lax; Max-Age=28800';
        }
        if (data.user) {
          try {
            localStorage.setItem('sumesh_user', JSON.stringify(data.user));
          } catch (ex) {}
        }
        window.location.replace('/dashboard');
      } catch (ex) {
        if (err) {
          err.textContent = ex && ex.message ? ex.message : 'Login failed';
          err.classList.remove('hidden');
        }
        if (btn) {
          btn.disabled = false;
          btn.textContent = 'Sign in';
        }
      }
    });
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      setTimeout(bind, 50);
    });
  } else {
    setTimeout(bind, 50);
  }
  setTimeout(bind, 1200);
})();
