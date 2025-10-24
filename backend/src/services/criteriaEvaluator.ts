import { AttioClient } from '../attioClient';
import { dbService } from '../db/dbService';
import {
  CriteriaRule,
  CriteriaCondition,
  ExitCriteria,
  SequenceContact,
} from '../types';

export class CriteriaEvaluator {
  private attioClient: AttioClient;

  constructor(apiKey: string) {
    this.attioClient = new AttioClient(apiKey);
  }

  /**
   * Evaluate if a record meets the entry criteria
   */
  async evaluateEntryCriteria(
    recordId: string,
    objectType: string,
    criteria?: CriteriaRule
  ): Promise<boolean> {
    if (!criteria) {
      return true; // No criteria means always allow
    }

    const record = await this.fetchRecord(recordId, objectType);
    if (!record) {
      return false;
    }

    return this.evaluateRule(record, criteria);
  }

  /**
   * Check if a contact should exit the sequence
   */
  async checkExitCriteria(
    contact: SequenceContact,
    exitCriteria?: ExitCriteria
  ): Promise<{ shouldExit: boolean; reason?: string }> {
    if (!exitCriteria || exitCriteria.types.length === 0) {
      return { shouldExit: false };
    }

    // Check for replied to email
    if (exitCriteria.types.includes('replied_to_email')) {
      const events = dbService.getEmailEvents(contact.id);
      const hasReplied = events.some(e => e.eventType === 'replied');
      if (hasReplied) {
        return { shouldExit: true, reason: 'Replied to email' };
      }
    }

    // Check for attribute changes
    if (exitCriteria.types.includes('attribute_changed') && exitCriteria.attributeChanges) {
      for (const attrChange of exitCriteria.attributeChanges) {
        const changes = dbService.getAttributeChanges(
          contact.attioRecordId,
          attrChange.attributeSlug
        );

        // Check if there are any changes since enrollment
        const changesSinceEnrollment = changes.filter(
          c => new Date(c.changedAt) >= new Date(contact.enrolledAt)
        );

        if (changesSinceEnrollment.length > 0) {
          if (attrChange.triggerAnyChange) {
            return {
              shouldExit: true,
              reason: `Attribute ${attrChange.attributeSlug} changed`,
            };
          }

          // Check for specific value
          if (attrChange.specificValue !== undefined) {
            const hasSpecificValue = changesSinceEnrollment.some(
              c => c.newValue === String(attrChange.specificValue)
            );
            if (hasSpecificValue) {
              return {
                shouldExit: true,
                reason: `Attribute ${attrChange.attributeSlug} changed to ${attrChange.specificValue}`,
              };
            }
          }
        }
      }
    }

    // Check for goal achievement
    if (exitCriteria.types.includes('goal_achieved') && exitCriteria.goalAttributes) {
      const record = await this.fetchRecord(contact.attioRecordId, contact.attioObjectType);
      if (record) {
        for (const goal of exitCriteria.goalAttributes) {
          const value = this.getAttributeValue(record, goal.attributeSlug);
          if (this.compareValues(value, 'equals', goal.targetValue)) {
            return {
              shouldExit: true,
              reason: `Goal achieved: ${goal.attributeSlug} = ${goal.targetValue}`,
            };
          }
        }
      }
    }

    return { shouldExit: false };
  }

  /**
   * Evaluate a criteria rule against a record
   */
  private evaluateRule(record: any, rule: CriteriaRule): boolean {
    const results = rule.conditions.map(condition =>
      this.evaluateCondition(record, condition)
    );

    if (rule.logic === 'AND') {
      return results.every(r => r);
    } else {
      return results.some(r => r);
    }
  }

  /**
   * Evaluate a single condition
   */
  private evaluateCondition(record: any, condition: CriteriaCondition): boolean {
    const value = this.getAttributeValue(record, condition.attributeSlug);
    return this.compareValues(value, condition.operator, condition.value);
  }

  /**
   * Get attribute value from a record
   */
  private getAttributeValue(record: any, attributeSlug: string): any {
    // Attio records have attributes in the 'values' object
    if (record.values && record.values[attributeSlug]) {
      const attr = record.values[attributeSlug];

      // Handle different attribute types
      if (Array.isArray(attr)) {
        return attr.length > 0 ? attr[0] : null;
      }

      // Handle object values (e.g., { value: "something" })
      if (typeof attr === 'object' && attr.value !== undefined) {
        return attr.value;
      }

      return attr;
    }

    return null;
  }

  /**
   * Compare two values using an operator
   */
  private compareValues(actualValue: any, operator: string, expectedValue: any): boolean {
    switch (operator) {
      case 'equals':
        return actualValue === expectedValue;

      case 'not_equals':
        return actualValue !== expectedValue;

      case 'contains':
        if (typeof actualValue === 'string') {
          return actualValue.includes(String(expectedValue));
        }
        return false;

      case 'not_contains':
        if (typeof actualValue === 'string') {
          return !actualValue.includes(String(expectedValue));
        }
        return true;

      case 'greater_than':
        return Number(actualValue) > Number(expectedValue);

      case 'less_than':
        return Number(actualValue) < Number(expectedValue);

      case 'exists':
        return actualValue !== null && actualValue !== undefined && actualValue !== '';

      case 'not_exists':
        return actualValue === null || actualValue === undefined || actualValue === '';

      default:
        return false;
    }
  }

  /**
   * Fetch a record from Attio
   */
  private async fetchRecord(recordId: string, objectType: string): Promise<any> {
    try {
      const response = await this.attioClient.getRecord(objectType, recordId);
      return response;
    } catch (error) {
      console.error(`Failed to fetch record ${recordId}:`, error);
      return null;
    }
  }
}
