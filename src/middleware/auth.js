const { sendError } = require('../utils/http');

function createAuth({ sessionCookie, appPassword, cookieSecure = false, cookiePath = '/' }) {
  function isAuthed(req) {
    return req.cookies[sessionCookie] === appPassword;
  }

  function requireAuth(req, res, next) {
    if (isAuthed(req)) return next();
    return sendError(res, 401, 'UNAUTHORIZED', 'Please unlock the locker first.');
  }

  function login(req, res) {
    const password = String(req.body.password || '');
    if (password !== appPassword) {
      return sendError(res, 401, 'INVALID_PASSWORD', 'That password did not unlock this locker.');
    }
    res.cookie(sessionCookie, appPassword, {
      httpOnly: true,
      sameSite: 'lax',
      secure: cookieSecure,
      path: cookiePath,
      maxAge: 1000 * 60 * 60 * 24 * 14,
    });
    return res.json({ data: { authenticated: true } });
  }

  function logout(_req, res) {
    res.clearCookie(sessionCookie, { path: cookiePath });
    return res.json({ data: { authenticated: false } });
  }

  function status(req, res) {
    return res.json({ data: { authenticated: isAuthed(req) } });
  }

  return { isAuthed, requireAuth, login, logout, status };
}

module.exports = {
  createAuth,
};
