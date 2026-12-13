# 🚀 Cloud Deployment Guide

Complete guide for deploying the Churn Analyzer application to various cloud platforms.

---

## 📋 Table of Contents

1. [Prerequisites](#prerequisites)
2. [Quick Start with Docker](#quick-start-with-docker)
3. [Environment Configuration](#environment-configuration)
4. [Docker Deployment](#docker-deployment)
5. [Cloud Platform Guides](#cloud-platform-guides)
6. [Production Checklist](#production-checklist)
7. [Monitoring & Maintenance](#monitoring--maintenance)
8. [Troubleshooting](#troubleshooting)

---

## Prerequisites

### Required Software
- Docker 20.10+ and Docker Compose 2.0+
- Node.js 20+ (for local development)
- MySQL 8+ database (local or managed service)

### Required Accounts
- OpenAI API account (for AI features)
- Cloud provider account (AWS/Azure/GCP/DigitalOcean)
- Domain name (optional, for production)

---

## Quick Start with Docker

### 1. Clone and Configure

```bash
# Clone the repository
git clone <your-repo-url>
cd Churn-Analyzer

# Copy environment template
cp .env.example .env

# Edit .env with your values
nano .env  # or use your preferred editor
```

### 2. Set Required Environment Variables

```bash
# Minimum required in .env (create the database in MySQL first):
DATABASE_URL=mysql://USER:PASSWORD@HOST:3306/churn_analyzer
OPENAI_API_KEY=sk-your-openai-api-key-here
SESSION_SECRET=your-super-secret-32-character-minimum-key
```

### 3. Start with Docker Compose

```bash
# Build and start all services
docker-compose up -d

# View logs
docker-compose logs -f

# Check status
docker-compose ps
```

### 4. Access the Application

```
🌐 Application: http://localhost:5000
📊 Health Check: http://localhost:5000/api/health
🗄️ Database: localhost:3306
```

### 5. Stop Services

```bash
# Stop all services
docker-compose down

# Stop and remove volumes (⚠️ deletes data!)
docker-compose down -v
```

---

## Environment Configuration

### Critical Variables

```bash
# Database (REQUIRED; create the database in MySQL first)
DATABASE_URL=mysql://USER:PASSWORD@HOST:3306/churn_analyzer

# OpenAI API (REQUIRED for AI features)
OPENAI_API_KEY=sk-your-api-key

# Session Secret (REQUIRED for security)
SESSION_SECRET=minimum-32-character-random-string

# Application
PORT=5000
NODE_ENV=production
APP_URL=https://yourdomain.com
```

### Optional Enhancements

```bash
# Auto-Apply Threshold
AUTO_APPLY_CONFIDENCE_THRESHOLD=0.85

# Email (for retention campaigns)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASSWORD=your-app-password
EMAIL_FROM=Churn Analyzer <noreply@yourdomain.com>

# Logging
LOG_LEVEL=info

# Feature Flags
ENABLE_AI_CHATBOT=true
ENABLE_AB_TESTING=true
ENABLE_EMAIL_CAMPAIGNS=true
```

### Generating Secure Secrets

```bash
# Generate SESSION_SECRET (Linux/Mac)
openssl rand -base64 32

# Generate SESSION_SECRET (Windows PowerShell)
[Convert]::ToBase64String((1..32 | ForEach-Object { Get-Random -Maximum 256 }))
```

---

## Docker Deployment

### Build Production Image

```bash
# Build the image
docker build -t churn-analyzer:latest .

# Tag for registry
docker tag churn-analyzer:latest yourusername/churn-analyzer:latest

# Push to Docker Hub
docker push yourusername/churn-analyzer:latest
```

### Run with Docker (without compose)

```bash
# Create network
docker network create churn-network

# Run Application
docker run -d \
  --name churn-app \
  --network churn-network \
  -p 5000:5000 \
  -e DATABASE_URL=mysql://USER:PASSWORD@HOST:3306/churn_analyzer \
  -e OPENAI_API_KEY=your-api-key \
  -e SESSION_SECRET=your-secret \
  -e NODE_ENV=production \
  churn-analyzer:latest
```

---

## Cloud Platform Guides

### AWS (Elastic Beanstalk)

```bash
# Install EB CLI
pip install awsebcli

# Initialize
eb init -p docker churn-analyzer

# Create environment
eb create churn-analyzer-prod

# Set environment variables
eb setenv \
  DATABASE_URL=mysql://USER:PASSWORD@HOST:3306/churn_analyzer \
  OPENAI_API_KEY=sk-... \
  SESSION_SECRET=...

# Deploy
eb deploy

# Open application
eb open
```

### AWS (ECS Fargate)

1. **Create ECR Repository**
```bash
aws ecr create-repository --repository-name churn-analyzer
```

2. **Push Image**
```bash
# Login
aws ecr get-login-password --region us-east-1 | docker login --username AWS --password-stdin <account-id>.dkr.ecr.us-east-1.amazonaws.com

# Tag and push
docker tag churn-analyzer:latest <account-id>.dkr.ecr.us-east-1.amazonaws.com/churn-analyzer:latest
docker push <account-id>.dkr.ecr.us-east-1.amazonaws.com/churn-analyzer:latest
```

3. **Create Task Definition** (use AWS Console or CLI)
4. **Create Service** with Load Balancer
5. **Configure a managed MySQL database** and set its connection URL as `DATABASE_URL`

### Azure (Container Instances)

```bash
# Login
az login

# Create resource group
az group create --name churn-analyzer-rg --location eastus

# Create container registry
az acr create --resource-group churn-analyzer-rg --name churnanalyzer --sku Basic

# Push image
az acr build --registry churnanalyzer --image churn-analyzer:latest .

# Deploy
az container create \
  --resource-group churn-analyzer-rg \
  --name churn-analyzer \
  --image churnanalyzer.azurecr.io/churn-analyzer:latest \
  --dns-name-label churn-analyzer \
  --ports 5000 \
  --environment-variables \
    DATABASE_URL='mysql://USER:PASSWORD@HOST:3306/churn_analyzer' \
    OPENAI_API_KEY='sk-...' \
    SESSION_SECRET='...' \
    NODE_ENV=production
```

    URL-encode special characters in the database username and password. For containers, `HOST` must be reachable from the application container; `localhost` refers to the container itself.

### Google Cloud (Cloud Run)

```bash
# Set project
gcloud config set project your-project-id

# Build and push
gcloud builds submit --tag gcr.io/your-project-id/churn-analyzer

# Deploy
gcloud run deploy churn-analyzer \
  --image gcr.io/your-project-id/churn-analyzer \
  --platform managed \
  --region us-central1 \
  --allow-unauthenticated \
  --set-env-vars DATABASE_URL=mysql://USER:PASSWORD@HOST:3306/churn_analyzer,OPENAI_API_KEY=sk-...,SESSION_SECRET=...
```

### DigitalOcean (App Platform)

1. **Fork repository** to GitHub
2. **Create new App** in DigitalOcean
3. **Connect GitHub repository**
4. **Configure**: Dockerfile deployment
5. **Configure a managed MySQL database** and set its connection URL as `DATABASE_URL`
6. **Set environment variables**
7. **Deploy**

### Railway

```bash
# Install Railway CLI
npm install -g @railway/cli

# Login
railway login

# Initialize project
railway init

# Add persistent volume or storage mount (via Railway dashboard)

# Set environment variables
railway variables set OPENAI_API_KEY=sk-...
railway variables set SESSION_SECRET=...

# Deploy
railway up
```

---

## Production Checklist

### Security

- ✅ Use strong `SESSION_SECRET` (32+ characters)
- ✅ Enable HTTPS (SSL/TLS certificate)
- ✅ Set `NODE_ENV=production`
- ✅ Configure CORS properly
- ✅ Use environment variables (never hardcode secrets)
- ✅ Enable rate limiting
- ✅ Use non-root Docker user (included in Dockerfile)
- ✅ Keep dependencies updated

### Database

- ✅ Use managed database service (RDS, Cloud SQL, etc.)
- ✅ Enable automated backups
- ✅ Use connection pooling
- ✅ Set up read replicas (for high traffic)
- ✅ Monitor database performance
- ✅ Enable SSL connections

### Monitoring

- ✅ Set up health check monitoring
- ✅ Configure log aggregation (CloudWatch, Stackdriver)
- ✅ Set up alerts for errors
- ✅ Monitor API response times
- ✅ Track database query performance
- ✅ Monitor OpenAI API usage

### Performance

- ✅ Enable caching (Redis recommended)
- ✅ Use CDN for static assets
- ✅ Configure auto-scaling
- ✅ Optimize database queries
- ✅ Enable gzip compression
- ✅ Set proper cache headers

### Backup & Recovery

- ✅ Daily database backups
- ✅ Test restore procedures
- ✅ Backup uploaded files
- ✅ Document recovery process
- ✅ Version control all code

---

## Monitoring & Maintenance

### Health Checks

```bash
# Application health
curl http://your-domain.com/api/health

# Expected response:
{
  "status": "healthy",
  "timestamp": "2024-01-15T12:00:00.000Z",
  "uptime": 86400,
  "database": "connected",
  "environment": "production",
  "version": "1.0.0"
}
```

### View Logs

```bash
# Docker Compose
docker-compose logs -f app

# Docker
docker logs -f churn-app

# Kubernetes
kubectl logs -f deployment/churn-analyzer

# AWS ECS
aws logs tail /ecs/churn-analyzer --follow
```

### Database Maintenance

```bash
# Back up database
mysqldump -h HOST -P 3306 -u USER -p churn_analyzer > backup.sql

# Restore database
mysql -h HOST -P 3306 -u USER -p churn_analyzer < backup.sql

# Connect to database
mysql -h HOST -P 3306 -u USER -p churn_analyzer
```

### Update Application

```bash
# Docker Compose
git pull
docker-compose build
docker-compose up -d

# Kubernetes
kubectl set image deployment/churn-analyzer app=churn-analyzer:v2
```

---

## Troubleshooting

### Application Won't Start

```bash
# Check logs
docker-compose logs app

# Common issues:
# 1. Missing environment variables
# 2. Database connection failed
# 3. Port already in use

# Verify DATABASE_URL format
mysql://USER:PASSWORD@HOST:3306/churn_analyzer
```

### Database Connection Errors

```bash
# Test database connection
mysql -h HOST -P 3306 -u USER -p -e "SELECT 1;"

# Check if application tables were created
mysql -h HOST -P 3306 -u USER -p churn_analyzer -e "SHOW TABLES;"

# Recreate database
docker-compose down -v
docker-compose up -d
```

### OpenAI API Errors

```bash
# Test API key
curl https://api.openai.com/v1/models \
  -H "Authorization: Bearer $OPENAI_API_KEY"

# Common issues:
# 1. Invalid API key
# 2. Insufficient credits
# 3. Rate limit exceeded
```

### Port Conflicts

```bash
# Check what's using port 5000
# Linux/Mac:
lsof -i :5000

# Windows:
netstat -ano | findstr :5000

# Use different port
# In .env:
PORT=8080
APP_PORT=8080

# In docker-compose.yml:
ports:
  - "8080:5000"
```

### Performance Issues

```bash
# Check Docker resource usage
docker stats

# Check application metrics
curl http://localhost:5000/api/health

# Enable detailed logging
# In .env:
LOG_LEVEL=debug
SQL_LOGGING=true
```

---

## Scaling Considerations

### Horizontal Scaling

- Use load balancer (ALB, NGINX, HAProxy)
- Share session store (Redis)
- Use managed file storage (S3, Cloud Storage)
- Separate database server

### Vertical Scaling

- Increase container memory/CPU
- Optimize database queries
- Enable caching
- Use database read replicas

---

## Support & Resources

- **Documentation**: [Link to your docs]
- **Issues**: [GitHub Issues]
- **Email**: support@yourdomain.com
- **OpenAI**: https://platform.openai.com/docs

---

## License

[Your License Here]

---

**🎉 Your application is now cloud-ready for production deployment!**
