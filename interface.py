"""
BIS Standards & Compliance Intelligence Portal — Streamlit UI
Minimal Apple-inspired design system with GIGW 3.0 compliance and 5-language support.
"""

import time
import hashlib
import base64
import io
from datetime import datetime, timezone
import streamlit as st
import qrcode
from docx import Document

from src.retriever import get_retriever
from src.pipeline import run_enriched_pipeline
from src.currency_manager import get_currency_manager
from src.scope_comparator import get_scope_comparator
from src.compliance_checker import get_compliance_checker
from src.document_analyzer import get_document_analyzer

# Page Configuration
st.set_page_config(
    page_title="BIS Standards & Compliance",
    layout="wide",
    initial_sidebar_state="collapsed",
)


@st.cache_resource
def load_engine():
    return {
        "retriever": get_retriever(),
        "currency_mgr": get_currency_manager(),
        "comparator": get_scope_comparator(),
        "compliance_chk": get_compliance_checker(),
    }


engine = load_engine()
retriever = engine["retriever"]
currency_mgr = engine["currency_mgr"]
comparator = engine["comparator"]
compliance_chk = engine["compliance_chk"]


def compute_sha256(text: str) -> str:
    """Generate full-length SHA-256 digest (64 hex chars) for cryptographic provenance."""
    return hashlib.sha256(text.encode("utf-8")).hexdigest().upper()


def compute_timestamped_sha256(text: str) -> tuple:
    """Generate SHA-256 digest with embedded UTC timestamp for provenance chain."""
    ts = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    combined = f"{text}|SIGNED_AT|{ts}"
    digest = hashlib.sha256(combined.encode("utf-8")).hexdigest().upper()
    return digest, ts


def generate_qr_code(data: str) -> str:
    """Generate a high-contrast QR code as a base64-encoded PNG."""
    qr = qrcode.QRCode(
        version=1,
        error_correction=qrcode.constants.ERROR_CORRECT_H,
        box_size=6,
        border=2,
    )
    qr.add_data(data)
    qr.make(fit=True)
    img = qr.make_image(fill_color="#1d1d1f", back_color="#ffffff")
    buffer = io.BytesIO()
    img.save(buffer, format="PNG")
    return base64.b64encode(buffer.getvalue()).decode("utf-8")


def create_docx_tender(tender_text: str, qa_items: list, sha_digest: str, sign_ts: str) -> io.BytesIO:
    """Generate a DOCX file containing the tender specification and QA checklist."""
    doc = Document()
    doc.add_heading("GeM / CPWD Form Technical Tender Clause", 0)

    doc.add_heading("Tender Specification", level=1)
    doc.add_paragraph(tender_text)

    doc.add_heading("Actionable Site QA & Bidder Inspection Checklist", level=1)
    for chk in qa_items:
        doc.add_paragraph(f"Step {chk.get('step', '')}: {chk.get('action', '')}", style="List Bullet")

    doc.add_heading("Cryptographic Tamper-Evident Provenance", level=1)
    doc.add_paragraph(f"Signed At: {sign_ts}")
    doc.add_paragraph(f"SHA-256 Digest: {sha_digest}")

    buffer = io.BytesIO()
    doc.save(buffer)
    buffer.seek(0)
    return buffer


def create_markdown_tender(tender_text: str, qa_items: list, sha_digest: str, sign_ts: str) -> str:
    """Generate a Markdown string containing the tender specification and QA checklist."""
    md = "# GeM / CPWD Form Technical Tender Clause\n\n"
    md += "## Tender Specification\n"
    md += f"{tender_text}\n\n"
    md += "## Actionable Site QA & Bidder Inspection Checklist\n"
    for chk in qa_items:
        md += f"- **Step {chk.get('step', '')}**: {chk.get('action', '')}\n"
    md += "\n## Cryptographic Tamper-Evident Provenance\n"
    md += f"- **Signed At:** {sign_ts}\n"
    md += f"- **SHA-256 Digest:** {sha_digest}\n"
    return md


