import { Router } from 'express';
import { requireAuth } from '../auth.js';

const router = Router();
router.use(requireAuth);

const NOTIFY_KEYS = ['reminders', 'tasks', 'events', 'goals', 'habits', 'focus'];
// number settings: [smallest, largest, name shown in the error message]
const NUMBERS = {
  dailyTaskGoal: [1, 50, 'Daily task goal'],
  dailyFocusGoal: [5, 720, 'Daily focus goal'],
  focusMinutes: [1, 180, 'Focus duration'],
  breakMinutes: [1, 60, 'Break duration'],
};

// settings with a fixed list of choices: [the choices, name shown in the error message]
const CHOICES = {
  weekStartsOn: [['sunday', 'monday'], 'Week start'],
  menuPosition: [['side', 'top'], 'Menu position'],
  topMenuStyle: [['bar', 'buttons'], 'Top menu style'],
  menuLabels: [['both', 'names', 'icons'], 'Menu labels'],
  accent: [['gold', 'green', 'blue', 'rose', 'purple'], 'Accent colour'],
  textSize: [['normal', 'large', 'xlarge'], 'Text size'],
  mode: [['night', 'day'], 'Day or night'],
  font: [['space', 'grunge', 'classic', 'elegant', 'modern'], 'Font style'],
  motion: [['full', 'calm'], 'Animations'],
  dayChrome: [['dark', 'light'], 'Menu by day'],
};

// GET /api/settings
router.get('/', (req, res) => res.json({ settings: req.user.settings }));

// PUT /api/settings   body: any of the settings; only the ones that are sent are changed
router.put('/', async (req, res) => {
  const body = req.body || {};
  const settings = req.user.settings;

  for (const [key, [min, max, label]] of Object.entries(NUMBERS)) {
    if (body[key] === undefined) continue;
    const value = Number(body[key]);
    if (!Number.isInteger(value) || value < min || value > max) {
      return res.status(400).json({ message: `${label} must be a whole number from ${min} to ${max}` });
    }
    settings[key] = value;
  }

  for (const key of ['notificationsEnabled', 'timerSound']) {
    if (body[key] === undefined) continue;
    if (typeof body[key] !== 'boolean') return res.status(400).json({ message: `${key} must be true or false` });
    settings[key] = body[key];
  }

  if (body.notify !== undefined) {
    if (typeof body.notify !== 'object' || body.notify === null) return res.status(400).json({ message: 'notify must be an object' });
    for (const key of NOTIFY_KEYS) {
      if (body.notify[key] === undefined) continue;
      if (typeof body.notify[key] !== 'boolean') return res.status(400).json({ message: `notify.${key} must be true or false` });
      settings.notify[key] = body.notify[key];
    }
  }

  // settings that are one word out of a fixed list
  for (const [key, [choices, label]] of Object.entries(CHOICES)) {
    if (body[key] === undefined) continue;
    if (!choices.includes(body[key])) return res.status(400).json({ message: `${label} must be one of: ${choices.join(', ')}` });
    settings[key] = body[key];
  }

  await req.user.save();
  res.json({ settings: req.user.settings });
});

export default router;
