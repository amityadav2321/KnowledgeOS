import jwt from 'jsonwebtoken';

// Keep development startup usable without an uncommitted .env while using the
// exact same fallback as the token issuer in server.js.
const JWT_SECRET = process.env.JWT_SECRET || 'knowledgeos-development-secret';

export function authenticate(req, res, next) {
  const token = req.headers.authorization?.split(' ')[1];

  if (!token) {
    return res.status(401).json({ message: 'Authentication required' });
  }

  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    return res.status(401).json({ message: 'Invalid or expired session' });
  }
}

export function authorize(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ message: 'You do not have permission for this action' });
    }
    next();
  };
}

export function authorizeDepartment(roles = [], departments = []) {
  return (req, res, next) => {
    const roleAllowed = roles.length === 0 || roles.includes(req.user.role);
    const departmentAllowed = departments.length === 0 || departments.includes(req.user.department);

    if (!roleAllowed || !departmentAllowed) {
      return res.status(403).json({ message: 'You do not have permission for this department action' });
    }

    next();
  };
}

/**
 * Accepts either the object form { roles, departments } or the legacy
 * authorizeAny(['Role A', 'Role B']) form used by existing routes.
 */
export function authorizeAny(options = {}) {
  const normalized = Array.isArray(options) ? { roles: options } : options;
  const { roles = [], departments = [] } = normalized;

  return (req, res, next) => {
    const roleAllowed = roles.length > 0 && roles.includes(req.user.role);
    const departmentAllowed = departments.length > 0 && departments.includes(req.user.department);

    if (roleAllowed || departmentAllowed) return next();

    return res.status(403).json({ message: 'You do not have permission for this action' });
  };
}