# ─────────────────────────────────────────────────────────────────────────────
# Multilingual Language Dictionary
# ─────────────────────────────────────────────────────────────────────────────
TRANSLATIONS = {
    "English": {
        "portal_title": "BIS Standards & Compliance",
        "portal_sub": "Regulatory intelligence, mandatory QCO verification, and GeM/CPWD tender specification generator.",
        "active_status": "Active · BIS Act 2016",
        "gazette_ticker": "Mandatory ISI Certification Mark (Scheme-I) enforced under BIS Act 2016 for Structural Steel (IS 1786), Hydraulic Cements (IS 269), Aggregates (IS 383), and Precast Concrete. Non-compliance attracts Section 29 penalties.",
        "search_label": "Material, Product, or Tender Specification",
        "search_placeholder": "Describe a material or specification — e.g. High-strength OPC 53 grade cement for structural columns, Fe 500D rebar, or fine aggregates for concrete...",
        "btn_search": "Search Standards",
        "btn_clear": "Clear",
        "tab_search": "Smart Search",
        "tab_compare": "Scope Comparator",
        "tab_registry": "Standards Registry",
        "subtab_overview": "Overview",
        "subtab_normative": "Normative Tests",
        "subtab_params": "Parameters",
        "subtab_qco": "Statutory QCO",
        "subtab_tender": "Tender & QA",
        "metric_recommended": "Standards Matched",
        "metric_latency": "Search & Graph Latency",
        "metric_qco": "QCO Scheme-I Status",
        "metric_offline": "Data Privacy",
        "sidebar_control": "Controls",
        "sidebar_control_sub": "Retrieval & verification settings",
        "sidebar_guardrail": "Enable LLM Guardrail (Ollama)",
        "sidebar_topk": "Results Count (Top-K)",
        "sidebar_quick_queries": "Sample Queries",
        "sidebar_protocols": "Verification Protocols",
        "badge_active": "Active",
        "badge_superseded": "Superseded by",
        "badge_qco": "Mandatory QCO · ISI Mark",
        "badge_voluntary": "Voluntary Standard",
        "tab_upload": "Document Audit",
        "upload_title": "Tender Document Compliance Audit",
        "upload_desc": "Upload a tender specification, procurement schedule, or technical document (PDF, DOCX, TXT) to detect IS codes, flag superseded standards, identify missing normative tests, and receive standard recommendations.",
        "upload_btn": "Drop or select document (.pdf, .docx, .txt)",
        "upload_analyzing": "Analyzing document — extracting IS codes and auditing compliance...",
        "tab_verify": "Integrity Verifier",
        "verify_title": "Cryptographic Integrity Verification",
        "verify_desc": "Verify tamper-evidence for any tender clause or compliance report using its SHA-256 stamp, or generate a new verification fingerprint.",
        "verify_input_label": "Document or Tender Text",
        "verify_hash_label": "SHA-256 Stamp to Verify (optional)",
        "verify_btn": "Compute & Verify Hash",
        "verify_match": "Integrity verified — Document matches the provided SHA-256 stamp.",
        "verify_mismatch": "Integrity mismatch — Document does not match the provided SHA-256 stamp.",
        "verify_generated": "SHA-256 fingerprint generated for the provided text.",
        "notice_label": "Notice",
        "warning_outdated": "Outdated Reference: '{std}' has been superseded by '{cur}'. Always reference the active revision in contracts.",
        "current_bureau_code": "Active Bureau Code",
        "lifecycle_status": "Lifecycle Status",
        "base_family": "Base Family",
        "standard_type": "Standard Type",
        "standard_type_val": "Indian National Standard (BIS)",
        "consolidation_summary": "Consolidation & Scope Summary",
        "active_amendments": "Active Gazette Amendments",
        "amendment_no": "Amendment #{no} ({year})",
        "mandatory_tests": "Mandatory Quality & Laboratory Test Standards",
        "allied_codes": "Allied Codes of Practice & Guidelines",
        "current_active_version": "Current Active Version",
        "historical_superseded": "Historical Superseded Codes",
        "gazette_amendments": "Gazette Amendments",
        "superseded_by": "Superseded by",
        "status_superseded": "Superseded",
        "status_active": "Active",
    },
    "हिन्दी (Hindi)": {
        "portal_title": "भारतीय मानक ब्यूरो (BIS) — मानक एवं अनुपालन",
        "portal_sub": "राष्ट्रीय विनियामक बुद्धिमत्ता, अनिवार्य QCO सत्यापन एवं GeM/CPWD निविदा खंड जनरेटर।",
        "active_status": "सक्रिय · BIS अधिनियम 2016",
        "gazette_ticker": "संरचनात्मक स्टील (IS 1786), सीमेंट (IS 269), और कंक्रीट के लिए BIS अधिनियम 2016 के तहत अनिवार्य ISI मार्क (स्कीम-I) लागू। उल्लंघन पर धारा 29 के तहत दंडात्मक कार्यवाही।",
        "search_label": "सामग्री, उत्पाद या निविदा विनिर्देश",
        "search_placeholder": "उदाहरण: संरचनात्मक कॉलम के लिए उच्च सामर्थ्य OPC 53 सीमेंट या Fe 500D सरिया...",
        "btn_search": "मानक खोजें",
        "btn_clear": "साफ़ करें",
        "tab_search": "स्मार्ट खोज",
        "tab_compare": "दायरा तुलना",
        "tab_registry": "मानक रजिस्ट्री",
        "subtab_overview": "अवलोकन",
        "subtab_normative": "अनिवार्य परीक्षण",
        "subtab_params": "तकनीकी पैरामीटर",
        "subtab_qco": "विधिक QCO",
        "subtab_tender": "निविदा एवं QA",
        "metric_recommended": "अनुशंसित मानक",
        "metric_latency": "खोज एवं विश्लेषण विलंबता",
        "metric_qco": "QCO स्कीम-I सत्यापन",
        "metric_offline": "डेटा सुरक्षा",
        "sidebar_control": "नियंत्रण पैनल",
        "sidebar_control_sub": "खोज पैरामीटर एवं विनियामक फ़िल्टर",
        "sidebar_guardrail": "LLM गार्डरेल सक्षम करें (Ollama)",
        "sidebar_topk": "परिणामों की संख्या (Top-K)",
        "sidebar_quick_queries": "मानक तकनीकी प्रश्न",
        "sidebar_protocols": "सत्यापन प्रोटोकॉल",
        "badge_active": "सक्रिय",
        "badge_superseded": "द्वारा प्रतिस्थापित",
        "badge_qco": "अनिवार्य QCO · ISI मार्क",
        "badge_voluntary": "स्वैच्छिक मानक",
        "tab_upload": "दस्तावेज़ ऑडिट",
        "upload_title": "निविदा दस्तावेज़ अनुपालन ऑडिट",
        "upload_desc": "निविदा विनिर्देश या तकनीकी अनुसूची (PDF, DOCX, TXT) अपलोड करें। इंजन IS कोड, पुराने मानक, लापता परीक्षण विधियाँ पहचानेगा और अनुशंसाएँ प्रदान करेगा।",
        "upload_btn": "दस्तावेज़ अपलोड करें (.pdf, .docx, .txt)",
        "upload_analyzing": "दस्तावेज़ विश्लेषण एवं अनुपालन जांच चल रही है...",
        "tab_verify": "अखंडता सत्यापक",
        "verify_title": "क्रिप्टोग्राफ़िक दस्तावेज़ अखंडता सत्यापन",
        "verify_desc": "किसी भी निविदा खंड या अनुपालन रिपोर्ट को उसके SHA-256 स्टैम्प के साथ सत्यापित करें या नया स्टैम्प उत्पन्न करें।",
        "verify_input_label": "दस्तावेज़ या निविदा पाठ",
        "verify_hash_label": "सत्यापन के लिए SHA-256 स्टैम्प (वैकल्पिक)",
        "verify_btn": "हैश गणना एवं सत्यापन",
        "verify_match": "अखंडता सत्यापित — दस्तावेज़ SHA-256 स्टैम्प से मेल खाता है।",
        "verify_mismatch": "अखंडता विफलता — दस्तावेज़ SHA-256 स्टैम्प से मेल नहीं खाता।",
        "verify_generated": "दिए गए पाठ के लिए SHA-256 स्टैम्प उत्पन्न किया गया।",
        "notice_label": "सूचना",
        "warning_outdated": "पुराना संदर्भ: '{std}' को '{cur}' द्वारा प्रतिस्थापित किया गया है। हमेशा वर्तमान सक्रिय संशोधन का संदर्भ लें।",
        "current_bureau_code": "वर्तमान सक्रिय ब्यूरो कोड",
        "lifecycle_status": "जीवनचक्र स्थिति",
        "base_family": "मूल परिवार",
        "standard_type": "मानक प्रकार",
        "standard_type_val": "भारतीय राष्ट्रीय मानक (BIS)",
        "consolidation_summary": "समेकन एवं दायरा सारांश",
        "active_amendments": "सक्रिय राजपत्र संशोधन",
        "amendment_no": "संशोधन #{no} ({year})",
        "mandatory_tests": "अनिवार्य गुणवत्ता स्वीकृति एवं प्रयोगशाला परीक्षण मानक",
        "allied_codes": "संबद्ध अभ्यास संहिता एवं इंजीनियरिंग दिशानिर्देश",
        "current_active_version": "वर्तमान सक्रिय संस्करण",
        "historical_superseded": "ऐतिहासिक प्रतिस्थापित कोड",
        "gazette_amendments": "राजपत्र संशोधन",
        "superseded_by": "द्वारा प्रतिस्थापित",
        "status_superseded": "प्रतिस्थापित",
        "status_active": "सक्रिय",
    },
    "తెలుగు (Telugu)": {
        "portal_title": "బ్యూరో ఆఫ్ ఇండియన్ స్టాండర్డ్స్ (BIS) — ప్రమాణాలు & సమ్మతి",
        "portal_sub": "జాతీయ నియంత్రణ ఇంటెలిజెన్స్, QCO ధృవీకరణ & GeM/CPWD టెండర్ జనరేటర్.",
        "active_status": "యాక్టివ్ · BIS చట్టం 2016",
        "gazette_ticker": "Mandatory ISI Certification Mark (Scheme-I) enforced under BIS Act 2016 for Structural Steel (IS 1786), Hydraulic Cements (IS 269), Aggregates (IS 383), and Precast Concrete. Non-compliance attracts Section 29 penalties.",
        "search_label": "పదార్థం లేదా టెండర్ వివరణ",
        "search_placeholder": "ఉదాహరణకు: కాంక్రీట్ కోసం ఇసుక, లేదా స్టీల్...",
        "btn_search": "ప్రమాణాలను శోధించండి",
        "btn_clear": "క్లియర్",
        "tab_search": "స్మార్ట్ శోధన",
        "tab_compare": "స్కోప్ పోలిక",
        "tab_registry": "ప్రమాణాల రిజిస్ట్రీ",
        "subtab_overview": "అవలోకనం",
        "subtab_normative": "పరీక్ష ప్రమాణాలు",
        "subtab_params": "సాంకేతిక పారామీటర్లు",
        "subtab_qco": "చట్టపరమైన QCO",
        "subtab_tender": "టెండర్ & QA",
        "metric_recommended": "సూచించిన ప్రమాణాలు",
        "metric_latency": "శోధన & విశ్లేషణ వేగం",
        "metric_qco": "QCO స్కీమ్-I స్థితి",
        "metric_offline": "డేటా భద్రత",
        "sidebar_control": "నియంత్రణ ప్యానెల్",
        "sidebar_control_sub": "శోధన పారామీటర్లు & ఫిల్టర్ సెట్టింగ్‌లు",
        "sidebar_guardrail": "LLM గార్డ్‌రెయిల్ ప్రారంభించండి (Ollama)",
        "sidebar_topk": "సిఫార్సుల సంఖ్య (Top-K)",
        "sidebar_quick_queries": "నమూనా ప్రశ్నలు",
        "sidebar_protocols": "ధృవీకరణ ప్రోటోకాల్‌లు",
        "badge_active": "యాక్టివ్",
        "badge_superseded": "ద్వారా భర్తీ చేయబడింది",
        "badge_qco": "తప్పనిసరి QCO · ISI మార్క్",
        "badge_voluntary": "స్వచ్ఛంద ప్రమాణం",
        "tab_upload": "పత్రం ఆడిట్",
        "upload_title": "టెండర్ పత్రం సమ్మతి ఆడిట్",
        "upload_desc": "IS కోడ్‌లను గుర్తించడానికి, పాత ప్రమాణాలను ఫ్లాగ్ చేయడానికి టెండర్ పత్రాన్ని (PDF, DOCX, TXT) అప్‌లోడ్ చేయండి.",
        "upload_btn": "పత్రాన్ని అప్‌లోడ్ చేయండి (.pdf, .docx, .txt)",
        "upload_analyzing": "పత్రాన్ని విశ్లేషిస్తోంది...",
        "tab_verify": "సమగ్రత తనిఖీ",
        "verify_title": "క్రిప్టోగ్రాఫిక్ పత్రం సమగ్రత ధృవీకరణ",
        "verify_desc": "SHA-256 స్టాంప్‌తో ఏదైనా టెండర్ నిబంధన లేదా సమ్మతి నివేదికను ధృవీకరించండి.",
        "verify_input_label": "పత్రం లేదా టెండర్ టెక్స్ట్",
        "verify_hash_label": "ధృవీకరించడానికి SHA-256 స్టాంప్ (ఐచ్ఛికం)",
        "verify_btn": "హాష్ గణించి ధృవీకరించండి",
        "verify_match": "సమగ్రత ధృవీకరించబడింది — పత్రం SHA-256 స్టాంప్‌తో సరిపోతుంది.",
        "verify_mismatch": "సమగ్రత విఫలమైంది — పత్రం SHA-256 స్టాంప్‌తో సరిపోలడం లేదు.",
        "verify_generated": "ఇచ్చిన టెక్స్ట్ కోసం SHA-256 స్టాంప్ రూపొందించబడింది.",
        "notice_label": "గమనిక",
        "warning_outdated": "పాత సూచన: '{std}' స్థానంలో '{cur}' వచ్చింది. ప్రాజెక్ట్ ఒప్పందాలలో ఎల్లప్పుడూ ప్రస్తుత సవరణను సూచించండి.",
        "current_bureau_code": "ప్రస్తుత యాక్టివ్ బ్యూరో కోడ్",
        "lifecycle_status": "జీవితచక్ర స్థితి",
        "base_family": "బేస్ ఫ్యామిలీ",
        "standard_type": "ప్రామాణిక రకం",
        "standard_type_val": "భారత జాతీయ ప్రమాణం (BIS)",
        "consolidation_summary": "ఏకీకరణ & పరిధి సారాంశం",
        "active_amendments": "క్రియాశీల గెజిట్ సవరణలు",
        "amendment_no": "సవరణ #{no} ({year})",
        "mandatory_tests": "తప్పనిసరి నాణ్యత అంగీకారం & ప్రయోగశాల పరీక్ష ప్రమాణాలు",
        "allied_codes": "అనుబంధ ప్రాక్టీస్ కోడ్‌లు & ఇంజనీరింగ్ మార్గదర్శకాలు",
        "current_active_version": "ప్రస్తుత సక్రియ వెర్షన్",
        "historical_superseded": "చారిత్రక రద్దు చేయబడిన కోడ్‌లు",
        "gazette_amendments": "గెజిట్ సవరణలు",
        "superseded_by": "దీని ద్వారా భర్తీ చేయబడింది",
        "status_superseded": "సూపర్‌సీడెడ్",
        "status_active": "యాక్టివ్",
    },
    "தமிழ் (Tamil)": {
        "portal_title": "இந்திய தர நிர்ணய பணியகம் (BIS) — தரநிலைகள் & இணக்கம்",
        "portal_sub": "தேசிய ஒழுங்குமுறை உளவுத்துறை, QCO சரிபார்ப்பு & GeM/CPWD டெண்டர் ஜெனரேட்டர்.",
        "active_status": "செயலில் · BIS சட்டம் 2016",
        "gazette_ticker": "Mandatory ISI Certification Mark (Scheme-I) enforced under BIS Act 2016 for Structural Steel (IS 1786), Hydraulic Cements (IS 269), Aggregates (IS 383), and Precast Concrete. Non-compliance attracts Section 29 penalties.",
        "search_label": "பொருள் அல்லது டெண்டர் விவரக்குறிப்பு",
        "search_placeholder": "உதாரணமாக: கான்கிரீட்டிற்கான மணல், அல்லது கம்பி...",
        "btn_search": "தரநிலைகளைத் தேடுங்கள்",
        "btn_clear": "அழி",
        "tab_search": "ஸ்மார்ட் தேடல்",
        "tab_compare": "நோக்க ஒப்பீடு",
        "tab_registry": "தரநிலைகள் பதிவேடு",
        "subtab_overview": "மேலோட்டம்",
        "subtab_normative": "சோதனை முறைகள்",
        "subtab_params": "தொழில்நுட்ப அளவுகள்",
        "subtab_qco": "சட்டபூர்வ QCO",
        "subtab_tender": "டெண்டர் & QA",
        "metric_recommended": "பரிந்துரைக்கப்பட்ட தரநிலைகள்",
        "metric_latency": "தேடல் & பகுப்பாய்வு நேரம்",
        "metric_qco": "QCO திட்டம்-I நிலை",
        "metric_offline": "தரவு பாதுகாப்பு",
        "sidebar_control": "கட்டுப்பாட்டுப் பலகம்",
        "sidebar_control_sub": "தேடல் அளவுருக்கள் & வடிகட்டி அமைப்புகள்",
        "sidebar_guardrail": "LLM பாதுகாப்பை இயக்கு (Ollama)",
        "sidebar_topk": "பரிந்துரைகளின் எண்ணிக்கை (Top-K)",
        "sidebar_quick_queries": "மாதிரி தேடல்கள்",
        "sidebar_protocols": "சரிபார்ப்பு நெறிமுறைகள்",
        "badge_active": "செயலில்",
        "badge_superseded": "இதனால் மாற்றப்பட்டது",
        "badge_qco": "கட்டாய QCO · ISI முத்திரை",
        "badge_voluntary": "தன்னார்வ தரநிலை",
        "tab_upload": "ஆவணத் தணிக்கை",
        "upload_title": "டெண்டர் ஆவண இணக்கத் தணிக்கை",
        "upload_desc": "IS குறியீடுகளைக் கண்டறியவும் பழைய தரநிலைகளைக் கொடியிடவும் டெண்டர் ஆவணத்தை (PDF, DOCX, TXT) பதிவேற்றவும்.",
        "upload_btn": "ஆவணத்தைப் பதிவேற்றவும் (.pdf, .docx, .txt)",
        "upload_analyzing": "ஆவணம் பகுப்பாய்வு செய்யப்படுகிறது...",
        "tab_verify": "ஒருமைப்பாடு சரிபார்ப்பான்",
        "verify_title": "கிரிப்டோகிராஃபிக் ஆவண ஒருமைப்பாடு சரிபார்ப்பு",
        "verify_desc": "SHA-256 முத்திரையைப் பயன்படுத்தி எந்தவொரு டெண்டர் பிரிவையும் சரிபார்க்கவும்.",
        "verify_input_label": "ஆவணம் அல்லது டெண்டர் உரை",
        "verify_hash_label": "சரிபார்க்க SHA-256 முத்திரை (விருப்பம்)",
        "verify_btn": "ஹாஷ் கணக்கிட்டு சரிபார்",
        "verify_match": "ஒருமைப்பாடு சரிபார்க்கப்பட்டது — ஆவணம் SHA-256 முத்திரையுடன் பொருந்துகிறது.",
        "verify_mismatch": "ஒருமைப்பாடு தோல்வி — ஆவணம் SHA-256 முத்திரையுடன் பொருந்தவில்லை.",
        "verify_generated": "வழங்கப்பட்ட உரைக்கு SHA-256 முத்திரை உருவாக்கப்பட்டது.",
        "notice_label": "கவனம்",
        "warning_outdated": "பழைய குறிப்பு: '{std}' க்கு பதிலாக '{cur}' வந்துவிட்டது. திட்ட ஒப்பந்தங்களில் எப்போதும் தற்போதைய திருத்தத்தையே குறிப்பிடவும்.",
        "current_bureau_code": "தற்போதைய செயலில் உள்ள பீரோ குறியீடு",
        "lifecycle_status": "வாழ்க்கை சுழற்சி நிலை",
        "base_family": "அடிப்படை குடும்பம்",
        "standard_type": "தரநிலை வகை",
        "standard_type_val": "இந்திய தேசிய தரநிலை (BIS)",
        "consolidation_summary": "ஒருங்கிணைப்பு மற்றும் நோக்கம் சுருக்கம்",
        "active_amendments": "செயலில் உள்ள அரசிதழ் திருத்தங்கள்",
        "amendment_no": "திருத்தம் #{no} ({year})",
        "mandatory_tests": "கட்டாய தர ஏற்றுக்கொள்ளல் & ஆய்வக சோதனை தரநிலைகள்",
        "allied_codes": "தொடர்புடைய நடைமுறை குறியீடுகள் & பொறியியல் வழிகாட்டுதல்கள்",
        "current_active_version": "தற்போதைய செயலில் உள்ள பதிப்பு",
        "historical_superseded": "வரலாற்று மாற்றப்பட்ட குறியீடுகள்",
        "gazette_amendments": "அரசிதழ் திருத்தங்கள்",
        "superseded_by": "இதனால் மாற்றப்பட்டது",
        "status_superseded": "மாற்றப்பட்டது",
        "status_active": "செயலில் உள்ளது",
    },
    "বাংলা (Bengali)": {
        "portal_title": "ভারতীয় মান ব্যুরো (BIS) — মান এবং সম্মতি",
        "portal_sub": "জাতীয় নিয়ন্ত্রক বুদ্ধিমত্তা, QCO যাচাইকরণ এবং GeM/CPWD টেন্ডার জেনারেটর।",
        "active_status": "সক্রিয় · BIS আইন 2016",
        "gazette_ticker": "Mandatory ISI Certification Mark (Scheme-I) enforced under BIS Act 2016 for Structural Steel (IS 1786), Hydraulic Cements (IS 269), Aggregates (IS 383), and Precast Concrete. Non-compliance attracts Section 29 penalties.",
        "search_label": "উপাদান বা টেন্ডার বিবরণ",
        "search_placeholder": "উদাহরণস্বরূপ: কংক্রিটের জন্য বালি, বা রড...",
        "btn_search": "মান অনুসন্ধান করুন",
        "btn_clear": "পরিষ্কার করুন",
        "tab_search": "স্মার্ট অনুসন্ধান",
        "tab_compare": "স্কোপ তুলনা",
        "tab_registry": "মান রেজিস্ট্রি",
        "subtab_overview": "সংক্ষিপ্ত বিবরণ",
        "subtab_normative": "পরীক্ষা পদ্ধতি",
        "subtab_params": "প্রযুক্তিগত প্যারামিটার",
        "subtab_qco": "সংবিধিবদ্ধ QCO",
        "subtab_tender": "টেন্ডার ও QA",
        "metric_recommended": "প্রস্তাবিত মান",
        "metric_latency": "অনুসন্ধান ও বিশ্লেষণ সময়",
        "metric_qco": "QCO স্কিম-I অবস্থা",
        "metric_offline": "ডেটা সুরক্ষা",
        "sidebar_control": "নিয়ন্ত্রণ প্যানেল",
        "sidebar_control_sub": "অনুসন্ধান প্যারামিটার ও ফিল্টার সেটিংস",
        "sidebar_guardrail": "LLM গার্ডরেল সক্রিয় করুন (Ollama)",
        "sidebar_topk": "ফলাফলের সংখ্যা (Top-K)",
        "sidebar_quick_queries": "নমুনা অনুসন্ধান",
        "sidebar_protocols": "যাচাইকরণ প্রোটোকল",
        "badge_active": "সক্রিয়",
        "badge_superseded": "দ্বারা প্রতিস্থাপিত",
        "badge_qco": "বাধ্যতামূলক QCO · ISI চিহ্ন",
        "badge_voluntary": "ঐচ্ছিক মান",
        "tab_upload": "নথি নিরীক্ষা",
        "upload_title": "টেন্ডার নথি সম্মতি নিরীক্ষা",
        "upload_desc": "IS কোড শনাক্ত করতে এবং পুরানো মান চিহ্নিত করতে একটি টেন্ডার নথি (PDF, DOCX, TXT) আপলোড করুন।",
        "upload_btn": "নথি আপলোড করুন (.pdf, .docx, .txt)",
        "upload_analyzing": "নথি বিশ্লেষণ করা হচ্ছে...",
        "tab_verify": "অখণ্ডতা যাচাইকারী",
        "verify_title": "ক্রিপ্টোগ্রাফিক নথি অখণ্ডতা যাচাইকরণ",
        "verify_desc": "SHA-256 স্ট্যাম্প ব্যবহার করে যেকোনো টেন্ডার ধারা বা সম্মতি প্রতিবেদন যাচাই করুন।",
        "verify_input_label": "নথি বা টেন্ডার পাঠ্য",
        "verify_hash_label": "যাচাই করার জন্য SHA-256 স্ট্যাম্প (ঐচ্ছিক)",
        "verify_btn": "হ্যাশ গণনা ও যাচাই করুন",
        "verify_match": "অখণ্ডতা যাচাইকৃত — নথিটি প্রদত্ত SHA-256 স্ট্যাম্পের সাথে মিলে গেছে।",
        "verify_mismatch": "অখণ্ডতা ব্যর্থ — নথিটি প্রদত্ত SHA-256 স্ট্যাম্পের সাথে মেলেনি।",
        "verify_generated": "প্রদত্ত পাঠ্যের জন্য SHA-256 স্ট্যাম্প তৈরি করা হয়েছে।",
        "notice_label": "বিজ্ঞপ্তি",
        "warning_outdated": "পুরানো রেফারেন্স: '{std}'-এর পরিবর্তে '{cur}' এসেছে। প্রকল্প চুক্তিতে সর্বদা বর্তমান সক্রিয় সংশোধন উল্লেখ করুন।",
        "current_bureau_code": "বর্তমান সক্রিয় ব্যুরো কোড",
        "lifecycle_status": "জীবনচক্রের অবস্থা",
        "base_family": "মূল পরিবার",
        "standard_type": "মান প্রকার",
        "standard_type_val": "ভারতীয় জাতীয় মান (BIS)",
        "consolidation_summary": "একত্রীকরণ এবং সুযোগ সারাংশ",
        "active_amendments": "সক্রিয় গেজেট সংশোধন",
        "amendment_no": "সংশোধন #{no} ({year})",
        "mandatory_tests": "বাধ্যতামূলক গুণমান গ্রহণযোগ্যতা এবং পরীক্ষাগার পরীক্ষা মান",
        "allied_codes": "সম্পর্কিত অনুশীলন কোড এবং ইঞ্জিনিয়ারিং নির্দেশিকা",
        "current_active_version": "বর্তমান সক্রিয় সংস্করণ",
        "historical_superseded": "ঐতিহাসিক বাতিলকৃত কোড",
        "gazette_amendments": "গেজেট সংশোধন",
        "superseded_by": "দ্বারা প্রতিস্থাপিত",
        "status_superseded": "বাতিলকৃত",
        "status_active": "সক্রিয়",
    },
}


