# 🚀 SmartServe — Cloud Service Desk & Incident Management Platform

**SmartServe** is an enterprise-grade, full-stack customer support and incident management suite built with **React 19**, **TypeScript**, **Tailwind CSS**, **Node.js / Express**, and **MongoDB Atlas**. It provides role-based workspaces for **Administrators**, **Support Specialists (Employees)**, and **Customers** with automated status tracking, triage feeds, real-time SLA breach countdowns, interactive QR-code tracking, multi-file evidence upload, customer self-resolution, and customer satisfaction (CSAT) analytics.

---

## 🌟 Key Features

### 1. 🛡️ Role-Based Access Control (RBAC) & Governance
- **Admin**: Full oversight across system health, staff provisioning, customer directory, user account deletion & credential revocation, global ticket/complaint queues, engineer assignments, real-time SLA breach monitoring, and aggregate CSAT performance.
- **Support Specialist (Employee)**: Dedicated workspace displaying assigned tickets and complaints, urgent SLA attention feeds, canned response templates, one-click status transitions, customer feedback reviews, and evidence verification.
- **Customer**: Dedicated self-service portal to submit tickets, file formal complaints, track resolution progress, upload evidence, scan QR codes, mark issues as solved, rate resolved requests (CSAT), and edit open requests prior to assignment.

### 2. 📋 Service Tickets & Complaint Suites
- **Symmetric Lifecycle Architecture**: Full CRUD support with priority weights (`Critical`, `High`, `Medium`, `Low`) and statuses (`Open`, `In Progress`, `Resolved`, `Closed`).
- **Customer Self-Resolution**: Customers can directly mark their own tickets or complaints as **Solved** once satisfied with an outcome, immediately unlocking the CSAT feedback survey.
- **Server-Side Security**:
  - Role-scoped endpoint queries (Customers view only own records; Employees view assigned records; Admins view all).
  - Customer edit-lock prevents unauthorized alterations once an issue is assigned or being actively processed (`400 Bad Request`).
  - Automated status advancement (`Open` &rarr; `In Progress`) upon engineer assignment.

---

## 🚀 Advanced Capabilities

### 3. 📎 Document & Evidence Upload Suite
- **Multi-Role Evidence Sharing**: Upload photos, diagnostic screenshots, PDFs, logs, or invoices directly to any ticket or complaint.
- **Cross-Role Collaboration**: Customers upload problem proof; Support Specialists inspect attachments to reproduce bugs; Admins inspect files for audit and SLA accountability.
- **Interactive File Viewer**: Direct download, file-type icons, size formatting, and deletion permissions.

### 4. ⏱️ Dynamic SLA Breach Timer
- **Priority-Weighted SLA Windows**:
  - **Critical**: 4 hours resolution window.
  - **High**: 12 hours resolution window.
  - **Medium**: 48 hours resolution window.
  - **Low**: 168 hours (7 days) resolution window.
- **Real-Time Countdown Badges**: Color-coded badges displaying remaining time or highlighting overdue items (`SLA Breached`).
- **Executive Health Metrics**: Real-time SLA compliance percentage and breach counters displayed on Admin and Employee command centers.

### 5. ⭐ CSAT (Customer Satisfaction) Rating System & Feedback Hub
- **Post-Resolution Surveys**: Once an item transitions to `Resolved` or `Closed` (via engineer or customer mark-as-solved), customers can rate the service (1–5 stars) with qualitative feedback.
- **Executive & Specialist CSAT Hub**: Admin and Employee dashboards display average CSAT ratings out of 5.0, total verified review counts, 5-star distribution graphs, and a verified customer review feed.

### 6. 📱 Live Public Tracking Portal & QR Code System (`/track/:type/:id`)
- **Auto-Generated QR Codes**: Every service ticket and complaint automatically generates a permanent, high-resolution QR code upon creation.
- **Public Interactive Tracking Portal**: External or mobile users can scan the QR code to inspect live progress without requiring an account or login.
- **Interactive Activity Timeline**: Chronological history detailing creation, engineer assignment, status transitions, customer notes, and resolution milestones.
- **Dynamic ETA Countdown**: Real-time calculated completion estimate with live countdown clock and SLA health indicator.
- **Live Auto-Sync**: Background synchronization keeps incident status up to date in real time.
- **Public Customer Interaction**: Public users can post questions/notes to the incident thread or request an urgent callback directly from the assigned specialist.
- **Printable PDF Incident Report**: One-click print-ready summary report formatted for audits, records, and customer handover.

