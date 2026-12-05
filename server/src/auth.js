import jwt from 'jsonwebtoken';
import { User } from './models.js';
import { deleteGuest } from './guest.js';

// Protects a route: reads "Authorization: Bearer <token>" and sets req.user
export async function requireAuth(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    if (!token) return res.status(401).json({ message: 'Not authenticated' });

    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(payload.id);
    if (!user) return res.status(401).json({ message: 'User no longer exists' });
    // a guest whose time is over is deleted on the spot
    if (user.isGuest && user.guestExpiresAt && user.guestExpiresAt <= new Date()) {
      await deleteGuest(user._id);
      return res.status(401).json({ message: 'Your guest session has ended' });
    }

    req.user = user;
    next();
  } catch {
    res.status(401).json({ message: 'Invalid or expired token' });
  }
}
