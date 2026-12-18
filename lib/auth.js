import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';

const JWT_SECRET = process.env.JWT_SECRET || 'teddyandtales_super_secret_jwt_key_2026_at_least_32_bytes!';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';

/**
 * Hash a plain password
 */
export async function hashPassword(plainPassword) {
  const salt = await bcrypt.genSalt(10);
  return bcrypt.hash(plainPassword, salt);
}

/**
 * Compare plain password against hash
 */
export async function comparePassword(plainPassword, hashedPassword) {
  return bcrypt.compare(plainPassword, hashedPassword);
}

/**
 * Sign JWT token for a user
 */
export function signToken(user) {
  const payload = {
    userId: (user.id || user._id).toString(),
    email: user.email,
    name: user.name,
    role: user.role || 'User',
  };

  return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
}

/**
 * Verify JWT token
 */
export function verifyToken(token) {
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch (error) {
    return null;
  }
}

/**
 * Extract and authenticate user from Next.js Request (Authorization: Bearer <token>)
 */
export function getUserFromRequest(request) {
  try {
    const authHeader = request.headers.get('authorization') || request.headers.get('Authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return null;
    }

    const token = authHeader.substring(7).trim();
    if (!token) return null;

    return verifyToken(token);
  } catch {
    return null;
  }
}

/**
 * Format a User document for client JSON responses with both name and firstName/lastName fields.
 */
export function serializeUser(user) {
  const fullName = (user.name || '').trim();
  const parts = fullName.split(/\s+/).filter(Boolean);
  const firstName = parts[0] || '';
  const lastName = parts.slice(1).join(' ');

  return {
    id: user._id ? user._id.toString() : user.id,
    name: fullName,
    firstName,
    lastName,
    email: user.email,
    role: user.role,
    phone: user.phone || '',
    phoneNumber: user.phone || '',
    address: user.address || '',
    city: user.city || '',
    postalCode: user.postalCode || '',
    country: user.country || '',
    nationality: user.country || '',
    ...(user.createdAt && { createdAt: user.createdAt }),
  };
}
