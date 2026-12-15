from __future__ import annotations

import json
import os
import re
from typing import Literal, Optional

from pydantic import BaseModel, Field
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

try:
    from google import genai
    from google.genai import types as genai_types
except Exception:  # pragma: no cover - optional runtime import guard
    genai = None  # type: ignore[assignment]
    genai_types = None  # type: ignore[assignment]


GEMINI_MODEL = "gemini-4-hydrogen"


class SopSection(BaseModel):
    id: str
    authority: str
    section_code: str
    title: str
    keywords: list[str]
    content: str
    steps: list[str]


SOP_KNOWLEDGE_BASE: list[SopSection] = [
    SopSection(
        id="ndma-flood-cyclone",
        authority="NDMA & Odisha SDMA (OSDMA)",
        section_code="NDMA-UF-2010 / OSDMA-SOP-4.2",
        title="Urban Flood & Cyclone Rescue Operations",
        keywords=[
            "flood",
            "cyclone",
            "waterlogging",
            "inundation",
            "storm",
            "odraf",
            "ndrf",
            "boat",
            "submerged",
            "drainage",
            "bhubaneswar",
            "rescue",
        ],
        content=(
            "Under NDMA Urban Flooding Guidelines and OSDMA Cyclone Contingency Plan, "
            "rescue units and ODRAF teams must isolate low-lying arterial corridors, "
            "reroute heavy vehicles away from submerged underpasses, deploy inflatable "
            "rescue boats for stranded citizens, and establish elevated medical staging "
            "points at high-ground intersections."
        ),
        steps=[
            "Verify waterlogging depth and close submerged arterial segments in the routing graph.",
            "Deploy ODRAF / Rescue Unit with inflatable boats and high-clearance vehicles via elevated bypasses.",
            "Coordinate with CESU/TPCODL to de-energize downed feeder lines before water entry.",
            "Evacuate vulnerable citizens to nearest designated cyclone/flood shelter and log headcount.",
        ],
    ),
    SopSection(
        id="ndma-hazmat-tanker",
        authority="NDMA Chemical Disaster Guidelines",
        section_code="NDMA-CD-2009 / Sec-3.4",
        title="Hazmat & Tanker Fire Perimeter Control",
        keywords=[
            "hazmat",
            "tanker",
            "chemical",
            "lpg",
            "fuel",
            "leak",
            "toxic",
            "explosion",
            "blast",
            "perimeter",
            "nh16",
            "fire",
        ],
        content=(
            "NDMA Chemical (Industrial) Disaster SOP mandates an immediate 300-meter "
            "upwind exclusion perimeter around any overturned fuel or chemical tanker. "
            "Fire tenders approach from upwind only, foam suppression is staged before "
            "containment, and Traffic Police seal all adjacent highway spurs."
        ),
        steps=[
            "Establish a 300m–500m upwind Hot Zone perimeter and halt all civilian traffic.",
            "Dispatch Fire Tender (foam-equipped) from upwind approach vector only.",
            "Close intersecting road edges in the network to prevent civilian vehicles entering plume zone.",
            "Stage Hazmat Decontamination & Ambulance units in the Cold Zone (500m+ upwind).",
        ],
    ),
    SopSection(
        id="ndma-mci-triage",
        authority="NDMA Medical Preparedness & Mass Casualty",
        section_code="NDMA-MCM-2014 / START-Triage",
        title="Mass-Casualty Triage & Golden Hour Evacuation",
        keywords=[
            "mass",
            "casualty",
            "collision",
            "pileup",
            "bus",
            "train",
            "injured",
            "trauma",
            "triage",
            "ambulance",
            "hospital",
            "medical",
            "accident",
        ],
        content=(
            "During mass-casualty incidents (MCI), first-arriving medical teams execute "
            "START (Simple Triage and Rapid Treatment) tagging: Red (Immediate), Yellow "
            "(Delayed), Green (Minor), Black (Deceased). Green Corridors are activated "
            "with Traffic Police to Capital Hospital and AIIMS Bhubaneswar."
        ),
        steps=[
            "Activate START Triage at scene and tag casualties (Red/Yellow/Green/Black).",
            "Dispatch multiple ALS ambulances and request Traffic Police Green Corridor to Capital Hospital / AIIMS.",
            "Prevent single-hospital overload by distributing Red/Yellow casualties across nearest trauma centers.",
            "Maintain continuous vital-sign telemetry and pre-alert hospital emergency departments.",
        ],
    ),
    SopSection(
        id="ndma-fire-evacuation",
        authority="NDMA Fire & Life Safety / NBC Part IV",
        section_code="NDMA-FLS-2016 / NBC-IV",
        title="Structural Fire Evacuation & Aerial Ladder Staging",
        keywords=[
            "fire",
            "smoke",
            "building",
            "mall",
            "hospital",
            "short circuit",
            "trapped",
            "evacuation",
            "blaze",
            "flame",
            "cylinder",
        ],
        content=(
            "Odisha Fire & Emergency Services SOP under NBC Part IV requires immediate "
            "fire-tender staging on clear hydrant-accessible lanes, cutting main electrical "
            "and LPG risers, pressurized stairwell evacuation, and thermal-drone reconnaissance "
            "for trapped occupants on upper floors."
        ),
        steps=[
            "Dispatch Fire Truck and Drone Recon unit for thermal hotspot & rooftop victim scan.",
            "Isolate building power mains and gas supply; secure a clear staging lane for aerial ladders.",
            "Execute floor-by-floor evacuation via smoke-free stairwells; never use elevators.",
            "Stage BLS/ALS Ambulance at outer perimeter for smoke inhalation and burn triage.",
        ],
    ),
    SopSection(
        id="erss-112-multi-agency",
        authority="ERSS-112 Odisha / Unified Command",
        section_code="ERSS-112-OD / ICS-202",
        title="ERSS-112 Multi-Agency Unified Command Coordination",
        keywords=[
            "112",
            "erss",
            "multi-agency",
            "coordination",
            "police",
            "ambulance",
            "fire",
            "odraf",
            "command",
            "riot",
            "stampede",
            "vip",
            "traffic",
        ],
        content=(
            "Under ERSS-112 Odisha Unified Command SOP, complex emergencies requiring "
            "simultaneous Police, Fire, Medical, and ODRAF assets are coordinated via "
            "Contract Net auctioning to avoid resource contention and ensure every "
            "incident receives dedicated conflict-free routing."
        ),
        steps=[
            "Designate an Incident Commander on ERSS-112 Unified Channel for joint agency sync.",
            "Run RESQ-AI Contract Net bidding to assign optimal Police, Fire, and Medical units without overlap.",
            "Broadcast live road closures to all units so NetworkX dynamically recomputes alternate paths.",
            "Log all agency handoffs and ETA updates in the central audit trail.",
        ],
    ),
]


