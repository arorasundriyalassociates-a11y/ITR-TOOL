from fastapi import FastAPI, APIRouter, UploadFile, File, HTTPException, Form
from fastapi.responses import FileResponse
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
    age_category: str = "general"  # general | senior | super_senior
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class ClientCreate(BaseModel):
    name: str
    pan: str
    assessment_year: str = "2025-26"
    email: Optional[str] = ""
    phone: Optional[str] = ""
    age_category: str = "general"


class ITRData(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    client_id: str
    assessment_year: str = "2025-26"
    # Salary (aggregated across employers)
    employer_name: Optional[str] = ""
    employers: List[Dict[str, Any]] = []  # list of {name, gross_salary, ...} per employer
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
    hp_type: str = "self_occupied"
    # Other Sources
    interest_savings: float = 0
    interest_fd: float = 0
    dividend_income: float = 0
    other_income: float = 0
    # Capital Gains (post 23-Jul-2024 rates)
    ltcg_equity: float = 0       # sec 112A: 12.5% above 1.25L exemption
    stcg_equity: float = 0       # sec 111A: 20%
    ltcg_other: float = 0        # sec 112: 12.5% (post 23-Jul-24, w/o indexation)
    stcg_other: float = 0        # taxed at slab rates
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
        r.setdefault('age_category', 'general')
        out.append(ClientModel(**r))
    return out


@api_router.get("/clients/{client_id}", response_model=ClientModel)
async def get_client(client_id: str):
    row = await db.clients.find_one({"id": client_id}, {"_id": 0})
    if not row:
        raise HTTPException(status_code=404, detail="Client not found")
    if isinstance(row.get('created_at'), str):
        row['created_at'] = datetime.fromisoformat(row['created_at'])
    row.setdefault('age_category', 'general')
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
        r.setdefault('employers', [])
        out.append(ITRData(**r))
    return out


@api_router.get("/itr/{itr_id}", response_model=ITRData)
async def get_itr(itr_id: str):
    row = await db.itrs.find_one({"id": itr_id}, {"_id": 0})
    if not row:
        raise HTTPException(status_code=404, detail="ITR not found")
    if isinstance(row.get('updated_at'), str):
        row['updated_at'] = datetime.fromisoformat(row['updated_at'])
    row.setdefault('employers', [])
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
    row.setdefault('employers', [])
    return ITRData(**row)


@api_router.delete("/itr/{itr_id}")
async def delete_itr(itr_id: str):
    await db.itrs.delete_one({"id": itr_id})
    return {"ok": True}


# ---------- Form 16 / 26AS / AIS Extraction ----------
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

AIS_PROMPT = """You are a tax extraction engine for Indian Form 26AS / Annual Information Statement (AIS).
Extract aggregated numeric figures from the attached PDF. Return ONLY a JSON object (no markdown, no commentary).
All amounts in INR as plain numbers. Use 0 if absent.

{
  "pan": string,
  "assessment_year": string,
  "tds_salary": number,
  "tds_other": number,
  "advance_tax": number,
  "self_assessment_tax": number,
  "interest_savings": number,
  "interest_fd": number,
  "dividend_income": number,
  "ltcg_equity": number,
  "stcg_equity": number,
  "sft_high_value_transactions": number
}

Rules:
- "tds_salary": Sum of all TDS u/s 192 entries.
- "tds_other": Sum of all TDS entries except 192 (e.g. 194A, 194, 195).
- "advance_tax" / "self_assessment_tax": From challan information / Part C.
- Capital gains: from SFT / broker reports if present.
- If unclear, return 0.
- Output STRICT JSON only.
"""


def _extract_json(text: str) -> dict:
    if not text:
        return {}
    text = text.strip()
    text = re.sub(r"^```(?:json)?", "", text).strip()
    text = re.sub(r"```$", "", text).strip()
    m = re.search(r"\{[\s\S]*\}", text)
    if m:
        text = m.group(0)
    try:
        return json.loads(text)
    except Exception:
        return {}


async def _extract_pdf(prompt: str, file: UploadFile, numeric_keys: list) -> dict:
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
            session_id=f"extract-{uuid.uuid4()}",
            system_message="You extract structured numeric data from Indian tax PDFs and return strict JSON.",
        ).with_model("gemini", "gemini-3-flash-preview")

        pdf_file = FileContentWithMimeType(file_path=tmp_path, mime_type="application/pdf")
        msg = UserMessage(text=prompt, file_contents=[pdf_file])
        response = await chat.send_message(msg)
        data = _extract_json(response if isinstance(response, str) else str(response))
        if not data:
            raise HTTPException(status_code=422, detail="Could not parse PDF. Please try a different file or enter manually.")

        for k in numeric_keys:
            v = data.get(k, 0)
            if isinstance(v, str):
                v = re.sub(r"[^\d.\-]", "", v) or "0"
                try:
                    v = float(v)
                except Exception:
                    v = 0
            data[k] = v or 0
        return data
    finally:
        if tmp_path and os.path.exists(tmp_path):
            try:
                os.unlink(tmp_path)
            except Exception:
                pass


