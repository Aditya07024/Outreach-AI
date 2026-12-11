/**
 * Extension Sync API Routes
 * 
 * Handles communication between the Chrome Extension and the backend.
 * Provides endpoints for:
 * - Receiving extracted emails from websites
 * - Listing available campaigns for the extension dropdown
 * - Creating new campaigns from the extension
 */

import { Router } from 'express';
import prisma from '../utils/prisma';
import { logger } from '../utils/logger';
import { AuthenticatedRequest } from '../middleware/auth';
import { GmailService } from '../services/gmail.service';
import { SendingEngine } from '../services/sending.engine';
import { generateEmailDraft } from '../utils/template';
import { isEmailExcluded } from '../utils/exclusion';

const router = Router();

/**
 * POST /api/extension/sync
 * Receives extracted contacts from the Chrome Extension and inserts them into a campaign.
 * If campaign has autoSendExtension enabled, automatically generates email, places contact in READY_TO_SEND queue, and triggers SendingEngine!
 */
router.post('/sync', async (req: AuthenticatedRequest, res) => {
  const userId = req.user!.id;
  const { campaignId, contacts, companyName, companyDomain, sourceUrl, excludeGmail } = req.body;

  if (!campaignId || !contacts || !Array.isArray(contacts) || contacts.length === 0) {
    return res.status(400).json({ error: 'Campaign ID and at least one contact are required.' });
  }

  try {
    // Verify campaign ownership
    const campaign = await prisma.campaign.findFirst({
      where: { id: Number(campaignId), userId }
    });

    if (!campaign) {
      return res.status(404).json({ error: 'Campaign not found or unauthorized.' });
    }

    let importedCount = 0;
    let duplicateCount = 0;
    let skippedGmailCount = 0;
    let skippedExcludedCount = 0;
    let errorCount = 0;
    const insertedContacts: any[] = [];

    const userSettings = await prisma.settings.findUnique({ where: { id: userId } });

    for (const contact of contacts) {
      const email = (contact.email || '').trim().toLowerCase();
      if (!email || !email.includes('@')) {
        errorCount++;
        continue;
      }

      // If campaign has autoRemoveGmailExtension enabled OR excludeGmail toggle is active OR userSettings.technicalFilter is active, skip personal emails (@gmail.com, @yahoo.com, etc.)
      const isPersonal = email.endsWith('@gmail.com') || email.endsWith('@googlemail.com') || email.endsWith('@yahoo.com') || email.endsWith('@hotmail.com') || email.endsWith('@outlook.com') || email.endsWith('@icloud.com');
      const shouldFilterPersonal = campaign.autoRemoveGmailExtension || Boolean(excludeGmail) || userSettings?.technicalFilter;
      if (shouldFilterPersonal && isPersonal) {
        skippedGmailCount++;
        continue;
      }

      // Check if email matches campaign or global excluded domain suffixes/emails (e.g. .sparixglobal.com, specific emails)
      const isExcluded = isEmailExcluded(email, campaign.excludedEmails) || isEmailExcluded(email, userSettings?.excludedEmails);
      if (isExcluded) {
        skippedExcludedCount++;
        continue;
      }

      // Check for duplicates within the same campaign
      const existingContact = await prisma.contact.findFirst({
        where: { campaignId: Number(campaignId), email }
      });

      if (existingContact) {
        duplicateCount++;
        continue;
      }

      // Check for duplicates across other campaigns
      const otherCampaignContact = await prisma.contact.findFirst({
        where: {
          email,
          campaignId: { not: Number(campaignId) }
        }
      });

      const duplicateStatus = otherCampaignContact ? 'PREVIOUS_CAMPAIGN' : null;

      try {
        const contactPayload = {
          email,
          firstName: contact.firstName || null,
          lastName: contact.lastName || null,
          company: contact.company || companyName || null,
          role: contact.classification || contact.role || null,
          title: contact.classification || null,
        };
        const draft = generateEmailDraft(campaign, contactPayload, userSettings);

        const created = await prisma.contact.create({
          data: {
            campaignId: Number(campaignId),
            ...contactPayload,
            linkedin: null,
            country: null,
            isTechnical: false,
            duplicateStatus,
            emailSubject: draft.subject,
            emailBody: draft.body,
            status: 'READY_TO_SEND',
          }
        });
        insertedContacts.push(created);
        importedCount++;
      } catch (createErr: any) {
        // Handle unique constraint violation gracefully
        if (createErr.code === 'P2002') {
          duplicateCount++;
        } else {
          console.error('Failed to insert extension contact:', email, createErr);
          errorCount++;
        }
      }
    }

    await logger.info(
      'EXTENSION_SYNC',
      `Extension sync from ${sourceUrl || 'unknown'}: ${importedCount} contacts added & emails auto-generated, ${duplicateCount} duplicates, ${skippedGmailCount} @gmail.com skipped, ${skippedExcludedCount} excluded domain/emails skipped, ${errorCount} errors. Company: ${companyName || 'unknown'}`
    );

    // Auto-start sending routine if autoSendExtension is enabled on this campaign
    if (campaign.autoSendExtension && insertedContacts.length > 0) {
      (async () => {
        try {
          // Trigger SendingEngine to process queue if Gmail is connected
          try {
            const gmailStatus = await GmailService.getConnectionStatus(userId);
            if (gmailStatus.connected) {
              await SendingEngine.startCampaign(campaign.id);
              await logger.info(
                'EMAIL_SENDING',
                `[AutoSend Extension] Enqueued ${insertedContacts.length} auto-drafted email(s) and auto-started sending engine for campaign "${campaign.name}"`,
                null,
                userId
              );
            } else {
              await logger.warn(
                'EMAIL_SENDING',
                `[AutoSend Extension] Auto-generated ${insertedContacts.length} email(s) in READY_TO_SEND queue, but Gmail is not connected. Connect Gmail to start sending.`,
                null,
                userId
              );
            }
          } catch (sendEngineErr: any) {
            await logger.warn(
              'EMAIL_SENDING',
              `[AutoSend Extension] Contacts enqueued in READY_TO_SEND state. SendingEngine notice: ${sendEngineErr.message || sendEngineErr}`,
              null,
              userId
            );
          }
        } catch (autoErr: any) {
          console.error('Error in extension auto-send queue routine:', autoErr);
        }
      })().catch((err) => console.error('Unhandled error in auto-send extension routine:', err));
    }

    res.json({
      success: true,
      imported: importedCount,
      duplicates: duplicateCount,
      skippedGmail: skippedGmailCount,
      skippedExcluded: skippedExcludedCount,
      errors: errorCount,
      campaignId: Number(campaignId),
      autoSendActive: Boolean(campaign.autoSendExtension),
    });
  } catch (error: any) {
    await logger.error('EXTENSION_SYNC', 'Extension sync failed', error);
    res.status(500).json({ error: error.message || 'Failed to sync contacts from extension.' });
  }
});

