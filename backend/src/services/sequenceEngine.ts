import { AttioClient } from '../attioClient';
import { resendClient } from '../resendClient';
import { dbService } from '../db/dbService';
import { CriteriaEvaluator } from './criteriaEvaluator';
import { SequenceContact } from '../types';

export class SequenceEngine {
  private attioClient: AttioClient;
  private criteriaEvaluator: CriteriaEvaluator;

  constructor(attioApiKey: string) {
    this.attioClient = new AttioClient(attioApiKey);
    this.criteriaEvaluator = new CriteriaEvaluator(attioApiKey);
  }

  /**
   * Process a single contact in a sequence
   * Sends the next email if scheduled
   */
  async processContact(contactId: string): Promise<void> {
    const contact = dbService.getSequenceContact(contactId);
    if (!contact) {
      throw new Error('Contact not found');
    }

    // Skip if not active
    if (contact.status !== 'active') {
      return;
    }

    // Get sequence details
    const sequence = dbService.getSequenceWithSteps(contact.sequenceId);
    if (!sequence) {
      throw new Error('Sequence not found');
    }

    // Check if sequence is active
    if (sequence.status !== 'active') {
      console.log(`Sequence ${sequence.id} is not active, skipping contact ${contactId}`);
      return;
    }

    // Check exit criteria first
    const exitCheck = await this.criteriaEvaluator.checkExitCriteria(contact, sequence.exitCriteria);
    if (exitCheck.shouldExit) {
      console.log(`Contact ${contactId} should exit: ${exitCheck.reason}`);
      const now = new Date().toISOString();
      dbService.updateSequenceContact(contactId, {
        status: 'exited',
        exitReason: exitCheck.reason,
        exitedAt: now,
        nextEmailScheduledAt: undefined,
      });
      return;
    }

    // Check if it's time to send the next email
    if (!contact.nextEmailScheduledAt) {
      return;
    }

    const now = new Date();
    const scheduledTime = new Date(contact.nextEmailScheduledAt);

    if (scheduledTime > now) {
      return; // Not time yet
    }

    // Get the current step
    if (contact.currentStep >= sequence.steps.length) {
      // Sequence completed
      dbService.updateSequenceContact(contactId, {
        status: 'completed',
        nextEmailScheduledAt: undefined,
      });
      return;
    }

    const currentStep = sequence.steps[contact.currentStep];

    // Send the email
    try {
      await this.sendEmail(contact, currentStep);

      // Move to next step
      const nextStep = contact.currentStep + 1;
      let nextEmailScheduledAt: string | undefined;

      if (nextStep < sequence.steps.length) {
        // Calculate next email time
        const nextStepData = sequence.steps[nextStep];
        const delayMs =
          (nextStepData.delayDays * 24 * 60 * 60 * 1000) +
          (nextStepData.delayHours * 60 * 60 * 1000);
        nextEmailScheduledAt = new Date(Date.now() + delayMs).toISOString();
      }

      dbService.updateSequenceContact(contactId, {
        currentStep: nextStep,
        nextEmailScheduledAt,
        lastEmailSentAt: new Date().toISOString(),
      });

      console.log(`Email sent to contact ${contactId}, step ${contact.currentStep} -> ${nextStep}`);
    } catch (error: any) {
      console.error(`Failed to send email to contact ${contactId}:`, error);
      // Record the error but don't exit the sequence
      dbService.createEmailEvent({
        sequenceContactId: contactId,
        eventType: 'bounced',
        eventData: { error: error.message },
      });
    }
  }

  /**
   * Send an email to a contact
   */
  private async sendEmail(contact: SequenceContact, step: any): Promise<void> {
    // Fetch the contact's record from Attio
    const record = await this.attioClient.getRecord(
      contact.attioObjectType,
      contact.attioRecordId
    );

    if (!record) {
      throw new Error('Record not found in Attio');
    }

    // Extract email address
    const emailAddress = this.extractEmail(record);
    if (!emailAddress) {
      throw new Error('No email address found for contact');
    }

    // Prepare merge data from Attio record
    const mergeData = this.prepareMergeData(record);

    // Replace merge fields in template
    const subject = resendClient.replaceMergeFields(step.template.subject, mergeData);
    const body = resendClient.replaceMergeFields(step.template.body, mergeData);

    // Send via Resend
    const result = await resendClient.sendEmail({
      to: emailAddress,
      subject,
      body,
    });

    // Record the event
    dbService.createEmailEvent({
      sequenceContactId: contact.id,
      resendEmailId: result.id,
      eventType: 'sent',
      eventData: {
        subject,
        to: emailAddress,
        stepId: step.id,
      },
    });
  }

