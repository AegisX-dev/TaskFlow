export interface SendEmailPayload {
  to: string;
  recipientName: string;
  taskTitle: string;
  assignedByName: string;
  taskId: string;
  orgId: string;
}

export class EmailService {
  async sendTaskAssignmentEmail(payload: SendEmailPayload): Promise<{ messageId: string; status: 'sent' }> {
    // Simulate brief network delay for email dispatch
    await new Promise((resolve) => setTimeout(resolve, 300));

    console.log('\n================== ✉️ EMAIL NOTIFICATION DISPATCHED ==================');
    console.log(`To:          ${payload.recipientName} <${payload.to}>`);
    console.log(`Subject:     New Task Assignment: "${payload.taskTitle}"`);
    console.log(`Assigned By: ${payload.assignedByName}`);
    console.log(`Task ID:     ${payload.taskId}`);
    console.log(`Org ID:      ${payload.orgId}`);
    console.log(`Body:        Hi ${payload.recipientName}, you have been assigned to "${payload.taskTitle}".`);
    console.log('====================================================================\n');

    return {
      messageId: `msg-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`,
      status: 'sent',
    };
  }
}

export const emailService = new EmailService();
