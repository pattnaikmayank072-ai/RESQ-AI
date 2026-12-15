<div align="center">

# 🚨 RESQ-AI
### Bhubaneswar Multi-Agent Emergency Command & Decision Intelligence Suite

**Problem Statement ID:** `GITACVPS003` • **Jurisdiction:** Bhubaneswar Municipal Grid (`N1`–`N10`) • **Protocol Grounding:** NDMA & OSDMA

[![Python](https://img.shields.io/badge/Python-3.12-3776AB?style=for-the-badge&logo=python&logoColor=white)](https://www.python.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.115+-009688?style=for-the-badge&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![React](https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Vite](https://img.shields.io/badge/Vite-5.x-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vitejs.dev/)
[![Leaflet](https://img.shields.io/badge/Leaflet-Maps-199900?style=for-the-badge&logo=leaflet&logoColor=white)](https://leafletjs.com/)
[![scikit-learn](https://img.shields.io/badge/scikit--learn-ML-F7931E?style=for-the-badge&logo=scikitlearn&logoColor=white)](https://scikit-learn.org/)
[![SciPy](https://img.shields.io/badge/SciPy-Hungarian_Opt-8CAAE6?style=for-the-badge&logo=scipy&logoColor=white)](https://scipy.org/)
[![Google Gemini](https://img.shields.io/badge/Google_Gemini-Multimodal_AI-8E75B2?style=for-the-badge&logo=googlegemini&logoColor=white)](https://ai.google.dev/)
[![SQLite](https://img.shields.io/badge/SQLite-resq__ai.db-003B57?style=for-the-badge&logo=sqlite&logoColor=white)](https://www.sqlite.org/)

</div>

---

## 📋 Overview

**RESQ-AI** is a software-based **Multi-Agent Emergency Response Optimization System** modeled on the real-world urban road network and trauma infrastructure of **Bhubaneswar, Odisha**. 

Rather than acting as a static visualization map or relying on fragile greedy `if/else` dispatch rules, RESQ-AI operates as an autonomous coordination brain. It ingests multilingual citizen SOS reports (text, voice, and scene photos), predicts escalation risks, resolves multi-incident resource contention using the **Contract Net Protocol** and **Hungarian global assignment**, routes heterogeneous emergency units around flooded or blocked arterial corridors via **NetworkX**, matches critical casualties to receiving trauma centers based on real-time ICU bed availability, and recovers autonomously from mid-mission vehicle breakdowns.

---

## 🏗️ System Architecture

```mermaid
flowchart LR
    A[Citizen SOS Intake\n23 Languages • Voice • Photo] --> B[Multimodal AI Triage\nGemini + Web Speech API]
    B --> C[(World State & SQLite\nresq_ai.db)]
    D[Dynamic Disruptions\nRoad Closures • Escalations • Unit Breakdowns] --> C
    C --> E[ML Predictive Layer\nRandomForest Risk • KMeans Standby]
    E --> F[Multi-Agent Coordinator\nContract Net CFP + SciPy Hungarian]
    F --> G[Dynamic Graph Router\nNetworkX Dijkstra Shortest-Path]
    G --> H[Trauma Hospital Matcher\nAIIMS • KIMS • Capital • Apollo]
    H --> I[Live Command UI & AAR\nTactical Map • 100-Run Benchmark • Audit]
```

### Multi-Agent Coordination Layer
* **Central Incident Coordinator Agent:** Broadcasts active emergencies (`N1`–`N10`) as Calls for Proposals (CFPs), resolves resource contention across simultaneous crises, and computes conflict-free global assignments.
* **Autonomous Fleet Contractor Agents (Medical, Fire, Police, NDRF):** Each unit evaluates its own capability compatibility, battery/fuel readiness, and live `NetworkX` travel time around blocked roads to submit transparent, explainable bids.
* **Traffic & Network Monitor Agent:** Dynamically updates graph edge weights upon road closures or monsoon waterlogging and triggers sub-second route re-planning without resetting the simulation.
* **Hospital & Trauma-Bay Allocation Agent:** Scores receiving Bhubaneswar hospitals by trauma level, available ICU beds, and ambulance ETA.
* **NDMA / OSDMA Protocol Advisor Agent:** Grounded Retrieval-Augmented Generation (RAG) copilot combining TF-IDF SOP retrieval with Gemini reasoning.

---

## 🧠 AI, Machine Learning & Optimization Stack

| Capability | Technology / Algorithm | Operational Role in RESQ-AI |
| :--- | :--- | :--- |
| **Global Task Allocation** | Contract Net Protocol + `scipy.optimize.linear_sum_assignment` | Eliminates duplicated dispatches and resource starvation across competing emergencies. |
| **Dynamic Route Planning** | `NetworkX` Weighted Graph (Dijkstra) | Recomputes shortest safe paths in milliseconds when arterial roads close. |
| **Incident Escalation Scoring** | `scikit-learn` (`RandomForestClassifier`) | Predicts `Low` / `Medium` / `High` / `Critical` escalation probability from severity, hazard type, and network congestion. |
| **Predictive Pre-Positioning** | `scikit-learn` (`KMeans` Clustering) | Identifies spatial incident clusters across Bhubaneswar to stage idle units ahead of surges. |
| **NDMA / OSDMA RAG Copilot** | `scikit-learn` (`TfidfVectorizer`) + `google-genai` | Answers commander queries with verified disaster SOP citations and live road closure context. |
| **Multilingual & Multimodal SOS** | `google-genai` + Browser `Web Speech API` | Parses text, hands-free voice, and disaster scene photos across **23 official Indian languages** (all 22 Eighth Schedule languages + English). |
| **Automated After-Action Report** | `google-genai` + SQLite (`resq_ai.db`) | Synthesizes post-incident executive audits with JSON/CSV export and persistent record storage. |

---

## 📐 Mathematical Formulation, Assumptions & Limitations

### Objective Function
RESQ-AI formulates multi-agent emergency dispatch as a constrained minimum-cost bipartite matching problem over active incidents $j \in \mathcal{I}$ and available response units $i \in \mathcal{U}$:

$$\min_{x_{ij} \in \{0,1\}} \sum_{i \in \mathcal{U}} \sum_{j \in \mathcal{I}} x_{ij} \left( \alpha \cdot \text{ETA}_{\text{NetworkX}}(i, j) + \beta \cdot W_{\text{severity}}(j) - \gamma \cdot S_{\text{capability}}(i, j) \right)$$

Subject to:
* $\sum_{i \in \mathcal{U}} x_{ij} \le 1 \quad \forall j \in \mathcal{I}$ (Conflict-free single primary assignment per slot)
* $\sum_{j \in \mathcal{I}} x_{ij} \le 1 \quad \forall i \in \mathcal{U}$ (One active mission per available responder)
* $x_{ij} = 0$ if unit $i$ is `OFFLINE`, incompatible with hazard type $j$, or disconnected on the road graph.

### Key Modeling Assumptions
1. **Graph Topology:** Key Bhubaneswar intersections and landmarks (`N1` Master Canteen Square through `N10` KIIT Square Patia) are modeled as weighted undirected graph nodes connected by major arterial corridors.
2. **Deterministic Reproducibility:** Synthetic surge scenarios use seeded random generators so judges can compare **Baseline (Nearest-Unit Greedy)** and **RESQ-AI (Multi-Agent Optimization)** on identical crisis workloads.
3. **Telemetry Integrity:** Active units accurately report location, capability class, and operational status (`IDLE`, `EN_ROUTE`, `OFFLINE`).

### Known Limitations & Future Scope
* **Traffic Feeds:** Road congestion currently uses discrete closure/incident weight multipliers rather than live city traffic APIs.
* **Endurance Telemetry:** Unit fuel/battery depletion is modeled per dispatch cycle rather than continuous second-by-second IoT telemetry.
* **Next-Stage Roadmap:** Integration with live OSDMA flood-level IoT sensors, V2X ambulance GPS streams, and autonomous aerial drone reconnaissance feeds.

---

## 🖥️ Application Suite (Command Modules)

| Route | Module | Key Capabilities |
| :--- | :--- | :--- |
| `/` | **Executive Landing** | System overview, `GITACVPS003` architecture highlights, and 23-language support showcase. |
| `/dashboard` | **Command Overview** | Live KPIs, active incident triage queue, ML escalation risk badges, and instant Baseline vs. RESQ-AI dispatch triggers. |
| `/map` | **Tactical Operations Map** | Interactive Leaflet map of Bhubaneswar (`N1`–`N10`), road closure toggles, `KMeans` standby zones, **Escalate Severity**, **Simulate Unit Breakdown**, and sub-second `Re-plan Latency (ms)` telemetry. |
| `/fleet` | **Fleet & Agent Telemetry** | Live status, capability tags, bid breakdowns, and failure simulation across Medical, Fire, Police, and NDRF units. |
| `/hospitals` | **Trauma & Hospital Grid** | Real-time ICU bed availability and AI ambulance-to-hospital matching across **AIIMS Bhubaneswar**, **KIMS Patia**, **Capital Hospital**, and **Apollo Hospital**. |
| `/sos` | **Citizen SOS & RAG Copilot** | 23-language text/voice SOS intake, multimodal scene photo verification, and NDMA/OSDMA protocol assistant. |
| `/analytics` | **100-Crisis Benchmark** | Automated 100-scenario Monte Carlo stress test comparing average response time, critical coverage, and mission completion against baseline dispatch. |
| `/simulation` | **Cyclone Surge & AAR Audit** | 30-second live Bhubaneswar cyclone surge simulator, AI After-Action Report generator, and live **SQLite (`resq_ai.db`)** saved-records inspector. |

---

## 🚀 Quick Start (Local Setup)

### Prerequisites
* **Python 3.11+**
* **Node.js 18+** & **npm**
* Optional: `GEMINI_API_KEY` in `backend/.env` (the system includes deterministic offline fallbacks so all features work even without internet access).

### 1. Start the FastAPI Backend
```bash
cd backend
python -m venv venv

# Windows PowerShell:
.\venv\Scripts\activate
# macOS / Linux:
# source venv/bin/activate

pip install -r requirements.txt
python -m uvicorn main:app --reload --port 8000
```
* Backend API & Swagger Docs: `http://127.0.0.1:8000/docs`
* Live SQLite Database Status: `http://127.0.0.1:8000/api/db/status`

### 2. Start the React + Vite Frontend
```bash
cd frontend
npm install
npm run dev
```
* Command Dashboard URL: `http://localhost:5173`

---

## 🔌 Core API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/world-state` | Returns live nodes, road edges, units, incidents, hospitals, `preposition_zones`, and `replan_latency_ms`. |
| `POST` | `/api/dispatch/baseline` | Runs conventional nearest-unit greedy dispatch for baseline comparison. |
| `POST` | `/api/dispatch/resq-ai` | Runs multi-agent Contract Net + Hungarian global optimization + `NetworkX` routing. |
| `POST` | `/api/units/{unit_id}/fail` | Simulates mid-route agent breakdown (`OFFLINE`) and triggers autonomous backup reassignment. |
| `POST` | `/api/incidents/{incident_id}/escalate` | Escalates an active incident to `Critical` severity and re-plans allocations dynamically. |
| `POST` | `/api/ai/parse-sos` | Parses multilingual citizen SOS text/voice into structured Bhubaneswar incident nodes. |
| `POST` | `/api/ai/analyze-sos-image` | Analyzes uploaded disaster scene photos via Gemini Vision to verify and spawn incidents. |
| `POST` | `/api/rag/query` | Queries the NDMA/OSDMA SOP knowledge base with live road-closure context. |
| `POST` | `/api/benchmark/run-100` | Executes 100 randomized crisis scenarios comparing Baseline vs. RESQ-AI performance. |
| `POST` | `/api/ai/after-action-report` | Generates an executive OSDMA After-Action Report from live session telemetry. |
| `GET` | `/api/db/status` | Inspects persisted SQLite (`resq_ai.db`) incident and dispatch audit records. |

---

<div align="center">
  <sub>Built for <b>Problem Statement GITACVPS003</b> • Multi-Agent Emergency Response Optimization System • Bhubaneswar, Odisha</sub>
</div>