# ─────────────────────────────────────────────────────────────────────────────
# Apple-Inspired Minimal Design System (CSS Custom Properties)
# ─────────────────────────────────────────────────────────────────────────────
st.markdown("""
<style>
@import url('https://fonts.googleapis.com/css2?family=Inter:ital,opsz,wght@0,14..32,400..700;1,14..32,400..600&family=JetBrains+Mono:wght@400;500;600&family=Noto+Sans+Devanagari:wght@400;500;600;700&display=swap');

:root {
    --font-sans: -apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", "Inter", "Noto Sans Devanagari", system-ui, sans-serif;
    --font-mono: "SF Mono", "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace;

    /* Apple Grouped Hierarchy (color.md › Platform considerations) */
    --bg-canvas: #f5f5f7;
    --bg-subtle: #f5f5f7;
    --bg-grouped: #e8e8ed;
    --bg-surface: #ffffff;
    --bg-surface-hover: #f9f9fb;
    --bg-glass: rgba(255, 255, 255, 0.78);
    --bg-input: #ffffff;
    --bg-code: #f5f5f7;
    --qr-bg: #ffffff;

    /* WCAG AA Compliant Contrast Hierarchy (accessibility.md) */
    --text-primary: #1d1d1f;
    --text-secondary: #515154;
    --text-tertiary: #636366;

    --border-hairline: rgba(0, 0, 0, 0.08);
    --border-strong: rgba(0, 0, 0, 0.16);

    --accent: #0071e3;
    --accent-hover: #0077ed;
    --accent-soft: rgba(0, 113, 227, 0.14);

    --shadow-sm: 0 1px 2px rgba(0, 0, 0, 0.04);
    --shadow-card: 0 2px 10px rgba(0, 0, 0, 0.04), 0 0 0 1px rgba(0, 0, 0, 0.05);
    --shadow-pill: 0 1px 3px rgba(0, 0, 0, 0.10), 0 0 0 0.5px rgba(0, 0, 0, 0.04);

    --pill-green-bg: rgba(52, 199, 89, 0.14);
    --pill-green-fg: #146c2e;
    --pill-amber-bg: rgba(255, 159, 10, 0.14);
    --pill-amber-fg: #7a4e00;
    --pill-red-bg: rgba(255, 59, 48, 0.12);
    --pill-red-fg: #b42318;
    --pill-blue-bg: rgba(0, 113, 227, 0.10);
    --pill-blue-fg: #005bb5;
    --pill-neutral-bg: rgba(0, 0, 0, 0.06);
    --pill-neutral-fg: #3a3a3c;
}

/* Preserve Streamlit material icons */
[data-testid="stIcon"],
[data-testid="stSidebarCollapseButton"] *,
[data-testid="stExpandSidebarButton"] *,
[data-testid="collapsedControl"] *,
.material-symbols-rounded,
[class*="material-symbols"],
[class*="material-icons"],
span[data-testid="stIconMaterial"] {
    font-family: 'Material Symbols Rounded', 'Material Icons', sans-serif !important;
    font-feature-settings: 'liga' 1;
    letter-spacing: normal !important;
    text-transform: none !important;
    white-space: nowrap !important;
    direction: ltr !important;
}

/* Hide Streamlit chrome and sidebar completely */
#MainMenu,
[data-testid="stToolbar"],
[data-testid="stDecoration"],
[data-testid="stStatusWidget"],
.stAppDeployButton,
[data-testid="stToolbarActions"],
[data-testid="stSidebar"],
[data-testid="collapsedControl"],
[data-testid="stSidebarCollapsedControl"],
[data-testid="stExpandSidebarButton"],
[data-testid="stSidebarCollapseButton"],
footer {
    visibility: hidden !important;
    display: none !important;
}

header[data-testid="stHeader"] {
    background: transparent !important;
    height: 1rem !important;
}

/* Root Surface & Typography (typography.md › Optical sizing & glyph alternates) */
html, body, .stApp,
[data-testid="stAppViewContainer"],
[data-testid="stMainBlockContainer"],
.main, .main .block-container {
    background-color: var(--bg-canvas) !important;
    color: var(--text-primary) !important;
    font-family: var(--font-sans) !important;
    font-optical-sizing: auto;
    font-feature-settings: "cv02", "cv03", "cv04", "cv11";
    -webkit-font-smoothing: antialiased;
    -moz-osx-font-smoothing: grayscale;
}

.block-container,
[data-testid="stMainBlockContainer"] {
    max-width: 980px !important;
    margin: 0 auto !important;
    padding: 0.65rem 2rem 3.5rem 2rem !important;
}

@media (max-width: 720px) {
    .block-container,
    [data-testid="stMainBlockContainer"] {
        padding: 0.5rem 1rem 2.5rem 1rem !important;
    }
}

@media (prefers-reduced-motion: reduce) {
    *, *::before, *::after {
        transition: none !important;
        animation: none !important;
    }
}

@media (prefers-contrast: more) {
    :root {
        --border-hairline: rgba(0, 0, 0, 0.24);
        --border-strong: rgba(0, 0, 0, 0.36);
    }
}

.stMarkdown p, .stText, label, li {
    color: var(--text-primary);
    font-size: 0.9375rem;
    line-height: 1.54;
    letter-spacing: -0.006em;
}

h1, h2, h3, h4, h5, h6 {
    font-family: var(--font-sans) !important;
    color: var(--text-primary) !important;
    font-optical-sizing: auto;
}

h3 { font-size: 1.375rem !important; font-weight: 600 !important; letter-spacing: -0.022em !important; line-height: 1.27 !important; margin-top: 0.5rem !important; }
h4 { font-size: 1.0625rem !important; font-weight: 600 !important; letter-spacing: -0.014em !important; }
h5 { font-size: 0.8125rem !important; font-weight: 600 !important; color: var(--text-secondary) !important; letter-spacing: -0.004em !important; margin-top: 0.75rem !important; }

/* Keyboard Focus Rings (accessibility.md) */
button:focus-visible,
[role="tab"]:focus-visible,
a:focus-visible,
input:focus-visible,
textarea:focus-visible {
    outline: 2px solid var(--accent) !important;
    outline-offset: 2px !important;
}

code {
    font-family: var(--font-mono) !important;
    font-size: 0.84em !important;
    font-variant-ligatures: none;
    font-variant-numeric: tabular-nums;
    background: var(--bg-subtle) !important;
    color: var(--text-primary) !important;
    padding: 2px 6px !important;
    border-radius: 6px !important;
    border: 1px solid var(--border-hairline) !important;
}

hr {
    border: none !important;
    border-top: 1px solid var(--border-hairline) !important;
    margin: 1.5rem 0 !important;
}

/* Floating Liquid Glass Access Toolbar (toolbars.md & liquid-glass.md) */
[data-testid="stHorizontalBlock"]:has(.apple-access-brand) {
    position: sticky;
    top: 10px;
    z-index: 90;
    background: var(--bg-glass) !important;
    -webkit-backdrop-filter: blur(24px) saturate(1.6);
    backdrop-filter: blur(24px) saturate(1.6);
    border: 1px solid var(--border-hairline) !important;
    border-radius: 999px !important;
    padding: 6px 14px 6px 18px !important;
    margin: 0 0 18px 0 !important;
    box-shadow: var(--shadow-card) !important;
    align-items: center !important;
    gap: 10px !important;
}

[data-testid="stHorizontalBlock"]:has(.apple-access-brand) div[data-baseweb="select"] > div {
    border-radius: 999px !important;
    min-height: 32px !important;
    padding-top: 0 !important;
    padding-bottom: 0 !important;
    font-size: 0.8125rem !important;
    background-color: var(--bg-surface) !important;
    border-color: var(--border-hairline) !important;
    box-shadow: none !important;
}

[data-testid="stHorizontalBlock"]:has(.apple-access-brand) [data-testid="stToggle"] {
    display: flex;
    justify-content: flex-end;
}

[data-testid="stHorizontalBlock"]:has(.apple-access-brand) [data-testid="stToggle"] label p {
    font-size: 0.8125rem !important;
    font-weight: 500 !important;
}

.apple-access-brand {
    display: flex;
    align-items: center;
    gap: 10px;
    flex-wrap: wrap;
    font-size: 0.8125rem;
    font-weight: 600;
    color: var(--text-primary);
    letter-spacing: -0.01em;
}

.apple-access-divider {
    color: var(--text-tertiary);
    font-weight: 400;
}

.apple-access-meta {
    color: var(--text-secondary);
    font-weight: 500;
}

/* Header & Large Title Masthead (typography.md › Large Title) */
.apple-hero {
    padding: 4px 2px 14px 2px;
}

.apple-eyebrow {
    font-size: 0.75rem;
    font-weight: 600;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    color: var(--text-tertiary);
    margin-bottom: 6px;
}

.apple-title {
    font-size: clamp(1.75rem, 2.6vw, 2.125rem);
    font-weight: 700;
    color: var(--text-primary);
    letter-spacing: -0.028em;
    line-height: 1.18;
    margin: 0;
}

.apple-subtitle {
    font-size: 1rem;
    color: var(--text-secondary);
    font-weight: 400;
    margin-top: 6px;
    line-height: 1.48;
    letter-spacing: -0.008em;
    max-width: 68ch;
}

.apple-status-pill {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    background: var(--pill-green-bg);
    color: var(--pill-green-fg);
    padding: 4px 11px;
    border-radius: 999px;
    font-size: 0.74rem;
    font-weight: 600;
    letter-spacing: 0.01em;
    white-space: nowrap;
}

.apple-status-dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: currentColor;
    display: inline-block;
}

/* Subtle Statutory Notice Strip */
.apple-notice-bar {
    background: var(--bg-surface);
    border: 1px solid var(--border-hairline);
    border-radius: 12px;
    padding: 11px 16px;
    margin: 14px 0 0 0;
    font-size: 0.8125rem;
    color: var(--text-secondary);
    line-height: 1.5;
    display: flex;
    align-items: flex-start;
    gap: 10px;
}

.apple-notice-tag {
    background: var(--pill-amber-bg);
    color: var(--pill-amber-fg);
    padding: 2px 9px;
    border-radius: 999px;
    font-size: 0.70rem;
    font-weight: 600;
    letter-spacing: 0.02em;
    white-space: nowrap;
    margin-top: 2px;
}

/* Primary Navigation Tabs — Concentric Liquid Glass Pill Bar (tab-bars.md & toolbars.md) */
div[data-baseweb="tab-list"] {
    background-color: var(--bg-glass) !important;
    -webkit-backdrop-filter: blur(20px) saturate(1.4);
    backdrop-filter: blur(20px) saturate(1.4);
    border: 1px solid var(--border-hairline) !important;
    border-radius: 14px !important;
    padding: 4px !important;
    gap: 4px !important;
    margin: 4px 0 22px 0 !important;
    box-shadow: var(--shadow-sm) !important;
    overflow-x: auto !important;
    scrollbar-width: none !important;
}

div[data-baseweb="tab-list"]::-webkit-scrollbar {
    display: none;
}

div[data-baseweb="tab-list"] button {
    color: var(--text-secondary) !important;
    font-family: var(--font-sans) !important;
    font-weight: 500 !important;
    font-size: 0.875rem !important;
    letter-spacing: -0.008em !important;
    background-color: transparent !important;
    padding: 8px 16px !important;
    min-height: 36px !important;
    border-radius: 10px !important;
    border-bottom: none !important;
    flex: 1 1 auto !important;
    white-space: nowrap !important;
    transition: background-color 0.16s cubic-bezier(0.2, 0.8, 0.2, 1), color 0.16s ease !important;
}

div[data-baseweb="tab-list"] button:hover {
    color: var(--text-primary) !important;
    background-color: var(--pill-neutral-bg) !important;
}

div[data-baseweb="tab-list"] button[aria-selected="true"] {
    color: var(--text-primary) !important;
    background-color: var(--bg-surface) !important;
    box-shadow: var(--shadow-pill) !important;
    border-bottom: none !important;
    font-weight: 600 !important;
}

div[data-baseweb="tab-list"] button p {
    color: inherit !important;
}

div[data-baseweb="tab-highlight"] {
    display: none !important;
}

/* Nested Segmented Control Tabs Inside Result/Audit Cards (concentric 10px -> 7px) */
.stTabs .stTabs div[data-baseweb="tab-list"] {
    background-color: var(--bg-grouped) !important;
    -webkit-backdrop-filter: none !important;
    backdrop-filter: none !important;
    border: none !important;
    border-radius: 10px !important;
    padding: 3px !important;
    gap: 2px !important;
    margin: 8px 0 16px 0 !important;
    box-shadow: none !important;
}

.stTabs .stTabs div[data-baseweb="tab-list"] button {
    font-size: 0.8125rem !important;
    padding: 6px 12px !important;
    min-height: 31px !important;
    border-radius: 7px !important;
}

/* Grouped Inset Key-Value List (Apple Settings Pattern) */
.apple-kv-group {
    background: var(--bg-surface);
    border: 1px solid var(--border-hairline);
    border-radius: 12px;
    overflow: hidden;
    margin: 8px 0 16px 0;
}

.apple-kv-row {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 16px;
    padding: 11px 16px;
    border-bottom: 1px solid var(--border-hairline);
    font-size: 0.85rem;
}

.apple-kv-row:last-child {
    border-bottom: none;
}

.apple-kv-label {
    color: var(--text-secondary);
    font-weight: 500;
    flex-shrink: 0;
}

.apple-kv-value {
    color: var(--text-primary);
    font-weight: 500;
    text-align: right;
    font-variant-numeric: tabular-nums;
}

.apple-section-card {
    background: var(--bg-surface);
    border: 1px solid var(--border-hairline);
    border-radius: 16px;
    padding: 18px 20px;
    margin-bottom: 14px;
    box-shadow: var(--shadow-card);
}

/* Form Inputs, TextAreas & Selectboxes */
div[data-baseweb="input"] > div,
div[data-baseweb="textarea"] > div,
div[data-baseweb="select"] > div {
    background-color: var(--bg-input) !important;
    border: 1px solid var(--border-strong) !important;
    border-radius: 10px !important;
    color: var(--text-primary) !important;
    box-shadow: var(--shadow-sm) !important;
    transition: border-color 0.15s ease, box-shadow 0.15s ease !important;
}

.stTextArea textarea,
.stTextInput input {
    background-color: var(--bg-input) !important;
    color: var(--text-primary) !important;
    font-family: var(--font-sans) !important;
    font-size: 0.92rem !important;
}

div[data-baseweb="textarea"]:focus-within > div,
div[data-baseweb="input"]:focus-within > div,
div[data-baseweb="select"]:focus-within > div {
    border-color: var(--accent) !important;
    box-shadow: 0 0 0 3px var(--accent-soft) !important;
}

.stTextArea textarea::placeholder,
.stTextInput input::placeholder {
    color: var(--text-tertiary) !important;
}

div[data-baseweb="select"] span,
div[data-baseweb="select"] div {
    color: var(--text-primary) !important;
}

/* Form Container */
div[data-testid="stForm"] {
    background: var(--bg-surface) !important;
    border: 1px solid var(--border-hairline) !important;
    border-radius: 14px !important;
    padding: 18px 20px !important;
    box-shadow: var(--shadow-card) !important;
}

.search-label {
    font-size: 0.85rem;
    font-weight: 600;
    color: var(--text-primary);
    margin-bottom: 8px;
    letter-spacing: -0.01em;
}

/* Buttons (accessibility.md › Control size >= 38px, buttons.md › Restraint) */
.stButton > button[kind="primary"],
div[data-testid="stForm"] .stButton > button[kind="primary"] {
    background-color: var(--accent) !important;
    color: #ffffff !important;
    border: none !important;
    border-radius: 999px !important;
    font-family: var(--font-sans) !important;
    font-weight: 500 !important;
    font-size: 0.86rem !important;
    min-height: 38px !important;
    padding: 0.5rem 1.35rem !important;
    box-shadow: 0 1px 2px rgba(0, 113, 227, 0.25) !important;
    transition: background-color 0.15s ease, transform 0.1s ease !important;
}

.stButton > button[kind="primary"]:hover,
div[data-testid="stForm"] .stButton > button[kind="primary"]:hover {
    background-color: var(--accent-hover) !important;
}

.stButton > button[kind="primary"] p,
div[data-testid="stForm"] .stButton > button[kind="primary"] p {
    color: #ffffff !important;
}

.stButton > button[kind="secondary"],
div[data-testid="stForm"] .stButton > button[kind="secondary"],
.stDownloadButton > button {
    background-color: var(--bg-grouped) !important;
    color: var(--text-primary) !important;
    border: 1px solid var(--border-hairline) !important;
    border-radius: 999px !important;
    font-family: var(--font-sans) !important;
    font-weight: 500 !important;
    font-size: 0.85rem !important;
    min-height: 38px !important;
    padding: 0.45rem 1.2rem !important;
    transition: background-color 0.15s ease !important;
}

.stButton > button[kind="secondary"]:hover,
div[data-testid="stForm"] .stButton > button[kind="secondary"]:hover,
.stDownloadButton > button:hover {
    background-color: var(--pill-neutral-bg) !important;
    border-color: var(--border-strong) !important;
}

.stButton > button[kind="secondary"] p,
.stDownloadButton > button p {
    color: var(--text-primary) !important;
}

/* Bento Metric Grid */
.apple-metric-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
    gap: 12px;
    margin: 18px 0 24px 0;
}

.apple-metric-card {
    background: var(--bg-surface);
    border: 1px solid var(--border-hairline);
    border-radius: 14px;
    padding: 16px 18px;
    box-shadow: var(--shadow-sm);
}

.apple-metric-lbl {
    font-size: 0.72rem;
    font-weight: 500;
    color: var(--text-secondary);
    letter-spacing: 0.01em;
    margin-bottom: 4px;
}

.apple-metric-val {
    font-size: 1.45rem;
    font-weight: 600;
    color: var(--text-primary);
    letter-spacing: -0.02em;
    font-variant-numeric: tabular-nums;
}

/* Recommendation Result Cards */
.apple-result-card {
    background: var(--bg-surface);
    border: 1px solid var(--border-hairline);
    border-radius: 14px;
    padding: 18px 22px;
    margin-top: 18px;
    margin-bottom: 12px;
    box-shadow: var(--shadow-card);
}

.apple-result-card-superseded {
    background: var(--bg-surface);
    border: 1px solid rgba(255, 159, 10, 0.35);
    border-radius: 14px;
    padding: 18px 22px;
    margin-top: 18px;
    margin-bottom: 12px;
    box-shadow: var(--shadow-card);
}

.apple-result-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    flex-wrap: wrap;
    gap: 10px;
}

.apple-result-left {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px;
}

.rank-pill {
    background: var(--pill-neutral-bg);
    color: var(--text-secondary);
    padding: 3px 9px;
    border-radius: 999px;
    font-weight: 600;
    font-size: 0.74rem;
    font-variant-numeric: tabular-nums;
}

.std-code-title {
    font-size: 1.2rem;
    font-weight: 600;
    color: var(--text-primary);
    font-family: var(--font-mono) !important;
    letter-spacing: -0.02em;
}

.score-chip {
    background: var(--bg-subtle);
    color: var(--text-secondary);
    border: 1px solid var(--border-hairline);
    padding: 4px 11px;
    border-radius: 999px;
    font-size: 0.76rem;
    font-weight: 500;
    font-variant-numeric: tabular-nums;
}

.std-subtitle {
    font-size: 0.98rem;
    font-weight: 500;
    color: var(--text-primary);
    margin-top: 8px;
    line-height: 1.45;
}

/* Status & QCO Pills */
.pill-active {
    background: var(--pill-green-bg);
    color: var(--pill-green-fg);
    padding: 3px 10px;
    border-radius: 999px;
    font-size: 0.74rem;
    font-weight: 600;
}

.pill-superseded {
    background: var(--pill-amber-bg);
    color: var(--pill-amber-fg);
    padding: 3px 10px;
    border-radius: 999px;
    font-size: 0.74rem;
    font-weight: 600;
}

.pill-qco {
    background: var(--pill-red-bg);
    color: var(--pill-red-fg);
    padding: 3px 10px;
    border-radius: 999px;
    font-size: 0.74rem;
    font-weight: 600;
}

.pill-voluntary {
    background: var(--pill-neutral-bg);
    color: var(--pill-neutral-fg);
    padding: 3px 10px;
    border-radius: 999px;
    font-size: 0.74rem;
    font-weight: 500;
}

/* Callout Banners */
.apple-callout-amber {
    background: var(--pill-amber-bg);
    border: 1px solid rgba(255, 159, 10, 0.25);
    color: var(--pill-amber-fg);
    padding: 10px 14px;
    border-radius: 10px;
    font-size: 0.84rem;
    margin: 10px 0 14px 0;
    line-height: 1.5;
}

.apple-callout-red {
    background: var(--pill-red-bg);
    border: 1px solid rgba(255, 59, 48, 0.22);
    color: var(--pill-red-fg);
    padding: 12px 16px;
    border-radius: 10px;
    font-size: 0.85rem;
    margin: 12px 0;
    line-height: 1.5;
}

.apple-callout-green {
    background: var(--pill-green-bg);
    border: 1px solid rgba(52, 199, 89, 0.25);
    color: var(--pill-green-fg);
    padding: 12px 16px;
    border-radius: 10px;
    font-size: 0.85rem;
    margin: 12px 0;
    line-height: 1.5;
}

.apple-callout-blue {
    background: var(--pill-blue-bg);
    border: 1px solid rgba(0, 113, 227, 0.22);
    color: var(--pill-blue-fg);
    padding: 11px 15px;
    border-radius: 10px;
    font-size: 0.84rem;
    margin: 10px 0 14px 0;
    line-height: 1.5;
}

/* Normative Test Items */
.test-pill {
    display: inline-block;
    background: var(--bg-surface);
    border: 1px solid var(--border-hairline);
    border-radius: 10px;
    padding: 9px 14px;
    margin: 4px 6px 4px 0;
    font-size: 0.83rem;
    color: var(--text-primary);
    line-height: 1.45;
    box-shadow: var(--shadow-sm);
}

.test-pill-meta {
    color: var(--text-secondary);
    font-size: 0.76rem;
    margin-left: 4px;
}

/* Clean Apple Hairline Parameter Table */
.param-table {
    width: 100%;
    border-collapse: collapse;
    margin: 10px 0 18px 0;
    font-size: 0.84rem;
    font-variant-numeric: tabular-nums;
    background: var(--bg-surface);
    border: 1px solid var(--border-hairline);
    border-radius: 12px;
    overflow: hidden;
    box-shadow: var(--shadow-sm);
}

.param-table th {
    color: var(--text-secondary);
    font-weight: 600;
    font-size: 0.74rem;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    padding: 10px 12px;
    text-align: left;
    border-bottom: 1px solid var(--border-strong);
    background: transparent;
}

.param-table td {
    padding: 10px 12px;
    border-bottom: 1px solid var(--border-hairline);
    color: var(--text-primary);
}

.param-table tr:last-child td {
    border-bottom: none;
}

/* Provenance & QR Verification Card */
.qr-stamp-container {
    display: flex;
    align-items: center;
    gap: 18px;
    margin: 14px 0 18px 0;
    padding: 16px 18px;
    background: var(--bg-surface);
    border: 1px solid var(--border-hairline);
    border-radius: 14px;
    box-shadow: var(--shadow-sm);
    flex-wrap: wrap;
}

.qr-frame {
    background: var(--qr-bg);
    padding: 6px;
    border-radius: 10px;
    border: 1px solid var(--border-hairline);
    display: inline-flex;
}

.hash-display {
    font-family: var(--font-mono) !important;
    font-size: 0.76rem;
    font-weight: 500;
    word-break: break-all;
    background: var(--bg-subtle);
    border: 1px solid var(--border-hairline);
    border-radius: 8px;
    padding: 8px 12px;
    color: var(--text-primary);
    letter-spacing: 0.02em;
    line-height: 1.55;
}

.timestamp-badge {
    display: inline-flex;
    align-items: center;
    background: var(--pill-blue-bg);
    color: var(--pill-blue-fg);
    padding: 3px 10px;
    border-radius: 999px;
    font-size: 0.73rem;
    font-weight: 600;
    font-family: var(--font-mono) !important;
}

.verify-panel {
    background: var(--bg-surface);
    border: 1px solid var(--border-hairline);
    border-radius: 14px;
    padding: 20px 22px;
    margin-top: 14px;
    box-shadow: var(--shadow-card);
}

.verify-hash-output {
    display: flex;
    align-items: flex-start;
    gap: 18px;
    margin-top: 16px;
    flex-wrap: wrap;
}

/* Expanders & File Uploader */
[data-testid="stExpander"] {
    background: var(--bg-surface) !important;
    border: 1px solid var(--border-hairline) !important;
    border-radius: 12px !important;
    margin-bottom: 8px !important;
}

[data-testid="stFileUploaderDropzone"] {
    background: var(--bg-subtle) !important;
    border: 1px dashed var(--border-strong) !important;
    border-radius: 14px !important;
}

/* Native Streamlit Widgets (Light/Dark Adaptive) */
[data-testid="stCaptionContainer"],
[data-testid="stCaptionContainer"] p,
.stCaption {
    color: var(--text-secondary) !important;
}

[data-testid="stWidgetLabel"] p,
[data-testid="stCheckbox"] label p,
[data-testid="stToggle"] label p {
    color: var(--text-primary) !important;
}

[data-testid="stSlider"] [data-testid="stTickBarMin"],
[data-testid="stSlider"] [data-testid="stTickBarMax"] {
    color: var(--text-tertiary) !important;
}

[data-testid="stExpander"] summary,
[data-testid="stExpander"] summary p {
    color: var(--text-primary) !important;
    font-weight: 500 !important;
}

[data-testid="stExpander"] summary:hover {
    background-color: var(--bg-surface-hover) !important;
}

[data-testid="stCode"],
[data-testid="stCode"] pre {
    background-color: var(--bg-code) !important;
    color: var(--text-primary) !important;
    border: 1px solid var(--border-hairline) !important;
    border-radius: 10px !important;
}

div[data-baseweb="popover"] > div,
ul[data-baseweb="menu"] {
    background-color: var(--bg-surface) !important;
    color: var(--text-primary) !important;
    border: 1px solid var(--border-hairline) !important;
    border-radius: 10px !important;
}

ul[data-baseweb="menu"] li {
    color: var(--text-primary) !important;
}

ul[data-baseweb="menu"] li:hover {
    background-color: var(--bg-subtle) !important;
}

/* Minimal Institutional Footer */
.apple-footer {
    margin-top: 48px;
    padding-top: 24px;
    border-top: 1px solid var(--border-hairline);
    color: var(--text-tertiary);
    font-size: 0.77rem;
    line-height: 1.6;
}

.apple-footer-grid {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    flex-wrap: wrap;
    gap: 24px;
    margin-bottom: 18px;
}

.apple-footer-heading {
    color: var(--text-primary);
    font-weight: 600;
    font-size: 0.78rem;
    margin-bottom: 6px;
}

.apple-footer a {
    color: var(--text-secondary);
    text-decoration: none;
}

.apple-footer a:hover {
    color: var(--accent);
    text-decoration: underline;
}

.apple-footer-bottom {
    display: flex;
    justify-content: space-between;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px;
    padding-top: 14px;
    border-top: 1px solid var(--border-hairline);
    font-size: 0.73rem;
}
</style>
""", unsafe_allow_html=True)


