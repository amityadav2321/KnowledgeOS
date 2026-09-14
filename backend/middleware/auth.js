import jwt from 'jsonwebtoken';

export function authenticate(req, res, next) {
  const token = req.headers.authorization?.split(' ')[1];

  if (!token) {
    return res.status(401).json({
      message: 'Authentication required'
    });
  }

  try {
    req.user = jwt.verify(
      token,
      process.env.JWT_SECRET
    );

    next();
  } catch {
    return res.status(401).json({
      message: 'Invalid or expired session'
    });
  }
}

/**
 * Role-based authorization.
 *
 * Example:
 * authorize('Department Processor', 'Department Head')
 */
export function authorize(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        message: 'You do not have permission for this action'
      });
    }

    next();
  };
}

/**
 * Department-aware authorization.
 *
 * Example:
 * authorizeDepartment(
 *   ['Department Processor', 'Department Head'],
 *   ['IT']
 * )
 */
export function authorizeDepartment(
  roles = [],
  departments = []
) {
  return (req, res, next) => {
    const roleAllowed =
      roles.length === 0 ||
      roles.includes(req.user.role);

    const departmentAllowed =
      departments.length === 0 ||
      departments.includes(req.user.department);

    if (!roleAllowed || !departmentAllowed) {
      return res.status(403).json({
        message:
          'You do not have permission for this department action'
      });
    }

    next();
  };
}

/**
 * Allows a user when they match either:
 *
 * 1. one of the supplied roles
 * 2. one of the supplied departments
 *
 * Useful for broader organizational access.
 */
export function authorizeAny({
  roles = [],
  departments = []
} = {}) {
  return (req, res, next) => {
    const roleAllowed =
      roles.length > 0 &&
      roles.includes(req.user.role);

    const departmentAllowed =
      departments.length > 0 &&
      departments.includes(req.user.department);

    if (roleAllowed || departmentAllowed) {
      return next();
    }

    return res.status(403).json({
      message:
        'You do not have permission for this action'
    });
  };
}