import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

import User from './models/User.js';
import Request from './models/Request.js';
import { REQUEST_STATUS, WORKFLOW_STAGE_STATUS } from './constants/requestStates.js';
import { authenticate, authorize, authorizeAny } from './middleware/auth.js';
import { resolveWorkflow, canActOnStage, advanceWorkflow } from './services/policyWorkflowEngine.js';
import { summarizeRequests } from './services/requestSummary.js';

const app = express();
const AI_SERVICE_URL = process.env.AI_SERVICE_URL || 'http://127.0.0.1:8000';
const PORT = Number(process.env.PORT || 5000);
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/knowledgeos';
const JWT_SECRET = process.env.JWT_SECRET || 'knowledgeos-development-secret';

const defaultAllowedOrigins = ['http://localhost:5173','http://127.0.0.1:5173','http://localhost:4173','http://127.0.0.1:4173'];
const configuredOrigins = String(process.env.FRONTEND_ORIGINS || '').split(',').map((origin) => origin.trim()).filter(Boolean);
const allowedOrigins = new Set([...defaultAllowedOrigins, ...configuredOrigins]);

app.use(cors({
  origin(origin, callback) { if (!origin || allowedOrigins.has(origin)) return callback(null, true); return callback(new Error(`CORS origin not allowed: ${origin}`)); },
  methods: ['GET','POST','PATCH','PUT','DELETE','OPTIONS'],
  allowedHeaders: ['Content-Type','Authorization'], optionsSuccessStatus: 204, credentials: false
}));
app.use(express.json({ limit: '25mb' }));

function normalizeDepartment(value) {
  const normalized = String(value || '').trim().toUpperCase().replace(/[\s-]+/g, '_');
  const aliases = { FINANCE: 'FINANCE_PROCUREMENT', PROCUREMENT: 'FINANCE_PROCUREMENT', SECURITY: 'INFORMATION_SECURITY', INFOSEC: 'INFORMATION_SECURITY', FACILITIES: 'ADMINISTRATION_FACILITIES', ADMINISTRATION: 'ADMINISTRATION_FACILITIES' };
  return aliases[normalized] || normalized;
}
function normalizePriority(value) { const normalized = String(value || 'NORMAL').trim().toUpperCase(); return ['LOW','NORMAL','HIGH','CRITICAL'].includes(normalized) ? normalized : 'NORMAL'; }
function normalizeBoolean(value, fallback = false) { if (typeof value === 'boolean') return value; if (typeof value === 'string') { const normalized = value.trim().toLowerCase(); if (normalized === 'true') return true; if (normalized === 'false') return false; } return fallback; }

async function analyzeWithAI(requestText, topK = 5) {
  const controller = new AbortController(); const timeout = setTimeout(() => controller.abort(), 60000);
  try {
    const response = await fetch(`${AI_SERVICE_URL}/intelligence/analyze-request`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ request: requestText, top_k: topK }), signal: controller.signal });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(payload.detail || `AI service returned ${response.status}`);
    return payload;
  } finally { clearTimeout(timeout); }
}
function buildKnowledgeEvidence(sources = []) { return Array.isArray(sources) ? sources.map((source) => ({ source: source.source || source.document_id || 'Knowledge Base', documentId: source.document_id || null, title: source.title || source.document_id || 'Knowledge document', excerpt: source.excerpt || source.content || '', relevance: Number(source.relevance ?? source.score ?? 0), documentVersion: source.document_version || source.version || null, status: source.status || null, effectiveDate: source.effective_date || null })) : []; }
async function callAI(path, options = {}) { const response = await fetch(`${AI_SERVICE_URL}${path}`, { ...options, signal: options.signal || AbortSignal.timeout(120000) }); const payload = await response.json().catch(() => ({})); if (!response.ok) { const error = new Error(payload.detail || `AI service returned ${response.status}`); error.status = response.status; throw error; } return payload; }
function canViewRequest(request, user) { if (user.role === 'System Administrator') return true; if (String(request.createdBy?._id || request.createdBy) === String(user.id)) return true; if (request.stages?.some((stage) => String(stage.assignedTo?._id || stage.assignedTo) === String(user.id))) return true; const active = request.stages?.find((stage) => stage.status === WORKFLOW_STAGE_STATUS.ACTIVE); return Boolean(active && canActOnStage(active, user)); }
function normalizeStages(stages = []) { return Array.isArray(stages) ? stages.map((stage) => ({ key: stage.key, role: stage.role, department: stage.department || null, type: stage.type, status: stage.status || WORKFLOW_STAGE_STATUS.PENDING, assignedTo: stage.assignedTo || null, decision: stage.decision || null, decisionNote: stage.decisionNote || '', startedAt: stage.startedAt || null, completedAt: stage.completedAt || null })) : []; }