# ─────────────────────────────────────────────────────────────────────────────
# Floating Access Bar, Appearance & Large Title Masthead
# ─────────────────────────────────────────────────────────────────────────────
if "dark_theme" not in st.session_state:
    st.session_state["dark_theme"] = False

c_brand, c_lang, c_mode = st.columns([4.0, 1.35, 0.8], vertical_alignment="center")

with c_lang:
    selected_lang = st.selectbox(
        "Language",
        ["English", "हिन्दी (Hindi)", "తెలుగు (Telugu)", "தமிழ் (Tamil)", "বাংলা (Bengali)"],
        index=0,
        label_visibility="collapsed",
        key="portal_lang",
    )

with c_mode:
    dark_mode = st.toggle("Dark", value=st.session_state["dark_theme"], key="dark_theme")

T = TRANSLATIONS.get(selected_lang, TRANSLATIONS["English"])

if dark_mode:
    st.markdown("""
    <style>
    :root {
        --bg-canvas: #000000;
        --bg-subtle: #1c1c1e;
        --bg-grouped: #2c2c2e;
        --bg-surface: #1c1c1e;
        --bg-surface-hover: #2c2c2e;
        --bg-glass: rgba(28, 28, 30, 0.82);
        --bg-input: #1c1c1e;
        --bg-code: #2c2c2e;
        --qr-bg: #f2f2f7;

        --text-primary: #f5f5f7;
        --text-secondary: #aeaeb2;
        --text-tertiary: #98989f;

        --border-hairline: rgba(255, 255, 255, 0.11);
        --border-strong: rgba(255, 255, 255, 0.20);

        --accent: #2997ff;
        --accent-hover: #40a3ff;
        --accent-soft: rgba(41, 151, 255, 0.20);

        --shadow-sm: 0 1px 2px rgba(0, 0, 0, 0.4);
        --shadow-card: 0 4px 20px rgba(0, 0, 0, 0.45), 0 0 0 1px rgba(255, 255, 255, 0.08);
        --shadow-pill: 0 1px 3px rgba(0, 0, 0, 0.45), 0 0 0 0.5px rgba(255, 255, 255, 0.10);

        --pill-green-bg: rgba(48, 209, 88, 0.18);
        --pill-green-fg: #30d158;
        --pill-amber-bg: rgba(255, 159, 10, 0.18);
        --pill-amber-fg: #ffb340;
        --pill-red-bg: rgba(255, 69, 58, 0.18);
        --pill-red-fg: #ff6961;
        --pill-blue-bg: rgba(41, 151, 255, 0.18);
        --pill-blue-fg: #64b5ff;
        --pill-neutral-bg: rgba(255, 255, 255, 0.10);
        --pill-neutral-fg: #e5e5ea;
    }

    @media (prefers-contrast: more) {
        :root {
            --border-hairline: rgba(255, 255, 255, 0.26);
            --border-strong: rgba(255, 255, 255, 0.40);
        }
    }
    </style>
    """, unsafe_allow_html=True)

