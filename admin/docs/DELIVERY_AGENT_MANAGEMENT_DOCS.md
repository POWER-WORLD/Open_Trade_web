/**
 * openatrade ADMIN DELIVERY AGENT MANAGEMENT SYSTEM
 * Complete Implementation Guide & Architecture Documentation
 * 
 * Last Updated: 2026-05-13
 */

# ============================================================================
# SYSTEM OVERVIEW
# ============================================================================

The Admin Delivery Agent Management System provides enterprise-grade delivery
agent lifecycle management, from application processing through operational
oversight. It follows a complete workflow:

1. User applies through deliver3 platform (public onboarding)
2. Application stored in MongoDB collection
3. Admin reviews application in Admin dashboard
4. Admin approves (generates employee ID, password, regions) or rejects
5. Approved agents receive login credentials
6. Agents can login and receive delivery assignments
7. Admin monitors active operations, COD, analytics, and activity

# ============================================================================
# BACKEND ARCHITECTURE (SERVER3)
# ============================================================================

## File Structure
```
server3/src/
├── types/
│   └── delivery.ts                              (Type definitions)
├── modules/admin/delivery/
│   ├── delivery-admin.schema.ts                 (Zod validation schemas)
│   ├── delivery-admin.service.ts                (Business logic & DB operations)
│   └── delivery-admin.routes.ts                 (Express routes)
└── [existing modules...]
```

## Type System (delivery.ts)

### Core Collections

#### 1. DeliveryAgentApplication
- Submitted applications with complete information
- Status: pending | under_review | approved | rejected | resubmission_required
- Stores personal info, vehicle details, documents, experience
- Tracks admin review notes and decisions

#### 2. DeliveryAgent
- Approved agents ready for operations
- Generated employee ID (DLV-YYYY-NNNN format)
- Account status tracking
- Performance metrics (completions, failures, rating)
- COD and earnings summary

#### 3. DeliveryAgentAssignment
- Individual delivery assignments to agents
- Order tracking with pickup/delivery details
- COD information
- Status progression: pending → assigned → picked_up → in_transit → delivered

#### 4. DeliveryAgentActivityLog
- Audit trail of all agent activities
- Types: login, logout, delivery_completed, cod_collected, status_change, etc.
- Tracks admin actions (password resets, suspensions)

#### 5. DeliveryCODRecord
- Cash on delivery tracking
- Amount collection and settlement status
- Settlement batch grouping

#### 6. DeliveryAgentEarnings
- Commission and incentive tracking
- Types: commission, bonus, incentive, deduction
- Settlement status

#### 7. DeliveryAgentNotification
- Agent notifications
- Types: delivery_failed, inactive_agent, delivery_delay, etc.
- Read/unread status

#### 8. DeliveryAgentStatusLog
- Historical status changes
- Tracks suspensions, reactivations
- Admin action attribution

## Service Layer (delivery-admin.service.ts)

### Key Functions

```typescript
// Pending Applications
- getPendingApplications(filter): Get paginated applications
- getApplicationById(id): Get single application details
- approveDeliveryApplication(input, adminId): Generate employee ID, create agent
- rejectDeliveryApplication(input, adminId): Reject with reason

// Approved Agents
- getApprovedAgents(filter): Get approved agents with pagination
- getAgentByEmployeeId(employeeId): Get agent details
- updateDeliveryAgent(input, adminId): Update agent status/regions
- resetDeliveryAgentPassword(input, adminId): Reset password

// Deliveries
- assignDelivery(input, adminId): Create new delivery assignment
- getActiveDeliveries(filter): Get in-progress deliveries

// Reporting
- getCODStatus(): Get COD metrics (collected, pending, settled)
- getDeliveryAnalytics(): Get operational metrics
- getActivityMonitoring(filter): Get activity logs
```

## Validation Schemas (delivery-admin.schema.ts)

All endpoints use Zod for runtime validation:

```typescript
deliveryApplicationApprovalSchema
- applicationId (string)
- assignedRegions (string[]) - min 1 region
- password (string) - min 8 chars
- reviewNotes (string, optional)

deliveryApplicationRejectionSchema
- applicationId (string)
- reason (string) - min 5 chars
- resubmissionRequiredFor (string[], optional)

deliveryAgentUpdateSchema
- employeeId (string)
- status (enum: active|suspended|blocked|unavailable, optional)
- assignedRegions (string[], optional)

deliveryAssignmentSchema
- orderId (string)
- employeeId (string)
- pickupAddress (string) - min 5 chars
- deliveryAddress (string) - min 5 chars
- customerName (string) - min 2 chars
- customerPhone (string) - min 10 chars
- isCOD (boolean)
- codAmount (number, optional if not COD)
```

