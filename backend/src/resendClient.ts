import { Resend } from 'resend';

const RESEND_API_KEY = 're_bR8k5TFf_9PwjGCTQVgF7N1hWnuVg8uvG';

export class ResendClient {
  private client: Resend;

  constructor() {
    this.client = new Resend(RESEND_API_KEY);
  }

  /**
   * Send an email using Resend
   * @param to - Recipient email address
   * @param subject - Email subject with merge fields replaced
   * @param body - Email body HTML with merge fields replaced
   * @param fromName - Sender name (optional)
   * @param fromEmail - Sender email (optional, defaults to noreply)
   * @returns Resend email ID
   */
  async sendEmail(params: {
    to: string;
    subject: string;
    body: string;
    fromName?: string;
    fromEmail?: string;
  }): Promise<{ id: string }> {
    const { to, subject, body, fromName = 'Attio Sequences', fromEmail = 'noreply@yourdomain.com' } = params;

    try {
      const result = await this.client.emails.send({
        from: `${fromName} <${fromEmail}>`,
        to: [to],
        subject,
        html: body,
      });

      if (result.error) {
        throw new Error(`Resend API error: ${result.error.message}`);
      }

      return { id: result.data!.id };
    } catch (error: any) {
      console.error('Error sending email via Resend:', error);
      throw new Error(`Failed to send email: ${error.message}`);
    }
  }

  /**
   * Replace merge fields in a template string with actual values
   * @param template - Template string with {{fieldName}} placeholders
   * @param data - Object containing field values
   * @returns String with merge fields replaced
   */
  replaceMergeFields(template: string, data: Record<string, any>): string {
    let result = template;

    // Replace {{fieldName}} with actual values
    Object.keys(data).forEach(key => {
      const regex = new RegExp(`{{\\s*${key}\\s*}}`, 'g');
      const value = data[key] ?? '';
      result = result.replace(regex, String(value));
    });

    // Remove any remaining unreplaced merge fields
    result = result.replace(/{{[^}]+}}/g, '');

    return result;
  }

  /**
   * Validate an email address format
   */
  isValidEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  /**
   * Extract merge field names from a template
   * @param template - Template string
   * @returns Array of field names found in the template
   */
  extractMergeFields(template: string): string[] {
    const regex = /{{\\s*([^}]+)\\s*}}/g;
    const fields: string[] = [];
    let match;

    while ((match = regex.exec(template)) !== null) {
      fields.push(match[1].trim());
    }

    return [...new Set(fields)]; // Remove duplicates
  }

  /**
   * Test the Resend API connection
   */
  async testConnection(): Promise<boolean> {
    try {
      // Send a test request to verify the API key works
      // We'll use the domains endpoint which doesn't actually send anything
      const result = await this.client.domains.list();
      return !result.error;
    } catch (error) {
      console.error('Resend connection test failed:', error);
      return false;
    }
  }
}

export const resendClient = new ResendClient();