app.get('/api/health', (_req, res) => res.json({ ok: true, service: 'knowledgeos-backend', time: new Date().toISOString() }));
app.post('/api/auth/login', async (req, res, next) => { try { const { email, password } = req.body || {}; if (!email || !password) return res.status(400).json({ message: 'Email and password are required' }); const user = await User.findOne({ email: String(email).trim().toLowerCase(), active: true }); if (!user || !(await bcrypt.compare(password, user.passwordHash))) return res.status(401).json({ message: 'Invalid email or password' }); const token = jwt.sign({ id: user._id.toString(), role: user.role, department: user.department, name: user.name }, JWT_SECRET, { expiresIn: '8h' }); res.json({ token, user: { id: user._id, name: user.name, email: user.email, role: user.role, department: user.department } }); } catch (error) { next(error); } });
app.get('/api/auth/me', authenticate, async (req, res, next) => { try { const user = await User.findById(req.user.id).select('-passwordHash'); if (!user) return res.status(404).json({ message: 'User not found' }); res.json({ user }); } catch (error) { next(error); } });

app.post('/api/knowledge/upload', authenticate, authorizeAny(['Knowledge Administrator', 'System Administrator']), async (req, res, next) => {
  try {
    const { filename, content_base64, department } = req.body || {};
    const normalizedDepartment = normalizeDepartment(department);
    const allowedDepartments = ['HR','IT','INFORMATION_SECURITY','FINANCE_PROCUREMENT','ADMINISTRATION_FACILITIES'];
    if (!filename || !content_base64 || !normalizedDepartment) return res.status(400).json({ message: 'filename, content_base64 and department are required' });
    if (!allowedDepartments.includes(normalizedDepartment)) return res.status(400).json({ message: 'Select a valid document department' });
    const response = await fetch(`${AI_SERVICE_URL}/knowledge/upload`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ filename, content_base64, department: normalizedDepartment }), signal: AbortSignal.timeout(120000) });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) return res.status(response.status).json({ message: payload.detail || 'Document upload failed' });
    res.status(201).json({ ...payload, uploadedBy: { id: req.user.id, name: req.user.name, role: req.user.role } });
  } catch (error) { next(error); }
});

app.delete('/api/knowledge/document', authenticate, authorizeAny(['Knowledge Administrator', 'System Administrator']), async (req, res, next) => {
  try {
    const fileName = String(req.body?.file_name || req.query?.file_name || '');
    const department = normalizeDepartment(req.body?.department || req.query?.department);
    if (!fileName || !department) return res.status(400).json({ message: 'file_name and department are required' });
    const response = await fetch(`${AI_SERVICE_URL}/knowledge/document?file_name=${encodeURIComponent(fileName)}&department=${encodeURIComponent(department)}`, { method: 'DELETE', signal: AbortSignal.timeout(120000) });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) return res.status(response.status).json({ message: payload.detail || 'Document deletion failed' });
    res.json({ ...payload, deletedBy: { id: req.user.id, name: req.user.name, role: req.user.role } });
  } catch (error) { next(error); }
});

app.post('/api/knowledge/reindex', authenticate, authorizeAny(['Knowledge Administrator', 'System Administrator']), async (_req, res, next) => { try { const response = await fetch(`${AI_SERVICE_URL}/knowledge/reindex`, { method: 'POST', signal: AbortSignal.timeout(120000) }); const payload = await response.json().catch(() => ({})); if (!response.ok) return res.status(response.status).json({ message: payload.detail || 'Knowledge reindex failed' }); res.json(payload); } catch (error) { next(error); } });
app.post('/api/auth/register', async (req, res, next) => { try { const { name, email, password } = req.body || {}; const cleanName = String(name || '').trim(); const cleanEmail = String(email || '').trim().toLowerCase(); if (cleanName.length < 2) return res.status(400).json({ message: 'Please enter your full name.' }); if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) return res.status(400).json({ message: 'Please enter a valid email address.' }); if (typeof password !== 'string' || password.length < 8) return res.status(400).json({ message: 'Password must contain at least 8 characters.' }); if (await User.exists({ email: cleanEmail })) return res.status(409).json({ message: 'An account already exists for this email address.' }); await User.create({ name: cleanName, email: cleanEmail, passwordHash: await bcrypt.hash(password, 12), role: 'Employee', department: 'IT', active: true }); res.status(201).json({ message: 'Account created. Please sign in.' }); } catch (error) { next(error); } });
app.get('/api/knowledge/documents', authenticate, async (_req, res, next) => { try { res.json(await callAI('/knowledge/documents')); } catch (error) { next(error); } });
app.post('/api/knowledge/search', authenticate, async (req, res, next) => { try { const question = String(req.body?.question || '').trim(); if (question.length < 3) return res.status(400).json({ message: 'Question must be at least 3 characters' }); res.json(await callAI('/search', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ question, top_k: req.body?.top_k || 5 }) })); } catch (error) { next(error); } });
app.get('/api/knowledge/file/:filename', authenticate, async (req, res, next) => { try { const filename = String(req.params.filename || ''); if (filename !== filename.split(/[\\/]/).pop() || !filename.toLowerCase().endsWith('.pdf')) return res.status(400).json({ message: 'Invalid PDF filename' }); const response = await fetch(`${AI_SERVICE_URL}/knowledge/file/${encodeURIComponent(filename)}`, { signal: AbortSignal.timeout(120000) }); if (!response.ok) return res.status(response.status).json({ message: 'Document not found' }); res.type('application/pdf').send(Buffer.from(await response.arrayBuffer())); } catch (error) { next(error); } });

