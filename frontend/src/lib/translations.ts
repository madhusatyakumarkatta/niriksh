export type LanguageKey =
  | "English"
  | "हिन्दी (Hindi)"
  | "తెలుగు (Telugu)"
  | "தமிழ் (Tamil)"
  | "বাংলা (Bengali)";

export const LANGUAGES: LanguageKey[] = [
  "English",
  "हिन्दी (Hindi)",
  "తెలుగు (Telugu)",
  "தமிழ் (Tamil)",
  "বাংলা (Bengali)",
];

export interface TranslationSet {
  portal_title: string;
  portal_sub: string;
  active_status: string;
  gazette_ticker: string;
  search_label: string;
  search_placeholder: string;
  btn_search: string;
  btn_clear: string;
  tab_search: string;
  tab_compare: string;
  tab_upload: string;
  tab_registry: string;
  tab_verify: string;
  subtab_overview: string;
  subtab_normative: string;
  subtab_params: string;
  subtab_qco: string;
  subtab_tender: string;
  metric_recommended: string;
  metric_latency: string;
  metric_qco: string;
  metric_offline: string;
  badge_active: string;
  badge_superseded: string;
  badge_qco: string;
  badge_voluntary: string;
  upload_title: string;
  upload_desc: string;
  upload_btn: string;
  upload_analyzing: string;
  verify_title: string;
  verify_desc: string;
  verify_input_label: string;
  verify_hash_label: string;
  verify_btn: string;
  verify_match: string;
  verify_mismatch: string;
  verify_generated: string;
  notice_label: string;
  warning_outdated: string;
  current_bureau_code: string;
  lifecycle_status: string;
  base_family: string;
  standard_type: string;
  standard_type_val: string;
  consolidation_summary: string;
  active_amendments: string;
  mandatory_tests: string;
  allied_codes: string;
  current_active_version: string;
  historical_superseded: string;
  gazette_amendments: string;
  superseded_by: string;
  status_superseded: string;
  status_active: string;
}

