import bcrypt from 'bcryptjs';
import { signToken } from '../../lib/jwt.js';
import { prisma } from '../../lib/prisma.js';
import { AppError } from '../../utils/AppError.js';
import { serializeUser } from '../../utils/serialize.js';

const BCRYPT_COST = 12;
const DUMMY_HASH = '$2b$12$CwTycUXWue0Thq9StjUM0uJ8uX9b7r2D8p5Y8vM9Z5Y4g3z6x7W8a';

export async function registerUser({ name, email, password }) {
  const passwordHash = await bcrypt.hash(password, BCRYPT_COST);

  try {
    const user = await prisma.user.create({
      data: {
        name,
        email,
        passwordHash,
        role: 'USER',
      },
    });

    const token = signToken(user.id);
    return { token, user: serializeUser(user) };
  } catch (err) {
    if (err?.code === 'P2002') {
      throw new AppError(409, 'EMAIL_EXISTS', 'An account with this email already exists');
    }
    throw err;
  }
}

export async function loginUser({ email, password }) {
  const user = await prisma.user.findUnique({
    where: { email },
  });

  if (!user) {
    await bcrypt.compare(password, DUMMY_HASH);
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
  }

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
  }

  const token = signToken(user.id);
  return { token, user: serializeUser(user) };
}