@api_router.post("/form16/extract")
async def extract_form16(file: UploadFile = File(...)):
    numeric_keys = [
        "gross_salary","basic_salary","hra_received","hra_exempt","lta_exempt",
        "other_allowances","perquisites","professional_tax","standard_deduction",
        "sec_80c","sec_80d","sec_80ccd_1b","sec_80g","sec_80tta","sec_80e","tds_salary"
    ]
    try:
        data = await _extract_pdf(FORM16_PROMPT, file, numeric_keys)
        return {"ok": True, "data": data}
    except HTTPException:
        raise
    except Exception as e:
        logger.exception("Form 16 extraction failed")
        raise HTTPException(status_code=500, detail=f"Extraction failed: {str(e)}")


@api_router.post("/ais/extract")
async def extract_ais(file: UploadFile = File(...)):
    numeric_keys = [
        "tds_salary","tds_other","advance_tax","self_assessment_tax",
        "interest_savings","interest_fd","dividend_income",
        "ltcg_equity","stcg_equity","sft_high_value_transactions"
    ]
    try:
        data = await _extract_pdf(AIS_PROMPT, file, numeric_keys)
        return {"ok": True, "data": data}
    except HTTPException:
        raise
    except Exception as e:
        logger.exception("AIS extraction failed")
        raise HTTPException(status_code=500, detail=f"Extraction failed: {str(e)}")


# ---------- Tax computation ----------
class ComputeInput(BaseModel):
    data: Dict[str, Any]
    age_category: str = "general"


def _basic_exemption_old(age_category: str) -> int:
    return {"general": 250000, "senior": 300000, "super_senior": 500000}.get(age_category, 250000)


def _tax_old(income: float, age_category: str) -> float:
    be = _basic_exemption_old(age_category)
    # 0-be: 0%, be-5L: 5%, 5L-10L: 20%, >10L: 30%
    slabs = [(be, 0.0), (500000, 0.05), (1000000, 0.20), (float('inf'), 0.30)]
    t, prev = 0.0, 0.0
    for limit, rate in slabs:
        if income > prev:
            taxed = min(income, limit) - prev
            if taxed > 0:
                t += taxed * rate
            prev = limit
        else:
            break
    return t


def _tax_new(income: float) -> float:
    slabs = [(300000, 0.0), (700000, 0.05), (1000000, 0.10),
             (1200000, 0.15), (1500000, 0.20), (float('inf'), 0.30)]
    t, prev = 0.0, 0.0
    for limit, rate in slabs:
        if income > prev:
            taxed = min(income, limit) - prev
            if taxed > 0:
                t += taxed * rate
            prev = limit
        else:
            break
    return t