### 7. 💬 Canned Responses & Quick Support Engine
- **Standardized Response Templates**: Support specialists and admins have access to pre-built templates for common support scenarios (acknowledgment, requesting diagnostic info, resolution notes, escalation notices, SLA updates).
- **Categorized Search & One-Click Copy**: Quickly filter templates by category and copy content to clipboard with a single click.

---

## 🛠️ Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, TypeScript, Tailwind CSS, Lucide React, Axios, date-fns, QRCode, Vite |
| **Backend** | Node.js, Express, TypeScript, Mongoose, Multer, QRCode, JWT, bcryptjs, CORS |
| **Database** | MongoDB Atlas (Cloud Cluster) or Local MongoDB |
| **Dev Tools** | TypeScript Compiler (`tsc`), PostCSS, Autoprefixer, Oxlint, Vite |

---

## 📁 Project Structure

```text
SmartServe/
├── src/                               # Frontend React Application
│   ├── components/
│   │   ├── auth/                      # ProtectedRoute & Role Guards
│   │   ├── ui/                        # Reusable Component Library
│   │   │   ├── AttachmentSection.tsx  # Document Upload & File List Component
│   │   │   ├── Badge.tsx              # Priority & Status Tag Component
│   │   │   ├── Button.tsx             # Interactive Button with Loading States
│   │   │   ├── CannedResponsesModal.tsx # Quick Response Templates Modal
│   │   │   ├── Card.tsx               # Metric & Container Cards
│   │   │   ├── CustomerFeedbackSection.tsx # CSAT Feedback, Star Distribution & Reviews
│   │   │   ├── Input.tsx              # Validated Form Inputs
│   │   │   ├── Modal.tsx              # Accessible Popover Dialogs
│   │   │   ├── QRCodeModal.tsx        # QR Code Display, Download & Link Sharing
│   │   │   ├── RatingModal.tsx        # 1-5 Star CSAT Feedback Dialog
│   │   │   ├── Select.tsx             # Dropdown Selectors
│   │   │   ├── SidebarLayout.tsx      # Unified Navigation Layout & Topbar
│   │   │   ├── SlaBadge.tsx           # Dynamic SLA Countdown & Breach Badge
│   │   │   ├── Table.tsx              # Data Table Container & Rows
│   │   │   └── Textarea.tsx           # Multi-line Text Inputs
│   │   └── ErrorBoundary.tsx          # Global Runtime Exception Boundary
│   ├── context/
│   │   └── AuthContext.tsx            # JWT State, User Profile & Session Persistence
│   ├── lib/
│   │   ├── dateUtils.ts               # Relative Distance & Priority Weights
│   │   └── utils.ts                   # Class name merging & utility helpers
│   ├── pages/
│   │   ├── admin/
│   │   │   ├── CustomerManagement.tsx # Customer Directory, Profiles & Revocation
│   │   │   └── EmployeeManagement.tsx # Staff Provisioning & Activation
│   │   ├── AdminDashboard.tsx         # Executive Admin Center, Triage & CSAT
│   │   ├── CustomerDashboard.tsx      # Customer Portal, Submissions & Solved Flow
│   │   ├── EmployeeDashboard.tsx      # Specialist Workspace & Urgent SLA Feed
│   │   ├── LoginPage.tsx              # Authentication Login Screen
│   │   ├── SignupPage.tsx             # Customer Registration Screen
│   │   ├── TrackingPage.tsx           # Live Public Status, Timeline & ETA Page
│   │   └── NotFoundPage.tsx           # 404 Route Handler
│   ├── services/
│   │   ├── api.ts                     # Axios Instance with JWT Interceptors
│   │   ├── attachmentService.ts       # Document Upload/Download/Delete Client
│   │   ├── authService.ts             # Signup, Login, Me Endpoints
│   │   ├── complaintService.ts        # Complaint CRUD API Client
│   │   ├── customerService.ts         # Customer Directory & Account Management Client
│   │   ├── employeeService.ts         # Employee Management API Client
│   │   ├── ratingService.ts           # CSAT Rating & Feedback API Client
│   │   ├── ticketService.ts           # Ticket CRUD API Client
│   │   └── trackingService.ts         # Public QR Tracking & Notes API Client
│   ├── App.tsx                        # Router Configuration & Role Routes
│   └── main.tsx                       # React Entry Point
│
├── server/                            # Backend Node.js + TypeScript Service
│   ├── src/
│   │   ├── config/
│   │   │   └── db.ts                  # Mongoose MongoDB Connection
│   │   ├── controllers/
│   │   │   ├── attachment.controller.ts # File Upload & Deletion Handlers
│   │   │   ├── auth.controller.ts     # Signup, Login, Profile Handlers
│   │   │   ├── complaint.controller.ts# Role-Scoped Complaint Lifecycle
│   │   │   ├── customer.controller.ts # Customer Directory & Account Deletion Handlers
│   │   │   ├── employee.controller.ts # Employee Management Handlers
│   │   │   ├── rating.controller.ts   # CSAT Rating & Analytics Handlers
│   │   │   ├── ticket.controller.ts   # Role-Scoped Ticket Lifecycle
│   │   │   └── tracking.controller.ts # Public Tracking, Timeline, Note & Callback Handlers
│   │   ├── middleware/
│   │   │   ├── authMiddleware.ts      # JWT Authentication Guard
│   │   │   ├── errorHandler.ts        # Global Exception Handler
│   │   │   ├── notFound.ts            # 404 Route Interceptor
│   │   │   ├── roleMiddleware.ts      # Role-Based Permission Guard
│   │   │   └── upload.ts              # Multer File Storage Configuration
│   │   ├── models/
│   │   │   ├── Attachment.ts          # Document & Evidence Schema
│   │   │   ├── Complaint.ts           # Complaint Schema with SLA, QR, Notes & Timeline
│   │   │   ├── Customer.ts            # Customer Profile Schema
│   │   │   ├── Employee.ts            # Staff Profile Schema
│   │   │   ├── Rating.ts              # CSAT 1-5 Star Rating Schema
│   │   │   ├── Ticket.ts              # Ticket Schema with SLA, QR, Notes & Timeline
│   │   │   └── User.ts                # Base User Account Schema
│   │   ├── routes/
│   │   │   ├── attachment.routes.ts   # /api/attachments
│   │   │   ├── auth.routes.ts         # /api/auth
│   │   │   ├── complaint.routes.ts    # /api/complaints
│   │   │   ├── customer.routes.ts     # /api/customers
│   │   │   ├── employee.routes.ts     # /api/employees
│   │   │   ├── rating.routes.ts       # /api/ratings
│   │   │   ├── ticket.routes.ts       # /api/tickets
│   │   │   └── tracking.routes.ts     # /api/track & /api/canned-responses
│   │   ├── utils/
│   │   │   ├── AppError.ts            # Custom Application Error Class
│   │   │   ├── cannedResponses.ts     # Standardized Support Templates
│   │   │   ├── jwt.ts                 # JWT Generation & Signing Utility
│   │   │   ├── qrGenerator.ts         # QR Code Generation Utility
│   │   │   └── sla.ts                 # Dynamic SLA Calculation Engine
│   │   └── server.ts                  # Express Application Entry Point
│   ├── package.json
│   └── tsconfig.json
│
├── package.json
├── tailwind.config.ts
└── vite.config.ts
```