/**
 * GET /api/extension/campaigns
 * Returns a lightweight list of the user's campaigns for the extension dropdown.
 */
router.get('/campaigns', async (req: AuthenticatedRequest, res) => {
  try {
    const userId = req.user!.id;
    const campaigns = await prisma.campaign.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        name: true,
        status: true,
        autoSendExtension: true,
        autoRemoveGmailExtension: true,
        excludedEmails: true,
        _count: { select: { contacts: true } }
      }
    });

    res.json(campaigns.map(c => ({
      id: c.id,
      name: c.name,
      status: c.status,
      autoSendExtension: c.autoSendExtension,
      autoRemoveGmailExtension: c.autoRemoveGmailExtension,
      excludedEmails: c.excludedEmails,
      contactCount: c._count.contacts,
    })));
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to fetch campaigns.' });
  }
});

/**
 * POST /api/extension/campaigns
 * Quick-create a campaign from the extension.
 * Body: { name: string, description?: string }
 */
router.post('/campaigns', async (req: AuthenticatedRequest, res) => {
  try {
    const userId = req.user!.id;
    const { name, description } = req.body;

    if (!name) {
      return res.status(400).json({ error: 'Campaign name is required.' });
    }

    const campaign = await prisma.campaign.create({
      data: {
        name,
        description: description || `Created from Chrome Extension`,
        userId,
        templateType: 'SAVED_TEMPLATE',
        autoSendExtension: false,
        autoRemoveGmailExtension: true,
      }
    });

    await logger.info('EXTENSION_SYNC', `Campaign "${name}" created from Chrome Extension`);

    res.status(201).json({
      id: campaign.id,
      name: campaign.name,
      status: campaign.status,
      autoSendExtension: campaign.autoSendExtension,
      autoRemoveGmailExtension: campaign.autoRemoveGmailExtension,
      contactCount: 0,
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to create campaign.' });
  }
});

/**
 * GET /api/extension/status
 * Simple health check for the extension to verify API connectivity and auth.
 */
router.get('/status', async (req: AuthenticatedRequest, res) => {
  try {
    const userId = req.user!.id;
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true, role: true, paid: true }
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found.' });
    }

    res.json({
      connected: true,
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        paid: user.paid,
      }
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to check status.' });
  }
});

export default router;