class ParsedSosSchema(BaseModel):
    title: str = Field(description="Concise 3-7 word emergency title in English")
    type: Literal["medical", "fire", "police", "rescue", "recon"] = Field(
        description="Primary emergency division"
    )
    severity: Literal["critical", "high", "medium", "low"] = Field(
        description="Severity level based on life safety risk"
    )
    node_id: Literal["N1", "N2", "N3", "N4", "N5", "N6", "N7", "N8", "N9", "N10"] = Field(
        description="Closest Bhubaneswar landmark node ID from N1 to N10"
    )
    multi_agency: bool = Field(
        description="True if incident requires multiple emergency agencies simultaneously"
    )


NODE_DIRECTORY: dict[str, tuple[str, list[str]]] = {
    "N1": ("Master Canteen Square", ["master canteen", "railway station", "station square", "मास्टर कैंटीन", "ମାଷ୍ଟର କ୍ୟାଣ୍ଟିନ"]),
    "N2": ("AG Square", ["ag square", "secretariat", "raj bhavan", "एजी स्क्वायर", "ଏଜି ଛକ"]),
    "N3": ("Jaydev Vihar", ["jaydev vihar", "jaydev", "pal heights", "जयदेव विहार", "ଜୟଦେବ ବିହାର"]),
    "N4": ("Vani Vihar", ["vani vihar", "utkal", "university", "वाणी विहार", "ବାଣୀ ବିହାର"]),
    "N5": ("Rasulgarh Square", ["rasulgarh", "esplanade", "रसूलगढ़", "ରସୁଲଗଡ଼"]),
    "N6": ("Kalpana Square", ["kalpana", "museum", "bjb", "कल्पना", "କଳ୍ପନା"]),
    "N7": ("Biju Patnaik Airport", ["airport", "biju patnaik", "runway", "airfield", "एयरपोर्ट", "ବିମାନବନ୍ଦର"]),
    "N8": ("Khandagiri Square", ["khandagiri", "udayagiri", "aiims", "amri", "खंडगिरि", "ଖଣ୍ଡଗିରି"]),
    "N9": ("Fire Station Square", ["fire station", "baramunda", "bermuda", "फायर स्टेशन", "ଅଗ୍ନିଶମ"]),
    "N10": ("KIIT Square (Patia)", ["kiit", "patia", "infocity", "nandankanan", "पटिया", "ପଟିଆ", "କିଟ୍"]),
}


