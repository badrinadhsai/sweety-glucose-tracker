import { Router } from 'express';
import { asyncHandler } from '../lib/asyncHandler.js';
import { requireAuth } from '../middleware/auth.js';
import {
  listReadings,
  getReading,
  createReading,
  updateReading,
  deleteReading,
} from '../services/readings.service.js';

const router = Router();

// Everything under /api/readings is private.
router.use(requireAuth);

// GET /api/readings?from=YYYY-MM-DD&to=YYYY-MM-DD -> 200 { readings: [...] }
// TODO(bonus): ?page=1&limit=20 pagination is one of the optional tasks.
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const readings = await listReadings({
      userId: req.user.id,
      from: req.query.from,
      to: req.query.to,
    });
    res.json({ readings });
  }),
);

// GET /api/readings/:id -> 200 { reading }
router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const reading = await getReading({ userId: req.user.id, readingId: Number(req.params.id) });
    res.json({ reading });
  }),
);

// POST /api/readings  { date, slot, value } -> 201 { reading }
router.post(
  '/',
  asyncHandler(async (req, res) => {
    const reading = await createReading({ userId: req.user.id, input: req.body ?? {} });
    res.status(201).json({ reading });
  }),
);

// PUT /api/readings/:id  { date, slot, value } -> 200 { reading }
router.put(
  '/:id',
  asyncHandler(async (req, res) => {
    const reading = await updateReading({
      userId: req.user.id,
      readingId: Number(req.params.id),
      input: req.body ?? {},
    });
    res.json({ reading });
  }),
);

// DELETE /api/readings/:id -> 204
router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    await deleteReading({ userId: req.user.id, readingId: Number(req.params.id) });
    res.status(204).end();
  }),
);

export default router;
