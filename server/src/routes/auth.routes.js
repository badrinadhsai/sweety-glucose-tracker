import { Router } from 'express';
import { asyncHandler } from '../lib/asyncHandler.js';
import { signup, login } from '../services/auth.service.js';

const router = Router();

// POST /api/auth/signup  { name, email, password } -> 201 { token, user }
router.post(
  '/signup',
  asyncHandler(async (req, res) => {
    const result = await signup(req.body ?? {});
    res.status(201).json(result);
  }),
);

// POST /api/auth/login  { email, password } -> 200 { token, user }
router.post(
  '/login',
  asyncHandler(async (req, res) => {
    const result = await login(req.body ?? {});
    res.status(200).json(result);
  }),
);

export default router;