  /**
   * Extract email address from Attio record
   */
  private extractEmail(record: any): string | null {
    // Try common email field names
    const emailFields = ['email', 'email_address', 'primary_email', 'work_email'];

    for (const field of emailFields) {
      if (record.values?.[field]) {
        const value = record.values[field];

        // Handle array of emails
        if (Array.isArray(value) && value.length > 0) {
          return value[0].email_address || value[0].value || value[0];
        }

        // Handle object with email property
        if (typeof value === 'object' && value.email_address) {
          return value.email_address;
        }

        // Handle direct string value
        if (typeof value === 'string') {
          return value;
        }
      }
    }

    return null;
  }

  /**
   * Prepare merge data from Attio record
   */
  private prepareMergeData(record: any): Record<string, any> {
    const data: Record<string, any> = {};

    if (record.values) {
      Object.keys(record.values).forEach(key => {
        const value = record.values[key];

        // Extract simple values
        if (Array.isArray(value) && value.length > 0) {
          data[key] = value[0].value || value[0];
        } else if (typeof value === 'object' && value.value !== undefined) {
          data[key] = value.value;
        } else if (typeof value === 'string' || typeof value === 'number') {
          data[key] = value;
        }
      });
    }

    return data;
  }

  /**
   * Process all contacts in all active sequences
   * This would typically be called by a cron job
   */
  async processAllSequences(): Promise<void> {
    const sequences = dbService.getAllSequences();
    const activeSequences = sequences.filter(s => s.status === 'active');

    for (const sequence of activeSequences) {
      const contacts = dbService.getSequenceContacts(sequence.id, 'active');

      for (const contact of contacts) {
        try {
          await this.processContact(contact.id);
        } catch (error) {
          console.error(`Error processing contact ${contact.id}:`, error);
        }
      }
    }
  }

  /**
   * Manually trigger sending the next email to a specific contact
   */
  async sendNextEmail(contactId: string): Promise<void> {
    const contact = dbService.getSequenceContact(contactId);
    if (!contact) {
      throw new Error('Contact not found');
    }

    // Force the scheduled time to now
    dbService.updateSequenceContact(contactId, {
      nextEmailScheduledAt: new Date().toISOString(),
    });

    // Process the contact
    await this.processContact(contactId);
  }

  /**
   * Record an email reply
   */
  async recordEmailReply(sequenceContactId: string, replyData: any): Promise<void> {
    dbService.createEmailEvent({
      sequenceContactId,
      eventType: 'replied',
      eventData: replyData,
    });

    // Check if this triggers exit criteria
    const contact = dbService.getSequenceContact(sequenceContactId);
    if (contact) {
      const sequence = dbService.getSequence(contact.sequenceId);
      if (sequence) {
        const exitCheck = await this.criteriaEvaluator.checkExitCriteria(
          contact,
          sequence.exitCriteria
        );
        if (exitCheck.shouldExit) {
          const now = new Date().toISOString();
          dbService.updateSequenceContact(sequenceContactId, {
            status: 'exited',
            exitReason: exitCheck.reason,
            exitedAt: now,
            nextEmailScheduledAt: undefined,
          });
        }
      }
    }
  }

  /**
   * Record an attribute change for exit criteria tracking
   */
  async recordAttributeChange(
    recordId: string,
    attributeSlug: string,
    oldValue: any,
    newValue: any
  ): Promise<void> {
    dbService.trackAttributeChange({
      attioRecordId: recordId,
      attributeSlug,
      oldValue: oldValue ? String(oldValue) : undefined,
      newValue: newValue ? String(newValue) : undefined,
    });

    // Find all active contacts for this record and check exit criteria
    const allContacts = dbService.getAllSequences().flatMap(seq =>
      dbService.getSequenceContacts(seq.id, 'active')
    );

    const affectedContacts = allContacts.filter(c => c.attioRecordId === recordId);

    for (const contact of affectedContacts) {
      const sequence = dbService.getSequence(contact.sequenceId);
      if (sequence) {
        const exitCheck = await this.criteriaEvaluator.checkExitCriteria(
          contact,
          sequence.exitCriteria
        );
        if (exitCheck.shouldExit) {
          const now = new Date().toISOString();
          dbService.updateSequenceContact(contact.id, {
            status: 'exited',
            exitReason: exitCheck.reason,
            exitedAt: now,
            nextEmailScheduledAt: undefined,
          });
        }
      }
    }
  }
}
