# AI Job Rejection Predictor

An AI-powered application that predicts the probability of job application rejection before you apply, identifies risk factors, and provides actionable suggestions to improve your chances.

## 🎯 Features

- **Resume Upload & Parsing**: Support for PDF, DOCX, and TXT files
- **Job Description Analysis**: Paste or upload job descriptions
- **Rejection Probability Prediction**: 0-100% score with confidence level
- **Explainable AI**: See exactly why you got your score (matched/missing skills, experience gaps, keyword deficits)
- **Traffic Light Indicator**: Quick visual assessment (Green/Yellow/Red)
- **Actionable Remediation**: Concrete suggestions and rewritten resume bullets
- **Application Tracking**: Track applications and outcomes to improve predictions
- **Privacy First**: Opt-in consent for training data, data deletion on request
- **Ethical AI**: No use of protected attributes (race, gender, age, religion, disability)

## 🏗️ Architecture

### Tech Stack

- **Frontend**: React 18 + Vite + React Router + Tailwind CSS
- **Backend**: Node.js + Express + TypeScript
- **Database**: MongoDB + Mongoose
- **Parsing**: pdf-parse, mammoth
- **AI**: Pluggable AI client for LLM calls + heuristic ensemble
- **Auth**: JWT-based authentication
- **Containerization**: Docker + Docker Compose

### Project Structure

```
.
├── client/                 # React frontend
│   ├── src/
│   │   ├── pages/         # Upload, JobInput, Result, Dashboard
│   │   ├── components/    # TrafficLight, AttributionChart, BulletRewrite
│   │   ├── api/           # API client wrappers
│   │   └── App.tsx
│   └── package.json
├── server/                 # Express backend
│   ├── src/
│   │   ├── controllers/   # Request handlers
│   │   ├── routes/        # API routes
│   │   ├── models/        # Mongoose schemas
│   │   ├── services/      # Core business logic
│   │   │   ├── aiClient.ts
│   │   │   ├── resumeParser.ts
│   │   │   ├── predictor.ts
│   │   │   └── explainability.ts
│   │   ├── middleware/    # Auth, validation, rate limiting
│   │   └── app.ts
│   └── package.json
├── sample_data/           # Synthetic test data
├── scripts/               # Seed and audit scripts
├── docker-compose.yml
└── README.md
```

## 🚀 Quick Start

### Prerequisites

- Node.js 20+ and npm
- Docker and Docker Compose (for containerized setup)
- MongoDB (if running locally without Docker)

### Option 1: Docker Compose (Recommended)

```bash
# Clone the repository
git clone <repository-url>
cd AI_Job_Rejection_predictor

# Start all services
docker-compose up -d

# Seed the database with sample data
docker-compose exec server npm run seed

# Access the application
# Frontend: http://localhost:5173
# Backend API: http://localhost:5000
```

### Option 2: Local Development

```bash
# Install dependencies for both client and server
cd server && npm install
cd ../client && npm install

# Set up environment variables
cd ../server
cp .env.example .env
# Edit .env with your configuration

# Start MongoDB locally
mongod

# Start the server (from server directory)
npm run dev

# In a new terminal, start the client (from client directory)
cd ../client
npm run dev
```

## 📋 API Endpoints

### Authentication

- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user

### Resume Operations

- `POST /api/resumes` - Upload and parse resume (multipart/form-data)
- `GET /api/resumes` - Get user's resumes
- `GET /api/resumes/:id` - Get specific resume

### Prediction

- `POST /api/predict` - Predict rejection probability
  ```json
  {
    "resumeId": "string",
    "jobDescription": "string"
  }
  ```
  Returns:
  ```json
  {
    "rejectionProbability": 65,
    "confidence": 0.82,
    "riskLevel": "yellow",
    "attribution": [
      {
        "feature": "missing_skill_kubernetes",
        "weight": -0.15,
        "explanation": "Kubernetes mentioned in JD but not in resume"
      }
    ],
    "suggestions": [
      "Add a project demonstrating Kubernetes experience",
      "Highlight cloud infrastructure work"
    ]
  }
  ```

### Rewrite

- `POST /api/rewrite` - Get rewritten resume bullets
  ```json
  {
    "resumeId": "string",
    "jobDescription": "string"
  }
  ```

### Application Tracking

- `POST /api/applications` - Save application outcome
- `GET /api/applications` - List user's applications
- `GET /api/applications/:id` - Get specific application
- `PATCH /api/applications/:id` - Update application outcome

