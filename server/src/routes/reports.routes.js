import { Router } from 'express';
import { asyncHandler } from '../lib/asyncHandler.js';
import { requireAuth } from '../middleware/auth.js';
import { buildReport } from '../services/reports.service.js';
import { todayIso } from '../db/reportQueries.js';

const router = Router();

router.use(requireAuth);

/**
 * All three routes take ?date=YYYY-MM-DD and default to today when it is
 * missing, so the UI can just call them.
 *
 *   GET /api/reports/daily          the selected date
 *   GET /api/reports/month-to-date  1st of the month .. selected date
 *   GET /api/reports/monthly        the whole previous month
 *
 * Each answers 200 { report } with the shape described in
 * services/reports.service.js.
 */
function reportRoute(type) {
  return asyncHandler(async (req, res) => {
    const report = await buildReport({
      userId: req.user.id,
      type,
      selectedDate: req.query.date || todayIso(),
    });
    res.json({ report });
  });
}

router.get('/daily', reportRoute('daily'));
router.get('/month-to-date', reportRoute('month_to_date'));
router.get('/monthly', reportRoute('previous_month'));

export default router;
