from fastapi import FastAPI, APIRouter, UploadFile, File, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
import json
import re
import tempfile
import uuid
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional, Dict, Any
from datetime import datetime, timezone

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

EMERGENT_LLM_KEY = os.environ.get('EMERGENT_LLM_KEY')

app = FastAPI(title="CA ITR Studio")
api_router = APIRouter(prefix="/api")

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)


# ---------- Models ----------
class ClientModel(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    pan: str
    assessment_year: str = "2025-26"
    email: Optional[str] = ""
    phone: Optional[str] = ""
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class ClientCreate(BaseModel):
    name: str
    pan: str
    assessment_year: str = "2025-26"
    email: Optional[str] = ""
    phone: Optional[str] = ""


class ITRData(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    client_id: str
    assessment_year: str = "2025-26"
    # Salary
    employer_name: Optional[str] = ""
    gross_salary: float = 0
    basic_salary: float = 0
    hra_received: float = 0
    hra_exempt: float = 0
    lta_exempt: float = 0
    other_allowances: float = 0
    perquisites: float = 0
    professional_tax: float = 0
    # House Property
    hp_annual_value: float = 0
    hp_municipal_tax: float = 0
    hp_interest_loan: float = 0
    hp_type: str = "self_occupied"  # self_occupied | let_out
    # Other Sources
    interest_savings: float = 0
    interest_fd: float = 0
    dividend_income: float = 0
    other_income: float = 0
    # Deductions
    sec_80c: float = 0
    sec_80d: float = 0
    sec_80ccd_1b: float = 0
    sec_80g: float = 0
    sec_80tta: float = 0
    sec_80e: float = 0
    other_deductions: float = 0
    # Tax already paid
    tds_salary: float = 0
    tds_other: float = 0
    advance_tax: float = 0
    self_assessment_tax: float = 0
    # meta
    notes: Optional[str] = ""
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class ITRCreate(BaseModel):
    client_id: str
    assessment_year: str = "2025-26"


class ITRUpdate(BaseModel):
    data: Dict[str, Any]


# ---------- Helpers ----------
def doc_out(d):
    if not d:
        return d
    d.pop('_id', None)
    return d


# ---------- Client routes ----------
@api_router.post("/clients", response_model=ClientModel)
async def create_client(payload: ClientCreate):
    obj = ClientModel(**payload.model_dump())
    doc = obj.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.clients.insert_one(doc)
    return obj


@api_router.get("/clients", response_model=List[ClientModel])
async def list_clients():
    rows = await db.clients.find({}, {"_id": 0}).sort("created_at", -1).to_list(500)
    out = []
    for r in rows:
        if isinstance(r.get('created_at'), str):
            try:
                r['created_at'] = datetime.fromisoformat(r['created_at'])
            except Exception:
                r['created_at'] = datetime.now(timezone.utc)
        out.append(ClientModel(**r))
    return out


@api_router.get("/clients/{client_id}", response_model=ClientModel)
async def get_client(client_id: str):
    row = await db.clients.find_one({"id": client_id}, {"_id": 0})
    if not row:
        raise HTTPException(status_code=404, detail="Client not found")
    if isinstance(row.get('created_at'), str):
        row['created_at'] = datetime.fromisoformat(row['created_at'])
    return ClientModel(**row)


@api_router.delete("/clients/{client_id}")
async def delete_client(client_id: str):
    await db.clients.delete_one({"id": client_id})
    await db.itrs.delete_many({"client_id": client_id})
    return {"ok": True}


# ---------- ITR routes ----------
@api_router.post("/itr", response_model=ITRData)
async def create_itr(payload: ITRCreate):
    obj = ITRData(client_id=payload.client_id, assessment_year=payload.assessment_year)
    doc = obj.model_dump()
    doc['updated_at'] = doc['updated_at'].isoformat()
    await db.itrs.insert_one(doc)
    return obj


@api_router.get("/itr/by-client/{client_id}", response_model=List[ITRData])
async def list_itrs_by_client(client_id: str):
    rows = await db.itrs.find({"client_id": client_id}, {"_id": 0}).to_list(100)
    out = []
    for r in rows:
        if isinstance(r.get('updated_at'), str):
            r['updated_at'] = datetime.fromisoformat(r['updated_at'])
        out.append(ITRData(**r))
    return out


@api_router.get("/itr/{itr_id}", response_model=ITRData)
async def get_itr(itr_id: str):
    row = await db.itrs.find_one({"id": itr_id}, {"_id": 0})
    if not row:
        raise HTTPException(status_code=404, detail="ITR not found")
    if isinstance(row.get('updated_at'), str):
        row['updated_at'] = datetime.fromisoformat(row['updated_at'])
    return ITRData(**row)


@api_router.put("/itr/{itr_id}", response_model=ITRData)
async def update_itr(itr_id: str, payload: ITRUpdate):
    row = await db.itrs.find_one({"id": itr_id}, {"_id": 0})
    if not row:
        raise HTTPException(status_code=404, detail="ITR not found")
    row.update(payload.data)
    row['updated_at'] = datetime.now(timezone.utc).isoformat()
    await db.itrs.update_one({"id": itr_id}, {"$set": row})
    row['updated_at'] = datetime.fromisoformat(row['updated_at'])
    return ITRData(**row)


@api_router.delete("/itr/{itr_id}")
async def delete_itr(itr_id: str):
    await db.itrs.delete_one({"id": itr_id})
    return {"ok": True}


# ---------- Form 16 Extraction ----------
FORM16_PROMPT = """You are a tax extraction engine for Indian Form 16 (TDS certificate for salary).
Extract numeric figures from the attached PDF. Return ONLY a JSON object (no markdown, no commentary) with these keys.
All amounts in INR as plain numbers (no commas, no symbols). Use 0 if absent.

{
  "employer_name": string,
  "employee_name": string,
  "pan": string,
  "tan": string,
  "assessment_year": string,
  "gross_salary": number,
  "basic_salary": number,
  "hra_received": number,
  "hra_exempt": number,
  "lta_exempt": number,
  "other_allowances": number,
  "perquisites": number,
  "professional_tax": number,
  "standard_deduction": number,
  "sec_80c": number,
  "sec_80d": number,
  "sec_80ccd_1b": number,
  "sec_80g": number,
  "sec_80tta": number,
  "sec_80e": number,
  "tds_salary": number
}

Rules:
- "gross_salary" = section 17(1) salary + 17(2) perquisites + 17(3) profits in lieu (total of salary received).
- "hra_exempt" is the EXEMPT portion under section 10(13A), not the received amount.
- "professional_tax" = tax on employment under section 16(iii).
- "tds_salary" = total tax deducted at source by employer.
- For 80C, sum all Chapter VI-A 80C investments (LIC, PPF, ELSS, EPF, etc.) up to claim made.
- If a value is unclear, return 0. Do NOT invent numbers.
- Output STRICT JSON only.
"""


def _extract_json(text: str) -> dict:
    if not text:
        return {}
    text = text.strip()
    # Strip code fences
    text = re.sub(r"^```(?:json)?", "", text).strip()
    text = re.sub(r"```$", "", text).strip()
    # Greedy braces capture
    m = re.search(r"\{[\s\S]*\}", text)
    if m:
        text = m.group(0)
    try:
        return json.loads(text)
    except Exception:
        return {}


@api_router.post("/form16/extract")
async def extract_form16(file: UploadFile = File(...)):
    if not EMERGENT_LLM_KEY:
        raise HTTPException(status_code=500, detail="LLM key not configured")
    if not file.filename or not file.filename.lower().endswith('.pdf'):
        raise HTTPException(status_code=400, detail="Please upload a PDF file")

    tmp_path = None
    try:
        contents = await file.read()
        with tempfile.NamedTemporaryFile(delete=False, suffix=".pdf") as tmp:
            tmp.write(contents)
            tmp_path = tmp.name

        from emergentintegrations.llm.chat import LlmChat, UserMessage, FileContentWithMimeType

        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=f"form16-{uuid.uuid4()}",
            system_message="You extract structured numeric data from Indian Form 16 PDFs and return strict JSON.",
        ).with_model("gemini", "gemini-3-flash-preview")

        pdf_file = FileContentWithMimeType(file_path=tmp_path, mime_type="application/pdf")
        msg = UserMessage(text=FORM16_PROMPT, file_contents=[pdf_file])

        response = await chat.send_message(msg)
        # response is a string (full text)
        data = _extract_json(response if isinstance(response, str) else str(response))
        if not data:
            raise HTTPException(status_code=422, detail="Could not parse Form 16. Please try a different PDF or enter manually.")

        # Coerce numerics
        numeric_keys = [
            "gross_salary","basic_salary","hra_received","hra_exempt","lta_exempt",
            "other_allowances","perquisites","professional_tax","standard_deduction",
            "sec_80c","sec_80d","sec_80ccd_1b","sec_80g","sec_80tta","sec_80e","tds_salary"
        ]
        for k in numeric_keys:
            v = data.get(k, 0)
            if isinstance(v, str):
                v = re.sub(r"[^\d.\-]", "", v) or "0"
                try:
                    v = float(v)
                except Exception:
                    v = 0
            data[k] = v or 0

        return {"ok": True, "data": data}
    except HTTPException:
        raise
    except Exception as e:
        logger.exception("Form 16 extraction failed")
        raise HTTPException(status_code=500, detail=f"Extraction failed: {str(e)}")
    finally:
        if tmp_path and os.path.exists(tmp_path):
            try:
                os.unlink(tmp_path)
            except Exception:
                pass


# ---------- Tax computation (server mirror of FE for PDF/JSON export) ----------
class ComputeInput(BaseModel):
    data: Dict[str, Any]


def compute_tax(d: dict) -> dict:
    def g(k):
        return float(d.get(k, 0) or 0)
    # --- Income heads ---
    gross_salary = g("gross_salary")
    hra_exempt = g("hra_exempt")
    lta_exempt = g("lta_exempt")
    prof_tax = g("professional_tax")
    # Std deduction
    std_ded_old = 50000 if gross_salary > 0 else 0
    std_ded_new = 75000 if gross_salary > 0 else 0

    salary_income_after_exempt = max(0, gross_salary - hra_exempt - lta_exempt)
    net_salary_old = max(0, salary_income_after_exempt - std_ded_old - prof_tax)
    net_salary_new = max(0, salary_income_after_exempt - std_ded_new)  # prof tax not allowed in new regime

    # House property
    av = g("hp_annual_value")
    mt = g("hp_municipal_tax")
    nav = max(0, av - mt)
    std_30 = nav * 0.30
    interest = g("hp_interest_loan")
    hp_type = d.get("hp_type", "self_occupied")
    if hp_type == "self_occupied":
        hp_income_old = -min(interest, 200000)
        hp_income_new = -min(interest, 200000) if False else 0  # SOP interest not allowed in new regime
    else:
        hp_income_old = nav - std_30 - interest
        hp_income_new = nav - std_30 - interest

    # Other sources
    other_sources = g("interest_savings") + g("interest_fd") + g("dividend_income") + g("other_income")

    gti_old = net_salary_old + hp_income_old + other_sources
    gti_new = net_salary_new + hp_income_new + other_sources

    # Deductions Chapter VI-A (old regime only, with caps)
    ded_80c = min(g("sec_80c"), 150000)
    ded_80d = min(g("sec_80d"), 100000)
    ded_80ccd_1b = min(g("sec_80ccd_1b"), 50000)
    ded_80g = g("sec_80g")  # simplified, no cap
    ded_80tta = min(g("sec_80tta"), 10000)
    ded_80e = g("sec_80e")
    ded_other = g("other_deductions")
    total_ded_old = ded_80c + ded_80d + ded_80ccd_1b + ded_80g + ded_80tta + ded_80e + ded_other

    taxable_old = max(0, gti_old - total_ded_old)
    taxable_new = max(0, gti_new)  # most Ch VI-A not allowed

    # Round to nearest 10
    def r10(x): return int(round(x / 10.0)) * 10

    taxable_old = r10(taxable_old)
    taxable_new = r10(taxable_new)

    def tax_old(income):
        # AY 2025-26 old slabs (non-senior)
        t = 0
        slabs = [(250000, 0.0), (500000, 0.05), (1000000, 0.20), (float('inf'), 0.30)]
        prev = 0
        for limit, rate in slabs:
            if income > prev:
                taxed = min(income, limit) - prev
                t += taxed * rate
                prev = limit
            else:
                break
        return t

    def tax_new(income):
        # AY 2025-26 new regime slabs
        t = 0
        slabs = [(300000, 0.0), (700000, 0.05), (1000000, 0.10), (1200000, 0.15), (1500000, 0.20), (float('inf'), 0.30)]
        prev = 0
        for limit, rate in slabs:
            if income > prev:
                taxed = min(income, limit) - prev
                t += taxed * rate
                prev = limit
            else:
                break
        return t

    base_tax_old = tax_old(taxable_old)
    base_tax_new = tax_new(taxable_new)

    # Rebate 87A
    rebate_old = min(base_tax_old, 12500) if taxable_old <= 500000 else 0
    rebate_new = min(base_tax_new, 25000) if taxable_new <= 700000 else 0

    # Marginal relief for new regime around 7L (simplified)
    after_rebate_old = max(0, base_tax_old - rebate_old)
    after_rebate_new = max(0, base_tax_new - rebate_new)

    cess_old = after_rebate_old * 0.04
    cess_new = after_rebate_new * 0.04

    total_old = after_rebate_old + cess_old
    total_new = after_rebate_new + cess_new

    tds_total = g("tds_salary") + g("tds_other") + g("advance_tax") + g("self_assessment_tax")
    refund_old = tds_total - total_old
    refund_new = tds_total - total_new

    recommended = "new" if total_new <= total_old else "old"
    savings = abs(total_old - total_new)

    return {
        "old": {
            "net_salary": net_salary_old,
            "hp_income": hp_income_old,
            "other_sources": other_sources,
            "gti": gti_old,
            "total_deductions": total_ded_old,
            "taxable_income": taxable_old,
            "base_tax": round(base_tax_old, 2),
            "rebate_87a": round(rebate_old, 2),
            "tax_after_rebate": round(after_rebate_old, 2),
            "cess": round(cess_old, 2),
            "total_tax": round(total_old, 2),
            "tds_paid": tds_total,
            "refund_or_payable": round(refund_old, 2),
        },
        "new": {
            "net_salary": net_salary_new,
            "hp_income": hp_income_new,
            "other_sources": other_sources,
            "gti": gti_new,
            "total_deductions": 0,
            "taxable_income": taxable_new,
            "base_tax": round(base_tax_new, 2),
            "rebate_87a": round(rebate_new, 2),
            "tax_after_rebate": round(after_rebate_new, 2),
            "cess": round(cess_new, 2),
            "total_tax": round(total_new, 2),
            "tds_paid": tds_total,
            "refund_or_payable": round(refund_new, 2),
        },
        "recommended": recommended,
        "savings": round(savings, 2),
    }


@api_router.post("/compute")
async def api_compute(payload: ComputeInput):
    return compute_tax(payload.data)


@api_router.get("/")
async def root():
    return {"app": "CA ITR Studio", "version": "1.0"}


app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