app.post('/api/requests/analyze', authenticate, authorize('Employee'), async (req, res, next) => { try { const { request, top_k = 5 } = req.body || {}; if (!request || String(request).trim().length < 3) return res.status(400).json({ message: 'Request must be at least 3 characters' }); const ai = await analyzeWithAI(String(request).trim(), top_k); const analysis = ai.analysis || {}; const intent = analysis.intent || 'UNKNOWN'; const department = normalizeDepartment(analysis.department); if (intent === 'KNOWLEDGE_QUERY' || normalizeBoolean(analysis.action_required) === false) return res.json({ analysis: { ...analysis, department, action_required: false }, sources: buildKnowledgeEvidence(ai.sources), workflow: null, message: 'Knowledge query detected; no workflow was created.' }); const workflow = resolveWorkflow({ intent, entities: analysis.entities || {}, priority: normalizePriority(analysis.priority) }); if (department && workflow.department && normalizeDepartment(workflow.department) !== department) workflow.routingMetadata.departmentMismatch = { detected: department, workflow: normalizeDepartment(workflow.department) }; res.json({ analysis: { ...analysis, department, action_required: true }, sources: buildKnowledgeEvidence(ai.sources), workflow }); } catch (error) { next(error); } });

app.post('/api/requests', authenticate, authorize('Employee'), async (req, res, next) => { try { const { request, top_k = 5 } = req.body || {}; if (!request || String(request).trim().length < 3) return res.status(400).json({ message: 'Request must be at least 3 characters' }); const rawRequest = String(request).trim(); const ai = await analyzeWithAI(rawRequest, top_k); const analysis = ai.analysis || {}; const intent = analysis.intent || 'UNKNOWN'; const department = normalizeDepartment(analysis.department); if (intent === 'KNOWLEDGE_QUERY' || normalizeBoolean(analysis.action_required) === false) return res.status(422).json({ message: 'This is a knowledge question, not an actionable workflow request.', analysis, sources: buildKnowledgeEvidence(ai.sources) }); if (Number(analysis.confidence || 0) < 0.5) return res.status(422).json({ message: 'The request could not be confidently classified. Please clarify the request before creating a workflow.', analysis, sources: buildKnowledgeEvidence(ai.sources) }); const workflow = resolveWorkflow({ intent, entities: analysis.entities || {}, priority: normalizePriority(analysis.priority) }); const stages = normalizeStages(workflow.stages); const employee = await User.findById(req.user.id).select('-passwordHash'); const activeStage = stages.find((stage) => stage.status === WORKFLOW_STAGE_STATUS.ACTIVE); if (activeStage?.role === 'Reporting Manager' && employee.manager) activeStage.assignedTo = employee.manager; const evidence = buildKnowledgeEvidence(ai.sources); const created = await Request.create({ rawRequest, intent, department: workflow.department, priority: normalizePriority(analysis.priority), entities: analysis.entities || {}, confidence: Number(analysis.confidence || 0), actionRequired: normalizeBoolean(analysis.action_required, true), knowledgeEvidence: evidence, routingMetadata: workflow.routingMetadata, workflowId: workflow.workflowId, workflowVersion: workflow.workflowVersion, currentStage: workflow.currentStage, stages, status: stages.some((stage) => stage.status === WORKFLOW_STAGE_STATUS.ACTIVE) ? REQUEST_STATUS.IN_PROGRESS : REQUEST_STATUS.PENDING, createdBy: employee._id, employee: employee._id, requestType: intent, reason: rawRequest, auditTrail: [{ action: 'REQUEST_CREATED', actor: employee._id, details: { intent, department: workflow.department, workflowId: workflow.workflowId }, timestamp: new Date() }, { action: 'AI_ANALYZED', actor: employee._id, details: { confidence: Number(analysis.confidence || 0), entities: analysis.entities || {} }, timestamp: new Date() }, { action: 'KNOWLEDGE_RETRIEVED', actor: employee._id, details: { evidenceCount: evidence.length }, timestamp: new Date() }, { action: 'POLICY_APPLIED', actor: employee._id, details: { policyApplied: workflow.policyApplied, policyReason: workflow.policyReason, routingMetadata: workflow.routingMetadata }, timestamp: new Date() }, { action: 'WORKFLOW_STARTED', actor: employee._id, details: { currentStage: workflow.currentStage }, timestamp: new Date() }, { action: 'STAGE_ACTIVATED', actor: employee._id, details: { stage: workflow.currentStage }, timestamp: new Date() }] }); res.status(201).json({ request: await Request.findById(created._id).populate('createdBy employee', '-passwordHash'), analysis, workflow }); } catch (error) { next(error); } });

