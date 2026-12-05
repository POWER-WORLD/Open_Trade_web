import { Router } from 'express';
import { requireAuth } from '../modules/identity/index.js';
import { asyncHandler } from '../shared/middleware/asyncHandler.js';
import { SellerPortfolio } from '../modules/account/entities/SellerPortfolioEntity.js';
import { sendWithETag } from '../utils/apiHelpers.js';
import { delCached, withCache } from '../utils/cacheService.js';
import {
  normalizeRequiredCategories,
  normalizeSubcategories
} from '../shared/utils/taxonomyHelper.js';

const router = Router();

const getSellerId = (req) => {
  const seller_id = req.auth?.seller_id ?? req.auth?.user_id;
  if (!seller_id) {
    const error = new Error('Authentication required: seller identity not found');
    error.statusCode = 401;
    throw error;
  }
  return String(seller_id);
};

// GET /api/portfolio - Get full portfolio data for logged-in seller
router.get(
  '/',
  requireAuth,
  asyncHandler(async (req, res) => {
    const seller_id = getSellerId(req);
    const portfolio = await withCache(`seller1:v1:portfolio:${seller_id}`, 60, async () => {
      let existing = await SellerPortfolio.findOne({ seller_id }).lean();
      if (!existing) {
        const created = await SellerPortfolio.findOneAndUpdate(
          { seller_id },
          { $setOnInsert: { seller_id, workSamples: [], certifications: [], experiences: [] } },
          { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
        ).lean();
        existing = created;
      }
      return existing;
    });

    return sendWithETag(req, res, {
      status: 'success',
      data: portfolio
    }, { maxAge: 30 });
  })
);

// POST /api/portfolio/samples - Add a new Work Sample
router.post(
  '/samples',
  requireAuth,
  asyncHandler(async (req, res) => {
    const seller_id = getSellerId(req);
    const { categories, subcategories, ...restBody } = req.body || {};
    const sampleData = {
      id: `sample_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
      ...restBody,
      categories: normalizeRequiredCategories(categories),
      subcategories: normalizeSubcategories(subcategories)
    };

    let portfolio = await SellerPortfolio.findOne({ seller_id });
    if (!portfolio) {
      portfolio = new SellerPortfolio({ seller_id, workSamples: [], certifications: [], experiences: [] });
    }

    portfolio.workSamples.push(sampleData);
    await portfolio.save();
    await delCached(`seller1:v1:portfolio:${seller_id}`);

    res.status(201).json({
      status: 'success',
      message: 'Work sample added successfully',
      data: sampleData
    });
  })
);

// PUT /api/portfolio/samples/:id - Update a Work Sample
router.put(
  '/samples/:id',
  requireAuth,
  asyncHandler(async (req, res) => {
    const seller_id = getSellerId(req);
    const { id } = req.params;

    const portfolio = await SellerPortfolio.findOne({ seller_id });
    if (!portfolio) {
      return res.status(404).json({ status: 'error', message: 'Portfolio not found' });
    }

    const itemIndex = portfolio.workSamples.findIndex((item) => item.id === id);
    if (itemIndex === -1) {
      return res.status(404).json({ status: 'error', message: 'Work sample not found' });
    }

    const { categories, subcategories, ...restBody } = req.body || {};
    const existingItem = portfolio.workSamples[itemIndex].toObject();
    portfolio.workSamples[itemIndex] = {
      ...existingItem,
      ...restBody,
      categories: normalizeRequiredCategories(categories ?? existingItem.categories),
      subcategories: normalizeSubcategories(subcategories ?? existingItem.subcategories),
      id
    };
    await portfolio.save();
    await delCached(`seller1:v1:portfolio:${seller_id}`);

    res.json({
      status: 'success',
      message: 'Work sample updated successfully',
      data: portfolio.workSamples[itemIndex]
    });
  })
);

// DELETE /api/portfolio/samples/:id - Delete a Work Sample
router.delete(
  '/samples/:id',
  requireAuth,
  asyncHandler(async (req, res) => {
    const seller_id = getSellerId(req);
    const { id } = req.params;

    const portfolio = await SellerPortfolio.findOne({ seller_id });
    if (!portfolio) {
      return res.status(404).json({ status: 'error', message: 'Portfolio not found' });
    }

    portfolio.workSamples = portfolio.workSamples.filter((item) => item.id !== id);
    await portfolio.save();
    await delCached(`seller1:v1:portfolio:${seller_id}`);

    res.json({
      status: 'success',
      message: 'Work sample deleted successfully'
    });
  })
);

// POST /api/portfolio/certifications - Add a Certification
router.post(
  '/certifications',
  requireAuth,
  asyncHandler(async (req, res) => {
    const seller_id = getSellerId(req);
    const certData = {
      id: `cert_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
      ...req.body
    };

    let portfolio = await SellerPortfolio.findOne({ seller_id });
    if (!portfolio) {
      portfolio = new SellerPortfolio({ seller_id, workSamples: [], certifications: [], experiences: [] });
    }

    portfolio.certifications.push(certData);
    await portfolio.save();
    await delCached(`seller1:v1:portfolio:${seller_id}`);

    res.status(201).json({
      status: 'success',
      message: 'Certification added successfully',
      data: certData
    });
  })
);

// PUT /api/portfolio/certifications/:id - Update Certification
router.put(
  '/certifications/:id',
  requireAuth,
  asyncHandler(async (req, res) => {
    const seller_id = getSellerId(req);
    const { id } = req.params;

    const portfolio = await SellerPortfolio.findOne({ seller_id });
    if (!portfolio) {
      return res.status(404).json({ status: 'error', message: 'Portfolio not found' });
    }

    const itemIndex = portfolio.certifications.findIndex((item) => item.id === id);
    if (itemIndex === -1) {
      return res.status(404).json({ status: 'error', message: 'Certification not found' });
    }

    portfolio.certifications[itemIndex] = {
      ...portfolio.certifications[itemIndex].toObject(),
      ...req.body,
      id
    };
    await portfolio.save();
    await delCached(`seller1:v1:portfolio:${seller_id}`);

    res.json({
      status: 'success',
      message: 'Certification updated successfully',
      data: portfolio.certifications[itemIndex]
    });
  })
);

// DELETE /api/portfolio/certifications/:id - Delete Certification
router.delete(
  '/certifications/:id',
  requireAuth,
  asyncHandler(async (req, res) => {
    const seller_id = getSellerId(req);
    const { id } = req.params;

    const portfolio = await SellerPortfolio.findOne({ seller_id });
    if (!portfolio) {
      return res.status(404).json({ status: 'error', message: 'Portfolio not found' });
    }

    portfolio.certifications = portfolio.certifications.filter((item) => item.id !== id);
    await portfolio.save();
    await delCached(`seller1:v1:portfolio:${seller_id}`);

    res.json({
      status: 'success',
      message: 'Certification deleted successfully'
    });
  })
);

// POST /api/portfolio/experience - Add Experience
router.post(
  '/experience',
  requireAuth,
  asyncHandler(async (req, res) => {
    const seller_id = getSellerId(req);
    const expData = {
      id: `exp_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
      ...req.body
    };

    let portfolio = await SellerPortfolio.findOne({ seller_id });
    if (!portfolio) {
      portfolio = new SellerPortfolio({ seller_id, workSamples: [], certifications: [], experiences: [] });
    }

    portfolio.experiences.push(expData);
    await portfolio.save();
    await delCached(`seller1:v1:portfolio:${seller_id}`);

    res.status(201).json({
      status: 'success',
      message: 'Experience added successfully',
      data: expData
    });
  })
);

// PUT /api/portfolio/experience/:id - Update Experience
router.put(
  '/experience/:id',
  requireAuth,
  asyncHandler(async (req, res) => {
    const seller_id = getSellerId(req);
    const { id } = req.params;

    const portfolio = await SellerPortfolio.findOne({ seller_id });
    if (!portfolio) {
      return res.status(404).json({ status: 'error', message: 'Portfolio not found' });
    }

    const itemIndex = portfolio.experiences.findIndex((item) => item.id === id);
    if (itemIndex === -1) {
      return res.status(404).json({ status: 'error', message: 'Experience detail not found' });
    }

    portfolio.experiences[itemIndex] = {
      ...portfolio.experiences[itemIndex].toObject(),
      ...req.body,
      id
    };
    await portfolio.save();
    await delCached(`seller1:v1:portfolio:${seller_id}`);

    res.json({
      status: 'success',
      message: 'Experience detail updated successfully',
      data: portfolio.experiences[itemIndex]
    });
  })
);

// DELETE /api/portfolio/experience/:id - Delete Experience
router.delete(
  '/experience/:id',
  requireAuth,
  asyncHandler(async (req, res) => {
    const seller_id = getSellerId(req);
    const { id } = req.params;

    const portfolio = await SellerPortfolio.findOne({ seller_id });
    if (!portfolio) {
      return res.status(404).json({ status: 'error', message: 'Portfolio not found' });
    }

    portfolio.experiences = portfolio.experiences.filter((item) => item.id !== id);
    await portfolio.save();
    await delCached(`seller1:v1:portfolio:${seller_id}`);

    res.json({
      status: 'success',
      message: 'Experience detail deleted successfully'
    });
  })
);

export default router;
