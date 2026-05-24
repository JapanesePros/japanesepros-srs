// api/srs.js — JapanesePros SRS API
// Deploy on Vercel (free tier). Endpoint: https://your-app.vercel.app/api/srs
// Called by Adalo after each flashcard swipe.

export default function handler(req, res) {
  // Allow CORS (required for Adalo to call this)
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'POST only' });
  }

  const {
    quality,      // 0–5 from user rating (Left swipe = 1, Right swipe = 4)
    interval,     // current interval_days (default 1)
    ease_factor,  // current ease_factor (default 2.5)
    repetitions   // current repetitions (default 0)
  } = req.body;

  // Validate inputs
  if (quality === undefined || interval === undefined || ease_factor === undefined || repetitions === undefined) {
    return res.status(400).json({ error: 'Missing required fields: quality, interval, ease_factor, repetitions' });
  }

  // ── SM-2 Algorithm ──────────────────────────────────────────────
  let newInterval = interval;
  let newEase = Math.max(
    1.3,
    ease_factor + 0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02)
  );
  let newReps = repetitions;

  if (quality < 3) {
    // Forgotten — reset to beginning
    newReps = 0;
    newInterval = 1;
  } else {
    // Remembered — advance interval
    newReps += 1;
    if (newReps === 1)      newInterval = 1;
    else if (newReps === 2) newInterval = 6;
    else                    newInterval = Math.round(interval * newEase);
  }
  // ────────────────────────────────────────────────────────────────

  // Calculate next review date
  const nextDate = new Date();
  nextDate.setDate(nextDate.getDate() + newInterval);

  return res.status(200).json({
    interval_days:      newInterval,
    ease_factor:        parseFloat(newEase.toFixed(2)),
    repetitions:        newReps,
    next_review_date:   nextDate.toISOString()
  });
}