def compute_tax(d: dict, age_category: str = "general") -> dict:
    def g(k):
        return float(d.get(k, 0) or 0)

    gross_salary = g("gross_salary")
    hra_exempt = g("hra_exempt")
    lta_exempt = g("lta_exempt")
    prof_tax = g("professional_tax")

    std_ded_old = 50000 if gross_salary > 0 else 0
    std_ded_new = 75000 if gross_salary > 0 else 0

    salary_after_exempt = max(0, gross_salary - hra_exempt - lta_exempt)
    net_salary_old = max(0, salary_after_exempt - std_ded_old - prof_tax)
    net_salary_new = max(0, salary_after_exempt - std_ded_new)

    # House property
    av = g("hp_annual_value")
    mt = g("hp_municipal_tax")
    nav = max(0, av - mt)
    std_30 = nav * 0.30
    interest = g("hp_interest_loan")
    hp_type = d.get("hp_type", "self_occupied")
    if hp_type == "self_occupied":
        hp_old = -min(interest, 200000)
        hp_new = 0
    else:
        hp_old = nav - std_30 - interest
        hp_new = nav - std_30 - interest

    other_sources = g("interest_savings") + g("interest_fd") + g("dividend_income") + g("other_income")

    # Capital gains
    ltcg_eq = g("ltcg_equity")
    stcg_eq = g("stcg_equity")
    ltcg_oth = g("ltcg_other")
    stcg_oth = g("stcg_other")
    # STCG (other) added to slab income; the special-rate ones taxed separately
    ltcg_eq_taxable = max(0, ltcg_eq - 125000)  # 1.25L exemption
    cg_special_tax = ltcg_eq_taxable * 0.125 + stcg_eq * 0.20 + ltcg_oth * 0.125

    gti_old = net_salary_old + hp_old + other_sources + stcg_oth
    gti_new = net_salary_new + hp_new + other_sources + stcg_oth

    # Deductions (old regime only)
    d80c = min(g("sec_80c"), 150000)
    d80d = min(g("sec_80d"), 100000)
    d80ccd1b = min(g("sec_80ccd_1b"), 50000)
    d80g = g("sec_80g")
    d80tta_limit = 50000 if age_category in ("senior", "super_senior") else 10000
    d80tta = min(g("sec_80tta"), d80tta_limit)
    d80e = g("sec_80e")
    dother = g("other_deductions")
    total_ded_old = d80c + d80d + d80ccd1b + d80g + d80tta + d80e + dother

    def r10(x): return int(round(x / 10.0)) * 10

    taxable_old = r10(max(0, gti_old - total_ded_old))
    taxable_new = r10(max(0, gti_new))

    base_tax_old = _tax_old(taxable_old, age_category) + cg_special_tax
    base_tax_new = _tax_new(taxable_new) + cg_special_tax

    # 87A rebate — does NOT apply on special-rate CG portion
    rebate_old = min(_tax_old(taxable_old, age_category), 12500) if taxable_old <= 500000 else 0
    rebate_new = min(_tax_new(taxable_new), 25000) if taxable_new <= 700000 else 0

    after_reb_old = max(0, base_tax_old - rebate_old)
    after_reb_new = max(0, base_tax_new - rebate_new)

    # Marginal relief (new regime around 7L; old regime around 5L)
    total_income_new = taxable_new
    if 700000 < total_income_new <= 800000:
        excess_income = total_income_new - 700000
        if after_reb_new > excess_income:
            after_reb_new = excess_income

    total_income_old = taxable_old
    if 500000 < total_income_old <= 510000:
        excess_income = total_income_old - 500000
        if after_reb_old > excess_income:
            after_reb_old = excess_income

    cess_old = after_reb_old * 0.04
    cess_new = after_reb_new * 0.04

    total_old = after_reb_old + cess_old
    total_new = after_reb_new + cess_new

    tds_total = g("tds_salary") + g("tds_other") + g("advance_tax") + g("self_assessment_tax")
    refund_old = tds_total - total_old
    refund_new = tds_total - total_new

    recommended = "new" if total_new <= total_old else "old"
    savings = abs(total_old - total_new)

    def pack(regime):
        is_old = regime == "old"
        return {
            "net_salary": net_salary_old if is_old else net_salary_new,
            "hp_income": hp_old if is_old else hp_new,
            "other_sources": other_sources,
            "stcg_other": stcg_oth,
            "cg_special_tax": round(cg_special_tax, 2),
            "gti": gti_old if is_old else gti_new,
            "total_deductions": total_ded_old if is_old else 0,
            "taxable_income": taxable_old if is_old else taxable_new,
            "base_tax": round(base_tax_old if is_old else base_tax_new, 2),
            "rebate_87a": round(rebate_old if is_old else rebate_new, 2),
            "tax_after_rebate": round(after_reb_old if is_old else after_reb_new, 2),
            "cess": round(cess_old if is_old else cess_new, 2),
            "total_tax": round(total_old if is_old else total_new, 2),
            "tds_paid": tds_total,
            "refund_or_payable": round(refund_old if is_old else refund_new, 2),
        }

    return {
        "old": pack("old"),
        "new": pack("new"),
        "recommended": recommended,
        "savings": round(savings, 2),
    }