with c_brand:
    st.markdown(f"""
    <div class="apple-access-brand">
        <span>BIS Portal</span>
        <span class="apple-access-divider">/</span>
        <span class="apple-access-meta">Government of India</span>
        <span class="apple-status-pill"><span class="apple-status-dot"></span>{T['active_status']}</span>
    </div>
    """, unsafe_allow_html=True)

st.markdown(f"""
<div class="apple-hero">
    <div class="apple-eyebrow">Ministry of Consumer Affairs · GIGW 3.0</div>
    <h1 class="apple-title">{T['portal_title']}</h1>
    <div class="apple-subtitle">{T['portal_sub']}</div>
</div>
""", unsafe_allow_html=True)


# ─────────────────────────────────────────────────────────────────────────────
# Main Navigation Tabs
# ─────────────────────────────────────────────────────────────────────────────
tab_search, tab_compare, tab_upload, tab_registry, tab_verify = st.tabs([
    T["tab_search"],
    T["tab_compare"],
    T["tab_upload"],
    T["tab_registry"],
    T["tab_verify"],
])


# ─────────────────────────────────────────────────────────────────────────────
# TAB 1: Smart Search & Specification
# ─────────────────────────────────────────────────────────────────────────────
with tab_search:
    default_text = st.session_state.get("query_input", "")

    with st.form("search_form"):
        st.markdown(f'<div class="search-label">{T["search_label"]}</div>', unsafe_allow_html=True)
        query = st.text_area(
            "Query Description",
            value=default_text,
            height=88,
            placeholder=T["search_placeholder"],
            label_visibility="collapsed",
        )
        col1, col2, _ = st.columns([2.2, 0.9, 2.9])
        with col1:
            submitted = st.form_submit_button(T["btn_search"], use_container_width=True, type="primary")
        with col2:
            clear_btn = st.form_submit_button(T["btn_clear"], use_container_width=True)

    if clear_btn:
        st.session_state["query_input"] = ""
        st.rerun()

    st.markdown(f"""
    <div class="apple-notice-bar">
        <span class="apple-notice-tag">QCO Mandate</span>
        <span>{T['gazette_ticker']}</span>
    </div>
    """, unsafe_allow_html=True)

    if submitted or (default_text and not clear_btn):
        active_q = query.strip() if query else default_text.strip()
        if len(active_q) < 3:
            st.warning("Please enter a valid product, material, or engineering specification description.")
        else:
            with st.spinner("Resolving standards, normative dependencies, and QCO mandates..."):
                t_start = time.perf_counter()
                enriched = run_enriched_pipeline(active_q, top_k=5, validate=True)
                t_elapsed = time.perf_counter() - t_start

            if not enriched["is_valid"]:
                st.error(f"Query rejected by Bureau Guardrail: {enriched['validation'].get('reason', 'Invalid query')}")
                st.info("Please specify a civil engineering, building construction, or manufactured material query.")
            elif not enriched["results"]:
                st.error("No matching Bureau of Indian Standards (BIS) records found.")
            else:
                v_meta = enriched.get("vernacular_meta", {})
                if v_meta.get("is_vernacular", False):
                    st.markdown(f"""
                    <div class="apple-callout-blue">
                        <strong>Multilingual Terminology Recognized:</strong> Detected regional terms <code>{v_meta.get('detected_vernacular_terms')}</code> and normalized to standardized Bureau lexicon.
                    </div>
                    """, unsafe_allow_html=True)

                qco_summary = T["badge_active"] if any(r["compliance"].get("is_mandatory") for r in enriched["results"]) else "Standard"
                st.markdown(f"""
                <div class="apple-metric-grid">
                    <div class="apple-metric-card">
                        <div class="apple-metric-lbl">{T['metric_recommended']}</div>
                        <div class="apple-metric-val">{len(enriched['results'])}</div>
                    </div>
                    <div class="apple-metric-card">
                        <div class="apple-metric-lbl">{T['metric_latency']}</div>
                        <div class="apple-metric-val">{t_elapsed:.3f}s</div>
                    </div>
                    <div class="apple-metric-card">
                        <div class="apple-metric-lbl">{T['metric_qco']}</div>
                        <div class="apple-metric-val">{qco_summary}</div>
                    </div>
                    <div class="apple-metric-card">
                        <div class="apple-metric-lbl">{T['metric_offline']}</div>
                        <div class="apple-metric-val">100% Offline</div>
                    </div>
                </div>
                """, unsafe_allow_html=True)

                for rank, item in enumerate(enriched["results"], start=1):
                    std_code = item["standard"]
                    title = item["title"]
                    score = item["score"]
                    curr = item["currency"]
                    norm = item["normative"]
                    params = item["parameters"]
                    comp = item["compliance"]
                    tender = item["tender"]

                    if curr["is_current"]:
                        status_badge = f'<span class="pill-active">{T["badge_active"]} · {curr["current_version"]}</span>'
                        card_class = "apple-result-card"
                    else:
                        status_badge = f'<span class="pill-superseded">{T["badge_superseded"]} {curr["current_version"]}</span>'
                        card_class = "apple-result-card-superseded"

                    if comp.get("is_mandatory"):
                        qco_badge = f'<span class="pill-qco">{T["badge_qco"]}</span>'
                    else:
                        qco_badge = f'<span class="pill-voluntary">{comp.get("legal_status", T["badge_voluntary"])}</span>'

                    st.markdown(f"""
                    <div class="{card_class}">
                        <div class="apple-result-header">
                            <div class="apple-result-left">
                                <span class="rank-pill">#{rank}</span>
                                <span class="std-code-title">{std_code}</span>
                                {status_badge}
                                {qco_badge}
                            </div>
                            <div class="score-chip">Relevance {score}</div>
                        </div>
                        <div class="std-subtitle">{title}</div>
                    </div>
                    """, unsafe_allow_html=True)

                    if curr.get("is_current") is False:
                        std_id = curr.get("query_id", "")
                        cur_ver = curr.get("current_version", "")
                        warning_msg = T.get(
                            "warning_outdated",
                            "Outdated Reference: '{std}' has been superseded by '{cur}'.",
                        ).format(std=std_id, cur=cur_ver)
                        st.markdown(f"""
                        <div class="apple-callout-amber">
                            <strong>{T.get('notice_label', 'Notice')}:</strong> {warning_msg}
                        </div>
                        """, unsafe_allow_html=True)
                    elif curr.get("warning_message"):
                        st.markdown(f"""
                        <div class="apple-callout-amber">
                            <strong>{T.get('notice_label', 'Notice')}:</strong> {curr["warning_message"]}
                        </div>
                        """, unsafe_allow_html=True)

                    st_tab1, st_tab2, st_tab3, st_tab4, st_tab5 = st.tabs([
                        T["subtab_overview"],
                        T["subtab_normative"],
                        T["subtab_params"],
                        T["subtab_qco"],
                        T["subtab_tender"],
                    ])

                    with st_tab1:
                        status_raw = curr.get("status", "")
                        status_display = (
                            T.get("status_superseded", "Superseded")
                            if "SUPERSEDED" in status_raw
                            else T.get("status_active", "Active")
                            if "ACTIVE" in status_raw
                            else status_raw
                        )
                        st.markdown(f"""
                        <div class="apple-kv-group">
                            <div class="apple-kv-row">
                                <span class="apple-kv-label">{T.get('current_bureau_code', 'Active Bureau Code')}</span>
                                <span class="apple-kv-value"><code>{curr.get('current_version')}</code></span>
                            </div>
                            <div class="apple-kv-row">
                                <span class="apple-kv-label">{T.get('lifecycle_status', 'Lifecycle Status')}</span>
                                <span class="apple-kv-value">{status_display}</span>
                            </div>
                            <div class="apple-kv-row">
                                <span class="apple-kv-label">{T.get('base_family', 'Base Family')}</span>
                                <span class="apple-kv-value"><code>{curr.get('base_code')}</code></span>
                            </div>
                            <div class="apple-kv-row">
                                <span class="apple-kv-label">{T.get('standard_type', 'Standard Type')}</span>
                                <span class="apple-kv-value">{T.get('standard_type_val', 'Indian National Standard (BIS)')}</span>
                            </div>
                        </div>
                        """, unsafe_allow_html=True)

                        if curr.get("consolidation_summary"):
                            st.markdown(f"""
                            <div class="apple-callout-blue">
                                <strong>{T.get('consolidation_summary', 'Consolidation & Scope Summary')}:</strong> {curr.get('consolidation_summary')}
                            </div>
                            """, unsafe_allow_html=True)

                        if curr.get("latest_amendments"):
                            st.markdown(f"##### {T.get('active_amendments', 'Active Gazette Amendments')}")
                            amd_rows = "".join(
                                f'<div class="apple-kv-row"><span class="apple-kv-label">{T.get("amendment_no", "Amendment #{no} ({year})").format(no=amd["amendment_no"], year=amd["year"])}</span><span class="apple-kv-value" style="text-align: left; max-width: 72%;">{amd["summary"]}</span></div>'
                                for amd in curr.get("latest_amendments", [])
                            )
                            st.markdown(f'<div class="apple-kv-group">{amd_rows}</div>', unsafe_allow_html=True)

                    with st_tab2:
                        st.markdown(f"##### {T.get('mandatory_tests', 'Mandatory Quality & Laboratory Test Standards')}")
                        test_methods = norm.get("mandatory_test_methods", [])
                        if test_methods:
                            pills_html = "".join(
                                f'<div class="test-pill"><strong>{tm["code"]}</strong> · {tm["title"]} <span class="test-pill-meta">({tm.get("requirement_type", "Mandatory")})</span></div>'
                                for tm in test_methods
                            )
                            st.markdown(pills_html, unsafe_allow_html=True)
                        else:
                            st.caption("Standard testing protocols are specified directly within the parent standard.")

                        st.markdown(f"##### {T.get('allied_codes', 'Allied Codes of Practice & Guidelines')}")
                        allied = norm.get("allied_codes_of_practice", [])
                        if allied:
                            allied_html = "".join(
                                f'<div class="test-pill"><strong>{al["code"]}</strong> · {al["title"]}</div>'
                                for al in allied
                            )
                            st.markdown(allied_html, unsafe_allow_html=True)

                        feedstocks = norm.get("feedstock_and_testing_sand", [])
                        if feedstocks:
                            st.markdown("##### Standard Testing Sand & Feedstock Standards")
                            fs_html = "".join(
                                f'<div class="test-pill"><strong>{fs["code"]}</strong> · {fs["title"]}</div>'
                                for fs in feedstocks
                            )
                            st.markdown(fs_html, unsafe_allow_html=True)

                    with st_tab3:
                        if params.get("has_parameters"):
                            p_data = params.get("parameters", {})
                            phys = p_data.get("physical_requirements", {})
                            comp_strength = phys.get("compressive_strength_min_mpa")

                            if comp_strength and isinstance(comp_strength, dict):
                                st.markdown("##### Minimum Compressive Strength Requirements (MPa)")
                                if any(isinstance(v, dict) for v in comp_strength.values()):
                                    rows_html = ""
                                    for grade, vals in comp_strength.items():
                                        grade_lbl = grade.replace("_", " ").upper()
                                        d3 = vals.get("72_hours_3_days", "—")
                                        d7 = vals.get("168_hours_7_days", "—")
                                        d28 = vals.get("672_hours_28_days", "—")
                                        rows_html += f"<tr><td><strong>{grade_lbl}</strong></td><td>{d3} MPa</td><td>{d7} MPa</td><td><strong>{d28} MPa</strong></td></tr>"

                                    st.markdown(f"""
                                    <table class="param-table">
                                        <thead>
                                            <tr>
                                                <th>Grade</th>
                                                <th>72 Hours (3 Days) Min</th>
                                                <th>168 Hours (7 Days) Min</th>
                                                <th>672 Hours (28 Days) Min</th>
                                            </tr>
                                        </thead>
                                        <tbody>{rows_html}</tbody>
                                    </table>
                                    """, unsafe_allow_html=True)
                                else:
                                    d3 = comp_strength.get("72_hours_3_days", "—")
                                    d7 = comp_strength.get("168_hours_7_days", "—")
                                    d28 = comp_strength.get("672_hours_28_days", "—")
                                    st.markdown(f"""
                                    <table class="param-table">
                                        <thead>
                                            <tr>
                                                <th>72 Hours (3 Days) Min</th>
                                                <th>168 Hours (7 Days) Min</th>
                                                <th>672 Hours (28 Days) Min</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            <tr>
                                                <td>{d3} MPa</td>
                                                <td>{d7} MPa</td>
                                                <td><strong>{d28} MPa</strong></td>
                                            </tr>
                                        </tbody>
                                    </table>
                                    """, unsafe_allow_html=True)

                            col_p1, col_p2 = st.columns(2)
                            with col_p1:
                                st.markdown("##### Setting Times & Soundness")
                                st_times = phys.get("setting_time_minutes", {})
                                sound = phys.get("soundness", {})
                                phys_rows = [
                                    ("Initial Setting Time (Min)", f"{st_times.get('initial_setting_min', 'N/A')} min"),
                                    ("Final Setting Time (Max)", f"{st_times.get('final_setting_max', 'N/A')} min"),
                                    ("Le-Chatelier Expansion (Max)", f"{sound.get('le_chatelier_expansion_max_mm', 'N/A')} mm"),
                                    ("Autoclave Expansion (Max)", f"{sound.get('autoclave_expansion_max_percent', 'N/A')}%"),
                                ]
                                if "fineness_blaine_min_m2_kg" in phys:
                                    phys_rows.append(("Fineness (Blaine Min)", f"{phys.get('fineness_blaine_min_m2_kg')} m²/kg"))
                                phys_html = "".join(
                                    f'<div class="apple-kv-row"><span class="apple-kv-label">{lbl}</span><span class="apple-kv-value"><code>{val}</code></span></div>'
                                    for lbl, val in phys_rows
                                )
                                st.markdown(f'<div class="apple-kv-group">{phys_html}</div>', unsafe_allow_html=True)

                            with col_p2:
                                chem = p_data.get("chemical_requirements", {})
                                if chem:
                                    st.markdown("##### Chemical Composition Limits")
                                    chem_html = "".join(
                                        f'<div class="apple-kv-row"><span class="apple-kv-label">{k.replace("_", " ").title()}</span><span class="apple-kv-value"><code>{v}</code></span></div>'
                                        for k, v in chem.items()
                                    )
                                    st.markdown(f'<div class="apple-kv-group">{chem_html}</div>', unsafe_allow_html=True)

                            mech = p_data.get("mechanical_requirements", {})
                            if mech:
                                st.markdown("##### Mechanical Tensile Limits")
                                mech_html = "".join(
                                    f'<div class="apple-kv-row"><span class="apple-kv-label">{k.replace("_", " ").title()}</span><span class="apple-kv-value"><code>{v}</code></span></div>'
                                    for k, v in mech.items()
                                )
                                st.markdown(f'<div class="apple-kv-group">{mech_html}</div>', unsafe_allow_html=True)
                        else:
                            st.caption("Classification thresholds and dimensional tolerances follow standard Bureau schedules.")

                    with st_tab4:
                        st.markdown("##### Quality Control Order (QCO) Compliance")
                        st.markdown(f"""
                        <div class="apple-kv-group">
                            <div class="apple-kv-row">
                                <span class="apple-kv-label">Statutory Legal Status</span>
                                <span class="apple-kv-value"><strong>{comp.get('legal_status')}</strong></span>
                            </div>
                            <div class="apple-kv-row">
                                <span class="apple-kv-label">Certification Scheme</span>
                                <span class="apple-kv-value"><code>{comp.get('certification_scheme')}</code></span>
                            </div>
                            <div class="apple-kv-row">
                                <span class="apple-kv-label">Issuing Ministry</span>
                                <span class="apple-kv-value">{comp.get('issuing_ministry')}</span>
                            </div>
                            <div class="apple-kv-row">
                                <span class="apple-kv-label">Gazette S.O. Reference</span>
                                <span class="apple-kv-value"><code>{comp.get('qco_name')} ({comp.get('gazette_order_reference')})</code></span>
                            </div>
                            <div class="apple-kv-row">
                                <span class="apple-kv-label">Statutory Provisions</span>
                                <span class="apple-kv-value" style="text-align: left; max-width: 68%;">{comp.get('statutory_provisions')}</span>
                            </div>
                        </div>
                        """, unsafe_allow_html=True)

                        st.markdown(f"""
                        <div class="apple-callout-red">
                            <strong>Statutory Warning · BIS Act 2016 (Section 29):</strong><br>
                            {comp.get('penalties_and_consequences')}
                        </div>
                        """, unsafe_allow_html=True)

                    with st_tab5:
                        st.markdown("##### GeM / CPWD Form Technical Tender Clause")
                        tender_text = tender.get("tender_clause_markdown", "")
                        st.code(tender_text, language="markdown")

                        sha_digest, sign_ts = compute_timestamped_sha256(tender_text)
                        qr_b64 = generate_qr_code(f"SHA256:{sha_digest}|TS:{sign_ts}")
                        st.markdown(f"""
                        <div class="qr-stamp-container">
                            <div class="qr-frame">
                                <img src="data:image/png;base64,{qr_b64}" width="102" height="102" alt="QR Verification Code" />
                            </div>
                            <div style="flex: 1; min-width: 220px;">
                                <div style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 8px; margin-bottom: 8px;">
                                    <span style="font-weight: 600; font-size: 0.88rem; color: var(--text-primary);">Cryptographic Provenance</span>
                                    <span class="timestamp-badge">Signed · {sign_ts}</span>
                                </div>
                                <div class="hash-display">SHA-256: {sha_digest}</div>
                            </div>
                        </div>
                        """, unsafe_allow_html=True)

                        st.markdown("##### Site QA & Bidder Inspection Checklist")
                        qa_items = tender.get("qa_checklist", [])
                        for chk in qa_items:
                            st.checkbox(
                                f"**Step {chk['step']}** — {chk['action']}",
                                value=False,
                                key=f"chk_{rank}_{chk['step']}",
                            )

                        col_btn1, col_btn2, _ = st.columns([1.2, 1.3, 2.5])
                        with col_btn1:
                            docx_buffer = create_docx_tender(tender_text, qa_items, sha_digest, sign_ts)
                            st.download_button(
                                label="Export DOCX",
                                data=docx_buffer,
                                file_name=f"Tender_Spec_{curr.get('current_version', 'Doc').replace(' ', '_')}.docx",
                                mime="application/vnd.openxmlformats-officedocument.wordprocessingml.document",
                                key=f"btn_docx_{rank}",
                            )
                        with col_btn2:
                            md_text = create_markdown_tender(tender_text, qa_items, sha_digest, sign_ts)
                            st.download_button(
                                label="Export Markdown",
                                data=md_text,
                                file_name=f"Tender_Spec_{curr.get('current_version', 'Doc').replace(' ', '_')}.md",
                                mime="text/markdown",
                                key=f"btn_md_{rank}",
                            )


