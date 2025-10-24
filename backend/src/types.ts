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

// Email Sequencing Types

export interface MergeField {
  attioAttributeSlug: string;
  defaultValue?: string;
  label: string;
}

export interface EmailTemplate {
  id: string;
  name: string;
  subject: string;
  body: string;
  mergeFields?: MergeField[];
  createdAt: string;
  updatedAt: string;
}

export interface SequenceStep {
  id: string;
  sequenceId: string;
  stepOrder: number;
  emailTemplateId: string;
  delayDays: number;
  delayHours: number;
  createdAt: string;
}

export interface SequenceStepWithTemplate extends SequenceStep {
  template: EmailTemplate;
}

export type CriteriaOperator = 'equals' | 'not_equals' | 'contains' | 'not_contains' | 'greater_than' | 'less_than' | 'exists' | 'not_exists';
export type CriteriaLogic = 'AND' | 'OR';

export interface CriteriaCondition {
  attributeSlug: string;
  operator: CriteriaOperator;
  value?: any;
}

export interface CriteriaRule {
  logic: CriteriaLogic;
  conditions: CriteriaCondition[];
}

export type ExitCriteriaType = 'replied_to_email' | 'attribute_changed' | 'manual_removal' | 'goal_achieved' | 'unsubscribed';

export interface ExitCriteria {
  types: ExitCriteriaType[];
  attributeChanges?: {
    attributeSlug: string;
    triggerAnyChange: boolean; // If true, any change triggers exit
    specificValue?: any; // If set, only this value triggers exit
  }[];
  goalAttributes?: {
    attributeSlug: string;
    targetValue: any;
  }[];
}

export type SequenceStatus = 'draft' | 'active' | 'paused' | 'completed';

export interface Sequence {
  id: string;
  name: string;
  description?: string;
  status: SequenceStatus;
  entryCriteria?: CriteriaRule;
  exitCriteria?: ExitCriteria;
  createdAt: string;
  updatedAt: string;
}

export interface SequenceWithSteps extends Sequence {
  steps: SequenceStepWithTemplate[];
}

export type SequenceContactStatus = 'active' | 'completed' | 'exited' | 'paused';

export interface SequenceContact {
  id: string;
  sequenceId: string;
  attioRecordId: string;
  attioObjectType: string;
  currentStep: number;
  status: SequenceContactStatus;
  enrolledAt: string;
  lastEmailSentAt?: string;
  nextEmailScheduledAt?: string;
  exitReason?: string;
  exitedAt?: string;
  metadata?: Record<string, any>;
}

export type EmailEventType = 'sent' | 'delivered' | 'opened' | 'clicked' | 'replied' | 'bounced' | 'complained';

export interface EmailEvent {
  id: string;
  sequenceContactId: string;
  resendEmailId?: string;
  eventType: EmailEventType;
  eventData?: Record<string, any>;
  createdAt: string;
}

export interface AttributeChange {
  id: string;
  attioRecordId: string;
  attributeSlug: string;
  oldValue?: string;
  newValue?: string;
  changedAt: string;
}

// API Request/Response types

export interface CreateEmailTemplateRequest {
  name: string;
  subject: string;
  body: string;
  mergeFields?: MergeField[];
}

export interface CreateSequenceRequest {
  name: string;
  description?: string;
  entryCriteria?: CriteriaRule;
  exitCriteria?: ExitCriteria;
}

export interface CreateSequenceStepRequest {
  emailTemplateId: string;
  delayDays: number;
  delayHours: number;
}

export interface EnrollContactsRequest {
  attioRecordIds: string[];
  attioObjectType: string;
}

export interface SendEmailRequest {
  sequenceContactId: string;
  stepId: string;
}

export interface SequenceAnalytics {
  sequenceId: string;
  totalEnrolled: number;
  activeContacts: number;
  completedContacts: number;
  exitedContacts: number;
  totalEmailsSent: number;
  emailsDelivered: number;
  emailsOpened: number;
  emailsClicked: number;
  emailsReplied: number;
  openRate: number;
  clickRate: number;
  replyRate: number;
}
