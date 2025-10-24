import { dbService } from '../db/dbService';
import { resendClient } from '../resendClient';
import { EmailTemplate, CreateEmailTemplateRequest } from '../types';

export class TemplateService {
  /**
   * Create a new email template
   */
  createTemplate(data: CreateEmailTemplateRequest): EmailTemplate {
    // Auto-detect merge fields from subject and body if not provided
    let mergeFields = data.mergeFields || [];

    if (mergeFields.length === 0) {
      const subjectFields = resendClient.extractMergeFields(data.subject);
      const bodyFields = resendClient.extractMergeFields(data.body);
      const allFields = [...new Set([...subjectFields, ...bodyFields])];

      mergeFields = allFields.map(field => ({
        attioAttributeSlug: field,
        label: field,
        defaultValue: '',
      }));
    }

    return dbService.createEmailTemplate({
      name: data.name,
      subject: data.subject,
      body: data.body,
      mergeFields,
    });
  }

  /**
   * Get a template by ID
   */
  getTemplate(id: string): EmailTemplate | null {
    return dbService.getEmailTemplate(id);
  }

  /**
   * Get all templates
   */
  getAllTemplates(): EmailTemplate[] {
    return dbService.getAllEmailTemplates();
  }

  /**
   * Update a template
   */
  updateTemplate(id: string, updates: Partial<EmailTemplate>): EmailTemplate | null {
    return dbService.updateEmailTemplate(id, updates);
  }

  /**
   * Delete a template
   */
  deleteTemplate(id: string): boolean {
    // Check if template is used in any sequences
    const allSequences = dbService.getAllSequences();
    for (const sequence of allSequences) {
      const steps = dbService.getSequenceSteps(sequence.id);
      if (steps.some(step => step.emailTemplateId === id)) {
        throw new Error('Cannot delete template that is used in a sequence');
      }
    }

    return dbService.deleteEmailTemplate(id);
  }

  /**
   * Preview a template with sample data
   */
  previewTemplate(id: string, sampleData: Record<string, any>): { subject: string; body: string } {
    const template = this.getTemplate(id);
    if (!template) {
      throw new Error('Template not found');
    }

    return {
      subject: resendClient.replaceMergeFields(template.subject, sampleData),
      body: resendClient.replaceMergeFields(template.body, sampleData),
    };
  }
}

export const templateService = new TemplateService();
