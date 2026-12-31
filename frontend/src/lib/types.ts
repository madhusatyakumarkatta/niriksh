export interface AmendmentItem {
  amendment_no: number | string;
  year: number | string;
  summary: string;
}

export interface CurrencyInfo {
  query_id?: string;
  base_code?: string;
  title?: string;
  current_version: string;
  status: string;
  is_current: boolean;
  warning_message?: string | null;
  historical_versions?: Array<{
    code: string;
    title?: string;
    superseded_by?: string;
  }>;
  consolidation_summary?: string;
  latest_amendments?: AmendmentItem[];
}

export interface NormativeItem {
  code: string;
  title: string;
  requirement_type?: string;
}

export interface NormativeInfo {
  mandatory_test_methods?: NormativeItem[];
  allied_codes_of_practice?: NormativeItem[];
  feedstock_and_testing_sand?: NormativeItem[];
}

export interface ParametersInfo {
  has_parameters: boolean;
  parameters?: {
    physical_requirements?: {
      compressive_strength_min_mpa?: Record<string, unknown>;
      setting_time_minutes?: {
        initial_setting_min?: string | number;
        final_setting_max?: string | number;
      };
      soundness?: {
        le_chatelier_expansion_max_mm?: string | number;
        autoclave_expansion_max_percent?: string | number;
      };
      fineness_blaine_min_m2_kg?: string | number;
    };
    chemical_requirements?: Record<string, unknown>;
    mechanical_requirements?: Record<string, unknown>;
  };
}

export interface ComplianceInfo {
  is_mandatory: boolean;
  legal_status?: string;
  certification_scheme?: string;
  issuing_ministry?: string;
  qco_name?: string;
  gazette_order_reference?: string;
  statutory_provisions?: string;
  penalties_and_consequences?: string;
}

export interface TenderInfo {
  tender_clause_markdown: string;
  qa_checklist: Array<{
    step: number | string;
    action: string;
  }>;
}

export interface ProvenanceInfo {
  sha256: string;
  signed_at: string;
  mode?: "hmac-sha256" | "sha256-checksum";
  qr_base64: string;
}

export interface EnrichedResultItem {
  standard: string;
  base_code: string;
  title: string;
  score: number;
  currency: CurrencyInfo;
  normative: NormativeInfo;
  parameters: ParametersInfo;
  compliance: ComplianceInfo;
  tender: TenderInfo;
  provenance: ProvenanceInfo;
}

export interface SearchApiResponse {
  query: string;
  is_valid: boolean;
  validation?: {
    is_valid: boolean;
    reason?: string;
  };
  vernacular_meta?: {
    is_vernacular?: boolean;
    detected_vernacular_terms?: string[];
  };
  latency_seconds: number;
  results: EnrichedResultItem[];
}

export interface CompareApiResponse {
  comparison_possible: boolean;
  message?: string;
  compared_standards?: string[];
  matrix?: Array<{
    attribute: string;
    values: Record<string, string>;
  }>;
  selection_guide?: string;
}

export interface DetectedISCode {
  raw_match: string;
  standard_id: string;
  year?: string | null;
  part?: string | null;
  amendment?: string | null;
  line_context: string;
  position: number;
  is_current: boolean;
  current_version: string;
  currency_status: string;
  warning: string;
}

export interface AuditApiResponse {
  filename: string;
  total_pages: number;
  total_chars: number;
  total_words: number;
  extraction_time: number;
  detected_is_codes: DetectedISCode[];
  detected_products: Array<{
    description: string;
    source_context: string;
    position: number;
  }>;
  outdated_codes: DetectedISCode[];
  missing_normative: Array<{
    missing_code: string;
    missing_title: string;
    parent_standard: string;
    type: string;
  }>;
  recommended_standards: Array<{
    query: string;
    recommendations: Array<{
      standard: string;
      title: string;
      score: number;
      is_mandatory: boolean;
    }>;
  }>;
  compliance_gaps: Array<{
    type: string;
    severity: string;
    message: string;
    count: number;
  }>;
  report_text: string;
  audit_stamp: {
    sha256: string;
    signed_at: string;
  };
}

export interface RegistryRecord {
  title: string;
  current_version: string;
  status: string;
  consolidation_summary?: string;
  historical_versions?: Array<{
    code: string;
    title?: string;
    superseded_by?: string;
  }>;
  latest_amendments?: AmendmentItem[];
}

export interface VerifyApiResponse {
  computed_hash: string;
  expected_hash: string | null;
  matches: boolean | null;
  qr_base64: string;
}
