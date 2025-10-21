import express, { Request, Response } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { AttioClient } from './attioClient';
import { WorkspaceAnalyzer } from './analyzer';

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

// Start server
app.listen(PORT, () => {
  console.log(`Backend server running on http://localhost:${PORT}`);
  console.log(`API endpoints:`);
  console.log(`  - GET  /api/health`);
  console.log(`  - POST /api/validate`);
  console.log(`  - POST /api/analyze`);
});
