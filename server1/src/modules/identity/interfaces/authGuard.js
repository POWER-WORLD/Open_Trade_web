export const createRequireAuth = ({ tokenService }) =>
  (req, res, next) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'Unauthorized: missing token' });
    }

    const token = authHeader.replace('Bearer ', '').trim();

    try {
      const payload = tokenService.verifyAccessToken(token);
      req.auth = payload;
      return next();
    } catch (error) {
      return res.status(401).json({ message: 'Unauthorized: invalid token' });
    }
  };