app.get('/api/requests/:id', authenticate, async (req, res, next) => { try { const request = await Request.findById(req.params.id).populate('createdBy employee', '-passwordHash').populate('stages.assignedTo', '-passwordHash').populate('decisionHistory.performedBy', '-passwordHash'); if (!request) return res.status(404).json({ message: 'Request not found' }); if (!canViewRequest(request, req.user)) return res.status(403).json({ message: 'You do not have permission to view this request' }); res.json({ request }); } catch (error) { next(error); } });

async function handleWorkflowAction(req, res, next) { try { const { action, note = '' } = req.body || {}; if (!['APPROVE','REJECT','PROCESS','ESCALATE'].includes(action)) return res.status(400).json({ message: 'Unsupported workflow action' }); const request = await Request.findById(req.params.id); if (!request) return res.status(404).json({ message: 'Request not found' }); const stage = request.stages.find((item) => item.key === request.currentStage && item.status === WORKFLOW_STAGE_STATUS.ACTIVE); if (!stage) return res.status(409).json({ message: 'Request has no active workflow stage' }); if (!canActOnStage(stage, req.user)) return res.status(403).json({ message: 'You are not authorized to act on this workflow stage' }); const result = advanceWorkflow(request.stages, stage.key, action); stage.assignedTo = req.user.id; stage.decisionNote = String(note || ''); request.stages = result.stages; request.currentStage = result.currentStage; request.status = result.status; const historyAction = { APPROVE:'APPROVED', REJECT:'REJECTED', PROCESS:'PROCESSED', ESCALATE:'ESCALATED' }[action]; request.decisionHistory.push({ stage: stage.key, action: historyAction, performedBy: req.user.id, note: String(note || ''), timestamp: new Date() }); request.auditTrail.push({ action: historyAction, actor: req.user.id, details: { stage: stage.key, note: String(note || '') }, timestamp: new Date() }); if (result.currentStage) request.auditTrail.push({ action:'STAGE_ACTIVATED', actor:req.user.id, details:{ previousStage:stage.key, newStage:result.currentStage }, timestamp:new Date() }); if (result.status === REQUEST_STATUS.REJECTED || result.status === REQUEST_STATUS.COMPLETED) request.decisionNote = String(note || ''); await request.save(); res.json({ request: await Request.findById(request._id).populate('createdBy employee', '-passwordHash'), workflow: result }); } catch (error) { next(error); } }
app.post('/api/requests/:id/action', authenticate, authorizeAny(['Reporting Manager','Department Processor','Department Head','HR Administrator']), handleWorkflowAction);
app.post('/api/requests/:id/decision', authenticate, authorizeAny(['Reporting Manager','Department Processor','Department Head','HR Administrator']), handleWorkflowAction);
app.get('/api/requests', authenticate, async (req, res, next) => { try { const all = await Request.find(req.user.role === 'Employee' ? { createdBy:req.user.id } : {}).populate('createdBy employee','-passwordHash').sort({ createdAt:-1 }); const requests = req.user.role === 'Employee' || req.user.role === 'System Administrator' ? all : all.filter((request) => { const active = request.stages?.find((stage) => stage.status === WORKFLOW_STAGE_STATUS.ACTIVE); return Boolean(active && canActOnStage(active, req.user)); }); const summary = summarizeRequests(all, req.user); res.json({ requests, summary }); } catch (error) { next(error); } });
app.use((error, _req, res, _next) => { console.error(error); if (String(error.message || '').startsWith('CORS origin not allowed:')) return res.status(403).json({ message:error.message }); res.status(error.status || 500).json({ message:error.message || 'Internal server error' }); });
mongoose.connect(MONGODB_URI).then(() => { app.listen(PORT, () => console.log(`KnowledgeOS backend running on http://localhost:${PORT}`)); }).catch((error) => { console.error('MongoDB connection failed:', error); process.exit(1); });