class RagCopilotService:
    """TF-IDF + Gemini 4 Hydrogen RAG Copilot and Multilingual SOS Parser."""

    def __init__(self) -> None:
        corpus = [
            f"{sec.title}. {' '.join(sec.keywords)}. {sec.content} {' '.join(sec.steps)}"
            for sec in SOP_KNOWLEDGE_BASE
        ]
        self._vectorizer = TfidfVectorizer(stop_words="english", ngram_range=(1, 2))
        self._tfidf_matrix = self._vectorizer.fit_transform(corpus)

    def _get_gemini_client(self):
        api_key = os.getenv("GEMINI_API_KEY", "").strip()
        if not api_key or genai is None:
            return None
        try:
            return genai.Client(api_key=api_key)
        except Exception:
            return None

    def retrieve_sections(self, query: str, top_k: int = 3) -> list[tuple[SopSection, float]]:
        query_vec = self._vectorizer.transform([query])
        scores = cosine_similarity(query_vec, self._tfidf_matrix).flatten()
        ranked_indices = scores.argsort()[::-1][:top_k]
        results: list[tuple[SopSection, float]] = []
        for idx in ranked_indices:
            results.append((SOP_KNOWLEDGE_BASE[int(idx)], float(scores[int(idx)])))
        return results

    def query_sop(
        self,
        query: str,
        closed_roads: list[str],
        active_incidents_summary: Optional[str] = None,
    ) -> dict:
        retrieved = self.retrieve_sections(query, top_k=3)
        top_section, top_score = retrieved[0]
        # Ensure at least 1 strong section even if query is very short
        relevant = [(sec, sc) for sec, sc in retrieved if sc > 0.03] or [(top_section, top_score)]

        cited_sections = [
            {
                "id": sec.id,
                "authority": sec.authority,
                "section_code": sec.section_code,
                "title": sec.title,
                "relevance": round(max(score, 0.12), 3),
            }
            for sec, score in relevant
        ]

        closed_note = (
            f"Live Bhubaneswar road closures to bypass: {', '.join(closed_roads)}."
            if closed_roads
            else "All major Bhubaneswar road corridors are currently open."
        )

        client = self._get_gemini_client()
        if client is not None:
            try:
                sop_context = "\n\n".join(
                    f"[{sec.section_code} - {sec.title} ({sec.authority})]\n"
                    f"Summary: {sec.content}\n"
                    f"Checklist: {'; '.join(sec.steps)}"
                    for sec, _ in relevant
                )
                prompt = (
                    "You are the RESQ-AI NDMA & Odisha SDMA Tactical Dispatch Copilot for Bhubaneswar.\n"
                    f"Dispatcher Query: {query}\n"
                    f"{closed_note}\n"
                    f"{f'Active Incidents: {active_incidents_summary}' if active_incidents_summary else ''}\n\n"
                    f"Retrieved Official SOP Sections:\n{sop_context}\n\n"
                    "Provide a concise, actionable operational response grounded strictly in the SOPs above, "
                    "explicitly factoring in any closed Bhubaneswar roads. Cite section codes."
                )
                resp = client.models.generate_content(
                    model=GEMINI_MODEL,
                    contents=prompt,
                )
                answer_text = (resp.text or "").strip()
                if answer_text:
                    merged_steps: list[str] = []
                    for sec, _ in relevant[:2]:
                        for step in sec.steps:
                            if step not in merged_steps:
                                merged_steps.append(step)
                    if closed_roads:
                        merged_steps.insert(
                            0,
                            f"Reroute units around closed corridors ({', '.join(closed_roads)}) via NetworkX alternate path.",
                        )
                    return {
                        "answer": answer_text,
                        "sop_steps": merged_steps[:5],
                        "cited_sections": cited_sections,
                        "closed_roads_considered": closed_roads,
                        "mode": GEMINI_MODEL,
                    }
            except Exception:
                pass

        # Grounded deterministic SOP fallback
        primary_steps = list(relevant[0][0].steps)
        if closed_roads:
            primary_steps.insert(
                0,
                f"Bypass closed Bhubaneswar road(s): {', '.join(closed_roads)} using NetworkX alternate routing.",
            )

        answer = (
            f"Per {relevant[0][0].authority} ({relevant[0][0].section_code} — {relevant[0][0].title}): "
            f"{relevant[0][0].content} {closed_note}"
        )

        return {
            "answer": answer,
            "sop_steps": primary_steps[:5],
            "cited_sections": cited_sections,
            "closed_roads_considered": closed_roads,
            "mode": "offline-tfidf-sop",
        }

    def parse_sos(self, description: str, language: str = "en") -> tuple[ParsedSosSchema, str]:
        cleaned = description.strip()
        if not cleaned:
            cleaned = "Urgent emergency reported in Bhubaneswar"

        client = self._get_gemini_client()
        if client is not None and genai_types is not None:
            try:
                node_list = ", ".join(f"{nid}={info[0]}" for nid, info in NODE_DIRECTORY.items())
                prompt = (
                    "Extract structured emergency dispatch fields from this citizen SOS message "
                    "(which may be in English, Hindi, or Odia). Map the location to the closest "
                    f"Bhubaneswar node ({node_list}).\n\nSOS Message ({language}): {cleaned}"
                )
                resp = client.models.generate_content(
                    model=GEMINI_MODEL,
                    contents=prompt,
                    config=genai_types.GenerateContentConfig(
                        response_mime_type="application/json",
                        response_schema=ParsedSosSchema,
                    ),
                )
                raw_text = (resp.text or "").strip()
                if raw_text:
                    parsed = ParsedSosSchema.model_validate(json.loads(raw_text))
                    return parsed, GEMINI_MODEL
            except Exception:
                pass

        # Deterministic multilingual keyword fallback (English / Hindi / Odia)
        lowered = cleaned.lower()

        # 1. Detect Node N1-N10
        detected_node: Literal["N1", "N2", "N3", "N4", "N5", "N6", "N7", "N8", "N9", "N10"] = "N1"
        node_match = re.search(r"\b(n(?:10|[1-9]))\b", lowered)
        if node_match:
            detected_node = node_match.group(1).upper()  # type: ignore[assignment]
        else:
            for nid, (_, aliases) in NODE_DIRECTORY.items():
                if any(alias in lowered for alias in aliases):
                    detected_node = nid  # type: ignore[assignment]
                    break

        # 2. Detect Emergency Type
        fire_kw = ["fire", "smoke", "burn", "blast", "cylinder", "tanker", "आग", "धुआं", "ନିଆଁ", "ଅଗ୍ନି"]
        rescue_kw = ["flood", "water", "trapped", "collapse", "cyclone", "drown", "बाढ़", "फंसे", "ବନ୍ୟା", "ବନ୍ଧା"]
        police_kw = ["crime", "riot", "robbery", "traffic", "fight", "attack", "पुलिस", "दंगा", "ପୋଲିସ୍", "ଚୋରି"]
        recon_kw = ["drone", "recon", "survey", "missing", "aerial"]

        detected_type: Literal["medical", "fire", "police", "rescue", "recon"] = "medical"
        if any(k in lowered for k in fire_kw):
            detected_type = "fire"
        elif any(k in lowered for k in rescue_kw):
            detected_type = "rescue"
        elif any(k in lowered for k in police_kw):
            detected_type = "police"
        elif any(k in lowered for k in recon_kw):
            detected_type = "recon"

        # 3. Detect Severity
        critical_kw = [
            "critical", "severe", "dying", "unconscious", "mass", "major", "explosion", "trapped",
            "गंभीर", "तुरंत", "ଜରୁରୀ", "ଗୁରୁତର",
        ]
        high_kw = ["urgent", "accident", "collision", "crash", "injury", "injured", "bleeding", "दुर्घटना", "ଘଟଣା", "ଆହତ"]
        low_kw = ["minor", "small", "low"]

        detected_severity: Literal["critical", "high", "medium", "low"] = "high"
        if any(k in lowered for k in critical_kw):
            detected_severity = "critical"
        elif any(k in lowered for k in low_kw):
            detected_severity = "low"
        elif any(k in lowered for k in high_kw):
            detected_severity = "high"
        else:
            detected_severity = "medium"

        # 4. Multi-agency check
        multi_kw = [
            "multi", "pileup", "bus", "tanker", "collapse", "trapped", "explosion", "flood", "stampede",
            "several", "many injured", "mass",
        ]
        is_multi = any(k in lowered for k in multi_kw)

        node_name = NODE_DIRECTORY[detected_node][0]
        short_snippet = cleaned[:48].rstrip(" .,!")
        if len(cleaned) > 48:
            short_snippet += "..."
        title = f"{detected_type.title()} SOS @ {node_name}"
        if len(short_snippet) >= 8 and all(ord(c) < 128 for c in short_snippet):
            title = short_snippet

        return (
            ParsedSosSchema(
                title=title,
                type=detected_type,
                severity=detected_severity,
                node_id=detected_node,
                multi_agency=is_multi,
            ),
            "offline-keyword-parser",
        )


rag_copilot = RagCopilotService()