@api_router.post("/compute")
async def api_compute(payload: ComputeInput):
    return compute_tax(payload.data, payload.age_category)


# ---------- ITR-1 JSON export (income-tax portal compatible scaffold) ----------
@api_router.get("/itr/{itr_id}/export-json")
async def export_itr_json(itr_id: str):
    row = await db.itrs.find_one({"id": itr_id}, {"_id": 0})
    if not row:
        raise HTTPException(status_code=404, detail="ITR not found")
    client_row = await db.clients.find_one({"id": row['client_id']}, {"_id": 0}) or {}
    age = client_row.get('age_category', 'general')
    comp = compute_tax(row, age)
    # Skeleton ITR-1 JSON aligned to the e-filing portal schema layout
    return {
        "ITR": {
            "ITR1": {
                "CreationInfo": {
                    "SWVersionNo": "1.0",
                    "SWCreatedBy": "CA-ITR-Studio",
                    "JSONCreatedBy": "CA-ITR-Studio",
                    "JSONCreationDate": datetime.now(timezone.utc).strftime("%Y-%m-%d"),
                    "IntermediaryCity": "NA",
                    "Digest": "-"
                },
                "Form_ITR1": {
                    "FormName": "ITR-1",
                    "Description": "For Indls being a resident (other than not ordinarily resident) having Income from Salaries, one house property, other sources (Interest etc.) and having total income upto Rs.50 lakh",
                    "AssessmentYear": (row.get('assessment_year') or '2025-26').replace('-', ''),
                    "SchemaVer": "Ver1.0",
                    "FormVer": "Ver1.0"
                },
                "PersonalInfo": {
                    "AssesseeName": {"FirstName": client_row.get('name', '').split(' ')[0],
                                      "SurNameOrOrgName": ' '.join(client_row.get('name', '').split(' ')[1:]) or client_row.get('name', '')},
                    "PAN": client_row.get('pan', ''),
                    "Address": {"EmailAddress": client_row.get('email', '')},
                },
                "FilingStatus": {"ReturnFileSec": 11, "NewTaxRegime": "Y" if comp['recommended'] == 'new' else "N"},
                "ITR1_IncomeDeductions": {
                    "GrossSalary": int(round(row.get('gross_salary', 0))),
                    "Salary": int(round(row.get('gross_salary', 0))),
                    "AllwncExemptUs10": int(round(row.get('hra_exempt', 0) + row.get('lta_exempt', 0))),
                    "DeductionUs16ia": 50000 if comp['recommended'] == 'old' else 75000,
                    "ProfessionalTaxUs16iii": int(round(row.get('professional_tax', 0))) if comp['recommended'] == 'old' else 0,
                    "IncomeFromSal": int(round(comp[comp['recommended']]['net_salary'])),
                    "TypeOfHP": "S" if row.get('hp_type') == 'self_occupied' else "L",
                    "IncomeOfHP": int(round(comp[comp['recommended']]['hp_income'])),
                    "IncomeOthSrc": int(round(comp[comp['recommended']]['other_sources'])),
                    "GrossTotIncome": int(round(comp[comp['recommended']]['gti'])),
                    "DeductionUs80C": int(round(min(row.get('sec_80c', 0), 150000))) if comp['recommended'] == 'old' else 0,
                    "DeductionUs80D": int(round(min(row.get('sec_80d', 0), 100000))) if comp['recommended'] == 'old' else 0,
                    "DeductionUs80CCD1B": int(round(min(row.get('sec_80ccd_1b', 0), 50000))) if comp['recommended'] == 'old' else 0,
                    "DeductionUs80G": int(round(row.get('sec_80g', 0))) if comp['recommended'] == 'old' else 0,
                    "DeductionUs80TTA": int(round(min(row.get('sec_80tta', 0), 10000))) if comp['recommended'] == 'old' else 0,
                    "TotalIncome": int(round(comp[comp['recommended']]['taxable_income'])),
                },
                "ITR1_TaxComputation": {
                    "TotalTaxPayable": int(round(comp[comp['recommended']]['base_tax'])),
                    "Rebate87A": int(round(comp[comp['recommended']]['rebate_87a'])),
                    "TaxPayableOnRebate": int(round(comp[comp['recommended']]['tax_after_rebate'])),
                    "EducationCess": int(round(comp[comp['recommended']]['cess'])),
                    "GrossTaxLiability": int(round(comp[comp['recommended']]['total_tax'])),
                    "NetTaxLiability": int(round(comp[comp['recommended']]['total_tax'])),
                    "TotalTaxesPaid": int(round(comp[comp['recommended']]['tds_paid'])),
                    "BalTaxPayable": max(0, int(round(-comp[comp['recommended']]['refund_or_payable']))),
                    "RefundDue": max(0, int(round(comp[comp['recommended']]['refund_or_payable']))),
                },
                "TaxPaid": {
                    "TaxesPaid": {
                        "TDS": int(round(row.get('tds_salary', 0) + row.get('tds_other', 0))),
                        "AdvanceTax": int(round(row.get('advance_tax', 0))),
                        "SelfAssessmentTax": int(round(row.get('self_assessment_tax', 0))),
                        "TotalTaxesPaid": int(round(row.get('tds_salary', 0) + row.get('tds_other', 0)
                                                      + row.get('advance_tax', 0) + row.get('self_assessment_tax', 0))),
                    },
                },
                "Refund": {"RefundDue": max(0, int(round(comp[comp['recommended']]['refund_or_payable'])))},
                "Verification": {"Capacity": "S", "Place": "India",
                                 "Date": datetime.now(timezone.utc).strftime("%Y-%m-%d"),
                                 "Pan": client_row.get('pan', '')},
            }
        }
    }