---

## 🔌 API Reference

All protected routes require an `Authorization: Bearer <token>` header.

### 🩺 Health & Diagnostics (`/api/health`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/` | Public | API service information & version |
| `GET` | `/api/health` | Public | Live database connection state, uptime & system health |

### 🔐 Authentication (`/api/auth`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/signup` | Public | Register new customer account |
| `POST` | `/api/auth/login` | Public | Authenticate user & receive 7-day JWT |
| `GET` | `/api/auth/me` | Authenticated | Fetch authenticated user profile |

### 👥 Customer Management (`/api/customers`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/customers` | Admin Only | List all registered customers with profile details |
| `GET` | `/api/customers/:id` | Authenticated | View customer profile |
| `PUT` | `/api/customers/:id` | Authenticated | Update customer profile |
| `DELETE` | `/api/customers/:id` | Admin Only | Delete customer profile and revoke user login account |

### 🎫 Service Tickets (`/api/tickets`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/tickets` | Authenticated | Create a service ticket (calculates SLA deadline & QR code) |
| `GET` | `/api/tickets` | Role-Scoped | Admin: All, Employee: Assigned, Customer: Own |
| `GET` | `/api/tickets/:id` | Role-Scoped | Retrieve single ticket details |
| `PUT` | `/api/tickets/:id` | Customer / Admin | Update ticket (locked for customers once assigned) |
| `PATCH` | `/api/tickets/:id/status` | Admin / Employee / Customer | Update status (Customers can mark own tickets as `Resolved` / `Closed`) |
| `PATCH` | `/api/tickets/:id/assign` | Admin Only | Assign engineer (sets status to `In Progress`) |