# ─────────────────────────────────────────────────────────────────────────────
# TAB 2: Side-by-Side Scope Comparator
# ─────────────────────────────────────────────────────────────────────────────
with tab_compare:
    st.markdown(f"### {T['tab_compare']}")
    st.caption("Compare overlapping Bureau standards on engineering suitability, chemical exposure limits, and durability.")

    available_standards = [
        "IS 269", "IS 1489 (Part 1)", "IS 455", "IS 456", "IS 1343",
        "IS 4926", "IS 383", "IS 1786", "IS 2116", "IS 3466",
    ]

    c1, c2 = st.columns(2)
    with c1:
        sel1 = st.selectbox("Primary Standard (A)", available_standards, index=0)
    with c2:
        sel2 = st.selectbox("Comparative Standard (B)", available_standards, index=1)

    comp_result = comparator.compare_standards([sel1, sel2])

    if comp_result.get("comparison_possible"):
        st.markdown(f"""
        <div class="apple-callout-green">
            <strong>Engineering Selection Guideline:</strong><br>
            {comp_result.get('selection_guide', '')}
        </div>
        """, unsafe_allow_html=True)

        matrix_rows = comp_result.get("matrix", [])
        if matrix_rows:
            st.markdown("##### Differentiation Matrix")
            rows_html = ""
            for row in matrix_rows:
                val_a = row["values"].get(sel1, "N/A")
                val_b = row["values"].get(sel2, "N/A")
                rows_html += (
                    f"<tr>"
                    f"<td style='font-weight: 600; width: 24%; color: var(--text-secondary);'>{row['attribute']}</td>"
                    f"<td style='width: 38%;'>{val_a}</td>"
                    f"<td style='width: 38%;'>{val_b}</td>"
                    f"</tr>"
                )
            st.markdown(f"""
            <table class="param-table">
                <thead>
                    <tr>
                        <th>Attribute</th>
                        <th>{sel1}</th>
                        <th>{sel2}</th>
                    </tr>
                </thead>
                <tbody>{rows_html}</tbody>
            </table>
            """, unsafe_allow_html=True)
    else:
        st.warning("Please select two distinct standards to generate a comparative analysis.")


