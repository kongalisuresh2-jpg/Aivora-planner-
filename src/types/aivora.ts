export type EventCategory =
  | 'Birthday party'
  | 'Wedding'
  | 'College event'
  | 'Corporate event'
  | 'Family gathering'
  | 'Conference'
  | 'College Conference'
  | 'Workshop'
  | 'College fest'
  | 'Custom event';

export type UserRole =
  | 'Event Organizer'
  | 'Student'
  | 'College Management'
  | 'Sponsor'
  | 'Faculty Coordinator'
  | 'Volunteer / Club Lead'
  | 'Other';

export type DietaryPreference = 'Vegetarian' | 'Non-Vegetarian' | 'Both (Veg & Non-Veg)' | 'Vegan / Custom';

export type ExplanationLanguage = 'en' | 'te' | 'hi';

export interface EventInput {
  eventName: string;
  category: EventCategory;
  userRole: UserRole;
  date: string;
  location: string;
  attendees: number;
  budget: number;
  dietaryPreference: DietaryPreference;
  specialRequirements: string;
  naturalLanguageBrief?: string;
  followUpAnswers?: Array<{ question: string; answer: string }>;
}

export interface BriefAnalysisResult {
  extracted: Partial<EventInput>;
  missingInformation: string[];
  followUpQuestions: string[];
  masterSummary: string;
}

export interface MasterAgentOutput {
  executiveSummary: string;
  rationale: string;
  roleGuidance: {
    roleFocusSummary: string;
    keyResponsibilities: string[];
  };
  eventObjectives: string[];
  missingInformation: string[];
  followUpSuggestions: string[];
  proposedStructure: {
    format: string;
    theme: string;
    flowNarrative: string;
    targetAudienceProfile: string;
  };
  majorActivities: Array<{
    title: string;
    purpose: string;
    estimatedDurationMinutes: number;
  }>;
}

export interface BudgetCategoryItem {
  id: string;
  category: string;
  estimatedCost: number;
  confirmedCost: number;
  percentage: number;
  isEmergencyReserve: boolean;
  notes: string;
}

export interface BudgetPlan {
  categories: BudgetCategoryItem[];
  totalBudget: number;
  totalEstimated: number;
  totalConfirmed: number;
  emergencyReserveAmount: number;
  remainingUnallocated: number;
  isOverBudget: boolean;
  overspendAmount: number;
  hasNegativeValues: boolean;
  budgetSufficient: boolean;
  budgetAdvisory: string;
  alternatives: string[];
}

export interface ScheduleItem {
  id: string;
  startTime: string; // HH:MM (24h) for reliable sorting & overlap detection
  endTime: string;   // HH:MM (24h)
  duration: string;
  activity: string;
  assignedTo: string;
  dependencies: string[];
  phase: 'Preparation' | 'Main Event' | 'Cleanup';
  completed: boolean;
  description: string;
}

export interface ScheduleValidation {
  isValid: boolean;
  overlaps: string[];
  invalidTimes: string[];
  hasPreparation: boolean;
  hasCleanup: boolean;
}

export interface FoodDishItem {
  name: string;
  dietType: 'Veg' | 'Non-Veg' | 'Beverage';
  quantityForGuests: string;
  estimatedCost: number;
  notes: string;
}

export interface FoodPlan {
  dietaryPreference: DietaryPreference;
  guestCount: number;
  perPersonEstimatedCost: number;
  totalEstimatedFoodCost: number;
  rationale: string;
  starters: FoodDishItem[];
  mainCourse: FoodDishItem[];
  desserts: FoodDishItem[];
  beverages: FoodDishItem[];
  dietaryNotes: string[];
}

export interface LogisticsResourceItem {
  name: string;
  quantity: string;
  purpose: string;
  estimatedCost: number;
}

export interface VenueLogisticsPlan {
  venueTypeRecommended: string;
  venueRationale: string;
  estimatedVenueCost: number;
  capacityRequirements: string;
  seatingArrangement: string;
  transportPlan: string;
  equipmentList: LogisticsResourceItem[];
  alternativesIfConstrained: string[];
  disclaimer: string;
}

export interface EventTaskItem {
  id: string;
  title: string;
  assignedTo: string;
  deadline: string; // YYYY-MM-DD
  priority: 'High' | 'Medium' | 'Low';
  status: 'Pending' | 'In Progress' | 'Completed';
  dependencies: string[];
  description: string;
  estimatedCost: number;
  isOverdue?: boolean;
}

export interface RiskBackupItem {
  id: string;
  risk: string;
  category: 'Schedule' | 'Budget' | 'Food' | 'Venue & Logistics' | 'Safety & Weather' | 'Role / Approvals';
  severity: 'High' | 'Medium' | 'Low';
  backupArrangement: string;
  contingencyNote: string;
}

export interface AuditProblem {
  title: string;
  category: 'Schedule' | 'Budget' | 'Food' | 'Venue & Logistics' | 'Tasks' | 'Conflict';
  severity: 'High' | 'Medium' | 'Low';
  targetAgent: 'BUDGET' | 'SCHEDULE' | 'FOOD' | 'VENUE' | 'TASKS' | 'RISK';
  explanation: string;
  recommendedCorrection: string;
}

export interface ValidationCheckItem {
  name: string;
  passed: boolean;
  details: string;
}

export interface FinalValidationReport {
  auditStatus: 'PASS' | 'NEEDS_REVISION';
  checks: ValidationCheckItem[];
  conflictsDetected: AuditProblem[];
  risks: RiskBackupItem[];
  validationSummary: string;
}

export type AgentStatusValue =
  | 'waiting'
  | 'working'
  | 'completed'
  | 'failed'
  | 'auditing'
  | 'approved'
  | 'needs_revision';

export type AgentKey =
  | 'master'
  | 'budget'
  | 'schedule'
  | 'food'
  | 'venue'
  | 'tasks'
  | 'risk'
  | 'auditor';

export type AgentStatusesMap = Record<AgentKey, AgentStatusValue>;

export interface CorrectionRecord {
  cycle: number;
  targetAgents: string[];
  problemsFound: AuditProblem[];
  summary: string;
  timestamp: string;
}

export interface ActivityLogEntry {
  id: string;
  timestamp: string;
  agent: string;
  message: string;
  level: 'info' | 'success' | 'warning' | 'error';
}

export interface OrchestrationError {
  agent: string;
  message: string;
  retryable: boolean;
}

export interface OrchestrationSession {
  sessionId: string;
  createdAt: string;
  updatedAt: string;
  input: EventInput;
  status: 'idle' | 'running' | 'completed' | 'failed';
  activeAgent: string | null;
  statuses: AgentStatusesMap;
  correctionCycle: number;
  maxCorrectionCycles: number;
  masterOutput: MasterAgentOutput | null;
  budgetPlan: BudgetPlan | null;
  schedule: ScheduleItem[];
  scheduleValidation: ScheduleValidation | null;
  foodPlan: FoodPlan | null;
  venuePlan: VenueLogisticsPlan | null;
  tasks: EventTaskItem[];
  risks: RiskBackupItem[];
  validationReport: FinalValidationReport | null;
  correctionHistory: CorrectionRecord[];
  logs: ActivityLogEntry[];
  finalAuditOutcome: 'APPROVED' | 'UNRESOLVED_ISSUES' | 'PENDING';
  error?: OrchestrationError;
}

export interface StreamEvent {
  type: 'snapshot' | 'log' | 'complete' | 'error';
  session: OrchestrationSession;
  log?: ActivityLogEntry;
}
