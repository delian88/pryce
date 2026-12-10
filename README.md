# Pryce Intercontinental Services Ltd (Pryce)
> **Agile Outsourcing & Customer Experience Partner for Modern Enterprises**

This repository contains the complete full-stack website for **Pryce Intercontinental Services Ltd**, cloned and modernized from the layout, imagery, and animations of [MarKam Solutions](https://markamsolutions.com/), featuring dedicated multilingual outsourcing, inside sales squads, demand generation, and omnichannel customer retention.

---

## 🚀 Technology Stack

- **Frontend**: React 18, Vite 6, TypeScript, Tailwind CSS, Framer Motion, Lucide React, Canvas Confetti
- **Backend**: Node.js, Express, TypeScript (`tsx`), Zod Validation, CORS, JSON persistence
- **Branding & Assets**: Official Pryce brand emblem & logo extracted from the user's asset, high-res favicons (16x16, 32x32, 180x180, 512x512, SVG, ICO), webmanifest, and imagery from MarKam Solutions.
- **SEO & Performance**: OpenGraph tags, Twitter Cards, Schema.org JSON-LD Structured Data, `sitemap.xml`, `robots.txt`, semantic HTML5.

---

## 📂 Project Structure

```
pryce/
├── client/                     # Vite + React 18 + TypeScript + Tailwind Frontend
│   ├── public/                 # Static assets, favicons, logos, sitemap, robots
│   │   ├── assets/             # Downloaded Markam imagery & processed Pryce logos
│   │   ├── favicon.ico
│   │   ├── favicon-32x32.png
│   │   ├── apple-touch-icon.png
│   │   ├── site.webmanifest
│   │   ├── sitemap.xml
│   │   └── robots.txt
│   ├── src/
│   │   ├── components/         # Navbar, Footer, Hero, WhyPartner, SolutionsGrid, DetailedOfferings, ContactSection, ArticlesSection, EvaluationModal
│   │   ├── pages/              # Home, MarketingOutsourcing, SalesRepOutsourcing, OmnichannelCX, Consulting, IntegratedSales, About, Contact
│   │   ├── data/               # Structured content & metadata
│   │   ├── App.tsx             # Route definitions & global modals
│   │   ├── main.tsx
│   │   └── index.css           # Tailwind + Custom Gradients & Keyframe Animations
│   ├── index.html              # Full SEO meta tags, Google Fonts (Geologica & Commissioner), JSON-LD
│   ├── tailwind.config.js      # Pryce Navy (#272973), Pryce Blue, Cyan palette & shadows
│   └── vite.config.ts          # Reverse proxy /api -> http://localhost:5000
│
├── server/                     # Express + TypeScript Backend
│   ├── src/
│   │   └── index.ts            # API routes: /api/health, /api/info, /api/contact, /api/evaluation, /api/newsletter, /api/submissions
│   ├── data/
│   │   └── submissions.json    # Persistent contact & evaluation submissions
│   ├── tsconfig.json
│   └── package.json
│
└── package.json                # Root package with monorepo scripts
```

---

## 🛠️ How to Run

### 1. Install Dependencies
```bash
# In the client directory:
cd client
npm install

# In the server directory:
cd ../server
npm install
```

### 2. Run in Development Mode
You can start the backend and frontend simultaneously:

**Terminal 1 (Backend - Port 5000):**
```bash
cd server
npm run dev
```

**Terminal 2 (Frontend - Port 3000):**
```bash
cd client
npm run dev
```

Open **`http://localhost:3000`** in your browser. All `/api/*` calls are automatically proxied to the backend on `http://localhost:5000`.

### 3. Production Build
```bash
# Build client
cd client
npm run build

# Build server
cd ../server
npm run build
```

### 4. Docker (single container)
The Dockerfile builds the client and server, and runs one Express process. That process serves the website and `/api/*` on the same port.

```bash
docker build -t pryce-web .
docker run -d -p 5000:5000 -v pryce-data:/app/server/data --name pryce-web pryce-web
```

Open **`http://localhost:5000`**. Health check: `GET /api/health`.

| Variable | Default | Purpose |
|---|---|---|
| `PORT` | `5000` | Port the server listens on (site + API) |
| `DATA_DIR` | `/app/server/data` | Where `submissions.json` is persisted (mount a volume) |
| `CLIENT_DIST_DIR` | `/app/client/dist` | Built client served as static files |
| `NODE_ENV` | `production` | Node environment |
| `LOG_LEVEL` | `info` | `debug`, `info`, `warn` or `error`. `debug` also logs static asset requests |

None of these must be set. See `.env.example`.

#### Secrets from Doppler
The image includes the Doppler CLI. When `DOPPLER_TOKEN` is set on the container, the entrypoint runs the server under `doppler run`, so every secret in that Doppler config is loaded as an environment variable at startup. Doppler values override variables set on the container. Without `DOPPLER_TOKEN`, the server starts with the container's own environment.

- Use a **service token** for the production config (Doppler → project → `prd` → Access → Service Tokens). The token selects the project and config.
- Only `DOPPLER_TOKEN` needs to be set in the host (e.g. Dokploy); keep `DATABASE_URL`, `AUTH_SECRET`, `ADMIN_*` and the rest in Doppler.
- Don't set `PORT` in Doppler unless it is `5000`: the container healthcheck and exposed port are fixed at build time.
- Secrets are read once at startup. Restart the container after changing them in Doppler.

```bash
docker run -d -p 5000:5000 -e DOPPLER_TOKEN=dp.st.prd.xxxx -v pryce-data:/app/server/data pryce-web
```

---

## 📡 Backend API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/health` | Health status and company metadata |
| `GET` | `/api/info` | Complete company overview, offerings, and contact details |
| `POST` | `/api/contact` | Submits general or sales inquiries with Zod validation |
| `POST` | `/api/evaluation` | Submits a request for a Free Commercial & CX Evaluation |
| `POST` | `/api/newsletter` | Subscribes an email to Pryce Strategic Insights |
| `GET` | `/api/submissions` | Retrieves saved submission logs |

---

## 🎨 Content & Core Solutions Incorporated

1. **About Us**:
   Pryce Intercontinental Services Ltd (Pryce) is an agile outsourcing and customer experience partner built for modern enterprises. We help ambitious organizations streamline operations, reduce overhead, and accelerate revenue through dedicated multilingual teams and data-driven workflows. Acting as a seamless extension of your internal structure, Pryce transforms customer touchpoints and sales pipelines into measurable competitive advantages.

2. **Why Partner With Pryce?**:
   - **Marketing-Led Growth**: From demand generation and brand positioning to digital campaign execution, we drive qualified attention straight into your revenue funnel.
   - **Commercial Precision**: Gain immediate access to trained sales and marketing specialists aligned with your revenue targets, conversion KPIs, and brand standards from day one.
   - **Tailored Go-To-Market Execution**: No generic playbooks. We build custom outreach sequences, marketing funnels, and sales scripts calibrated to your exact market and buyer persona.
   - **Agile Commercial Scaling**: Deploy or expand dedicated marketing squads and sales reps rapidly for product launches, new territory entries, and seasonal campaigns without fixed payroll overhead.

3. **Core Solutions**:
   - **Marketing Outsourcing (Flagship Offering)**: End-to-End Marketing Execution That Drives Qualified Demand.
   - **Business Development Agents / Sales Rep Outsourcing**: Dedicated Business Development Reps That Open Doors and Close Markets.
   - **Integrated B2B & B2C Sales**: Accelerate pipeline velocity and revenue conversion with inside sales teams.
   - **Omnichannel CX & Retention**: Seamless Customer Engagement That Protects and Grows Revenue.
   - **Commercial & CX Consulting**: Data-Driven Strategy to Align Marketing, Sales, and Customer Experience.
