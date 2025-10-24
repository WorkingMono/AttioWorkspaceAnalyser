import { dbService } from '../db/dbService';
import {
  Sequence,
  SequenceWithSteps,
  CreateSequenceRequest,
  CreateSequenceStepRequest,
  EnrollContactsRequest,
  SequenceContact,
  SequenceAnalytics,
} from '../types';

export class SequenceService {
  /**
   * Create a new sequence
   */
  createSequence(data: CreateSequenceRequest): Sequence {
    return dbService.createSequence({
      name: data.name,
      description: data.description,
      entryCriteria: data.entryCriteria,
      exitCriteria: data.exitCriteria,
    });
  }

  /**
   * Get a sequence by ID
   */
  getSequence(id: string): Sequence | null {
    return dbService.getSequence(id);
  }

  /**
   * Get a sequence with all its steps and templates
   */
  getSequenceWithSteps(id: string): SequenceWithSteps | null {
    return dbService.getSequenceWithSteps(id);
  }

  /**
   * Get all sequences
   */
  getAllSequences(): Sequence[] {
    return dbService.getAllSequences();
  }

  /**
   * Update a sequence
   */
  updateSequence(id: string, updates: Partial<Sequence>): Sequence | null {
    return dbService.updateSequence(id, updates);
  }

  /**
   * Delete a sequence
   */
  deleteSequence(id: string): boolean {
    // Check if sequence has active contacts
    const activeContacts = dbService.getSequenceContacts(id, 'active');
    if (activeContacts.length > 0) {
      throw new Error('Cannot delete sequence with active contacts. Please exit all contacts first.');
    }

    return dbService.deleteSequence(id);
  }

  /**
   * Activate a sequence
   */
  activateSequence(id: string): Sequence | null {
    const sequence = this.getSequence(id);
    if (!sequence) {
      throw new Error('Sequence not found');
    }

    // Validate that sequence has at least one step
    const steps = dbService.getSequenceSteps(id);
    if (steps.length === 0) {
      throw new Error('Cannot activate sequence without steps');
    }

    return dbService.updateSequence(id, { status: 'active' });
  }

  /**
   * Pause a sequence
   */
  pauseSequence(id: string): Sequence | null {
    return dbService.updateSequence(id, { status: 'paused' });
  }

  /**
   * Add a step to a sequence
   */
  addStep(sequenceId: string, stepData: CreateSequenceStepRequest) {
    const sequence = this.getSequence(sequenceId);
    if (!sequence) {
      throw new Error('Sequence not found');
    }

    // Verify template exists
    const template = dbService.getEmailTemplate(stepData.emailTemplateId);
    if (!template) {
      throw new Error('Email template not found');
    }

    return dbService.createSequenceStep({
      sequenceId,
      emailTemplateId: stepData.emailTemplateId,
      delayDays: stepData.delayDays,
      delayHours: stepData.delayHours,
    });
  }

  /**
   * Remove a step from a sequence
   */
  removeStep(stepId: string): boolean {
    return dbService.deleteSequenceStep(stepId);
  }

  /**
   * Enroll contacts into a sequence
   */
  enrollContacts(sequenceId: string, data: EnrollContactsRequest): SequenceContact[] {
    const sequence = this.getSequence(sequenceId);
    if (!sequence) {
      throw new Error('Sequence not found');
    }

    if (sequence.status !== 'active') {
      throw new Error('Cannot enroll contacts in inactive sequence. Please activate the sequence first.');
    }

    const enrolled: SequenceContact[] = [];

    for (const recordId of data.attioRecordIds) {
      try {
        // Check if already enrolled
        const existing = dbService.getSequenceContacts(sequenceId).find(
          c => c.attioRecordId === recordId && c.status === 'active'
        );

        if (existing) {
          console.log(`Contact ${recordId} already enrolled in sequence ${sequenceId}`);
          continue;
        }

        const contact = dbService.enrollContact({
          sequenceId,
          attioRecordId: recordId,
          attioObjectType: data.attioObjectType,
        });

        // Schedule first email immediately
        const now = new Date().toISOString();
        dbService.updateSequenceContact(contact.id, {
          nextEmailScheduledAt: now,
        });

        enrolled.push(contact);
      } catch (error: any) {
        console.error(`Failed to enroll contact ${recordId}:`, error);
      }
    }

    return enrolled;
  }

  /**
   * Get all contacts in a sequence
   */
  getSequenceContacts(sequenceId: string, status?: string): SequenceContact[] {
    return dbService.getSequenceContacts(sequenceId, status);
  }

  /**
   * Exit a contact from a sequence
   */
  exitContact(contactId: string, reason: string): SequenceContact | null {
    const now = new Date().toISOString();
    return dbService.updateSequenceContact(contactId, {
      status: 'exited',
      exitReason: reason,
      exitedAt: now,
      nextEmailScheduledAt: undefined,
    });
  }

  /**
   * Pause a contact in a sequence
   */
  pauseContact(contactId: string): SequenceContact | null {
    return dbService.updateSequenceContact(contactId, {
      status: 'paused',
    });
  }

  /**
   * Resume a paused contact
   */
  resumeContact(contactId: string): SequenceContact | null {
    return dbService.updateSequenceContact(contactId, {
      status: 'active',
    });
  }

  /**
   * Get analytics for a sequence
   */
  getAnalytics(sequenceId: string): SequenceAnalytics {
    return dbService.getSequenceAnalytics(sequenceId);
  }
}

export const sequenceService = new SequenceService();
