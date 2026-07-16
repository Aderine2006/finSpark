export const mockTasks = [
  {
    id: "task-101",
    requester: "Manager Alice",
    assignee: "Teller Bob",
    description: "Review mortgage application for John Doe to verify W2 forms.",
    status: "ACTIVE",
    riskScore: 12,
    createdAt: new Date().toISOString(),
    policy: {
      taskId: "task-101",
      recommendedPolicy: {
        effect: "allow",
        actions: ["read", "update"],
        resources: ["db:mortgages:row=992"],
        duration_minutes: 60
      },
      opaDecision: "ALLOW",
      expiresAt: new Date(Date.now() + 60 * 60 * 1000).toISOString()
    }
  },
  {
    id: "task-102",
    requester: "Director Charlie",
    assignee: "Analyst Diana",
    description: "Export all Q3 customer transactions for regional audit.",
    status: "PENDING_AI_REVIEW",
    riskScore: 85,
    createdAt: new Date(Date.now() - 3600 * 1000).toISOString(),
    policy: null
  }
];

export const mockAuditLogs = [
  {
    id: "log-1",
    taskId: "task-101",
    queryExecuted: "SELECT * FROM mortgages WHERE user_id='992'",
    gatewayDecision: "ALLOW",
    timestamp: new Date().toISOString()
  },
  {
    id: "log-2",
    taskId: "task-101",
    queryExecuted: "SELECT * FROM all_customers",
    gatewayDecision: "BLOCK",
    timestamp: new Date().toISOString()
  }
];
