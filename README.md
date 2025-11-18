# Smart Virtual Personal Assistant

A comprehensive full-stack web application for Aravin Consultancy built with Next.js 14, featuring AI-powered assistance, HR management, productivity tools, and secure access control.

## 🌟 Features

### 🏢 HR Support

- **Leave Balance Tracking**: Real-time view of annual, sick, and personal leave balances
- **Salary Details**: Access to salary breakdown, allowances, and deductions
- **Company Policies**: Instant access to all company policies and procedures
- **HR Queries**: AI-powered answers to common HR questions

### ⚡ Productivity Enhancement

- **Smart Meeting Scheduler**: Intelligent scheduling with conflict detection
- **Task Management**: Create, track, and manage daily tasks efficiently
- **Smart Reminders**: Never miss important deadlines with intelligent reminders
- **Meeting Notes**: Capture and organize meeting notes with AI summaries

### 🔒 Secure Access

- **Role-Based Access Control**: Different access levels for employees and administrators
- **Document Security**: Secure access to confidential documents and resources
- **Access Control**: Granular permissions for different types of content
- **Audit Trail**: Track access and changes for security compliance

### 🤖 AI Assistant

- **Natural Language Processing**: Ask questions in natural language
- **Context Awareness**: AI understands your role, permissions, and data context
- **Proactive Assistance**: Get suggestions based on work patterns
- **Smart Automation**: Automate routine tasks and queries

## 🚀 Tech Stack

- **Frontend**: Next.js 14 (App Router), TypeScript, Tailwind CSS, Framer Motion
- **Backend**: Next.js API Routes, Prisma ORM, PostgreSQL
- **Authentication**: NextAuth.js with JWT strategy
- **AI Integration**: OpenAI GPT API
- **Validation**: Zod
- **Testing**: Jest, Playwright
- **Deployment**: Docker, Docker Compose

## 📦 Installation

### Prerequisites

- Node.js 18+
- PostgreSQL database
- Gemini API key

### Quick Start

1. **Clone the repository**

   ```bash
   git clone <repository-url>
   cd smart-virtual-assistant
   ```

2. **Install dependencies**

   ```bash
   npm install
   ```

3. **Set up environment variables**

   ```bash
   cp env.example .env
   ```

   Update the `.env` file with your configuration:

   ```env
   DATABASE_URL="postgresql://username:password@localhost:5432/smart_assistant_db"
   NEXTAUTH_URL="http://localhost:3000"
   NEXTAUTH_SECRET="your-secret-key-here"
   GEMINI_API_KEY="your-gemini-api-key-here"
   GEMINI_MODEL="gemini-2.0-flash-exp"
   ```

4. **Set up the database**

   ```bash
   npx prisma generate
   npx prisma db push
   ```

5. **Run the development server**

   ```bash
   npm run dev
   ```

6. **Open your browser**
   Navigate to [http://localhost:3000](http://localhost:3000)

## 🐳 Docker Deployment

### Using Docker Compose

1. **Start the application**

   ```bash
   docker-compose up -d
   ```

2. **Run database migrations**

   ```bash
   docker-compose exec app npx prisma db push
   ```

3. **Access the application**
   Navigate to [http://localhost:3000](http://localhost:3000)

### Using Docker

1. **Build the image**

   ```bash
   docker build -t smart-assistant .
   ```

2. **Run the container**
   ```bash
   docker run -p 3000:3000 --env-file .env.local smart-assistant
   ```

## 🧪 Testing

### Unit Tests

```bash
npm test
```

### End-to-End Tests

```bash
npm run test:e2e
```

## 📁 Project Structure

```
smart-virtual-assistant/
├── app/                    # Next.js App Router
│   ├── api/               # API routes
│   │   ├── auth/          # Authentication endpoints
│   │   ├── hr/            # HR management APIs
│   │   ├── productivity/  # Productivity tools APIs
│   │   ├── secure/        # Secure access APIs
│   │   └── assistant/     # AI assistant API
│   ├── dashboard/         # Dashboard page
│   ├── features/          # Features page
│   ├── login/             # Login page
│   ├── signup/            # Signup page
│   └── page.tsx           # Home page
├── lib/                   # Utility libraries
│   ├── auth.ts           # NextAuth configuration
│   ├── prisma.ts         # Prisma client
│   └── validations.ts    # Zod schemas
├── prisma/               # Database schema and migrations
├── tests/                # Test files
├── types/                # TypeScript type definitions
└── public/               # Static assets
```

## 🔐 Authentication

The application supports two user roles:

- **Employee**: Access to personal HR data, productivity tools, and public documents
- **Admin**: Full access including confidential documents and administrative functions

### Demo Credentials

- **Employee**: `employee@aravin.com` / `password123`
- **Admin**: `admin@aravin.com` / `password123`

## 🤖 AI Assistant Usage

The AI assistant can help with:

- **HR Queries**: "What's my leave balance?", "Show my salary details"
- **Productivity**: "Schedule a meeting tomorrow at 3 PM", "Create a task for project review"
- **General Questions**: "Summarize my recent meeting notes", "What policies do I need to know?"

## 🛠️ Development

### Database Management

```bash
# Generate Prisma client
npm run db:generate

# Push schema changes
npm run db:push

# Open Prisma Studio
npm run db:studio
```

### Code Quality

```bash
# Run linter
npm run lint

# Type checking
npx tsc --noEmit
```

## 📝 API Documentation

### Authentication Endpoints

- `POST /api/auth/signup` - User registration
- `POST /api/auth/[...nextauth]` - NextAuth endpoints

### HR Endpoints

- `GET /api/hr` - Get HR data (leave balance, salary, policies)
- `POST /api/hr` - Update HR data

### Productivity Endpoints

- `GET /api/productivity` - Get tasks, reminders, meetings
- `POST /api/productivity` - Create/update tasks, reminders, meetings

### Secure Access Endpoints

- `GET /api/secure` - Get accessible documents
- `POST /api/secure` - Create/update documents

### AI Assistant Endpoints

- `POST /api/assistant` - Query the AI assistant

## 🚀 Deployment

### Environment Variables

Ensure all required environment variables are set in your production environment:

- `DATABASE_URL`: PostgreSQL connection string
- `NEXTAUTH_URL`: Your application URL
- `NEXTAUTH_SECRET`: Secret for NextAuth
- `OPENAI_API_KEY`: OpenAI API key for AI features
- `JWT_SECRET`: Secret for JWT tokens

### Production Build

```bash
npm run build
npm start
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests for new functionality
5. Submit a pull request

## 📄 License

This project is proprietary software developed for Aravin Consultancy.

## 🆘 Support

For support and questions, please contact the development team or create an issue in the repository.

---

**Smart Virtual Personal Assistant** - Transforming the Future of Work at Aravin Consultancy
