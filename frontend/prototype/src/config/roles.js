export const ROLE_CONFIG = {
  USER: {
    label: 'User', shortLabel: 'User', route: '/user/basic', eyebrow: 'WORKSPACE',
    description: 'View your assigned work.', accent: '#2563eb', actions: [],
  },
  ADMIN: {
    label: 'System Administrator',
    shortLabel: 'Admin',
    route: '/admin',
    eyebrow: 'SYSTEM ADMINISTRATION',
    description: 'Manage users, permissions, and operations across the KDAI system.',
    accent: '#2563eb',
    actions: [
      ['User Management', 'Create, suspend, and update accounts.', 'manage_accounts'],
      ['Permissions', 'Set roles and system access permissions.', 'admin_panel_settings'],
      ['System Logs', 'Track sign-ins and changes.', 'history'],
    ],
  },
  MANAGER: {
    label: 'Manager',
    shortLabel: 'Manager',
    route: '/manager',
    eyebrow: 'WORKSPACE MANAGEMENT',
    description: 'Coordinate documents, work sessions, and annotation team progress.',
    accent: '#0891b2',
    actions: [
      ['Document Management', 'Track documents and assign work.', 'folder_managed'],
      ['Session Management', 'Create and monitor work sessions.', 'event_available'],
      ['Statistics', 'Review progress and work quality.', 'query_stats'],
    ],
  },
  TERMINOLOGY: {
    label: 'Terminology Manager',
    shortLabel: 'Terminology',
    route: '/user/terminology',
    eyebrow: 'TERMINOLOGY',
    description: 'Build and maintain a shared terminology base for the entire workflow.',
    accent: '#0f8b8d',
    actions: [
      ['Terminology Base', 'Browse and update the project taxonomy.', 'account_tree'],
      ['Add Terms', 'Add new definitions and usage rules.', 'library_add'],
      ['Import Data', 'Import a list of terms from a CSV file.', 'upload_file'],
    ],
  },
  RESULT_ANALYST: {
    label: 'Result Analysis',
    shortLabel: 'Result Analyst',
    route: '/user/result-analysis',
    eyebrow: 'RESULT ANALYSIS',
    description: 'Analyze data distribution, annotation quality, and model performance.',
    accent: '#5b5ce2',
    actions: [
      ['Analysis Dashboard', 'View overall quality metrics.', 'query_stats'],
      ['Detailed Results', 'Analyze annotations by document and dataset.', 'analytics'],
      ['Export Reports', 'Create reports for model evaluation.', 'download'],
    ],
  },
  AI_LABELER: {
    label: 'AI Annotation',
    shortLabel: 'AI Labeler',
    route: '/user/ai-labeling',
    eyebrow: 'AI ANNOTATION',
    description: 'Use AI models to create initial annotations and refine the results.',
    accent: '#7c3aed',
    actions: [
      ['AI Tasks', 'Open the queue of documents for automatic annotation.', 'auto_awesome'],
      ['Prompts', 'Manage prompts for each document type.', 'terminal'],
      ['Recent Results', 'Review and adjust AI-suggested annotations.', 'fact_check'],
    ],
  },
  MANUAL_LABELER: {
    label: 'Manual Annotation',
    shortLabel: 'Manual Labeler',
    route: '/user/manual-labeling',
    eyebrow: 'MANUAL ANNOTATION',
    description: 'Handle annotation tasks that require subject matter expertise.',
    accent: '#d97706',
    actions: [
      ['Start Annotating', 'Continue working on your most recent document.', 'edit_note'],
      ['All Tasks', 'View tasks and their status.', 'view_list'],
      ['Guidelines', 'Look up annotation rules and terminology.', 'menu_book'],
    ],
  },
  REVIEWER: {
    label: 'Review',
    shortLabel: 'Reviewer',
    route: '/user/manual-review',
    eyebrow: 'QUALITY REVIEW',
    description: 'Check quality, provide feedback, and approve annotation results.',
    accent: '#dc4666',
    actions: [
      ['Review Queue', 'Open results awaiting approval.', 'rate_review'],
      ['Review History', 'View previous decisions and feedback.', 'history'],
      ['Error Reports', 'Summarize discrepancies to improve the workflow.', 'bug_report'],
    ],
  },
}

export function getRoleConfig(role) {
  return ROLE_CONFIG[role] ?? ROLE_CONFIG.MANUAL_LABELER
}
