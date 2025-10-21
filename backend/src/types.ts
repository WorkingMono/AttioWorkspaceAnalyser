export interface AttioObject {
  id: {
    object_id: string;
  };
  api_slug: string;
  singular_noun: string;
  plural_noun: string;
  created_at: string;
  updated_at?: string;
}

export interface AttioList {
  id: {
    list_id: string;
  };
  parent_object: string;
  api_slug: string;
  name: string;
  created_at: string;
  updated_at?: string;
  workspace_member_access?: {
    last_accessed_at?: string;
  };
}

export interface AttioAttribute {
  id: {
    attribute_id: string;
  };
  api_slug: string;
  title: string;
  attribute_type: string;
  is_system_attribute: boolean;
  is_required: boolean;
  is_unique: boolean;
  is_multiselect: boolean;
  created_at: string;
  updated_at?: string;
}

export interface WorkspaceData {
  objects: AttioObject[];
  lists: AttioList[];
  attributes: Record<string, AttioAttribute[]>; // keyed by object API slug
}

export interface UsageStats {
  totalObjects: number;
  totalLists: number;
  totalAttributes: number;
  unusedObjects: number;
  unusedLists: number;
  emptyAttributes: number;
}

export interface CleanupRecommendation {
  type: 'object' | 'list' | 'attribute';
  severity: 'high' | 'medium' | 'low';
  title: string;
  description: string;
  itemId: string;
  itemName: string;
  reason: string;
  actionSteps: string[];
  potentialImpact: string;
}

export interface AnalysisResult {
  workspaceData: WorkspaceData;
  usageStats: UsageStats;
  recommendations: CleanupRecommendation[];
  analysisDate: string;
}
