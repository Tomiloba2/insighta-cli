# Insighta Labs+ CLI Tool

##  Table of Contents
- [Overview](#overview)
- [Prerequisites](#prerequisites)
- [Installation](#installation)
- [Configuration](#configuration)
- [Authentication](#authentication)
- [Commands Reference](#commands-reference)
  - [Authentication Commands](#authentication-commands)
  - [Profile Commands](#profile-commands)
- [Usage Examples](#usage-examples)
- [Token Management](#token-management)
- [Error Handling](#error-handling)
- [Development](#development)
- [Troubleshooting](#troubleshooting)
- [Architecture](#architecture)

---

## Overview

The Insighta Labs+ CLI is a command-line interface tool for interacting with the Insighta Labs+ Profile Intelligence System. It provides secure access to profile data with GitHub OAuth authentication, role-based access control, and a rich terminal experience.

### Key Features

- **Secure Authentication**: GitHub OAuth with PKCE (Proof Key for Code Exchange)
- **Role-Based Access**: Admin and Analyst permissions enforced server-side
- **Rich Output**: Colorized tables, loading spinners, and formatted responses
- **Token Management**: Automatic token refresh and secure local storage
- **CSV Export**: Export filtered profiles to CSV files
- **Natural Language Search**: Search profiles using plain English queries
- **Pagination Support**: Navigate through large result sets

### Technology Stack

- **Runtime**: Node.js
- **Language**: TypeScript
- **HTTP Client**: Axios
- **CLI Framework**: Commander.js
- **UI Enhancements**: Chalk (colors), Ora (spinners), Cli-table3 (tables)

---

## Prerequisites

Before installing the CLI, ensure you have:

| Requirement    | Version   | Check Command          |
| -------------- | --------- | ---------------------- |
| Node.js        | >= 18.0.0 | `node --version`       |
| npm            | >= 9.0.0  | `npm --version`        |
| Git            | Any       | `git --version`        |
| Backend Server | Running   | Access to Insighta API |

### Verify Prerequisites

```bash
# Check Node.js version
node --version  # Should output v18.0.0 or higher

# Check npm version
npm --version   # Should output 9.0.0 or higher
```

---

## Installation

### Method 1: Global Installation from Source

```bash
# Clone the repository
git clone https://github.com/tomiloba2/insighta-cli.git
cd insighta-cli

# Install dependencies
npm install

# Build TypeScript
npm run build

# Install globally
npm install -g .

# Verify installation
insighta --version
```

### Method 2: Local Development Installation

```bash
# Clone and install
git clone https://github.com/your-username/insighta-cli.git
cd insighta-cli
npm install
npm run build

# Link for global access
npm link

# Now 'insighta' command is available globally
insighta --version
```

### Method 3: Direct npm Installation (if published)

```bash
npm install -g insighta-cli
insighta --version
```

### Post-Installation Verification

After installation, the following should work:

```bash
# Check CLI is accessible
which insighta  # Should show installation path

# View help
insighta --help

# View version
insighta --version
```

**Expected output for `insighta --help`:**
```
Usage: insighta [options] [command]

Insighta Labs+ CLI - Profile Intelligence System

Options:
  -V, --version   output the version number
  -h, --help      display help for command

Commands:
  login           Login with GitHub
  logout          Logout and clear credentials
  whoami          Show current user info
  profiles        Manage profiles
  help [command]  display help for command
```

---

## Configuration

### Environment Variables

Create a `.env` file in your project root (for development) or set environment variables:

```bash
# API Endpoints
INSIGHTA_API_URL=http://localhost:3000/api
INSIGHTA_BACKEND_URL=http://localhost:3000

# Optional: Custom token storage path
INSIGHTA_CONFIG_DIR=~/.insighta
```

### Configuration Priority

1. Environment variables (highest priority)
2. `.env` file in current directory
3. Default values (`http://localhost:3000/api`)

### Verify Configuration

```bash
# Test backend connectivity
insighta login --dry-run  # Will attempt connection without full auth
```

---

## Authentication

### Login Flow

The CLI implements the OAuth 2.0 Authorization Code Flow with PKCE (Proof Key for Code Exchange):

1. **Initiate Login**:
   ```bash
   insighta login
   ```

2. **What happens behind the scenes**:
   - CLI generates a cryptographically secure `state` parameter and `code_verifier`
   - Creates a `code_challenge` using SHA-256
   - Starts a temporary local HTTP server on port 3001
   - Opens your default browser to GitHub OAuth page

3. **Complete Authentication**:
   - Authorize the application on GitHub
   - GitHub redirects to `http://localhost:3001/callback` with an authorization code
   - CLI captures the code, validates the state, and exchanges it for tokens
   - Tokens are stored securely in `~/.insighta/credentials.json`

4. **Success Message**:
   ```
   Logged in as @yourusername
   ```

### Token Storage

Tokens are stored in your home directory:

```bash
# View stored credentials
cat ~/.insighta/credentials.json
```

**Credentials file structure:**
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIs...",
  "refresh_token": "dGhpcyBpcyBhIHJlZnJlc2...",
  "user": {
    "id": "uuid-v7-here",
    "github_id": "12345678",
    "username": "yourusername",
    "email": "user@example.com",
    "avatar_url": "https://avatars.githubusercontent.com/u/...",
    "role": "analyst",
    "is_active": true,
    "last_login_at": "2024-01-15T10:30:00Z",
    "created_at": "2024-01-01T00:00:00Z"
  },
  "expires_at": 1705324800000
}
```

### Logout

```bash
# Clear stored tokens and invalidate server-side session
insighta logout
```

**Expected output:**
```
 Logged out successfully
```

### Check Authentication Status

```bash
# Display current user information
insighta whoami
```

**Output for authenticated user:**
```
Logged in as: @john_doe
Role: admin
Email: john@example.com
Status: Active
```

**Output for unauthenticated user:**
```
Not logged in. Run: insighta login
```

---

## Commands Reference

### Authentication Commands

| Command  | Description               | Example           |
| -------- | ------------------------- | ----------------- |
| `login`  | Authenticate with GitHub  | `insighta login`  |
| `logout` | Clear session and tokens  | `insighta logout` |
| `whoami` | Display current user info | `insighta whoami` |

### Profile Commands

#### `profiles list` - List Profiles with Filters

```bash
insighta profiles list [options]
```

**Options:**

| Option        | Type   | Description                           | Example             |
| ------------- | ------ | ------------------------------------- | ------------------- |
| `--gender`    | string | Filter by gender (male/female)        | `--gender male`     |
| `--country`   | string | Filter by country code (ISO 2-letter) | `--country NG`      |
| `--age-group` | string | Filter by age group                   | `--age-group adult` |
| `--min-age`   | number | Minimum age                           | `--min-age 25`      |
| `--max-age`   | number | Maximum age                           | `--max-age 40`      |
| `--sort-by`   | string | Sort field (name/age/created_at)      | `--sort-by age`     |
| `--order`     | string | Sort order (asc/desc)                 | `--order desc`      |
| `--page`      | number | Page number (default: 1)              | `--page 2`          |
| `--limit`     | number | Items per page (default: 10)          | `--limit 20`        |

**Age Groups:**
- `child`: 0-12 years
- `youth`: 13-24 years
- `adult`: 25-59 years
- `senior`: 60+ years

**Output Format:**
```
┌──────────┬──────────────────┬────────┬──────┬───────────┬──────────────┐
│ ID       │ Name             │ Gender │ Age  │ Country   │ Created At   │
├──────────┼──────────────────┼────────┼──────┼───────────┼──────────────┤
│ 123abc...│ John Doe         │ male   │ 32   │ Nigeria   │ 1/15/2024    │
│ 456def...│ Jane Smith       │ female │ 28   │ Kenya     │ 1/14/2024    │
└──────────┴──────────────────┴────────┴──────┴───────────┴──────────────┘

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Page 1 of 5 | 47 total items | 10 per page
```

#### `profiles get` - Get Single Profile

```bash
insighta profiles get <profile-id>
```

**Example:**
```bash
insighta profiles get 123e4567-e89b-12d3-a456-426614174000
```

**Output:**
```
Profile Details
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

ID:      123e4567-e89b-12d3-a456-426614174000
Name:    John Doe
Gender:  male (95%)
Age:     32 (adult)
Country: Nigeria (87%)
Created: 1/15/2024, 10:30:00 AM
```

#### `profiles search` - Natural Language Search

```bash
insighta profiles search <query> [options]
```

**Options:**

| Option    | Type   | Description    | Default |
| --------- | ------ | -------------- | ------- |
| `--page`  | number | Page number    | 1       |
| `--limit` | number | Items per page | 10      |

**Examples:**
```bash
# Simple search
insighta profiles search "young software engineers from Nigeria"

# With pagination
insighta profiles search "female doctors over 30" --page 2 --limit 5

# Geographic search
insighta profiles search "people living in Nairobi"

# Demographic search
insighta profiles search "millennials interested in technology"
```

**How search works:**
- Uses natural language processing on the backend
- Searches across name, location, and inferred attributes
- Returns semantically relevant results

#### `profiles create` - Create Profile (Admin Only)

```bash
insighta profiles create --name <name> [options]
```

**Options:**

| Option         | Type   | Required | Description          |
| -------------- | ------ | -------- | -------------------- |
| `--name`       | string | Yes      | Profile name         |
| `--gender`     | string | No       | Gender (male/female) |
| `--age`        | number | No       | Age in years         |
| `--country-id` | string | No       | ISO country code     |

**Example:**
```bash
insighta profiles create --name "Ada Lovelace" --gender female --age 36 --country-id GB
```

**Success Output:**
```
 Profile created successfully!

Profile Details
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

ID:      new-uuid-here
Name:    Ada Lovelace
Gender:  female (N/A%)
Age:     36 (adult)
Country: United Kingdom (N/A%)
Created: Just now
```

**Error for non-admin users:**
```
Failed to create profile: Forbidden - Admin access required
```

#### `profiles export` - Export to CSV

```bash
insighta profiles export [options]
```

**Options:**

| Option        | Type   | Description                          |
| ------------- | ------ | ------------------------------------ |
| `--format`    | string | Export format (only 'csv' supported) |
| `--gender`    | string | Filter by gender                     |
| `--country`   | string | Filter by country code               |
| `--age-group` | string | Filter by age group                  |
| `--min-age`   | number | Minimum age                          |
| `--max-age`   | number | Maximum age                          |

**Example:**
```bash
# Export all profiles
insighta profiles export

# Export filtered profiles
insighta profiles export --gender male --country NG --format csv

# Export with age filter
insighta profiles export --min-age 25 --max-age 40
```

**CSV Output Columns:**
```csv
id,name,gender,gender_probability,age,age_group,country_id,country_name,country_probability,created_at
123abc,John Doe,male,0.95,32,adult,NG,Nigeria,0.87,2024-01-15T10:30:00Z
```

**File naming:** `profiles_<timestamp>.csv`

**Example filename:** `profiles_2024-01-15T10-30-45-123Z.csv`

---

## Usage Examples

### Basic Workflow

```bash
# 1. Login
insighta login

# 2. View your user info
insighta whoami

# 3. List recent profiles
insighta profiles list --limit 5

# 4. Search for specific profiles
insighta profiles search "tech workers in Lagos"

# 5. Export results
insighta profiles export --country NG
```

### Admin Workflow

```bash
# 1. Login as admin
insighta login

# 2. Create a new profile
insighta profiles create --name "New User" --gender female --age 28

# 3. Verify creation
insighta profiles get <new-profile-id>

# 4. Export all data for analysis
insighta profiles export --format csv
```

### Analyst Workflow

```bash
# 1. Login (analyst role)
insighta login

# 2. Search with filters
insighta profiles list --age-group youth --sort-by age --order desc

# 3. Natural language query
insighta profiles search "experienced engineers over 30"

# 4. Export filtered results
insighta profiles export --gender male --min-age 25
```

### Pagination Examples

```bash
# First page
insighta profiles list --page 1 --limit 10

# Second page
insighta profiles list --page 2 --limit 10

# Search with pagination
insighta profiles search "developers" --page 3 --limit 20
```

### Complex Filtering

```bash
# Multiple filters
insighta profiles list \
  --gender female \
  --country KE \
  --age-group adult \
  --sort-by created_at \
  --order desc

# Age range with sorting
insighta profiles list \
  --min-age 18 \
  --max-age 35 \
  --sort-by name \
  --order asc
```

---

## Token Management

### Token Lifecycle

| Token Type    | Lifetime  | Behavior                           |
| ------------- | --------- | ---------------------------------- |
| Access Token  | 3 minutes | Short-lived, used for API requests |
| Refresh Token | 5 minutes | Used to obtain new access tokens   |

### Automatic Refresh

The CLI automatically attempts to refresh expired access tokens:

1. Before each API request, checks if token is expired
2. If expired but refresh token is valid, automatically refreshes
3. Updates stored tokens with new pair
4. Continues the original request

### Manual Refresh

If automatic refresh fails, you'll see:
```
Session expired. Please run: insighta login
```

Simply re-authenticate:
```bash
insighta login
```

### Token Storage Security

- **Location**: `~/.insighta/credentials.json`
- **Permissions**: File created with default system permissions (typically 644)
- **Clear on logout**: Tokens are removed from disk and invalidated server-side

---

## Error Handling

### Common Errors and Solutions

#### Authentication Errors

| Error                                           | Cause                           | Solution                   |
| ----------------------------------------------- | ------------------------------- | -------------------------- |
| `Not authenticated. Please run: insighta login` | No valid session                | Run `insighta login`       |
| `Session expired`                               | Tokens expired                  | Run `insighta login`       |
| `State mismatch`                                | CSRF attack detected            | Run `insighta login` again |
| `Authentication timeout`                        | Took >5 minutes to authenticate | Run `insighta login` again |

#### Permission Errors

| Error                               | Cause                         | Solution                       |
| ----------------------------------- | ----------------------------- | ------------------------------ |
| `Forbidden - Admin access required` | Non-admin trying admin action | Contact admin for role upgrade |
| `Account is deactivated`            | User account is inactive      | Contact system administrator   |

#### Network Errors

| Error              | Cause               | Solution                 |
| ------------------ | ------------------- | ------------------------ |
| `ECONNREFUSED`     | Backend not running | Start backend server     |
| `ETIMEDOUT`        | Network timeout     | Check network connection |
| `401 Unauthorized` | Invalid token       | Run `insighta login`     |

#### Rate Limiting Errors

| Error                   | Response            | Solution                        |
| ----------------------- | ------------------- | ------------------------------- |
| `429 Too Many Requests` | Rate limit exceeded | Wait 60 seconds before retrying |

**Rate Limits:**
- Auth endpoints: 10 requests/minute
- Other endpoints: 60 requests/minute per user

### Error Response Format

All errors follow a consistent format:

```json
{
  "status": "error",
  "message": "Human-readable error description"
}
```

### Debug Mode

Enable debug logging for troubleshooting:

```bash
# Set debug environment variable
DEBUG=true insighta profiles list

# Or use verbose flag (if implemented)
insighta --verbose profiles list
```

---

## Development

### Project Setup

```bash
# Clone repository
git clone https://github.com/your-username/insighta-cli.git
cd insighta-cli

# Install dependencies
npm install

# Build TypeScript
npm run build

# Run in development mode
npm run dev -- profiles list
```

### Project Structure

```
insighta-cli/
├── src/
│   ├── index.ts              # Main entry point
│   ├── commands/
│   │   ├── auth.ts           # Authentication commands
│   │   ├── profiles.ts       # Profile commands
│   │   └── index.ts
│   ├── services/
│   │   ├── api.ts            # API client with token handling
│   │   ├── auth.ts           # OAuth PKCE flow
│   │   └── storage.ts        # Token persistence
│   ├── utils/
│   │   ├── display.ts        # Table formatting
│   │   ├── loader.ts         # Loading spinners
│   │   └── errors.ts         # Error handling
│   └── types/
│       └── index.ts          # TypeScript interfaces
├── dist/                      # Compiled output
├── package.json
├── tsconfig.json
└── .env.example
```

### Development Commands

```bash
# Build TypeScript
npm run build

# Run in development (no build needed)
npm run dev -- <command>

# Watch mode for development
npm run watch  # (Add this: "watch": "tsc --watch")

# Run tests (if implemented)
npm test

# Lint code
npm run lint
```

### Adding New Commands

1. **Define command in appropriate file**:
```typescript
// src/commands/profiles.ts
profilesCommand
  .command('new-command')
  .description('Description')
  .option('--option <value>', 'Option description')
  .action(async (options) => {
    // Implementation
  });
```

2. **Add API method if needed**:
```typescript
// src/services/api.ts
async newMethod(params): Promise<Response> {
  const headers = await this.getAuthHeaders();
  return this.handleRequest(async () => {
    const response = await this.client.get('/endpoint', { headers, params });
    return response.data;
  });
}
```

3. **Build and test**:
```bash
npm run build
insighta profiles new-command
```

### Testing Locally

```bash
# Test with local backend
export INSIGHTA_API_URL=http://localhost:3000/api
npm run dev -- login

# Test with production backend
export INSIGHTA_API_URL=https://api.insighta.com/v1
npm run dev -- profiles list
```

### Creating a Release

```bash
# 1. Update version in package.json
# 2. Build
npm run build

# 3. Test globally
npm link
insighta --version

# 4. Publish to npm (if applicable)
npm publish

# 5. Create git tag
git tag v1.0.0
git push --tags
```

---

## Troubleshooting

### Installation Issues

**Problem**: `command not found: insighta` after installation

**Solutions**:
```bash
# Check npm global bin path
npm root -g

# Add to PATH (if needed)
export PATH="$PATH:$(npm root -g)/bin"

# Reinstall with sudo (if permission issues)
sudo npm install -g .
```

**Problem**: TypeScript compilation errors

**Solutions**:
```bash
# Clean and rebuild
rm -rf dist node_modules
npm install
npm run build

# Check TypeScript version
npx tsc --version
```

### Authentication Issues

**Problem**: Browser doesn't open automatically

**Solutions**:
```bash
# Copy URL manually from error message
# Or set environment variable to suppress auto-open
INSIGHTA_NO_OPEN=true insighta login
```

**Problem**: Callback server fails to start

**Solutions**:
```bash
# Check if port 3001 is in use
lsof -i :3001
kill -9 <PID>

# Use different port (if implementing)
export INSIGHTA_CALLBACK_PORT=3002
insighta login
```

### API Issues

**Problem**: Connection refused errors

**Solutions**:
```bash
# Verify backend is running
curl http://localhost:3000/health

# Check API URL configuration
echo $INSIGHTA_API_URL

# Test with explicit URL
INSIGHTA_API_URL=http://localhost:3000/api insighta profiles list
```

**Problem**: Slow responses

**Solutions**:
```bash
# Check pagination limits
insighta profiles list --limit 10

# Use filters to reduce results
insighta profiles list --country NG --limit 5
```

### Token Issues

**Problem**: "Session expired" even after recent login

**Solutions**:
```bash
# Check token expiry time in stored credentials
cat ~/.insighta/credentials.json | grep expires_at

# Verify system time is correct
date

# Re-authenticate
insighta logout
insighta login
```

---

## Architecture

### Authentication Flow

```
┌─────────┐     ┌─────────┐     ┌─────────┐     ┌─────────┐
│  CLI    │     │ Browser │     │ Backend │     │ GitHub  │
└────┬────┘     └────┬────┘     └────┬────┘     └────┬────┘
     │               │               │               │
     │ 1. Generate   │               │               │
     │ state+verifier│               │               │
     │───────────────│               │               │
     │               │               │               │
     │ 2. Start      │               │               │
     │ callback server│               │               │
     │───────────────│               │               │
     │               │               │               │
     │ 3. Open browser with         │               │
     │ code_challenge               │               │
     │─────────────────────────────>│               │
     │               │               │               │
     │               │ 4. Redirect to GitHub        │
     │               │<─────────────────────────────│
     │               │               │               │
     │               │ 5. User authorizes           │
     │               │─────────────────────────────>│
     │               │               │               │
     │ 6. Callback with code         │               │
     │<─────────────────────────────│               │
     │               │               │               │
     │ 7. Exchange code+verifier     │               │
     │──────────────────────────────>│               │
     │               │               │               │
     │               │               │ 8. Exchange    │
     │               │               │    with GitHub │
     │               │               │──────────────>│
     │               │               │               │
     │ 9. Return tokens              │               │
     │<──────────────────────────────│               │
     │               │               │               │
     │ 10. Store tokens              │               │
     │───────────────│               │               │
```

### Request Flow with Token Refresh

```
┌─────────┐                    ┌─────────┐
│  CLI    │                    │ Backend │
└────┬────┘                    └────┬────┘
     │                              │
     │ 1. API Request               │
     │ with access_token            │
     │─────────────────────────────>│
     │                              │
     │ 2. 401 Unauthorized          │
     │ (token expired)              │
     │<─────────────────────────────│
     │                              │
     │ 3. Refresh request           │
     │ with refresh_token           │
     │─────────────────────────────>│
     │                              │
     │ 4. New token pair            │
     │<─────────────────────────────│
     │                              │
     │ 5. Retry original request    │
     │ with new access_token        │
     │─────────────────────────────>│
     │                              │
     │ 6. Success response          │
     │<─────────────────────────────│
```

### Data Flow for Commands

```
Command Execution
       │
       ▼
┌──────────────┐
│ Load Tokens  │
│ from Storage │
└──────┬───────┘
       │
       ▼
┌──────────────┐     Expired      ┌──────────────┐
│ Check Token  │─────────────────>│ Auto-Refresh │
│ Expiry       │                  │   Tokens     │
└──────┬───────┘                  └──────┬───────┘
       │ Valid                            │
       ▼                                  ▼
┌──────────────┐                  ┌──────────────┐
│ Make API     │                  │ Retry with   │
│ Request      │                  │ New Token    │
└──────┬───────┘                  └──────┬───────┘
       │                                  │
       ▼                                  ▼
┌──────────────┐                  ┌──────────────┐
│ Display      │<─────────────────│ Success      │
│ Results      │                  │ Response     │
└──────────────┘                  └──────────────┘
```

### Key Design Decisions

1. **PKCE for OAuth**: Provides secure authorization for native/public clients without a client secret
2. **Short-lived tokens**: 3-minute access tokens minimize security impact of token leakage
3. **Local callback server**: Enables seamless OAuth flow without manual code copying
4. **Automatic token refresh**: Provides transparent session extension for active users
5. **Role-based filtering**: CLI hides commands users don't have permission for (backend enforces)
6. **Progressive loading**: Loading spinners improve perceived performance for network operations

---

## Support and Contact

### Getting Help

```bash
# General help
insighta --help

# Command-specific help
insighta profiles --help
insighta profiles list --help
```

### Reporting Issues

When reporting issues, include:
1. Command that failed
2. Full error output
3. Environment (OS, Node version)
4. Steps to reproduce
5. Stored credentials (redacted)

```bash
# Collect debug information
echo "Node version: $(node --version)"
echo "OS: $(uname -a)"
echo "CLI version: $(insighta --version)"
DEBUG=true insighta <command> 2>&1 | tee debug.log
```

### Useful Commands for Debugging

```bash
# Test API connectivity
curl -H "X-API-Version: 1" http://localhost:3000/api/health

# Check stored tokens
ls -la ~/.insighta/
cat ~/.insighta/credentials.json

# Clear all local data
rm -rf ~/.insighta/

# Run with debug output
NODE_DEBUG=axios insighta profiles list
```

---

## License

This project is part of the Insighta Labs+ platform. All rights reserved.

---

## Version History

| Version | Date       | Changes                               |
| ------- | ---------- | ------------------------------------- |
| 1.0.0   | 2024-01-15 | Initial release with full feature set |

---

## Quick Reference Card

```bash
# Authentication
insighta login                              # Login with GitHub
insighta logout                             # Logout
insighta whoami                             # Show current user

# List profiles
insighta profiles list                      # All profiles
insighta profiles list --gender male        # Filter by gender
insighta profiles list --country NG         # Filter by country
insighta profiles list --age-group adult    # Filter by age
insighta profiles list --min-age 25 --max-age 40  # Age range
insighta profiles list --sort-by age --order desc # Sorting
insighta profiles list --page 2 --limit 20  # Pagination

# Single profile
insighta profiles get <id>                  # Get by ID

# Search
insighta profiles search "young males from nigeria"

# Create (admin only)
insighta profiles create --name "Name"

# Export
insighta profiles export --format csv       # Export all
insighta profiles export --gender male --country NG  # Filtered export
```

---