### User Data

- `DELETE /api/user/data` - Delete all user data (GDPR compliance)
- `PATCH /api/user/consent` - Update training consent

## 🧪 Testing

```bash
# Run unit tests
cd server
npm test

# Run with coverage
npm run test:coverage

# Run bias audit
npm run audit:bias
```

### Sample cURL Commands

```bash
# Register a user
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "John Doe",
    "email": "john@example.com",
    "password": "secure123"
  }'

# Login
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "john@example.com",
    "password": "secure123"
  }'

# Upload resume (save the token from login)
curl -X POST http://localhost:5000/api/resumes \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -F "resume=@/path/to/resume.pdf"

# Predict rejection probability
curl -X POST http://localhost:5000/api/predict \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "resumeId": "RESUME_ID_FROM_UPLOAD",
    "jobDescription": "We are looking for a Senior Backend Engineer with 5+ years experience in Node.js, Python, Kubernetes..."
  }'
```

## 🔒 Security & Privacy

### Data Protection

- All passwords are hashed using bcrypt
- JWT tokens for stateless authentication
- PII is sanitized before sending to external AI APIs (unless user opts in)
- Rate limiting on all endpoints (100 requests per 15 minutes)
- File upload size limits (10MB max)

### Ethical AI Principles

1. **No Protected Attributes**: The model does NOT use or infer race, gender, age, religion, sexual orientation, or disability status
2. **Explainable Predictions**: Every prediction includes feature attribution showing why the score was given
3. **User Consent**: Clear consent screen before using any data for model training
4. **Right to Delete**: Users can delete all their data at any time
5. **Truthful Rewrites**: Resume rewrites never invent facts; each rewrite includes confidence and source reference
6. **Fairness Audits**: Regular bias checks across different job families and demographics

### Compliance

- GDPR-compliant data deletion
- CCPA-compliant opt-out mechanisms
- Transparent data usage policies
- Audit logs for model predictions

## 📊 How It Works

### Prediction Pipeline

1. **Resume Parsing**: Extract text, skills, experience years from uploaded resume
2. **Job Analysis**: Parse job description, extract required skills and keywords
3. **Ensemble Scoring**:
   - **Heuristic Score**: Skill overlap ratio, keyword matching, experience gap analysis
   - **LLM Judgment**: GPT-based semantic matching and gap analysis
   - **ML Classifier** (optional): Trained on historical application outcomes
4. **Calibration**: Combine scores into calibrated 0-100 probability
5. **Attribution**: Calculate feature importance (SHAP-like) for explainability
6. **Suggestions**: Generate actionable remediation items

### Feature Attribution Examples

- `missing_skill_kubernetes`: -15% (JD requires Kubernetes, not in resume)
- `years_experience_match`: +10% (3 years matches requirement)
- `keyword_density_low`: -8% (Few JD keywords in resume)
- `education_match`: +5% (Degree matches requirements)

## 🗃️ Database Schemas

### User
```typescript
{
  name: string;
  email: string;
  passwordHash: string;
  consentForTraining: boolean;
  createdAt: Date;
}
```

### Resume
```typescript
{
  userId: ObjectId;
  filename: string;
  text: string;
  extractedSkills: string[];
  experienceYears: number;
  parsedAt: Date;
}
```

### Prediction
```typescript
{
  userId: ObjectId;
  resumeId: ObjectId;
  jobDescription: string;
  rejectionProbability: number;
  confidence: number;
  riskLevel: 'green' | 'yellow' | 'red';
  attribution: Array<{
    feature: string;
    weight: number;
    explanation: string;
  }>;
  suggestions: string[];
  createdAt: Date;
}
```

## 🎯 Roadmap

- [ ] ML classifier training from user feedback
- [ ] Resume builder integration
- [ ] Chrome extension for one-click analysis
- [ ] LinkedIn profile import
- [ ] Industry-specific models
- [ ] A/B testing for suggestions
- [ ] Mobile app (React Native)

## 🤝 Contributing

Contributions are welcome! Please read our contributing guidelines and code of conduct.

## 📄 License

MIT License - see LICENSE file for details

## ⚠️ Disclaimer

This tool provides predictions based on resume-job matching and should be used as guidance only. It cannot guarantee application outcomes. Always apply your judgment when deciding whether to apply for a position.

## 📞 Support

For issues and questions, please open a GitHub issue or contact support@example.com.