# ─────────────────────────────────────────────────────────────────────────────
# TAB 3: Document Upload & Compliance Audit
# ─────────────────────────────────────────────────────────────────────────────
with tab_upload:
    st.markdown(f"### {T['upload_title']}")
    st.caption(T["upload_desc"])

    uploaded_file = st.file_uploader(
        T["upload_btn"],
        type=["pdf", "docx", "txt"],
        help="Supported formats: PDF, DOCX, TXT",
        key="doc_upload",
    )

    if uploaded_file:
        with st.spinner(T["upload_analyzing"]):
            analyzer = get_document_analyzer()
            try:
                report = analyzer.analyze_document(uploaded_file, uploaded_file.name)
            except Exception as e:
                st.error(f"Document processing failed: {e}")
                st.info("Ensure the file is a valid PDF, DOCX, or TXT document and is not password-protected.")
                report = None

        if report:
            st.markdown(f"""
            <div class="apple-metric-grid">
                <div class="apple-metric-card">
                    <div class="apple-metric-lbl">Pages / Sections</div>
                    <div class="apple-metric-val">{report.total_pages}</div>
                </div>
                <div class="apple-metric-card">
                    <div class="apple-metric-lbl">Words Analyzed</div>
                    <div class="apple-metric-val">{report.total_words:,}</div>
                </div>
                <div class="apple-metric-card">
                    <div class="apple-metric-lbl">IS Codes Detected</div>
                    <div class="apple-metric-val">{len(report.detected_is_codes)}</div>
                </div>
                <div class="apple-metric-card">
                    <div class="apple-metric-lbl">Analysis Latency</div>
                    <div class="apple-metric-val">{report.extraction_time:.2f}s</div>
                </div>
            </div>
            """, unsafe_allow_html=True)

            if report.compliance_gaps:
                for gap in report.compliance_gaps:
                    sev = gap.get("severity", "INFO")
                    if sev == "CRITICAL":
                        st.markdown(f"""
                        <div class="apple-callout-red">
                            <strong>Critical Compliance Gap:</strong> {gap['message']}
                        </div>
                        """, unsafe_allow_html=True)
                    elif sev == "HIGH":
                        st.markdown(f"""
                        <div class="apple-callout-amber">
                            <strong>High Priority:</strong> {gap['message']}
                        </div>
                        """, unsafe_allow_html=True)
                    else:
                        st.markdown(f"""
                        <div class="apple-callout-blue">{gap['message']}</div>
                        """, unsafe_allow_html=True)

            doc_tab1, doc_tab2, doc_tab3, doc_tab4 = st.tabs([
                f"Detected IS Codes ({len(report.detected_is_codes)})",
                f"Outdated ({len(report.outdated_codes)})",
                f"Missing Normative ({len(report.missing_normative)})",
                f"Recommendations ({len(report.recommended_standards)})",
            ])

            with doc_tab1:
                if report.detected_is_codes:
                    for idx, code in enumerate(report.detected_is_codes, 1):
                        if code.is_current:
                            badge_html = f'<span class="pill-active">{T["badge_active"]} · {code.current_version}</span>'
                            card_class = "apple-result-card"
                        else:
                            badge_html = f'<span class="pill-superseded">{T["badge_superseded"]} {code.current_version}</span>'
                            card_class = "apple-result-card-superseded"

                        year_display = f":{code.year}" if code.year else ""
                        st.markdown(f"""
                        <div class="{card_class}" style="padding: 14px 18px;">
                            <div class="apple-result-header">
                                <div class="apple-result-left">
                                    <span class="rank-pill">#{idx}</span>
                                    <span class="std-code-title" style="font-size: 1.05rem;">{code.standard_id}{year_display}</span>
                                    {badge_html}
                                </div>
                                <div class="score-chip">{code.currency_status}</div>
                            </div>
                            <div style="font-size: 0.83rem; color: var(--text-secondary); margin-top: 8px; border-left: 2px solid var(--border-strong); padding-left: 10px;">
                                "...{code.line_context}..."
                            </div>
                        </div>
                        """, unsafe_allow_html=True)
                else:
                    st.caption("No IS code references were detected in this document.")

            with doc_tab2:
                if report.outdated_codes:
                    st.markdown("""
                    <div class="apple-callout-amber">
                        <strong>Tender Quality Alert:</strong> Referenced standards below have been superseded. Replace outdated revisions to prevent procurement disputes.
                    </div>
                    """, unsafe_allow_html=True)

                    for code in report.outdated_codes:
                        year_display = f":{code.year}" if code.year else ""
                        st.markdown(f"""
                        <div class="apple-result-card-superseded" style="padding: 14px 18px;">
                            <div style="display: flex; align-items: center; flex-wrap: wrap; gap: 10px;">
                                <span class="std-code-title" style="font-size: 1.05rem; color: var(--pill-amber-fg);">{code.standard_id}{year_display}</span>
                                <span style="color: var(--text-tertiary);">→</span>
                                <span class="std-code-title" style="font-size: 1.05rem; color: var(--pill-green-fg);">{code.current_version}</span>
                                <span class="pill-active">Recommended Revision</span>
                            </div>
                            <div style="font-size: 0.83rem; color: var(--text-secondary); margin-top: 6px;">{code.warning}</div>
                        </div>
                        """, unsafe_allow_html=True)
                else:
                    st.markdown("""
                    <div class="apple-callout-green">
                        <strong>All Clear:</strong> All detected IS codes appear current and active. No superseded standards found.
                    </div>
                    """, unsafe_allow_html=True)

            with doc_tab3:
                if report.missing_normative:
                    st.markdown("""
                    <div class="apple-callout-red">
                        <strong>Completeness Alert:</strong> Mandatory test methods required by the referenced standards are omitted from the document.
                    </div>
                    """, unsafe_allow_html=True)

                    for nm in report.missing_normative:
                        st.markdown(f"""
                        <div class="apple-result-card" style="padding: 12px 16px; margin-top: 8px; margin-bottom: 8px;">
                            <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px;">
                                <div>
                                    <span class="pill-qco" style="margin-right: 8px;">Missing</span>
                                    <strong>{nm['missing_code']}</strong> · {nm['missing_title']}
                                </div>
                                <div style="font-size: 0.77rem; color: var(--text-secondary);">
                                    Required by <strong>{nm['parent_standard']}</strong> · {nm['type']}
                                </div>
                            </div>
                        </div>
                        """, unsafe_allow_html=True)
                else:
                    st.markdown("""
                    <div class="apple-callout-green">
                        <strong>Normative Check Passed:</strong> No missing mandatory normative references detected.
                    </div>
                    """, unsafe_allow_html=True)

            with doc_tab4:
                if report.recommended_standards:
                    st.caption("Extracted product descriptions matched against Bureau standards:")
                    for rec in report.recommended_standards:
                        st.markdown(f"""
                        <div class="apple-callout-blue">
                            <strong>Extracted Query:</strong> "{rec['query']}"
                        </div>
                        """, unsafe_allow_html=True)
                        for r in rec.get("recommendations", []):
                            mandatory_badge = '<span class="pill-qco">Mandatory QCO</span>' if r.get("is_mandatory") else ""
                            st.markdown(f"""
                            <div class="apple-result-card" style="padding: 12px 16px; margin: 6px 0 8px 16px;">
                                <div class="apple-result-header">
                                    <div class="apple-result-left">
                                        <span class="std-code-title" style="font-size: 1rem;">{r['standard']}</span>
                                        {mandatory_badge}
                                    </div>
                                    <span class="score-chip">Score {r['score']}</span>
                                </div>
                                <div style="font-size: 0.85rem; color: var(--text-secondary); margin-top: 4px;">{r['title']}</div>
                            </div>
                            """, unsafe_allow_html=True)
                elif report.detected_products:
                    st.caption("Product descriptions were detected, and existing referenced standards already cover the scope.")
                else:
                    st.caption("No explicit material or product specifications could be extracted for recommendation.")

            st.markdown("---")
            report_lines = [
                "BIS COMPLIANCE AUDIT REPORT",
                "=" * 60,
                f"Document: {report.filename}",
                f"Pages: {report.total_pages} | Words: {report.total_words:,} | Analysis Time: {report.extraction_time:.2f}s",
                "",
                f"IS CODES DETECTED: {len(report.detected_is_codes)}",
                "-" * 40,
            ]
            for c in report.detected_is_codes:
                status_mark = "CURRENT" if c.is_current else f"SUPERSEDED -> {c.current_version}"
                report_lines.append(f"  {c.standard_id}{':' + c.year if c.year else ''} — {status_mark}")
            report_lines.extend(["", f"OUTDATED STANDARDS: {len(report.outdated_codes)}", "-" * 40])
            for c in report.outdated_codes:
                report_lines.append(f"  {c.standard_id}{':' + c.year if c.year else ''} -> Replace with {c.current_version}")
                report_lines.append(f"    Reason: {c.warning}")
            report_lines.extend(["", f"MISSING NORMATIVE REFERENCES: {len(report.missing_normative)}", "-" * 40])
            for nm in report.missing_normative:
                report_lines.append(f"  MISSING: {nm['missing_code']}: {nm['missing_title']}")
                report_lines.append(f"     Required by: {nm['parent_standard']} | Type: {nm['type']}")
            report_lines.extend(["", f"COMPLIANCE GAPS: {len(report.compliance_gaps)}", "-" * 40])
            for gap in report.compliance_gaps:
                report_lines.append(f"  [{gap['severity']}] {gap['message']}")
            report_lines.extend(["", f"AI RECOMMENDATIONS: {len(report.recommended_standards)}", "-" * 40])
            for rec in report.recommended_standards:
                report_lines.append(f"  Query: \"{rec['query']}\"")
                for r in rec.get("recommendations", []):
                    report_lines.append(f"    -> {r['standard']}: {r['title']} (Score: {r['score']})")
            report_lines.extend(["", "=" * 60, "Generated by BIS Standards & Compliance Engine — Government of India"])
            audit_hash, audit_ts = compute_timestamped_sha256("\n".join(report_lines))
            report_lines.append(f"Signed At (UTC): {audit_ts}")
            report_lines.append(f"SHA-256 Audit Stamp: {audit_hash}")

            report_text = "\n".join(report_lines)
            st.download_button(
                label="Download Compliance Audit Report (.txt)",
                data=report_text,
                file_name=f"BIS_Compliance_Audit_{report.filename.rsplit('.', 1)[0]}.txt",
                mime="text/plain",
            )


