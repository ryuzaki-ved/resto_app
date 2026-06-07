const jwt = require('jsonwebtoken');

const authenticate = (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];

    if (!token) {
      return res.status(401).json({ error: 'No token provided' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.userId = decoded.userId;
    req.userRole = decoded.role;
    req.businessId = decoded.businessId;

    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Token expired, please login again' });
    }
    res.status(401).json({ error: 'Invalid token' });
  }
};

const authorize = (roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.userRole)) {
      return res.status(403).json({ error: 'Unauthorized access' });
    }
    next();
  };
};

const demoGuard = async (req, res, next) => {
  if (['POST', 'PUT', 'DELETE', 'PATCH'].includes(req.method)) {
    try {
      const { Business } = require('../models');
      if (req.businessId) {
        const business = await Business.findByPk(req.businessId);
        if (business && business.is_demo) {
          return res.status(403).json({
            error: 'Action disabled in Demo Mode. Please upgrade to a paid subscription.'
          });
        }
      }
    } catch (err) {
      console.error('Demo guard error:', err);
      return res.status(500).json({ error: 'Server error during demo check' });
    }
  }
  next();
};

module.exports = { authenticate, authorize, demoGuard };