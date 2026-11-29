// The login token is kept in sessionStorage, not localStorage.
// sessionStorage belongs to one browser tab and is wiped when that tab (or the browser) is closed,
// so leaving the website logs the user out. A refresh keeps them logged in.
const KEY = 'token';

// tokens saved by the old version (in localStorage) would keep people logged in for days: remove them
try {
  localStorage.removeItem(KEY);
} catch {
  /* storage blocked */
}

export function getToken() {
  try {
    return sessionStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export function setToken(token) {
  try {
    sessionStorage.setItem(KEY, token);
  } catch {
    /* storage blocked: the session lasts until the page is reloaded */
  }
}

export function clearToken() {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}
