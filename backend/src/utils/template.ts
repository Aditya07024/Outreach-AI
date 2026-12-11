/**
 * Template Helper Utility
 * Replaces placeholders in email templates with contact and user setting values.
 */

export const DEFAULT_EMAIL_SUBJECT = 'Opportunities at {company} - {role} Application';
export const DEFAULT_EMAIL_BODY =
  'Hi {firstName},\n\nI have been following your engineering team at {company} and would love to express interest in the {role} role.\n\nI have attached my resume for your review. You can view my portfolio at {portfolio} and GitHub at {github}.\n\nBest regards,\n{name}';

export const DEFAULT_CANDIDATE_SETTINGS = {
  name: 'Candidate',
  github: '',
  portfolio: '',
  phone: '',
  linkedin: '',
  preferredRole: 'Software Engineer',
  location: '',
};

export function replacePlaceholders(text: string | null, contact: any, settings: any): string {
  if (!text) return '';
  let result = text;
  
  // Recruiter fields
  result = result.replace(/{firstName}/g, contact.firstName || 'Recruiter');
  result = result.replace(/{lastName}/g, contact.lastName || '');
  result = result.replace(/{company}/g, contact.company || 'your company');
  result = result.replace(/{role}/g, contact.role || contact.title || 'Software Engineer');
  result = result.replace(/{title}/g, contact.title || contact.role || 'Hiring Manager');
  result = result.replace(/{email}/g, contact.email || '');
  
  // Settings/Candidate fields
  result = result.replace(/{name}/g, settings.name || '');
  result = result.replace(/{phone}/g, settings.phone || '');
  result = result.replace(/{portfolio}/g, settings.portfolio || '');
  result = result.replace(/{github}/g, settings.github || '');
  result = result.replace(/{linkedin}/g, settings.linkedin || '');
  result = result.replace(/{preferredRole}/g, settings.preferredRole || '');
  result = result.replace(/{location}/g, settings.location || '');
  
  return result;
}

export function generateEmailDraft(
  campaign: { templateSubject?: string | null; templateBody?: string | null },
  contact: any,
  settings?: any
): { subject: string; body: string } {
  const safeSettings = settings || DEFAULT_CANDIDATE_SETTINGS;
  const subjectTemplate = campaign.templateSubject || DEFAULT_EMAIL_SUBJECT;
  const bodyTemplate = campaign.templateBody || DEFAULT_EMAIL_BODY;

  return {
    subject: replacePlaceholders(subjectTemplate, contact, safeSettings),
    body: replacePlaceholders(bodyTemplate, contact, safeSettings),
  };
}