# ─────────────────────────────────────────────────────────────────────────────
# TAB 4: Standards & QCO Registry Browser
# ─────────────────────────────────────────────────────────────────────────────
with tab_registry:
    st.markdown(f"### {T['tab_registry']}")
    st.caption("Browse active, superseded, and consolidated Indian Standards along with gazette amendment history.")

    reg_data = currency_mgr.registry
    search_reg = st.text_input(
        "Filter Registry",
        placeholder="Filter by code or keyword — e.g. IS 269, IS 383, cement, rebar, concrete",
        label_visibility="collapsed",
    )

    for code, info in reg_data.items():
        if not search_reg or search_reg.lower() in code.lower() or search_reg.lower() in info.get("title", "").lower():
            status_tag = T["badge_active"] if info.get("status") == "ACTIVE" else T["badge_superseded"]
            with st.expander(f"{code} — {info.get('title')} ({status_tag})"):
                st.markdown(f"- **{T.get('current_active_version', 'Current Active Version')}:** `{info.get('current_version')}`")
                status_raw = info.get("status", "")
                status_display = (
                    T.get("status_superseded", "Superseded")
                    if "SUPERSEDED" in status_raw
                    else T.get("status_active", "Active")
                    if "ACTIVE" in status_raw
                    else status_raw
                )
                st.markdown(f"- **{T.get('lifecycle_status', 'Lifecycle Status')}:** `{status_display}`")
                st.markdown(f"- **{T.get('consolidation_summary', 'Consolidation Summary')}:** {info.get('consolidation_summary')}")

                hist = info.get("historical_versions", [])
                if hist:
                    st.markdown(f"- **{T.get('historical_superseded', 'Historical Superseded Codes')}:**")
                    for h in hist:
                        st.markdown(f"  - `{h['code']}` ({h.get('title')}) — {T.get('superseded_by', 'Superseded by')} `{h.get('superseded_by')}`")

                amds = info.get("latest_amendments", [])
                if amds:
                    st.markdown(f"- **{T.get('gazette_amendments', 'Gazette Amendments')}:**")
                    for a in amds:
                        amd_str = T.get("amendment_no", "Amendment #{no} ({year})").format(
                            no=a["amendment_no"], year=a["year"]
                        )
                        st.markdown(f"  - {amd_str}: {a['summary']}")


# ─────────────────────────────────────────────────────────────────────────────
# TAB 5: Document Integrity Verifier
# ─────────────────────────────────────────────────────────────────────────────
with tab_verify:
    st.markdown(f"### {T['verify_title']}")
    st.caption(T["verify_desc"])

    st.markdown('<div class="verify-panel">', unsafe_allow_html=True)

    verify_text = st.text_area(
        T["verify_input_label"],
        height=190,
        placeholder="Paste tender clause, compliance report, or any document text here...",
        key="verify_doc_input",
    )

    verify_hash_input = st.text_input(
        T["verify_hash_label"],
        placeholder="e.g. A1B2C3D4E5F6... (64 hex characters)",
        key="verify_hash_input",
    )

    verify_clicked = st.button(T["verify_btn"], type="primary", key="btn_verify_sha")

    if verify_clicked and verify_text.strip():
        computed_hash = compute_sha256(verify_text)
        qr_b64 = generate_qr_code(f"SHA256:{computed_hash}|ENGINE:BIS-AI")

        st.markdown(f"""
        <div class="verify-hash-output">
            <div class="qr-frame">
                <img src="data:image/png;base64,{qr_b64}" width="116" height="116" alt="QR Code" />
            </div>
            <div style="flex: 1; min-width: 220px;">
                <div style="font-weight: 600; font-size: 0.85rem; margin-bottom: 6px; color: var(--text-primary);">Computed SHA-256 Digest</div>
                <div class="hash-display">{computed_hash}</div>
            </div>
        </div>
        """, unsafe_allow_html=True)

        user_hash = verify_hash_input.strip().upper()
        if user_hash:
            if user_hash == computed_hash:
                st.markdown(f'<div class="apple-callout-green"><strong>{T["verify_match"]}</strong></div>', unsafe_allow_html=True)
            else:
                st.markdown(f'<div class="apple-callout-red"><strong>{T["verify_mismatch"]}</strong></div>', unsafe_allow_html=True)
                st.markdown(f"""
                <div style="margin-top: 8px; font-size: 0.80rem; color: var(--text-secondary);">
                    <strong>Expected:</strong> <code>{user_hash}</code><br>
                    <strong>Computed:</strong> <code>{computed_hash}</code>
                </div>
                """, unsafe_allow_html=True)
        else:
            st.markdown(f'<div class="apple-callout-blue">{T["verify_generated"]}</div>', unsafe_allow_html=True)

    elif verify_clicked and not verify_text.strip():
        st.warning("Please paste document text to compute the hash.")

    st.markdown("</div>", unsafe_allow_html=True)

    st.markdown("---")
    st.markdown("##### How Verification Works")
    st.markdown("""
    1. **SHA-256 Digest** — Generates a deterministic 64-character cryptographic fingerprint of the document text.
    2. **Tamper Sensitivity** — Any single-character modification changes the digest completely.
    3. **Offline QR Verification** — Encodes the digest into a scannable QR code for physical tender verification.
    4. **Timestamped Provenance** — Tender clauses embed a UTC signing timestamp inside the digest.
    """)


# ─────────────────────────────────────────────────────────────────────────────
# Minimal Institutional Footer
# ─────────────────────────────────────────────────────────────────────────────
st.markdown("""
<div class="apple-footer">
    <div class="apple-footer-grid">
        <div style="max-width: 440px;">
            <div class="apple-footer-heading">Bureau of Indian Standards (BIS)</div>
            <div>Manak Bhavan, 9 Bahadur Shah Zafar Marg, New Delhi 110002. Engineered for standard compliance, public procurement transparency, and quality assurance.</div>
        </div>
        <div>
            <div class="apple-footer-heading">Statutory Portals</div>
            <div><a href="https://www.bis.gov.in" target="_blank">Bureau of Indian Standards</a></div>
            <div><a href="https://gem.gov.in" target="_blank">Government e-Marketplace (GeM)</a></div>
            <div><a href="https://cpwd.gov.in" target="_blank">Central Public Works Department</a></div>
        </div>
        <div>
            <div class="apple-footer-heading">Compliance Framework</div>
            <div>Digital India Initiative</div>
            <div>BIS Act, 2016</div>
            <div>GIGW 3.0 &amp; Open Standards</div>
        </div>
    </div>
    <div class="apple-footer-bottom">
        <div>© Bureau of Indian Standards, Ministry of Consumer Affairs, Food &amp; Public Distribution.</div>
        <div>GIGW 3.0 Compliant</div>
    </div>
</div>
""", unsafe_allow_html=True)