## API Endpoints

### GET /admin/delivery/applications/pending
Paginated list of pending applications with filtering
- Query params: city, state, vehicleType, page, limit
- Returns: { applications, total, page, pages }

### GET /admin/delivery/applications/:applicationId
Get complete application details including documents

### PATCH /admin/delivery/applications/:applicationId/approve
Approve application and generate employee ID
- Body: { password, assignedRegions, reviewNotes }
- Returns: { success, employeeId, message }

### PATCH /admin/delivery/applications/:applicationId/reject
Reject application with reason
- Body: { reason, resubmissionRequiredFor }
- Returns: { success, message }

### GET /admin/delivery/agents
List approved agents with pagination and filtering
- Query params: region, status, page, limit
- Returns: { agents, total, page, pages }

### GET /admin/delivery/agents/:employeeId
Get single agent's complete profile and metrics

### PATCH /admin/delivery/agents/:employeeId
Update agent (status, regions, notes)
- Body: { status, assignedRegions, reviewNotes }

### POST /admin/delivery/agents/:employeeId/reset-password
Reset agent password
- Body: { newPassword }

### POST /admin/delivery/assignments
Create new delivery assignment
- Body: { orderId, employeeId, pickupAddress, deliveryAddress, customerName, customerPhone, isCOD, codAmount }
- Returns: { success, assignmentId, message }

### GET /admin/delivery/deliveries/active
Get all active/in-transit deliveries
- Query params: employeeId, page, limit
- Returns: { assignments, total, page, pages }

### GET /admin/delivery/cod/status
Get COD metrics and statistics
- Returns: { totalCollected, pendingCount, settledCount, collectedCount }

### GET /admin/delivery/analytics
Get operational analytics and KPIs
- Returns: { completedDeliveries, failedDeliveries, activeDeliveries, totalAgents, activeAgents, completionRate }

### GET /admin/delivery/activity-monitoring
Get activity logs with filtering
- Query params: employeeId, page, limit
- Returns: { activities, total, page, pages }

# ============================================================================
# FRONTEND ARCHITECTURE (ADMIN)
# ============================================================================

## Navigation Structure

Sidebar → Delivery Agent Management (collapsible)
├── Pending Applications
├── Approved Agents
├── Suspended Agents
├── Active Deliveries
├── Delivery Assignments
├── COD Management
├── Delivery Analytics
└── Activity Monitoring

## Pages Implementation

### 1. Pending Applications (/delivery/pending-applications)
- List all pending applications
- Search by name, email, phone, ID
- Filter by city, state, vehicle type
- Pagination (20/page)
- Responsive cards & table layout
- Status badges
- Link to review page

### 2. Application Review (/delivery/pending-applications/[id])
- Complete application information display
- Sections:
  * Personal Information
  * Address Information
  * Vehicle Details
  * Delivery Experience & Preferences
  * Emergency Contact
  * Uploaded Documents (profile photo, govt ID, driving license)
  * Application Timeline
- Approval workflow:
  * Region multi-select
  * Password setup
  * Review notes
- Rejection workflow:
  * Rejection reason
  * Document resubmission selection
- Employee ID generation on approval
- Notification sent to applicant

### 3. Approved Agents (/delivery/approved-agents)
- List all approved agents
- Search by ID, name, phone, email
- Filter by region, status
- KPI cards: total agents, active, avg rating, total deliveries
- Responsive table & cards
- View agent metrics: completions, rating, COD collected
- Link to agent management page

### 4. Suspended Agents (/delivery/suspended-agents)
- Filter by suspension type
- Reactivation actions
- Agent history display

### 5. Active Deliveries (/delivery/active-deliveries)
- Real-time delivery monitoring
- Status breakdown: assigned, picked_up, in_transit, failed
- Filter by status and employee
- Route visualization (pickup → delivery → customer)
- COD information per delivery
- Auto-refresh every 30 seconds
- Pagination (25/page)

### 6. COD Management (/delivery/cod-management)
- Settlement flow diagram
- Metrics cards: collected, pending, settled, average amount
- Summary statistics
- Management actions: generate reports, reconcile COD, view history
- Settlement process documentation

### 7. Delivery Analytics (/delivery/analytics)
- KPI cards: completed, failed, active, agents, completion rate
- Charts:
  * Weekly delivery trend (line chart)
  * Delivery status distribution (pie chart)
  * Regional performance (bar chart)
- Performance metrics section
- Top performers list
- System alerts

