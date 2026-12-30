import type {
  ActivityType,
  NotificationType,
  Priority,
  RecurrenceFrequency,
  ReviewState,
  Role,
  StatusCategory,
  TemplateKind,
  TimeEntryKind,
} from './enums';

export interface UserSummary {
  id: string;
  name: string;
  avatarVersion: string | null;
}

export interface CurrentUser extends UserSummary {
  email: string;
  timezone: string;
  dailyCapacityMinutes: number;
}

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

export interface AuthResult extends TokenPair {
  user: CurrentUser;
}

export interface SessionInfo {
  id: string;
  deviceName: string;
  lastUsedAt: string;
  createdAt: string;
  isCurrent: boolean;
}

export interface Workspace {
  id: string;
  name: string;
  color: string;
  isPersonal: boolean;
  role: Role;
  memberCount: number;
  inviteCode: string | null;
}

export interface Member {
  user: UserSummary & { email: string };
  role: Role;
  joinedAt: string;
}

export interface ProjectStatus {
  id: string;
  name: string;
  color: string;
  category: StatusCategory;
  position: number;
}

export interface Project {
  id: string;
  workspaceId: string;
  name: string;
  description: string;
  color: string;
  icon: string;
  requiresReview: boolean;
  archivedAt: string | null;
  statuses: ProjectStatus[];
  totalTasks: number;
  doneTasks: number;
}

export interface Label {
  id: string;
  workspaceId: string;
  name: string;
  color: string;
}

export interface Subtask {
  id: string;
  title: string;
  isDone: boolean;
  position: number;
}

export interface Recurrence {
  frequency: RecurrenceFrequency;
  interval: number;
  weekdays: number[];
  until: string | null;
}

export interface TaskReference {
  id: string;
  title: string;
  isDone: boolean;
}

export interface Task {
  id: string;
  workspaceId: string;
  projectId: string;
  projectName: string;
  projectColor: string;
  statusId: string;
  statusCategory: StatusCategory;
  title: string;
  description: string;
  priority: Priority;
  dueDate: string | null;
  dueTime: string | null;
  estimateMinutes: number | null;
  trackedSeconds: number;
  position: number;
  assignee: UserSummary | null;
  createdBy: UserSummary;
  completedAt: string | null;
  reviewState: ReviewState;
  reviewNote: string | null;
  recurrence: Recurrence | null;
  labels: Label[];
  subtasks: Subtask[];
  blockedBy: TaskReference[];
  blocks: TaskReference[];
  commentCount: number;
  attachmentCount: number;
  version: number;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

export interface TaskComment {
  id: string;
  taskId: string;
  author: UserSummary;
  body: string;
  mentionIds: string[];
  createdAt: string;
  editedAt: string | null;
}

export interface Attachment {
  id: string;
  taskId: string;
  fileName: string;
  mimeType: string;
  size: number;
  uploader: UserSummary;
  createdAt: string;
}

export interface Activity {
  id: string;
  type: ActivityType;
  actor: UserSummary;
  data: Record<string, string | null>;
  createdAt: string;
}

export interface TimeEntry {
  id: string;
  taskId: string;
  taskTitle: string;
  kind: TimeEntryKind;
  startedAt: string;
  seconds: number;
}

export interface AppNotification {
  id: string;
  type: NotificationType;
  actor: UserSummary | null;
  taskId: string | null;
  taskTitle: string | null;
  workspaceId: string | null;
  detail: string | null;
  readAt: string | null;
  createdAt: string;
}

export interface NotificationPage {
  items: AppNotification[];
  unreadCount: number;
  nextCursor: string | null;
}

export interface TemplateTask {
  title: string;
  description: string;
  priority: Priority;
  estimateMinutes: number | null;
  dueOffsetDays: number | null;
  statusIndex: number;
  subtasks: string[];
}

export interface TemplateContent {
  color: string;
  icon: string;
  statuses: { name: string; color: string; category: StatusCategory }[];
  tasks: TemplateTask[];
}

export interface Template {
  id: string;
  workspaceId: string | null;
  kind: TemplateKind;
  name: string;
  description: string;
  content: TemplateContent;
}

export interface TaskFilterCriteria {
  text?: string;
  projectIds?: string[];
  assigneeIds?: string[];
  labelIds?: string[];
  priorities?: Priority[];
  categories?: StatusCategory[];
  due?: 'OVERDUE' | 'TODAY' | 'WEEK' | 'NONE';
}

export interface SavedFilter {
  id: string;
  workspaceId: string;
  name: string;
  criteria: TaskFilterCriteria;
}

export interface DayPlan {
  date: string;
  plannedMinutes: number;
  plannedCount: number;
  plannedAt: string | null;
  reviewedAt: string | null;
  reflection: string;
}

export interface DaySummary {
  plan: DayPlan;
  completed: Task[];
  remaining: Task[];
  focusSeconds: number;
}

export interface BulkResult {
  undoId: string | null;
  taskIds: string[];
  failed: { taskId: string; message: string }[];
}

export interface SearchResult {
  tasks: Task[];
  projects: Project[];
  comments: (TaskComment & { taskTitle: string })[];
}

export interface RealtimeEvent {
  scope: 'tasks' | 'projects' | 'members' | 'comments' | 'labels' | 'workspace';
  workspaceId: string;
  projectId?: string;
  taskId?: string;
  actorId: string;
}

export interface ApiErrorBody {
  code: string;
  message: string;
  details?: unknown;
}
