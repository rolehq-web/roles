/*
 * The DigiLocker session of the identity step, kept while the user is away on DigiLocker's page. In localStorage, not
 * sessionStorage: on phones DigiLocker may come back in another tab. The backend signs it for one user and one hour,
 * so it is useless to anybody else.
 */
const KEY = 'role_identity';

export function rememberIdentity(session: string) {
  try {
    localStorage.setItem(KEY, session);
  } catch {
    /* storage blocked: the return page asks to start again */
  }
}

/** The session to finish; '' when there is none or it has expired. */
export function pendingIdentity(): string {
  try {
    const session = localStorage.getItem(KEY) || '';
    // "<user id>.<expiry in seconds>.…": an expired one can't be finished any more
    return Number(session.split('.')[1]) > Date.now() / 1000 ? session : '';
  } catch {
    return '';
  }
}

export function forgetIdentity() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* nothing to remove */
  }
}