### 8. Activity Monitoring (/delivery/activity-monitoring)
- Timeline-based activity display
- Activity types with icons and colors
- Employee filtering
- Auto-refresh every 30 seconds
- Online agents counter
- Pagination (50/page)

### 9. Delivery Assignments (/delivery/assignments)
- New assignment form
- Fields: orderId, employeeId, addresses, customer info
- COD optional fields
- Form validation
- Submission handling
- Recent assignments display

## Reusable Components

### DeliveryStatusBadge
Status indicator with color-coding
- Props: status, className
- Supports: pending, approved, rejected, active, offline, on_delivery, etc.

### DeliveryApplicationCard
Application preview card
- Used in: listings
- Shows: name, contact, location, vehicle, dates
- Linked to review page

### CODSummaryCard
Metrics card for COD
- Props: label, value, type (collected|pending|settled|amount)
- Color-coded by type

### DeliveryAnalyticsCard
Metrics card for analytics
- Props: label, value, icon, color, trend
- Shows trend percentage

### DeliveryAgentInfoCard
Agent profile card
- Shows: name, ID, deliveries, rating, completion rate, location

## Responsive Design

### Desktop (md: 768px+)
- Full tables with all columns
- Side-by-side layouts
- Charts at full size
- Multiple columns grids

### Tablet
- Compact tables
- 2-column grids
- Reduced spacing

### Mobile
- Stacked cards
- Single column
- Dropdown filters
- Simplified metrics

# ============================================================================
# DATA FLOW & WORKFLOWS
# ============================================================================

## Application Approval Workflow

1. User submits application via /delivery-agent endpoint
   - Application stored with status: "pending"
   - Documents uploaded to storage
   - Notifications sent to admin

2. Admin reviews application in dashboard
   - Accesses /delivery/pending-applications
   - Clicks application to view details
   - Reviews: personal info, documents, experience, preferences

3. Admin approves:
   - Selects assigned regions (multi-select)
   - Sets temporary password
   - Adds review notes
   - Clicks "Confirm Approval"

4. Backend processes approval:
   - Generates unique employee ID (DLV-YYYY-NNNN)
   - Hashes password (use bcrypt in production)
   - Creates DeliveryAgent document
   - Updates application status to "approved"
   - Creates activity log entry
   - Sends notification to agent email

5. Agent receives credentials
   - Employee ID: DLV-2026-0001
   - Temporary password sent via email
   - Can now login to operational platform
   - Prompted to change password

6. Agent operational access
   - Can receive delivery assignments
   - Can view assignment details
   - Can update delivery status
   - Earnings tracked

## Application Rejection Workflow

1. Admin rejects application:
   - Provides rejection reason
   - Optionally selects documents for resubmission
   - Clicks "Confirm Rejection"

2. Backend processes rejection:
   - Updates application status to "rejected" or "resubmission_required"
   - Stores rejection reason
   - Creates activity log
   - Sends email notification to applicant

3. Applicant receives rejection:
   - If resubmission_required: can resubmit specific documents
   - If rejected: application closed, can apply again

## Assignment & Delivery Workflow

1. Admin creates assignment:
   - Selects order and agent
   - Confirms pickup/delivery addresses
   - Sets customer details
   - Optionally marks as COD with amount

2. Backend processes:
   - Creates DeliveryAgentAssignment document
   - Status: "assigned"
   - Creates activity log
   - Sends notification to agent

3. Agent receives assignment:
   - Notification with pickup details
   - Can view full assignment
   - Updates status as progresses

4. Status progression:
   - assigned → picked_up → in_transit → delivered
   - Each status change logged
   - At delivery: can capture signature/photo
   - If COD: marks collection status

5. Admin monitors:
   - Sees real-time delivery progress
   - Can view all agent assignments
   - Receives alerts for delays/failures

# ============================================================================
# EMPLOYEE ID GENERATION
# ============================================================================

Format: DLV-YYYY-NNNN
Example: DLV-2026-0001

Features:
- Year-based prefix
- Sequential numbering (0001-9999 per year)
- Scalable to 10,000 agents/year
- Automatic collision detection & retry
- Unique constraint in database

Generation Process:
1. Generate candidate ID
2. Check uniqueness in database
3. If exists, retry with new random
4. Assign to agent
5. Persist in DeliveryAgent document

# ============================================================================
# SECURITY CONSIDERATIONS
# ============================================================================

### Password Handling (TODO - Production)
- Currently: Base64 encoding (for development)
- Production: Use bcrypt with salt
- Never store plaintext passwords
- Generate temporary passwords
- Force password change on first login

### Authentication
- Admin must be authenticated
- Use session tokens / JWT
- Admin ID tracked for audit logging
- All actions logged with admin ID

