import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'fallback_secret_key_minimum_32_characters';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '24h';

export interface TokenPayload {
  id: string;
  email: string;
  role: 'ADMIN' | 'MEMBER';
}

/**
 * Generates a signed JSON Web Token containing the user's ID, email, and role.
 * @param payload The fields to embed in the token signature
 * @returns A signed JWT string
 */
export const generateToken = (payload: TokenPayload): string => {
  return jwt.sign(payload, JWT_SECRET, {
    expiresIn: JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'],
  });
};

/**
 * Verifies the signature of a JSON Web Token and extracts its payload.
 * @param token The JWT string to verify
 * @returns The decoded TokenPayload if valid, or null if verification fails
 */
export const verifyToken = (token: string): TokenPayload | null => {
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as TokenPayload;
    return decoded;
  } catch (error) {
    return null;
  }
};
