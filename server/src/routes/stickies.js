import { Router } from 'express';
import { StickyNote, STICKY_COLORS } from '../models3.js';
import { requireAuth } from '../auth.js';

const router = Router();
router.use(requireAuth);

const MAX_NOTES = 30;
const MAX_ITEMS = 50;

// a to-do list as the app sends it -> [{ text, done }], trimmed to the limits
const cleanItems = (items) =>
  (Array.isArray(items) ? items : [])
    .slice(0, MAX_ITEMS)
    .map((i) => ({ text: String(i?.text ?? '').slice(0, 300), done: Boolean(i?.done) }));

const findOwn = (req) => StickyNote.findOne({ _id: req.params.id, userId: req.user.id });

// GET /api/stickies -> every sticky note, in the order they were made
router.get('/', async (req, res) => {
  const stickies = await StickyNote.find({ userId: req.user.id }).sort({ order: 1, createdAt: 1 });
  res.json({ stickies });
});

// POST /api/stickies { kind: text | list, color } -> a new, empty note at the end
router.post('/', async (req, res) => {
  const count = await StickyNote.countDocuments({ userId: req.user.id });
  if (count >= MAX_NOTES) return res.status(400).json({ message: `You can keep up to ${MAX_NOTES} sticky notes. Delete one to add another.` });
  const last = await StickyNote.findOne({ userId: req.user.id }).sort({ order: -1 }).select('order');
  const kind = req.body.kind === 'list' ? 'list' : 'text';
  const sticky = await StickyNote.create({
    userId: req.user.id,
    kind,
    color: STICKY_COLORS.includes(req.body.color) ? req.body.color : 'yellow',
    items: kind === 'list' ? [{ text: '', done: false }] : [],
    order: (last?.order ?? -1) + 1,
  });
  res.status(201).json({ sticky });
});

// PATCH /api/stickies/:id { text?, items?, color?, kind? } -> saved as the user types
router.patch('/:id', async (req, res) => {
  const sticky = await findOwn(req);
  if (!sticky) return res.status(404).json({ message: 'Sticky note not found' });
  const { text, items, color, kind } = req.body;
  if (text !== undefined) sticky.text = String(text).slice(0, 5000);
  if (items !== undefined) sticky.items = cleanItems(items);
  if (color !== undefined) {
    if (!STICKY_COLORS.includes(color)) return res.status(400).json({ message: 'Unknown colour' });
    sticky.color = color;
  }
  if (kind !== undefined) {
    if (!['text', 'list'].includes(kind)) return res.status(400).json({ message: 'Unknown kind of note' });
    sticky.kind = kind;
  }
  await sticky.save();
  res.json({ sticky });
});

// DELETE /api/stickies/:id
router.delete('/:id', async (req, res) => {
  const sticky = await findOwn(req);
  if (!sticky) return res.status(404).json({ message: 'Sticky note not found' });
  await sticky.deleteOne();
  res.json({ message: 'Sticky note deleted' });
});

export default router;
