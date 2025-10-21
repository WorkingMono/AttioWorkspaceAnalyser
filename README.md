# Attio Workspace Analyzer

A powerful tool to analyze your Attio workspace and get actionable recommendations for cleaning up and optimizing your objects, lists, and attributes.

## Features

- **Workspace Scanning**: Automatically scans your entire Attio workspace
- **Usage Analysis**: Analyzes objects, lists, and attributes for usage patterns
- **Smart Recommendations**: Generates prioritized cleanup recommendations
- **Interactive Dashboard**: Beautiful UI to explore your workspace data
- **Export Reports**: Download analysis results as JSON

## What Gets Analyzed

### Objects
- Stale objects that haven't been updated in 6+ months
- Custom objects that may no longer be in use

### Lists
- Lists that haven't been accessed in 3+ months
- Potential duplicate lists with similar names
- Recently created lists that might overlap

### Attributes
- Objects with too many optional attributes
- Attributes with similar or confusing names
- Complex attributes (unique/multiselect) that are optional

## Getting Started

### Prerequisites

- Node.js 18 or higher
- An Attio workspace with API access
- An Attio API key with read permissions

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd AttioWorkspaceAnalyser
```

2. Install dependencies:
```bash
npm install
```

This will install dependencies for both the frontend and backend workspaces.

### Getting Your Attio API Key

1. Log in to your Attio workspace
2. Go to Settings → Developers → API
3. Create a new API key
4. Copy the key (you'll need it to run the analysis)

**Important**: Your API key is only used for the analysis and is never stored.

### Running the Application

#### Development Mode

Run both frontend and backend simultaneously:
```bash
npm run dev
```

This will start:
- Backend API server on `http://localhost:3001`
- Frontend development server on `http://localhost:5173`

Open your browser to `http://localhost:5173` to use the application.

#### Running Backend and Frontend Separately

**Backend only:**
```bash
npm run dev:backend
```

**Frontend only:**
```bash
npm run dev:frontend
```

### Production Build

Build both frontend and backend:
```bash
npm run build
```

## Project Structure

```
AttioWorkspaceAnalyser/
├── backend/                 # Backend API server
│   ├── src/
│   │   ├── index.ts        # Express server
│   │   ├── attioClient.ts  # Attio API client
│   │   ├── analyzer.ts     # Analysis engine
│   │   └── types.ts        # TypeScript types
│   ├── package.json
│   └── tsconfig.json
├── frontend/                # React frontend
│   ├── src/
│   │   ├── components/     # React components
│   │   ├── App.tsx         # Main application
│   │   ├── api.ts          # API client
│   │   ├── types.ts        # TypeScript types
│   │   └── main.tsx        # Entry point
│   ├── package.json
│   └── vite.config.ts
├── package.json             # Root package (workspace config)
└── README.md
```

## How It Works

1. **Enter API Key**: Paste your Attio API key in the web interface
2. **Scan Workspace**: The app fetches all objects, lists, and attributes from your workspace
3. **Analysis**: The analyzer examines your data for:
   - Stale or unused items
   - Duplicate or similar configurations
   - Overly complex setups
   - Data quality issues
4. **Recommendations**: Get prioritized action steps to clean up your workspace
5. **Export**: Download a detailed report for your records

## API Endpoints

### Backend API

- `GET /api/health` - Health check
- `POST /api/validate` - Validate an Attio API key
- `POST /api/analyze` - Analyze workspace (requires API key in body)

## Security

- API keys are never logged or stored
- All API calls use HTTPS to Attio
- The application runs locally on your machine
- No data is sent to third-party services

## Troubleshooting

### "Invalid API key" error
- Verify your API key has read permissions
- Check that the API key is still active in Attio
- Ensure you copied the entire key without extra spaces

### Backend connection issues
- Ensure the backend server is running on port 3001
- Check for port conflicts if 3001 is already in use
- Look at backend console logs for detailed error messages

### Analysis takes too long
- Large workspaces (100+ objects) may take 1-2 minutes
- Check your internet connection
- Verify you're not hitting Attio API rate limits

## Development

### Technologies Used

**Backend:**
- Node.js + Express
- TypeScript
- Axios (for Attio API calls)

**Frontend:**
- React 18
- TypeScript
- Vite (build tool)
- Tailwind CSS (styling)

### Adding New Recommendations

To add new recommendation types:

1. Edit `backend/src/analyzer.ts`
2. Add your analysis logic in the `WorkspaceAnalyzer` class
3. Return `CleanupRecommendation` objects with:
   - Type (object/list/attribute)
   - Severity (high/medium/low)
   - Description and action steps

## Contributing

Contributions are welcome! Please:

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Submit a pull request

## License

MIT License - see LICENSE file for details

## Support

For issues or questions:
- Open an issue on GitHub
- Check the troubleshooting section above
- Review Attio API documentation: https://developers.attio.com

## Roadmap

Future enhancements:
- [ ] Record-level analysis (check for empty records)
- [ ] Relationship mapping between objects
- [ ] Historical trend analysis
- [ ] Automated cleanup actions
- [ ] Team collaboration features
- [ ] Custom analysis rules
- [ ] CSV export for recommendations
