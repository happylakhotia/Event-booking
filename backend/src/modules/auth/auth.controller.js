import { loginUser, registerUser } from './auth.service.js';

export async function register(req, res) {
  const result = await registerUser(res.locals.body);
  res.status(201).json({ data: result });
}

export async function login(req, res) {
  const result = await loginUser(res.locals.body);
  res.status(200).json({ data: result });
}