### Authorization
- Only admins can access delivery management
- Role-based access control (RBAC)
- Middleware to verify admin role

### Activity Logging
- All approvals logged with timestamp & admin ID
- All rejections logged with reasons
- All password resets logged
- All status changes logged
- Audit trail for compliance

### Data Protection
- Encrypt sensitive fields (phone, email)
- Use HTTPS in production
- Validate all inputs
- Sanitize outputs
- Rate limiting on APIs

# ============================================================================
# PERFORMANCE CONSIDERATIONS
# ============================================================================

## Database Indexing
Recommended MongoDB indexes:

```javascript
db.delivery_agent_applications.createIndex({ status: 1, submittedAt: -1 })
db.delivery_agent_applications.createIndex({ email: 1 }, { unique: true })
db.delivery_agent_applications.createIndex({ phone: 1 })

db.delivery_agents.createIndex({ employeeId: 1 }, { unique: true })
db.delivery_agents.createIndex({ status: 1 })
db.delivery_agents.createIndex({ accountActivatedAt: -1 })

db.delivery_agent_assignments.createIndex({ employeeId: 1, status: 1 })
db.delivery_agent_assignments.createIndex({ orderId: 1 })
db.delivery_agent_assignments.createIndex({ createdAt: -1 })

db.delivery_agent_activity_logs.createIndex({ employeeId: 1, createdAt: -1 })
```

## Pagination
- Default 20 items per page for applications
- Default 50 items per page for deliveries
- Default 100 items per page for activities
- Configurable via query params

## Caching
- Cache agent profiles for 5 minutes
- Cache COD totals for 1 minute
- Invalidate on updates
- Redis recommended for production

## API Response Times (Target)
- Pending applications list: <500ms
- Application details: <200ms
- Approval/rejection: <1000ms
- Active deliveries: <500ms
- Analytics: <2000ms

# ============================================================================
# FUTURE ENHANCEMENTS
# ============================================================================

## Phase 2
- GPS integration with live tracking
- Map display with route visualization
- Agent location updates
- Geofencing for regions

## Phase 3
- Earnings dashboard for agents
- Payment settlement UI
- Commission calculation display
- Withdrawal requests

## Phase 4
- SMS notifications
- Email templates
- Push notifications
- WhatsApp integration

## Phase 5
- Bulk operations (batch approvals)
- Bulk assignment
- Bulk email/SMS
- Import/export

## Phase 6
- Advanced analytics (heatmaps, trends)
- Machine learning for routing
- Predictive delivery time
- Demand forecasting

## Phase 7
- Integration with external logistics
- API for partner platforms
- Webhook events
- Real-time syncing

# ============================================================================
# DEPLOYMENT CHECKLIST
# ============================================================================

Before production deployment:

Security
- [ ] Replace base64 hashing with bcrypt
- [ ] Implement JWT authentication
- [ ] Add rate limiting middleware
- [ ] CORS configuration for production URLs
- [ ] Input validation/sanitization
- [ ] SQL injection prevention (N/A for MongoDB)
- [ ] XSS protection

Performance
- [ ] Database indexes created
- [ ] Redis cache configured
- [ ] CDN for static assets
- [ ] Load testing completed
- [ ] Query optimization
- [ ] Connection pooling

Operations
- [ ] MongoDB backup strategy
- [ ] Monitoring & alerting
- [ ] Error logging & reporting
- [ ] API documentation
- [ ] Runbook for common issues
- [ ] Admin training completed

Testing
- [ ] Unit tests
- [ ] Integration tests
- [ ] End-to-end tests
- [ ] Load tests
- [ ] Security tests
- [ ] Regression tests

Documentation
- [ ] API documentation
- [ ] Admin user guide
- [ ] Developer documentation
- [ ] Deployment guide
- [ ] Troubleshooting guide

# ============================================================================
# SUPPORT & MAINTENANCE
# ============================================================================

### Common Issues

**Issue**: Duplicate employee ID generation
**Solution**: Check uniqueness query in database, add unique index

**Issue**: Slow application listing
**Solution**: Add index on status & submittedAt, implement pagination

**Issue**: COD reconciliation failures
**Solution**: Check settlement batch consistency, fix with admin tool

### Monitoring
- Track API response times
- Monitor database performance
- Alert on high error rates
- Track failed deliveries
- Monitor agent activity

### Maintenance Tasks
- Daily: COD settlement processing
- Weekly: Analytics reports, agent performance reviews
- Monthly: Database maintenance, backup verification
- Quarterly: Performance optimization, security audit

# ============================================================================
# END OF DOCUMENTATION
# ============================================================================
