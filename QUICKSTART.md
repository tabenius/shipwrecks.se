# Quick Start Guide - Docker Development Setup

This guide will help you set up the Swedish Shipwreck Explorer application using Docker Compose.

## Prerequisites

- [Docker](https://docs.docker.com/get-docker/) (v20.10 or later)
- [Docker Compose](https://docs.docker.com/compose/install/) (v2.0 or later)
- Git

## Quick Start

### 1. Clone the Repository

```bash
git clone https://github.com/tabenius/shipwrecks.se.git
cd shipwrecks.se
```

### 2. Create Environment File

Copy the example environment file and configure it:

```bash
cp .env.example .env
```

Edit `.env` and set your environment variables:

```env
# Database Configuration
# Full connection URL (recommended)
DATABASE_URL=postgresql://shipwrecks:your_secure_password_here@localhost:5432/shipwrecks

# Or individual components (alternative to DATABASE_URL)
POSTGRES_USER=shipwrecks
POSTGRES_PASSWORD=your_secure_password_here
POSTGRES_DB=shipwrecks
POSTGRES_PORT=5432

# Stripe Configuration (for payment features)
STRIPE_SECRET_KEY=your_stripe_secret_key
STRIPE_PUBLISHABLE_KEY=your_stripe_publishable_key
STRIPE_WEBHOOK_SECRET=your_stripe_webhook_secret

# CORS (required)
ALLOWED_ORIGINS=http://localhost:5173,http://localhost:3001

# App Configuration
APP_PORT=3001
NODE_ENV=development
DEBUG=true
```

### 3. Start the Containers

Start PostgreSQL and the application:

```bash
docker-compose up -d
```

This will:
- Pull the PostgreSQL 16 Alpine image
- Build the application container
- Create a persistent volume for the database
- Initialize the database schema
- Start both services

### 4. Verify the Setup

Check that containers are running:

```bash
docker-compose ps
```

You should see:
```
NAME                  COMMAND                  SERVICE    STATUS
shipwrecks-db         "docker-entrypoint..."   postgres   Up
shipwrecks-app        "node server/index.js"   app        Up
```

Check logs:

```bash
# All services
docker-compose logs -f

# Just the app
docker-compose logs -f app

# Just the database
docker-compose logs -f postgres
```

### 5. Access the Application

- **Application**: http://localhost:3001
- **Database**: localhost:5432 (connect with your PostgreSQL client)

## Development Workflow

### Running in Development Mode (Without Docker)

If you prefer to run the app outside Docker for faster development:

1. **Start only the database**:
   ```bash
   docker-compose up -d postgres
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Run the dev server**:
   ```bash
   npm run dev
   ```

4. **In another terminal, run the backend**:
   ```bash
   node server/index.js
   ```

### Stopping the Containers

```bash
# Stop containers (keeps data)
docker-compose stop

# Stop and remove containers (keeps data in volumes)
docker-compose down

# Stop, remove containers, and delete volumes (⚠️ deletes all data)
docker-compose down -v
```

### Viewing Logs

```bash
# View all logs
docker-compose logs

# Follow logs in real-time
docker-compose logs -f

# View logs for specific service
docker-compose logs app
docker-compose logs postgres
```

### Accessing the Database

Using Docker exec:

```bash
docker-compose exec postgres psql -U shipwrecks -d shipwrecks
```

Using a PostgreSQL client (like psql, pgAdmin, or DBeaver):
- Host: `localhost`
- Port: `5432`
- Database: `shipwrecks`
- Username: `shipwrecks`
- Password: (from your .env file)

### Rebuilding After Code Changes

If you make changes to the Dockerfile or server code:

```bash
# Rebuild and restart
docker-compose up -d --build

# Or rebuild specific service
docker-compose build app
docker-compose up -d app
```

## Database Management

### Viewing Tables

```bash
docker-compose exec postgres psql -U shipwrecks -d shipwrecks -c "\dt"
```

### Running SQL Commands

```bash
docker-compose exec postgres psql -U shipwrecks -d shipwrecks -c "SELECT COUNT(*) FROM wrecks;"
```

### Database Migrations

The database is automatically initialized with the schema when first created. Initialization scripts are in `database/init/`:

- `01-schema.sql` - Database schema
- `02-seed.sql` - Initial seed data

To re-initialize the database:

```bash
# ⚠️ This will delete all data
docker-compose down -v
docker-compose up -d
```

### Backing Up the Database

```bash
# Backup to file
docker-compose exec postgres pg_dump -U shipwrecks shipwrecks > backup.sql

# Restore from file
docker-compose exec -T postgres psql -U shipwrecks shipwrecks < backup.sql
```

## User Management

### Creating Users

Use the create-user script:

```bash
# Inside the container
docker-compose exec app node scripts/create-user.mjs

# Or locally (if running without Docker)
npm run create-user
```

Interactive mode will prompt for:
- Username
- Password (hidden input)
- Display name
- Group ID

### Verifying Passwords

```bash
docker-compose exec app node scripts/verify-password.mjs <username> <password>
```

## Importing Data

### Import CSV

```bash
# Upload via API
curl -X POST http://localhost:3001/api/import \
  -F "file=@wrecks.csv"
```

### Import GPX

```bash
curl -X POST http://localhost:3001/api/import/gpx \
  -F "file=@waypoints.gpx"
```

### Import JSON (via UI)

Navigate to http://localhost:3001 and use the Import button in the UI.

## Troubleshooting

### Database Connection Failed

Check that the database is running:
```bash
docker-compose ps postgres
```

Check database logs:
```bash
docker-compose logs postgres
```

### Port Already in Use

If port 5432 or 3001 is already in use, change it in `.env`:
```env
POSTGRES_PORT=5433
APP_PORT=3002
```

Then restart:
```bash
docker-compose down
docker-compose up -d
```

### Container Won't Start

View detailed logs:
```bash
docker-compose logs app
```

Check for missing environment variables in `.env`.

### Database Not Initialized

If tables are missing:
```bash
# Restart with fresh database
docker-compose down -v
docker-compose up -d

# Check initialization logs
docker-compose logs postgres | grep -i "init"
```

### Permission Errors

If you get permission errors with volumes:
```bash
# Fix ownership
docker-compose exec postgres chown -R postgres:postgres /var/lib/postgresql/data
```

## Health Checks

### Application Health

```bash
curl http://localhost:3001/api/health
```

### Database Health

```bash
docker-compose exec postgres pg_isready -U shipwrecks
```

## Production Deployment

For production deployment:

1. Change environment variables in `.env`:
   ```env
   NODE_ENV=production
   DEBUG=false
   POSTGRES_PASSWORD=<strong-random-password>
   ```

2. Use production-grade secrets (not in `.env` file)

3. Set up proper SSL/TLS certificates

4. Configure reverse proxy (nginx, Caddy)

5. Set up automated backups

6. Enable monitoring and logging

7. Use managed database service (AWS RDS, Google Cloud SQL, etc.) instead of containerized PostgreSQL

## Common Commands Cheat Sheet

```bash
# Start everything
docker-compose up -d

# Stop everything
docker-compose down

# View logs
docker-compose logs -f

# Restart a service
docker-compose restart app

# Execute command in container
docker-compose exec app node scripts/create-user.mjs

# Database shell
docker-compose exec postgres psql -U shipwrecks

# Rebuild and restart
docker-compose up -d --build

# Check container status
docker-compose ps

# View resource usage
docker stats
```

## Next Steps

- Read [PAYMENT_SYSTEM.md](PAYMENT_SYSTEM.md) for payment integration
- Read [AUTH_AND_CORS_SECURITY.md](AUTH_AND_CORS_SECURITY.md) for authentication
- Read [SECURITY_IMPROVEMENTS.md](SECURITY_IMPROVEMENTS.md) for security best practices
- Configure your Stripe account for payment testing

## Support

For issues or questions:
- Check existing documentation in the repository
- Review logs: `docker-compose logs -f`
- Open an issue on GitHub

---

**Happy coding! 🚀**