export const TRANSLATIONS: Record<LanguageKey, TranslationSet> = {
  English: {
    portal_title: "BIS Standards & Compliance",
    portal_sub:
      "Regulatory intelligence, mandatory QCO verification, and GeM/CPWD tender specification generator.",
    active_status: "Active · BIS Act 2016",
    gazette_ticker:
      "Mandatory ISI Certification Mark (Scheme-I) enforced under BIS Act 2016 for Structural Steel (IS 1786), Hydraulic Cements (IS 269), Aggregates (IS 383), and Precast Concrete. Non-compliance attracts Section 29 penalties.",
    search_label: "Material, Product, or Tender Specification",
    search_placeholder:
      "Describe a material or specification — e.g. High-strength OPC 53 grade cement for structural columns, Fe 500D rebar, or fine aggregates for concrete...",
    btn_search: "Search Standards",
    btn_clear: "Clear",
    tab_search: "Smart Search",
    tab_compare: "Scope Comparator",
    tab_upload: "Document Audit",
    tab_registry: "Standards Registry",
    tab_verify: "Integrity Verifier",
    subtab_overview: "Overview",
    subtab_normative: "Normative Tests",
    subtab_params: "Parameters",
    subtab_qco: "Statutory QCO",
    subtab_tender: "Tender & QA",
    metric_recommended: "Standards Matched",
    metric_latency: "Search & Graph Latency",
    metric_qco: "QCO Scheme-I Status",
    metric_offline: "Data Privacy",
    badge_active: "Active",
    badge_superseded: "Superseded by",
    badge_qco: "Mandatory QCO · ISI Mark",
    badge_voluntary: "Voluntary Standard",
    upload_title: "Tender Document Compliance Audit",
    upload_desc:
      "Upload a tender specification, procurement schedule, or technical document (PDF, DOCX, TXT) to detect IS codes, flag superseded standards, identify missing normative tests, and receive standard recommendations.",
    upload_btn: "Drop or select document (.pdf, .docx, .txt)",
    upload_analyzing: "Analyzing document — extracting IS codes and auditing compliance...",
    verify_title: "Cryptographic Integrity Verification",
    verify_desc:
      "Verify tamper-evidence for any tender clause or compliance report using its SHA-256 stamp, or generate a new verification fingerprint.",
    verify_input_label: "Document or Tender Text",
    verify_hash_label: "SHA-256 Stamp to Verify (optional)",
    verify_btn: "Compute & Verify Hash",
    verify_match: "Integrity verified — Document matches the provided SHA-256 stamp.",
    verify_mismatch: "Integrity mismatch — Document does not match the provided SHA-256 stamp.",
    verify_generated: "SHA-256 fingerprint generated for the provided text.",
    notice_label: "Notice",
    warning_outdated:
      "Outdated Reference: '{std}' has been superseded by '{cur}'. Always reference the active revision in contracts.",
    current_bureau_code: "Active Bureau Code",
    lifecycle_status: "Lifecycle Status",
    base_family: "Base Family",
    standard_type: "Standard Type",
    standard_type_val: "Indian National Standard (BIS)",
    consolidation_summary: "Consolidation & Scope Summary",
    active_amendments: "Active Gazette Amendments",
    mandatory_tests: "Mandatory Quality & Laboratory Test Standards",
    allied_codes: "Allied Codes of Practice & Guidelines",
    current_active_version: "Current Active Version",
    historical_superseded: "Historical Superseded Codes",
    gazette_amendments: "Gazette Amendments",
    superseded_by: "Superseded by",
    status_superseded: "Superseded",
    status_active: "Active",
  },
  "हिन्दी (Hindi)": {
    portal_title: "भारतीय मानक ब्यूरो (BIS) — मानक एवं अनुपालन",
    portal_sub:
      "राष्ट्रीय विनियामक बुद्धिमत्ता, अनिवार्य QCO सत्यापन एवं GeM/CPWD निविदा खंड जनरेटर।",
    active_status: "सक्रिय · BIS अधिनियम 2016",
    gazette_ticker:
      "संरचनात्मक स्टील (IS 1786), सीमेंट (IS 269), और कंक्रीट के लिए BIS अधिनियम 2016 के तहत अनिवार्य ISI मार्क (स्कीम-I) लागू। उल्लंघन पर धारा 29 के तहत दंडात्मक कार्यवाही।",
    search_label: "सामग्री, उत्पाद या निविदा विनिर्देश",
    search_placeholder:
      "उदाहरण: संरचनात्मक कॉलम के लिए उच्च सामर्थ्य OPC 53 सीमेंट या Fe 500D सरिया...",
    btn_search: "मानक खोजें",
    btn_clear: "साफ़ करें",
    tab_search: "स्मार्ट खोज",
    tab_compare: "दायरा तुलना",
    tab_upload: "दस्तावेज़ ऑडिट",
    tab_registry: "मानक रजिस्ट्री",
    tab_verify: "अखंडता सत्यापक",
    subtab_overview: "अवलोकन",
    subtab_normative: "अनिवार्य परीक्षण",
    subtab_params: "तकनीकी पैरामीटर",
    subtab_qco: "विधिक QCO",
    subtab_tender: "निविदा एवं QA",
    metric_recommended: "अनुशंसित मानक",
    metric_latency: "खोज एवं विश्लेषण विलंबता",
    metric_qco: "QCO स्कीम-I सत्यापन",
    metric_offline: "डेटा सुरक्षा",
    badge_active: "सक्रिय",
    badge_superseded: "द्वारा प्रतिस्थापित",
    badge_qco: "अनिवार्य QCO · ISI मार्क",
    badge_voluntary: "स्वैच्छिक मानक",
    upload_title: "निविदा दस्तावेज़ अनुपालन ऑडिट",
    upload_desc:
      "निविदा विनिर्देश या तकनीकी अनुसूची (PDF, DOCX, TXT) अपलोड करें। इंजन IS कोड, पुराने मानक, लापता परीक्षण विधियाँ पहचानेगा और अनुशंसाएँ प्रदान करेगा।",
    upload_btn: "दस्तावेज़ अपलोड करें (.pdf, .docx, .txt)",
    upload_analyzing: "दस्तावेज़ विश्लेषण एवं अनुपालन जांच चल रही है...",
    verify_title: "क्रिप्टोग्राफ़िक दस्तावेज़ अखंडता सत्यापन",
    verify_desc:
      "किसी भी निविदा खंड या अनुपालन रिपोर्ट को उसके SHA-256 स्टैम्प के साथ सत्यापित करें या नया स्टैम्प उत्पन्न करें।",
    verify_input_label: "दस्तावेज़ या निविदा पाठ",
    verify_hash_label: "सत्यापन के लिए SHA-256 स्टैम्प (वैकल्पिक)",
    verify_btn: "हैश गणना एवं सत्यापन",
    verify_match: "अखंडता सत्यापित — दस्तावेज़ SHA-256 स्टैम्प से मेल खाता है।",
    verify_mismatch: "अखंडता विफलता — दस्तावेज़ SHA-256 स्टैम्प से मेल नहीं खाता।",
    verify_generated: "दिए गए पाठ के लिए SHA-256 स्टैम्प उत्पन्न किया गया।",
    notice_label: "सूचना",
    warning_outdated:
      "पुराना संदर्भ: '{std}' को '{cur}' द्वारा प्रतिस्थापित किया गया है। हमेशा वर्तमान सक्रिय संशोधन का संदर्भ लें।",
    current_bureau_code: "वर्तमान सक्रिय ब्यूरो कोड",
    lifecycle_status: "जीवनचक्र स्थिति",
    base_family: "मूल परिवार",
    standard_type: "मानक प्रकार",
    standard_type_val: "भारतीय राष्ट्रीय मानक (BIS)",
    consolidation_summary: "समेकन एवं दायरा सारांश",
    active_amendments: "सक्रिय राजपत्र संशोधन",
    mandatory_tests: "अनिवार्य गुणवत्ता स्वीकृति एवं प्रयोगशाला परीक्षण मानक",
    allied_codes: "संबद्ध अभ्यास संहिता एवं इंजीनियरिंग दिशानिर्देश",
    current_active_version: "वर्तमान सक्रिय संस्करण",
    historical_superseded: "ऐतिहासिक प्रतिस्थापित कोड",
    gazette_amendments: "राजपत्र संशोधन",
    superseded_by: "द्वारा प्रतिस्थापित",
    status_superseded: "प्रतिस्थापित",
    status_active: "सक्रिय",
  },
  "తెలుగు (Telugu)": {
    portal_title: "బ్యూరో ఆఫ్ ఇండియన్ స్టాండర్డ్స్ (BIS) — ప్రమాణాలు & సమ్మతి",
    portal_sub:
      "జాతీయ నియంత్రణ ఇంటెలిజెన్స్, QCO ధృవీకరణ & GeM/CPWD టెండర్ జనరేటర్.",
    active_status: "యాక్టివ్ · BIS చట్టం 2016",
    gazette_ticker:
      "Mandatory ISI Certification Mark (Scheme-I) enforced under BIS Act 2016 for Structural Steel (IS 1786), Hydraulic Cements (IS 269), Aggregates (IS 383), and Precast Concrete. Non-compliance attracts Section 29 penalties.",
    search_label: "పదార్థం లేదా టెండర్ వివరణ",
    search_placeholder: "ఉదాహరణకు: కాంక్రీట్ కోసం ఇసుక, లేదా స్టీల్...",
    btn_search: "ప్రమాణాలను శోధించండి",
    btn_clear: "క్లియర్",
    tab_search: "స్మార్ట్ శోధన",
    tab_compare: "స్కోప్ పోలిక",
    tab_upload: "పత్రం ఆడిట్",
    tab_registry: "ప్రమాణాల రిజిస్ట్రీ",
    tab_verify: "సమగ్రత తనిఖీ",
    subtab_overview: "అవలోకనం",
    subtab_normative: "పరీక్ష ప్రమాణాలు",
    subtab_params: "సాంకేతిక పారామీటర్లు",
    subtab_qco: "చట్టపరమైన QCO",
    subtab_tender: "టెండర్ & QA",
    metric_recommended: "సూచించిన ప్రమాణాలు",
    metric_latency: "శోధన & విశ్లేషణ వేగం",
    metric_qco: "QCO స్కీమ్-I స్థితి",
    metric_offline: "డేటా భద్రత",
    badge_active: "యాక్టివ్",
    badge_superseded: "ద్వారా భర్తీ చేయబడింది",
    badge_qco: "తప్పనిసరి QCO · ISI మార్క్",
    badge_voluntary: "స్వచ్ఛంద ప్రమాణం",
    upload_title: "టెండర్ పత్రం సమ్మతి ఆడిట్",
    upload_desc:
      "IS కోడ్‌లను గుర్తించడానికి, పాత ప్రమాణాలను ఫ్లాగ్ చేయడానికి టెండర్ పత్రాన్ని (PDF, DOCX, TXT) అప్‌లోడ్ చేయండి.",
    upload_btn: "పత్రాన్ని అప్‌లోడ్ చేయండి (.pdf, .docx, .txt)",
    upload_analyzing: "పత్రాన్ని విశ్లేషిస్తోంది...",
    verify_title: "క్రిప్టోగ్రాఫిక్ పత్రం సమగ్రత ధృవీకరణ",
    verify_desc:
      "SHA-256 స్టాంప్‌తో ఏదైనా టెండర్ నిబంధన లేదా సమ్మతి నివేదికను ధృవీకరించండి.",
    verify_input_label: "పత్రం లేదా టెండర్ టెక్స్ట్",
    verify_hash_label: "ధృవీకరించడానికి SHA-256 స్టాంప్ (ఐచ్ఛికం)",
    verify_btn: "హాష్ గణించి ధృవీకరించండి",
    verify_match: "సమగ్రత ధృవీకరించబడింది — పత్రం SHA-256 స్టాంప్‌తో సరిపోతుంది.",
    verify_mismatch: "సమగ్రత విఫలమైంది — పత్రం SHA-256 స్టాంప్‌తో సరిపోలడం లేదు.",
    verify_generated: "ఇచ్చిన టెక్స్ట్ కోసం SHA-256 స్టాంప్ రూపొందించబడింది.",
    notice_label: "గమనిక",
    warning_outdated:
      "పాత సూచన: '{std}' స్థానంలో '{cur}' వచ్చింది. ప్రాజెక్ట్ ఒప్పందాలలో ఎల్లప్పుడూ ప్రస్తుత సవరణను సూచించండి.",
    current_bureau_code: "ప్రస్తుత యాక్టివ్ బ్యూరో కోడ్",
    lifecycle_status: "జీవితచక్ర స్థితి",
    base_family: "బేస్ ఫ్యామిలీ",
    standard_type: "ప్రామాణిక రకం",
    standard_type_val: "భారత జాతీయ ప్రమాణం (BIS)",
    consolidation_summary: "ఏకీకరణ & పరిధి సారాంశం",
    active_amendments: "క్రియాశీల గెజిట్ సవరణలు",
    mandatory_tests: "తప్పనిసరి నాణ్యత అంగీకారం & ప్రయోగశాల పరీక్ష ప్రమాణాలు",
    allied_codes: "అనుబంధ ప్రాక్టీస్ కోడ్‌లు & ఇంజనీరింగ్ మార్గదర్శకాలు",
    current_active_version: "ప్రస్తుత సక్రియ వెర్షన్",
    historical_superseded: "చారిత్రక రద్దు చేయబడిన కోడ్‌లు",
    gazette_amendments: "గెజిట్ సవరణలు",
    superseded_by: "దీని ద్వారా భర్తీ చేయబడింది",
    status_superseded: "సూపర్‌సీడెడ్",
    status_active: "యాక్టివ్",
  },
  "தமிழ் (Tamil)": {
    portal_title: "இந்திய தர நிர்ணய பணியகம் (BIS) — தரநிலைகள் & இணக்கம்",
    portal_sub:
      "தேசிய ஒழுங்குமுறை உளவுத்துறை, QCO சரிபார்ப்பு & GeM/CPWD டெண்டர் ஜெனரேட்டர்.",
    active_status: "செயலில் · BIS சட்டம் 2016",
    gazette_ticker:
      "Mandatory ISI Certification Mark (Scheme-I) enforced under BIS Act 2016 for Structural Steel (IS 1786), Hydraulic Cements (IS 269), Aggregates (IS 383), and Precast Concrete. Non-compliance attracts Section 29 penalties.",
    search_label: "பொருள் அல்லது டெண்டர் விவரக்குறிப்பு",
    search_placeholder: "உதாரணமாக: கான்கிரீட்டிற்கான மணல், அல்லது கம்பி...",
    btn_search: "தரநிலைகளைத் தேடுங்கள்",
    btn_clear: "அழி",
    tab_search: "ஸ்மார்ட் தேடல்",
    tab_compare: "நோக்க ஒப்பீடு",
    tab_upload: "ஆவணத் தணிக்கை",
    tab_registry: "தரநிலைகள் பதிவேடு",
    tab_verify: "ஒருமைப்பாடு சரிபார்ப்பான்",
    subtab_overview: "மேலோட்டம்",
    subtab_normative: "சோதனை முறைகள்",
    subtab_params: "தொழில்நுட்ப அளவுகள்",
    subtab_qco: "சட்டபூர்வ QCO",
    subtab_tender: "டெண்டர் & QA",
    metric_recommended: "பரிந்துரைக்கப்பட்ட தரநிலைகள்",
    metric_latency: "தேடல் & பகுப்பாய்வு நேரம்",
    metric_qco: "QCO திட்டம்-I நிலை",
    metric_offline: "தரவு பாதுகாப்பு",
    badge_active: "செயலில்",
    badge_superseded: "இதனால் மாற்றப்பட்டது",
    badge_qco: "கட்டாய QCO · ISI முத்திரை",
    badge_voluntary: "தன்னார்வ தரநிலை",
    upload_title: "டெண்டர் ஆவண இணக்கத் தணிக்கை",
    upload_desc:
      "IS குறியீடுகளைக் கண்டறியவும் பழைய தரநிலைகளைக் கொடியிடவும் டெண்டர் ஆவணத்தை (PDF, DOCX, TXT) பதிவேற்றவும்.",
    upload_btn: "ஆவணத்தைப் பதிவேற்றவும் (.pdf, .docx, .txt)",
    upload_analyzing: "ஆவணம் பகுப்பாய்வு செய்யப்படுகிறது...",
    verify_title: "கிரிப்டோகிராஃபிக் ஆவண ஒருமைப்பாடு சரிபார்ப்பு",
    verify_desc:
      "SHA-256 முத்திரையைப் பயன்படுத்தி எந்தவொரு டெண்டர் பிரிவையும் சரிபார்க்கவும்.",
    verify_input_label: "ஆவணம் அல்லது டெண்டர் உரை",
    verify_hash_label: "சரிபார்க்க SHA-256 முத்திரை (விருப்பம்)",
    verify_btn: "ஹாஷ் கணக்கிட்டு சரிபார்",
    verify_match: "ஒருமைப்பாடு சரிபார்க்கப்பட்டது — ஆவணம் SHA-256 முத்திரையுடன் பொருந்துகிறது.",
    verify_mismatch: "ஒருமைப்பாடு தோல்வி — ஆவணம் SHA-256 முத்திரையுடன் பொருந்தவில்லை.",
    verify_generated: "வழங்கப்பட்ட உரைக்கு SHA-256 முத்திரை உருவாக்கப்பட்டது.",
    notice_label: "கவனம்",
    warning_outdated:
      "பழைய குறிப்பு: '{std}' க்கு பதிலாக '{cur}' வந்துவிட்டது. திட்ட ஒப்பந்தங்களில் எப்போதும் தற்போதைய திருத்தத்தையே குறிப்பிடவும்.",
    current_bureau_code: "தற்போதைய செயலில் உள்ள பீரோ குறியீடு",
    lifecycle_status: "வாழ்க்கை சுழற்சி நிலை",
    base_family: "அடிப்படை குடும்பம்",
    standard_type: "தரநிலை வகை",
    standard_type_val: "இந்திய தேசிய தரநிலை (BIS)",
    consolidation_summary: "ஒருங்கிணைப்பு மற்றும் நோக்கம் சுருக்கம்",
    active_amendments: "செயலில் உள்ள அரசிதழ் திருத்தங்கள்",
    mandatory_tests: "கட்டாய தர ஏற்றுக்கொள்ளல் & ஆய்வக சோதனை தரநிலைகள்",
    allied_codes: "தொடர்புடைய நடைமுறை குறியீடுகள் & பொறியியல் வழிகாட்டுதல்கள்",
    current_active_version: "தற்போதைய செயலில் உள்ள பதிப்பு",
    historical_superseded: "வரலாற்று மாற்றப்பட்ட குறியீடுகள்",
    gazette_amendments: "அரசிதழ் திருத்தங்கள்",
    superseded_by: "இதனால் மாற்றப்பட்டது",
    status_superseded: "மாற்றப்பட்டது",
    status_active: "செயலில் உள்ளது",
  },
  "বাংলা (Bengali)": {
    portal_title: "ভারতীয় মান ব্যুরো (BIS) — মান এবং সম্মতি",
    portal_sub:
      "জাতীয় নিয়ন্ত্রক বুদ্ধিমত্তা, QCO যাচাইকরণ এবং GeM/CPWD টেন্ডার জেনারেটর।",
    active_status: "সক্রিয় · BIS আইন 2016",
    gazette_ticker:
      "Mandatory ISI Certification Mark (Scheme-I) enforced under BIS Act 2016 for Structural Steel (IS 1786), Hydraulic Cements (IS 269), Aggregates (IS 383), and Precast Concrete. Non-compliance attracts Section 29 penalties.",
    search_label: "উপাদান বা টেন্ডার বিবরণ",
    search_placeholder: "উদাহরণস্বরূপ: কংক্রিটের জন্য বালি, বা রড...",
    btn_search: "মান অনুসন্ধান করুন",
    btn_clear: "পরিষ্কার করুন",
    tab_search: "স্মার্ট অনুসন্ধান",
    tab_compare: "স্কোপ তুলনা",
    tab_upload: "নথি নিরীক্ষা",
    tab_registry: "মান রেজিস্ট্রি",
    tab_verify: "অখণ্ডতা যাচাইকারী",
    subtab_overview: "সংক্ষিপ্ত বিবরণ",
    subtab_normative: "পরীক্ষা পদ্ধতি",
    subtab_params: "প্রযুক্তিগত প্যারামিটার",
    subtab_qco: "সংবিধিবদ্ধ QCO",
    subtab_tender: "টেন্ডার ও QA",
    metric_recommended: "প্রস্তাবিত মান",
    metric_latency: "অনুসন্ধান ও বিশ্লেষণ সময়",
    metric_qco: "QCO স্কিম-I অবস্থা",
    metric_offline: "ডেটা সুরক্ষা",
    badge_active: "সক্রিয়",
    badge_superseded: "দ্বারা প্রতিস্থাপিত",
    badge_qco: "বাধ্যতামূলক QCO · ISI চিহ্ন",
    badge_voluntary: "ঐচ্ছিক মান",
    upload_title: "টেন্ডার নথি সম্মতি নিরীক্ষা",
    upload_desc:
      "IS কোড শনাক্ত করতে এবং পুরানো মান চিহ্নিত করতে একটি টেন্ডার নথি (PDF, DOCX, TXT) আপলোড করুন।",
    upload_btn: "নথি আপলোড করুন (.pdf, .docx, .txt)",
    upload_analyzing: "নথি বিশ্লেষণ করা হচ্ছে...",
    verify_title: "ক্রিপ্টোগ্রাফিক নথি অখণ্ডতা যাচাইকরণ",
    verify_desc:
      "SHA-256 স্ট্যাম্প ব্যবহার করে যেকোনো টেন্ডার ধারা বা সম্মতি প্রতিবেদন যাচাই করুন।",
    verify_input_label: "নথি বা টেন্ডার পাঠ্য",
    verify_hash_label: "যাচাই করার জন্য SHA-256 স্ট্যাম্প (ঐচ্ছিক)",
    verify_btn: "হ্যাশ গণনা ও যাচাই করুন",
    verify_match: "অখণ্ডতা যাচাইকৃত — নথিটি প্রদত্ত SHA-256 স্ট্যাম্পের সাথে মিলে গেছে।",
    verify_mismatch: "অখণ্ডতা ব্যর্থ — নথিটি প্রদত্ত SHA-256 স্ট্যাম্পের সাথে মেলেনি।",
    verify_generated: "প্রদত্ত পাঠ্যের জন্য SHA-256 স্ট্যাম্প তৈরি করা হয়েছে।",
    notice_label: "বিজ্ঞপ্তি",
    warning_outdated:
      "পুরানো রেফারেন্স: '{std}'-এর পরিবর্তে '{cur}' এসেছে। প্রকল্প চুক্তিতে সর্বদা বর্তমান সক্রিয় সংশোধন উল্লেখ করুন।",
    current_bureau_code: "বর্তমান সক্রিয় ব্যুরো কোড",
    lifecycle_status: "জীবনচক্রের অবস্থা",
    base_family: "মূল পরিবার",
    standard_type: "মান প্রকার",
    standard_type_val: "ভারতীয় জাতীয় মান (BIS)",
    consolidation_summary: "একত্রীকরণ এবং সুযোগ সারাংশ",
    active_amendments: "সক্রিয় গেজেট সংশোধন",
    mandatory_tests: "বাধ্যতামূলক গুণমান গ্রহণযোগ্যতা এবং পরীক্ষাগার পরীক্ষা মান",
    allied_codes: "সম্পর্কিত অনুশীলন কোড এবং ইঞ্জিনিয়ারিং নির্দেশিকা",
    current_active_version: "বর্তমান সক্রিয় সংস্করণ",
    historical_superseded: "ঐতিহাসিক বাতিলকৃত কোড",
    gazette_amendments: "গেজেট সংশোধন",
    superseded_by: "দ্বারা প্রতিস্থাপিত",
    status_superseded: "বাতিলকৃত",
    status_active: "সক্রিয়",
  },
};
