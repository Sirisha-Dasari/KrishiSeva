# AI-Powered Rural Healthcare Platform

A comprehensive healthcare platform designed for rural areas, featuring AI-powered symptom analysis, patient management, and healthcare recommendations.

## Features

- **Patient Registration & Management**: Secure patient data handling
- **AI Symptom Checker**: Intelligent symptom analysis and recommendations
- **Healthcare Dashboard**: Real-time patient monitoring
- **Telemedicine Support**: Remote consultation capabilities
- **Offline Capability**: Works in low-connectivity environments
- **Multi-language Support**: Accessible to diverse populations

## Technology Stack

- **Frontend**: React.js with Material-UI
- **Backend**: Node.js with Express
- **Database**: SQLite (for prototype)
- **AI/ML**: TensorFlow.js for client-side AI
- **Authentication**: JWT-based authentication

## Project Structure

```
healthcare/
├── frontend/          # React application
├── backend/           # Node.js API server
├── ai-models/         # AI/ML models and training scripts
├── database/          # Database schemas and migrations
├── docs/              # Documentation
└── deployment/        # Docker and deployment configs
```

## Quick Start

1. Clone the repository
2. Install dependencies: `npm run install-all`
3. Start development servers: `npm run dev`
4. Access the application at `http://localhost:3000`

## Development

### Prerequisites
- Node.js 18+
- npm or yarn
- Git

### Installation
```bash
# Install backend dependencies
cd backend && npm install

# Install frontend dependencies
cd frontend && npm install

# Install AI model dependencies
cd ai-models && npm install
```

### Running the Application
```bash
# Start backend (runs on port 5000)
npm run server

# Start frontend (runs on port 3000)
npm run client

# Start both concurrently
npm run dev
```

## API Documentation

API endpoints will be documented using Swagger UI at `/api-docs` when the server is running.

## Contributing

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Create a Pull Request

## License

This project is licensed under the MIT License.