# ---------- Share summary ----------
@api_router.get("/itr/{itr_id}/share-summary")
async def share_summary(itr_id: str):
    row = await db.itrs.find_one({"id": itr_id}, {"_id": 0})
    if not row:
        raise HTTPException(status_code=404, detail="ITR not found")
    client_row = await db.clients.find_one({"id": row['client_id']}, {"_id": 0}) or {}
    age = client_row.get('age_category', 'general')
    c = compute_tax(row, age)
    rec = c['recommended']
    pick = c[rec]

    def inr(n):
        v = int(round(n))
        return f"₹{abs(v):,}".replace(',', ',')  # Python default is fine for read; client renders Indian formatting elsewhere

    if pick['refund_or_payable'] >= 0:
        outcome = f"You have a REFUND of ₹{int(round(pick['refund_or_payable'])):,}"
    else:
        outcome = f"Net tax PAYABLE: ₹{abs(int(round(pick['refund_or_payable']))):,}"

    text = (
        f"🧾 *ITR Computation Summary — AY {row.get('assessment_year', '2025-26')}*\n"
        f"Name: {client_row.get('name','')}  |  PAN: {client_row.get('pan','')}\n\n"
        f"📊 *Recommended Regime: {rec.upper()}*\n"
        f"• Old Regime tax: ₹{int(round(c['old']['total_tax'])):,}\n"
        f"• New Regime tax: ₹{int(round(c['new']['total_tax'])):,}\n"
        f"• You save: ₹{int(round(c['savings'])):,}\n\n"
        f"💰 *Tax Outcome*\n"
        f"Gross Total Income: ₹{int(round(pick['gti'])):,}\n"
        f"Taxable Income: ₹{int(round(pick['taxable_income'])):,}\n"
        f"Total Tax (incl. cess): ₹{int(round(pick['total_tax'])):,}\n"
        f"TDS / Advance Tax Paid: ₹{int(round(pick['tds_paid'])):,}\n"
        f"{outcome}\n\n"
        f"_Prepared via CA ITR Studio_"
    )
    return {"text": text, "client_email": client_row.get('email', ''),
            "client_phone": client_row.get('phone', ''),
            "client_name": client_row.get('name', '')}


