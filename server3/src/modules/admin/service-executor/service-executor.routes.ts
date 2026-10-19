import express from 'express';
import { z } from 'zod';
import * as schema from './service-executor.schema';
import * as svc from './service-executor.service';

const router = express.Router();

// GET list pending applications
router.get('/service-applications', async (req, res) => {
  try {
    const parsed = schema.listApplicationsSchema.parse(req.query);
    const page = parsed.page ? parseInt(parsed.page as string, 10) : 1;
    const limit = parsed.limit ? parseInt(parsed.limit as string, 10) : 20;
    const data = await svc.listPendingApplications({ ...parsed, page, limit });
    res.json({ success: true, data });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message });
  }
});

// GET single application
router.get('/service-applications/:id', async (req, res) => {
  try {
    const id = req.params.id;
    const app = await svc.getApplicationById(id);
    if (!app) return res.status(404).json({ success: false, error: 'Not found' });
    res.json({ success: true, data: { application: app } });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Approve application
router.patch('/service-applications/:id/approve', async (req, res) => {
  try {
    const id = req.params.id;
    const parsed = schema.approveApplicationSchema.parse(req.body);
    const admin_id = req.headers['x-admin-id'] as string | undefined;
    const result = await svc.approveApplication(id, parsed, admin_id);
    res.json({ success: true, data: result });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message });
  }
});

// Reject application
router.patch('/service-applications/:id/reject', async (req, res) => {
  try {
    const id = req.params.id;
    const parsed = schema.rejectApplicationSchema.parse(req.body);
    const admin_id = req.headers['x-admin-id'] as string | undefined;
    const result = await svc.rejectApplication(id, parsed, admin_id);
    res.json({ success: true, data: result });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message });
  }
});

// Executors list
router.get('/service-executors', async (req, res) => {
  try {
    const page = req.query.page ? parseInt(String(req.query.page), 10) : 1;
    const limit = req.query.limit ? parseInt(String(req.query.limit), 10) : 20;
    const data = await svc.listExecutors({ ...req.query, page, limit });
    res.json({ success: true, data });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Get executor
router.get('/service-executors/:employeeId', async (req, res) => {
  try {
    const emp = req.params.employeeId;
    const executor = await svc.getExecutorById(emp);
    if (!executor) return res.status(404).json({ success: false, error: 'Not found' });
    res.json({ success: true, data: { executor } });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Update executor
router.patch('/service-executors/:employeeId', async (req, res) => {
  try {
    const emp = req.params.employeeId;
    const admin_id = req.headers['x-admin-id'] as string | undefined;
    const result = await svc.updateExecutor(emp, req.body, admin_id);
    res.json({ success: true, data: result });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message });
  }
});

// Reset password
router.post('/service-executors/:employeeId/reset-password', async (req, res) => {
  try {
    const emp = req.params.employeeId;
    const newPassword = req.body.newPassword;
    if (!newPassword || newPassword.length < 8) return res.status(400).json({ success: false, error: 'Invalid password' });
    const admin_id = req.headers['x-admin-id'] as string | undefined;
    const result = await svc.resetExecutorPassword(emp, newPassword, admin_id);
    res.json({ success: true, data: result });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Create assignment
router.post('/service-assignments', async (req, res) => {
  try {
    const parsed = schema.createAssignmentSchema.parse(req.body);
    const admin_id = req.headers['x-admin-id'] as string | undefined;
    const result = await svc.createAssignment(parsed, admin_id);
    res.json({ success: true, data: result });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message });
  }
});

export default router;
