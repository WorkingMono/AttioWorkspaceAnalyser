import { db } from './database';
import { randomUUID } from 'crypto';
import {
  EmailTemplate,
  Sequence,
  SequenceStep,
  SequenceContact,
  EmailEvent,
  AttributeChange,
  SequenceStepWithTemplate,
  SequenceWithSteps,
  MergeField,
  CriteriaRule,
  ExitCriteria,
  SequenceAnalytics,
} from '../types';

export class DatabaseService {
  // ==================== EMAIL TEMPLATES ====================

  createEmailTemplate(params: {
    name: string;
    subject: string;
    body: string;
    mergeFields?: MergeField[];
  }): EmailTemplate {
    const id = randomUUID();
    const now = new Date().toISOString();

    const stmt = db.prepare(`
      INSERT INTO email_templates (id, name, subject, body, merge_fields, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    stmt.run(
      id,
      params.name,
      params.subject,
      params.body,
      params.mergeFields ? JSON.stringify(params.mergeFields) : null,
      now,
      now
    );

    return this.getEmailTemplate(id)!;
  }

  getEmailTemplate(id: string): EmailTemplate | null {
    const stmt = db.prepare('SELECT * FROM email_templates WHERE id = ?');
    const row = stmt.get(id) as any;

    if (!row) return null;

    return {
      id: row.id,
      name: row.name,
      subject: row.subject,
      body: row.body,
      mergeFields: row.merge_fields ? JSON.parse(row.merge_fields) : undefined,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  getAllEmailTemplates(): EmailTemplate[] {
    const stmt = db.prepare('SELECT * FROM email_templates ORDER BY created_at DESC');
    const rows = stmt.all() as any[];

    return rows.map(row => ({
      id: row.id,
      name: row.name,
      subject: row.subject,
      body: row.body,
      mergeFields: row.merge_fields ? JSON.parse(row.merge_fields) : undefined,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }));
  }

  updateEmailTemplate(id: string, updates: Partial<EmailTemplate>): EmailTemplate | null {
    const now = new Date().toISOString();
    const fields: string[] = [];
    const values: any[] = [];

    if (updates.name !== undefined) {
      fields.push('name = ?');
      values.push(updates.name);
    }
    if (updates.subject !== undefined) {
      fields.push('subject = ?');
      values.push(updates.subject);
    }
    if (updates.body !== undefined) {
      fields.push('body = ?');
      values.push(updates.body);
    }
    if (updates.mergeFields !== undefined) {
      fields.push('merge_fields = ?');
      values.push(JSON.stringify(updates.mergeFields));
    }

    if (fields.length === 0) return this.getEmailTemplate(id);

    fields.push('updated_at = ?');
    values.push(now);
    values.push(id);

    const stmt = db.prepare(`UPDATE email_templates SET ${fields.join(', ')} WHERE id = ?`);
    stmt.run(...values);

    return this.getEmailTemplate(id);
  }

  deleteEmailTemplate(id: string): boolean {
    const stmt = db.prepare('DELETE FROM email_templates WHERE id = ?');
    const result = stmt.run(id);
    return result.changes > 0;
  }

  // ==================== SEQUENCES ====================

  createSequence(params: {
    name: string;
    description?: string;
    entryCriteria?: CriteriaRule;
    exitCriteria?: ExitCriteria;
  }): Sequence {
    const id = randomUUID();
    const now = new Date().toISOString();

    const stmt = db.prepare(`
      INSERT INTO sequences (id, name, description, status, entry_criteria, exit_criteria, created_at, updated_at)
      VALUES (?, ?, ?, 'draft', ?, ?, ?, ?)
    `);

    stmt.run(
      id,
      params.name,
      params.description || null,
      params.entryCriteria ? JSON.stringify(params.entryCriteria) : null,
      params.exitCriteria ? JSON.stringify(params.exitCriteria) : null,
      now,
      now
    );

    return this.getSequence(id)!;
  }

  getSequence(id: string): Sequence | null {
    const stmt = db.prepare('SELECT * FROM sequences WHERE id = ?');
    const row = stmt.get(id) as any;

    if (!row) return null;

    return {
      id: row.id,
      name: row.name,
      description: row.description,
      status: row.status,
      entryCriteria: row.entry_criteria ? JSON.parse(row.entry_criteria) : undefined,
      exitCriteria: row.exit_criteria ? JSON.parse(row.exit_criteria) : undefined,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  getSequenceWithSteps(id: string): SequenceWithSteps | null {
    const sequence = this.getSequence(id);
    if (!sequence) return null;

    const steps = this.getSequenceSteps(id);

    return {
      ...sequence,
      steps,
    };
  }

  getAllSequences(): Sequence[] {
    const stmt = db.prepare('SELECT * FROM sequences ORDER BY created_at DESC');
    const rows = stmt.all() as any[];

    return rows.map(row => ({
      id: row.id,
      name: row.name,
      description: row.description,
      status: row.status,
      entryCriteria: row.entry_criteria ? JSON.parse(row.entry_criteria) : undefined,
      exitCriteria: row.exit_criteria ? JSON.parse(row.exit_criteria) : undefined,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }));
  }

  updateSequence(id: string, updates: Partial<Sequence>): Sequence | null {
    const now = new Date().toISOString();
    const fields: string[] = [];
    const values: any[] = [];

    if (updates.name !== undefined) {
      fields.push('name = ?');
      values.push(updates.name);
    }
    if (updates.description !== undefined) {
      fields.push('description = ?');
      values.push(updates.description);
    }
    if (updates.status !== undefined) {
      fields.push('status = ?');
      values.push(updates.status);
    }
    if (updates.entryCriteria !== undefined) {
      fields.push('entry_criteria = ?');
      values.push(JSON.stringify(updates.entryCriteria));
    }
    if (updates.exitCriteria !== undefined) {
      fields.push('exit_criteria = ?');
      values.push(JSON.stringify(updates.exitCriteria));
    }

    if (fields.length === 0) return this.getSequence(id);

    fields.push('updated_at = ?');
    values.push(now);
    values.push(id);

    const stmt = db.prepare(`UPDATE sequences SET ${fields.join(', ')} WHERE id = ?`);
    stmt.run(...values);

    return this.getSequence(id);
  }

  deleteSequence(id: string): boolean {
    const stmt = db.prepare('DELETE FROM sequences WHERE id = ?');
    const result = stmt.run(id);
    return result.changes > 0;
  }

  // ==================== SEQUENCE STEPS ====================

  createSequenceStep(params: {
    sequenceId: string;
    emailTemplateId: string;
    delayDays: number;
    delayHours: number;
  }): SequenceStep {
    const id = randomUUID();
    const now = new Date().toISOString();

    // Get the next step order
    const countStmt = db.prepare('SELECT COUNT(*) as count FROM sequence_steps WHERE sequence_id = ?');
    const { count } = countStmt.get(params.sequenceId) as any;
    const stepOrder = count;

    const stmt = db.prepare(`
      INSERT INTO sequence_steps (id, sequence_id, step_order, email_template_id, delay_days, delay_hours, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    stmt.run(
      id,
      params.sequenceId,
      stepOrder,
      params.emailTemplateId,
      params.delayDays,
      params.delayHours,
      now
    );

    return this.getSequenceStep(id)!;
  }

  getSequenceStep(id: string): SequenceStep | null {
    const stmt = db.prepare('SELECT * FROM sequence_steps WHERE id = ?');
    const row = stmt.get(id) as any;

    if (!row) return null;

    return {
      id: row.id,
      sequenceId: row.sequence_id,
      stepOrder: row.step_order,
      emailTemplateId: row.email_template_id,
      delayDays: row.delay_days,
      delayHours: row.delay_hours,
      createdAt: row.created_at,
    };
  }

  getSequenceSteps(sequenceId: string): SequenceStepWithTemplate[] {
    const stmt = db.prepare(`
      SELECT ss.*, et.*
      FROM sequence_steps ss
      JOIN email_templates et ON ss.email_template_id = et.id
      WHERE ss.sequence_id = ?
      ORDER BY ss.step_order
    `);

    const rows = stmt.all(sequenceId) as any[];

    return rows.map(row => ({
      id: row.id,
      sequenceId: row.sequence_id,
      stepOrder: row.step_order,
      emailTemplateId: row.email_template_id,
      delayDays: row.delay_days,
      delayHours: row.delay_hours,
      createdAt: row.created_at,
      template: {
        id: row.email_template_id,
        name: row.name,
        subject: row.subject,
        body: row.body,
        mergeFields: row.merge_fields ? JSON.parse(row.merge_fields) : undefined,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
      },
    }));
  }

  deleteSequenceStep(id: string): boolean {
    const stmt = db.prepare('DELETE FROM sequence_steps WHERE id = ?');
    const result = stmt.run(id);
    return result.changes > 0;
  }

  // ==================== SEQUENCE CONTACTS ====================

  enrollContact(params: {
    sequenceId: string;
    attioRecordId: string;
    attioObjectType: string;
  }): SequenceContact {
    const id = randomUUID();
    const now = new Date().toISOString();

    const stmt = db.prepare(`
      INSERT INTO sequence_contacts (
        id, sequence_id, attio_record_id, attio_object_type,
        current_step, status, enrolled_at, metadata
      )
      VALUES (?, ?, ?, ?, 0, 'active', ?, '{}')
    `);

    stmt.run(
      id,
      params.sequenceId,
      params.attioRecordId,
      params.attioObjectType,
      now
    );

    return this.getSequenceContact(id)!;
  }

  getSequenceContact(id: string): SequenceContact | null {
    const stmt = db.prepare('SELECT * FROM sequence_contacts WHERE id = ?');
    const row = stmt.get(id) as any;

    if (!row) return null;

    return {
      id: row.id,
      sequenceId: row.sequence_id,
      attioRecordId: row.attio_record_id,
      attioObjectType: row.attio_object_type,
      currentStep: row.current_step,
      status: row.status,
      enrolledAt: row.enrolled_at,
      lastEmailSentAt: row.last_email_sent_at,
      nextEmailScheduledAt: row.next_email_scheduled_at,
      exitReason: row.exit_reason,
      exitedAt: row.exited_at,
      metadata: row.metadata ? JSON.parse(row.metadata) : undefined,
    };
  }

  getSequenceContacts(sequenceId: string, status?: string): SequenceContact[] {
    let query = 'SELECT * FROM sequence_contacts WHERE sequence_id = ?';
    const params: any[] = [sequenceId];

    if (status) {
      query += ' AND status = ?';
      params.push(status);
    }

    query += ' ORDER BY enrolled_at DESC';

    const stmt = db.prepare(query);
    const rows = stmt.all(...params) as any[];

    return rows.map(row => ({
      id: row.id,
      sequenceId: row.sequence_id,
      attioRecordId: row.attio_record_id,
      attioObjectType: row.attio_object_type,
      currentStep: row.current_step,
      status: row.status,
      enrolledAt: row.enrolled_at,
      lastEmailSentAt: row.last_email_sent_at,
      nextEmailScheduledAt: row.next_email_scheduled_at,
      exitReason: row.exit_reason,
      exitedAt: row.exited_at,
      metadata: row.metadata ? JSON.parse(row.metadata) : undefined,
    }));
  }

  updateSequenceContact(id: string, updates: Partial<SequenceContact>): SequenceContact | null {
    const fields: string[] = [];
    const values: any[] = [];

    if (updates.currentStep !== undefined) {
      fields.push('current_step = ?');
      values.push(updates.currentStep);
    }
    if (updates.status !== undefined) {
      fields.push('status = ?');
      values.push(updates.status);
    }
    if (updates.lastEmailSentAt !== undefined) {
      fields.push('last_email_sent_at = ?');
      values.push(updates.lastEmailSentAt);
    }
    if (updates.nextEmailScheduledAt !== undefined) {
      fields.push('next_email_scheduled_at = ?');
      values.push(updates.nextEmailScheduledAt);
    }
    if (updates.exitReason !== undefined) {
      fields.push('exit_reason = ?');
      values.push(updates.exitReason);
    }
    if (updates.exitedAt !== undefined) {
      fields.push('exited_at = ?');
      values.push(updates.exitedAt);
    }
    if (updates.metadata !== undefined) {
      fields.push('metadata = ?');
      values.push(JSON.stringify(updates.metadata));
    }

    if (fields.length === 0) return this.getSequenceContact(id);

    values.push(id);

    const stmt = db.prepare(`UPDATE sequence_contacts SET ${fields.join(', ')} WHERE id = ?`);
    stmt.run(...values);

    return this.getSequenceContact(id);
  }

  // ==================== EMAIL EVENTS ====================

  createEmailEvent(params: {
    sequenceContactId: string;
    resendEmailId?: string;
    eventType: string;
    eventData?: Record<string, any>;
  }): EmailEvent {
    const id = randomUUID();
    const now = new Date().toISOString();

    const stmt = db.prepare(`
      INSERT INTO email_events (id, sequence_contact_id, resend_email_id, event_type, event_data, created_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `);

    stmt.run(
      id,
      params.sequenceContactId,
      params.resendEmailId || null,
      params.eventType,
      params.eventData ? JSON.stringify(params.eventData) : null,
      now
    );

    return this.getEmailEvent(id)!;
  }

  getEmailEvent(id: string): EmailEvent | null {
    const stmt = db.prepare('SELECT * FROM email_events WHERE id = ?');
    const row = stmt.get(id) as any;

    if (!row) return null;

    return {
      id: row.id,
      sequenceContactId: row.sequence_contact_id,
      resendEmailId: row.resend_email_id,
      eventType: row.event_type,
      eventData: row.event_data ? JSON.parse(row.event_data) : undefined,
      createdAt: row.created_at,
    };
  }

  getEmailEvents(sequenceContactId: string): EmailEvent[] {
    const stmt = db.prepare('SELECT * FROM email_events WHERE sequence_contact_id = ? ORDER BY created_at DESC');
    const rows = stmt.all(sequenceContactId) as any[];

    return rows.map(row => ({
      id: row.id,
      sequenceContactId: row.sequence_contact_id,
      resendEmailId: row.resend_email_id,
      eventType: row.event_type,
      eventData: row.event_data ? JSON.parse(row.event_data) : undefined,
      createdAt: row.created_at,
    }));
  }

  // ==================== ATTRIBUTE CHANGES ====================

  trackAttributeChange(params: {
    attioRecordId: string;
    attributeSlug: string;
    oldValue?: string;
    newValue?: string;
  }): AttributeChange {
    const id = randomUUID();
    const now = new Date().toISOString();

    const stmt = db.prepare(`
      INSERT INTO attribute_changes (id, attio_record_id, attribute_slug, old_value, new_value, changed_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `);

    stmt.run(
      id,
      params.attioRecordId,
      params.attributeSlug,
      params.oldValue || null,
      params.newValue || null,
      now
    );

    return {
      id,
      attioRecordId: params.attioRecordId,
      attributeSlug: params.attributeSlug,
      oldValue: params.oldValue,
      newValue: params.newValue,
      changedAt: now,
    };
  }

  getAttributeChanges(attioRecordId: string, attributeSlug?: string): AttributeChange[] {
    let query = 'SELECT * FROM attribute_changes WHERE attio_record_id = ?';
    const params: any[] = [attioRecordId];

    if (attributeSlug) {
      query += ' AND attribute_slug = ?';
      params.push(attributeSlug);
    }

    query += ' ORDER BY changed_at DESC';

    const stmt = db.prepare(query);
    const rows = stmt.all(...params) as any[];

    return rows.map(row => ({
      id: row.id,
      attioRecordId: row.attio_record_id,
      attributeSlug: row.attribute_slug,
      oldValue: row.old_value,
      newValue: row.new_value,
      changedAt: row.changed_at,
    }));
  }

  // ==================== ANALYTICS ====================

  getSequenceAnalytics(sequenceId: string): SequenceAnalytics {
    // Get contact counts
    const contactStats = db.prepare(`
      SELECT
        COUNT(*) as total_enrolled,
        SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) as active_contacts,
        SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed_contacts,
        SUM(CASE WHEN status = 'exited' THEN 1 ELSE 0 END) as exited_contacts
      FROM sequence_contacts
      WHERE sequence_id = ?
    `).get(sequenceId) as any;

    // Get email event counts
    const emailStats = db.prepare(`
      SELECT
        SUM(CASE WHEN ee.event_type = 'sent' THEN 1 ELSE 0 END) as total_sent,
        SUM(CASE WHEN ee.event_type = 'delivered' THEN 1 ELSE 0 END) as delivered,
        SUM(CASE WHEN ee.event_type = 'opened' THEN 1 ELSE 0 END) as opened,
        SUM(CASE WHEN ee.event_type = 'clicked' THEN 1 ELSE 0 END) as clicked,
        SUM(CASE WHEN ee.event_type = 'replied' THEN 1 ELSE 0 END) as replied
      FROM email_events ee
      JOIN sequence_contacts sc ON ee.sequence_contact_id = sc.id
      WHERE sc.sequence_id = ?
    `).get(sequenceId) as any;

    const totalSent = emailStats.total_sent || 0;
    const delivered = emailStats.delivered || 0;
    const opened = emailStats.opened || 0;
    const clicked = emailStats.clicked || 0;
    const replied = emailStats.replied || 0;

    return {
      sequenceId,
      totalEnrolled: contactStats.total_enrolled || 0,
      activeContacts: contactStats.active_contacts || 0,
      completedContacts: contactStats.completed_contacts || 0,
      exitedContacts: contactStats.exited_contacts || 0,
      totalEmailsSent: totalSent,
      emailsDelivered: delivered,
      emailsOpened: opened,
      emailsClicked: clicked,
      emailsReplied: replied,
      openRate: delivered > 0 ? (opened / delivered) * 100 : 0,
      clickRate: delivered > 0 ? (clicked / delivered) * 100 : 0,
      replyRate: delivered > 0 ? (replied / delivered) * 100 : 0,
    };
  }
}

export const dbService = new DatabaseService();