### ⚠️ Complaints (`/api/complaints`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/complaints` | Authenticated | Submit formal complaint (calculates SLA & QR code) |
| `GET` | `/api/complaints` | Role-Scoped | Admin: All, Employee: Assigned, Customer: Own |
| `GET` | `/api/complaints/:id` | Role-Scoped | Retrieve single complaint |
| `PUT` | `/api/complaints/:id` | Customer / Admin | Update complaint (locked once assigned) |
| `PATCH` | `/api/complaints/:id/status` | Admin / Employee / Customer | Update status (Customers can mark own complaints as `Resolved` / `Closed`) |
| `PATCH` | `/api/complaints/:id/assign` | Admin Only | Assign engineer to complaint |

### 📎 Evidence & Documents (`/api/attachments`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/attachments/upload` | Authenticated | Upload multi-file evidence to a ticket or complaint |
| `GET` | `/api/attachments/:entityType/:entityId` | Authenticated | Retrieve all attached documents |
| `DELETE` | `/api/attachments/:id` | Authenticated | Delete an uploaded document |

### ⭐ CSAT Satisfaction Ratings (`/api/ratings`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/ratings` | Customer | Submit 1–5 star rating and feedback for resolved item |
| `GET` | `/api/ratings/item/:entityType/:entityId` | Authenticated | Fetch CSAT rating for a specific item |
| `GET` | `/api/ratings/stats` | Admin / Employee | Retrieve aggregate CSAT metrics, average score & star distribution |

### 📱 Public QR Tracking & Interactions (`/api/track`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/track/:type/:id` | Public | Fetch public status, SLA info, dynamic ETA & activity timeline |
| `POST` | `/api/track/:type/:id/note` | Public | Add a public inquiry or note to the incident timeline |
| `POST` | `/api/track/:type/:id/callback` | Public | Submit an urgent callback request to the assigned specialist |

### 💬 Canned Responses (`/api/canned-responses`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/canned-responses` | Admin / Employee | Retrieve support response templates |

---

## 🚀 Quickstart & Setup Guide

### 1. Prerequisites
- **Node.js** (v18.0.0 or higher)
- **npm** (v9.0.0 or higher)
- **MongoDB** (Local instance or MongoDB Atlas Connection URI)

### 2. Backend Installation & Startup
```bash
# 1. Navigate to the server directory
cd server

# 2. Install dependencies
npm install

# 3. Create .env file with your environment variables
# MONGO_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/smartserve?retryWrites=true&w=majority
# JWT_SECRET=your_super_secret_jwt_key
# PORT=5000
# CLIENT_URL=http://localhost:5173

# 4. Build TypeScript and start the server
npm run build
npm run dev     # Starts server on http://localhost:5000
```

### 3. Frontend Installation & Startup
```bash
# 1. From the project root
cd ..

# 2. Install dependencies
npm install

# 3. Start the Vite development server
npm run dev     # Launches UI on http://localhost:5173
```

---

## 🔑 Demo User Credentials

| Role | Email | Password | Primary Workspace |
| :--- | :--- | :--- | :--- |
| **Administrator** | `admin@smartserve.io` | `SecurePassword123!` | `/admin` (Control Center, Triage, Customer Management & CSAT) |
| **Support Engineer** | `sarah.support@smartserve.io` | `AgentSecurePassword123!` | `/employee` (Specialist Workspace, Urgent SLA Feed & CSAT Hub) |
| **Customer** | `john.customer@example.com` | `CustomerPass123!` | `/customer` (Service Portal, Evidence, Solved Flow & CSAT) |

*(New customers can also self-register at `/signup`.)*

---

## 🧪 Verification & Testing

```bash
# Build & Typecheck Frontend
npm run build

# Build Backend TypeScript
cd server
npm run build
```

---

## 📄 License
This project is licensed under the **MIT License**.
