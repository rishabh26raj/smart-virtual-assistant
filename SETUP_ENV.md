# Environment Setup Guide

## Quick Setup

1. **Copy the example file:**
   ```bash
   cp env.example .env
   ```

2. **Edit `.env` file** with your actual values:
   - `DATABASE_URL`: Your PostgreSQL connection string
   - `NEXTAUTH_SECRET`: Generate with `openssl rand -base64 32`
   - `GEMINI_API_KEY`: Get from https://makersuite.google.com/app/apikey

3. **The `.env` file is:**
   - ✅ Editable in Cursor/VS Code
   - ✅ Loaded by Next.js automatically
   - ❌ Ignored by Git (for security)

## Required Variables

| Variable | Description | Example |
|----------|-------------|---------|
| `DATABASE_URL` | PostgreSQL connection string | `postgresql://user:pass@localhost:5432/dbname` |
| `NEXTAUTH_URL` | Your app URL | `http://localhost:3000` |
| `NEXTAUTH_SECRET` | Secret for session encryption | Generate with `openssl rand -base64 32` |
| `GEMINI_API_KEY` | Google Gemini API key | Get from Google AI Studio |
| `GEMINI_MODEL` | Gemini model to use | `gemini-2.0-flash-exp` |

## Security Notes

- **Never commit `.env` to Git** (it's in `.gitignore`)
- **Never share your `.env` file** publicly
- **Use different values** for development and production
- **Rotate secrets** regularly in production

## Troubleshooting

If Cursor shows warnings about `.env`:
- The file is correctly ignored by Git (for security)
- You can still edit it in Cursor - it's not in `.cursorignore`
- If you see hover warnings, they're just informational

