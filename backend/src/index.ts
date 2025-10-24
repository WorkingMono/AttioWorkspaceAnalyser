import express, { Request, Response } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { AttioClient } from './attioClient';
import { WorkspaceAnalyzer } from './analyzer';
import { templateService } from './services/templateService';
import { sequenceService } from './services/sequenceService';
import { SequenceEngine } from './services/sequenceEngine';
import './db/database'; // Initialize database

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Health check endpoint
app.get('/api/health', (req: Request, res: Response) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Validate API key endpoint
app.post('/api/validate', async (req: Request, res: Response) => {
  try {
    const { apiKey } = req.body;

    if (!apiKey) {
      return res.status(400).json({ error: 'API key is required' });
    }

    const client = new AttioClient(apiKey);
    const isValid = await client.validateApiKey();

    if (isValid) {
      res.json({ valid: true, message: 'API key is valid' });
    } else {
      res.status(401).json({ valid: false, error: 'Invalid API key' });
    }
  } catch (error) {
    console.error('Validation error:', error);
    res.status(500).json({ error: 'Failed to validate API key' });
  }
});

// Analyze workspace endpoint
app.post('/api/analyze', async (req: Request, res: Response) => {
  try {
    const { apiKey } = req.body;

    if (!apiKey) {
      return res.status(400).json({ error: 'API key is required' });
    }

    console.log('Starting workspace analysis...');

    // Initialize Attio client
    const client = new AttioClient(apiKey);

    // Validate API key first
    const isValid = await client.validateApiKey();
    if (!isValid) {
      return res.status(401).json({ error: 'Invalid API key' });
    }

    // Scan workspace
    const workspaceData = await client.scanWorkspace();

    // Analyze workspace
    const analyzer = new WorkspaceAnalyzer(workspaceData);
    const analysisResult = analyzer.analyze();

    console.log('Analysis complete');
    console.log(`- Objects: ${analysisResult.usageStats.totalObjects}`);
    console.log(`- Lists: ${analysisResult.usageStats.totalLists}`);
    console.log(`- Attributes: ${analysisResult.usageStats.totalAttributes}`);
    console.log(`- Recommendations: ${analysisResult.recommendations.length}`);

    res.json(analysisResult);
  } catch (error: any) {
    console.error('Analysis error:', error);

    if (error.response?.status === 401) {
      return res.status(401).json({ error: 'Invalid API key' });
    }

    res.status(500).json({
      error: 'Failed to analyze workspace',
      details: error.message,
    });
  }
});

// ==================== EMAIL TEMPLATE ENDPOINTS ====================

// Create email template
app.post('/api/templates', async (req: Request, res: Response) => {
  try {
    const template = templateService.createTemplate(req.body);
    res.json(template);
  } catch (error: any) {
    console.error('Error creating template:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get all templates
app.get('/api/templates', async (req: Request, res: Response) => {
  try {
    const templates = templateService.getAllTemplates();
    res.json(templates);
  } catch (error: any) {
    console.error('Error fetching templates:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get single template
app.get('/api/templates/:id', async (req: Request, res: Response) => {
  try {
    const template = templateService.getTemplate(req.params.id);
    if (!template) {
      return res.status(404).json({ error: 'Template not found' });
    }
    res.json(template);
  } catch (error: any) {
    console.error('Error fetching template:', error);
    res.status(500).json({ error: error.message });
  }
});

// Update template
app.put('/api/templates/:id', async (req: Request, res: Response) => {
  try {
    const template = templateService.updateTemplate(req.params.id, req.body);
    if (!template) {
      return res.status(404).json({ error: 'Template not found' });
    }
    res.json(template);
  } catch (error: any) {
    console.error('Error updating template:', error);
    res.status(500).json({ error: error.message });
  }
});

// Delete template
app.delete('/api/templates/:id', async (req: Request, res: Response) => {
  try {
    const success = templateService.deleteTemplate(req.params.id);
    if (!success) {
      return res.status(404).json({ error: 'Template not found' });
    }
    res.json({ success: true });
  } catch (error: any) {
    console.error('Error deleting template:', error);
    res.status(500).json({ error: error.message });
  }
});

// Preview template
app.post('/api/templates/:id/preview', async (req: Request, res: Response) => {
  try {
    const preview = templateService.previewTemplate(req.params.id, req.body);
    res.json(preview);
  } catch (error: any) {
    console.error('Error previewing template:', error);
    res.status(500).json({ error: error.message });
  }
});

// ==================== SEQUENCE ENDPOINTS ====================

// Create sequence
app.post('/api/sequences', async (req: Request, res: Response) => {
  try {
    const sequence = sequenceService.createSequence(req.body);
    res.json(sequence);
  } catch (error: any) {
    console.error('Error creating sequence:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get all sequences
app.get('/api/sequences', async (req: Request, res: Response) => {
  try {
    const sequences = sequenceService.getAllSequences();
    res.json(sequences);
  } catch (error: any) {
    console.error('Error fetching sequences:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get single sequence
app.get('/api/sequences/:id', async (req: Request, res: Response) => {
  try {
    const sequence = sequenceService.getSequenceWithSteps(req.params.id);
    if (!sequence) {
      return res.status(404).json({ error: 'Sequence not found' });
    }
    res.json(sequence);
  } catch (error: any) {
    console.error('Error fetching sequence:', error);
    res.status(500).json({ error: error.message });
  }
});

// Update sequence
app.put('/api/sequences/:id', async (req: Request, res: Response) => {
  try {
    const sequence = sequenceService.updateSequence(req.params.id, req.body);
    if (!sequence) {
      return res.status(404).json({ error: 'Sequence not found' });
    }
    res.json(sequence);
  } catch (error: any) {
    console.error('Error updating sequence:', error);
    res.status(500).json({ error: error.message });
  }
});

// Delete sequence
app.delete('/api/sequences/:id', async (req: Request, res: Response) => {
  try {
    const success = sequenceService.deleteSequence(req.params.id);
    if (!success) {
      return res.status(404).json({ error: 'Sequence not found' });
    }
    res.json({ success: true });
  } catch (error: any) {
    console.error('Error deleting sequence:', error);
    res.status(500).json({ error: error.message });
  }
});

// Activate sequence
app.post('/api/sequences/:id/activate', async (req: Request, res: Response) => {
  try {
    const sequence = sequenceService.activateSequence(req.params.id);
    res.json(sequence);
  } catch (error: any) {
    console.error('Error activating sequence:', error);
    res.status(500).json({ error: error.message });
  }
});

// Pause sequence
app.post('/api/sequences/:id/pause', async (req: Request, res: Response) => {
  try {
    const sequence = sequenceService.pauseSequence(req.params.id);
    res.json(sequence);
  } catch (error: any) {
    console.error('Error pausing sequence:', error);
    res.status(500).json({ error: error.message });
  }
});

// Add step to sequence
app.post('/api/sequences/:id/steps', async (req: Request, res: Response) => {
  try {
    const step = sequenceService.addStep(req.params.id, req.body);
    res.json(step);
  } catch (error: any) {
    console.error('Error adding step:', error);
    res.status(500).json({ error: error.message });
  }
});

// Delete step
app.delete('/api/sequences/:id/steps/:stepId', async (req: Request, res: Response) => {
  try {
    const success = sequenceService.removeStep(req.params.stepId);
    if (!success) {
      return res.status(404).json({ error: 'Step not found' });
    }
    res.json({ success: true });
  } catch (error: any) {
    console.error('Error deleting step:', error);
    res.status(500).json({ error: error.message });
  }
});

// Enroll contacts
app.post('/api/sequences/:id/enroll', async (req: Request, res: Response) => {
  try {
    const { apiKey } = req.body;
    if (!apiKey) {
      return res.status(400).json({ error: 'API key is required' });
    }

    const contacts = sequenceService.enrollContacts(req.params.id, {
      attioRecordIds: req.body.attioRecordIds,
      attioObjectType: req.body.attioObjectType,
    });
    res.json({ enrolled: contacts.length, contacts });
  } catch (error: any) {
    console.error('Error enrolling contacts:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get sequence contacts
app.get('/api/sequences/:id/contacts', async (req: Request, res: Response) => {
  try {
    const status = req.query.status as string | undefined;
    const contacts = sequenceService.getSequenceContacts(req.params.id, status);
    res.json(contacts);
  } catch (error: any) {
    console.error('Error fetching contacts:', error);
    res.status(500).json({ error: error.message });
  }
});

// Exit contact from sequence
app.post('/api/sequences/:id/contacts/:contactId/exit', async (req: Request, res: Response) => {
  try {
    const { reason } = req.body;
    const contact = sequenceService.exitContact(req.params.contactId, reason || 'Manual removal');
    res.json(contact);
  } catch (error: any) {
    console.error('Error exiting contact:', error);
    res.status(500).json({ error: error.message });
  }
});

// Pause contact
app.post('/api/sequences/:id/contacts/:contactId/pause', async (req: Request, res: Response) => {
  try {
    const contact = sequenceService.pauseContact(req.params.contactId);
    res.json(contact);
  } catch (error: any) {
    console.error('Error pausing contact:', error);
    res.status(500).json({ error: error.message });
  }
});

// Resume contact
app.post('/api/sequences/:id/contacts/:contactId/resume', async (req: Request, res: Response) => {
  try {
    const contact = sequenceService.resumeContact(req.params.contactId);
    res.json(contact);
  } catch (error: any) {
    console.error('Error resuming contact:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get sequence analytics
app.get('/api/sequences/:id/analytics', async (req: Request, res: Response) => {
  try {
    const analytics = sequenceService.getAnalytics(req.params.id);
    res.json(analytics);
  } catch (error: any) {
    console.error('Error fetching analytics:', error);
    res.status(500).json({ error: error.message });
  }
});

// Send next email manually
app.post('/api/sequences/:id/contacts/:contactId/send', async (req: Request, res: Response) => {
  try {
    const { apiKey } = req.body;
    if (!apiKey) {
      return res.status(400).json({ error: 'API key is required' });
    }

    const engine = new SequenceEngine(apiKey);
    await engine.sendNextEmail(req.params.contactId);
    res.json({ success: true, message: 'Email sent' });
  } catch (error: any) {
    console.error('Error sending email:', error);
    res.status(500).json({ error: error.message });
  }
});

// Process all sequences (for cron/manual trigger)
app.post('/api/sequences/process', async (req: Request, res: Response) => {
  try {
    const { apiKey } = req.body;
    if (!apiKey) {
      return res.status(400).json({ error: 'API key is required' });
    }

    const engine = new SequenceEngine(apiKey);
    await engine.processAllSequences();
    res.json({ success: true, message: 'All sequences processed' });
  } catch (error: any) {
    console.error('Error processing sequences:', error);
    res.status(500).json({ error: error.message });
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`Backend server running on http://localhost:${PORT}`);
  console.log(`API endpoints:`);
  console.log(`  - GET  /api/health`);
  console.log(`  - POST /api/validate`);
  console.log(`  - POST /api/analyze`);
});