@api_router.get("/")
async def root():
    return {"app": "Taxperience ITR Studio", "version": "1.3"}


# ---------- Client Documents ----------
UPLOAD_ROOT = ROOT_DIR / "uploads"
UPLOAD_ROOT.mkdir(exist_ok=True)
DOC_CATEGORIES = ["pan", "aadhaar", "form16", "form16a", "ais", "bank_statement", "investment_proof", "rent_receipt", "other"]


@api_router.post("/documents/upload")
async def upload_document(client_id: str = Form(...), category: str = Form(...), file: UploadFile = File(...)):
    if category not in DOC_CATEGORIES:
        raise HTTPException(status_code=400, detail=f"Invalid category. Allowed: {DOC_CATEGORIES}")
    safe_name = re.sub(r"[^A-Za-z0-9._-]", "_", file.filename or "file")
    doc_id = str(uuid.uuid4())
    folder = UPLOAD_ROOT / client_id / category
    folder.mkdir(parents=True, exist_ok=True)
    dest = folder / f"{doc_id}__{safe_name}"
    contents = await file.read()
    dest.write_bytes(contents)
    doc = {
        "id": doc_id, "client_id": client_id, "category": category,
        "filename": safe_name, "size": len(contents),
        "path": str(dest.relative_to(UPLOAD_ROOT)),
        "uploaded_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.documents.insert_one(doc)
    doc.pop("_id", None)
    return doc


@api_router.get("/documents/by-client/{client_id}")
async def list_documents(client_id: str):
    rows = await db.documents.find({"client_id": client_id}, {"_id": 0}).sort("uploaded_at", -1).to_list(500)
    return rows


@api_router.get("/documents/{doc_id}/download")
async def download_document(doc_id: str):
    doc = await db.documents.find_one({"id": doc_id}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
    full = UPLOAD_ROOT / doc["path"]
    if not full.exists():
        raise HTTPException(status_code=404, detail="File missing on disk")
    return FileResponse(str(full), filename=doc["filename"])


@api_router.delete("/documents/{doc_id}")
async def delete_document(doc_id: str):
    doc = await db.documents.find_one({"id": doc_id}, {"_id": 0})
    if not doc:
        return {"ok": True}
    full = UPLOAD_ROOT / doc["path"]
    try:
        if full.exists():
            full.unlink()
    except Exception:
        pass
    await db.documents.delete_one({"id": doc_id})
    return {"ok": True}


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
