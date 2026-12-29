const express = require('express');
const AssessmentTemplate = require('../models/AssessmentTemplate');
const { protect, requireRole } = require('../middleware/auth');

const router = express.Router();

// GET /api/assessment-templates
router.get('/', protect, async (req, res, next) => {
  try {
    const includeInactive = req.query.includeInactive === 'true' && req.user.role === 'admin';
    const filter = includeInactive ? {} : { isActive: true };
    const templates = await AssessmentTemplate.find(filter).sort({ order: 1, category: 1 });
    res.json(templates);
  } catch (err) {
    next(err);
  }
});

// POST /api/assessment-templates (admin only)
router.post('/', protect, requireRole('admin'), async (req, res, next) => {
  try {
    const { category, description, order, weight, specialistMapping, questions } = req.body;
    if (!category) {
      return res.status(400).json({ message: 'Category name is required.' });
    }
    const cleanQuestions = Array.isArray(questions)
      ? questions
          .map((q) => (typeof q === 'string' ? { text: q.trim(), isActive: true } : q))
          .filter((q) => q.text)
      : [];

    const template = await AssessmentTemplate.create({
      category: category.trim(),
      description: description || '',
      order: Number(order) || 0,
      weight: Number(weight) || 1,
      specialistMapping: specialistMapping || 'Special Educator',
      questions: cleanQuestions,
      isActive: true,
    });
    res.status(201).json(template);
  } catch (err) {
    next(err);
  }
});

// PUT /api/assessment-templates/:id (admin only)
router.put('/:id', protect, requireRole('admin'), async (req, res, next) => {
  try {
    const { category, description, order, weight, specialistMapping, questions, isActive } = req.body;
    const template = await AssessmentTemplate.findById(req.params.id);
    if (!template) {
      return res.status(404).json({ message: 'Assessment category not found.' });
    }
    if (category !== undefined) template.category = category.trim();
    if (description !== undefined) template.description = description;
    if (order !== undefined) template.order = Number(order) || 0;
    if (weight !== undefined) template.weight = Number(weight) || 1;
    if (specialistMapping !== undefined) template.specialistMapping = specialistMapping;
    if (isActive !== undefined) template.isActive = Boolean(isActive);
    if (Array.isArray(questions)) {
      template.questions = questions
        .map((q) => (typeof q === 'string' ? { text: q.trim(), isActive: true } : q))
        .filter((q) => q.text && q.text.trim());
    }
    await template.save();
    res.json(template);
  } catch (err) {
    next(err);
  }
});

// POST /api/assessment-templates/:id/questions
router.post('/:id/questions', protect, requireRole('admin'), async (req, res, next) => {
  try {
    const { text } = req.body;
    if (!text || !text.trim()) {
      return res.status(400).json({ message: 'Question text is required.' });
    }
    const template = await AssessmentTemplate.findById(req.params.id);
    if (!template) {
      return res.status(404).json({ message: 'Assessment category not found.' });
    }
    template.questions.push({ text: text.trim(), isActive: true });
    await template.save();
    res.status(201).json(template);
  } catch (err) {
    next(err);
  }
});

// DELETE /api/assessment-templates/:id/questions/:questionId
router.delete(
  '/:id/questions/:questionId',
  protect,
  requireRole('admin'),
  async (req, res, next) => {
    try {
      const template = await AssessmentTemplate.findById(req.params.id);
      if (!template) {
        return res.status(404).json({ message: 'Assessment category not found.' });
      }
      template.questions = template.questions.filter(
        (q) => String(q._id) !== String(req.params.questionId)
      );
      await template.save();
      res.json(template);
    } catch (err) {
      next(err);
    }
  }
);

module.exports = router;
