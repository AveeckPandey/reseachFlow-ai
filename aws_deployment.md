# AWS Production Deployment Guide

This document provides a comprehensive step-by-step guide to deploying the ResearchFlow AI application stack to Amazon Web Services (AWS) using production best practices.

---

## 1. Target Architecture

The recommended production stack utilizes serverless container orchestration and managed services:

```mermaid
graph TD
    User([User Browser]) -->|HTTPS: 443| Route53[Amazon Route 53]
    Route53 --> ALB[Application Load Balancer]
    ALB -->|Host/Path Routing| FargateFrontend[ECS Fargate: Next.js Frontend]
    ALB -->|Routing: /api/* & /ws/*| FargateBackend[ECS Fargate: FastAPI Backend]
    FargateBackend -->|Read/Write: 3306| RDS[Amazon RDS: MySQL 8.0]
    FargateBackend -->|Secrets| SecretsManager[AWS Secrets Manager]
    FargateBackend -->|Vector persistent disk| EFS[Amazon EFS / Local Ephemeral Storage]
```

* **DNS & Routing**: Amazon Route 53 routes requests to an Application Load Balancer (ALB).
* **SSL/TLS**: AWS Certificate Manager (ACM) terminates SSL at the ALB.
* **Compute**: AWS ECS Fargate runs serverless containers (Frontend and Backend) in private subnets.
* **Database**: Amazon RDS MySQL Multi-AZ manages application data.
* **Secret Storage**: AWS Secrets Manager stores API keys and credentials.
* **Docker Registry**: Amazon ECR hosts versioned container images.

---

## 2. Step-by-Step Deployment Procedure

### Step 2.1: Build and Push Docker Images to ECR

1. **Create ECR Repositories**:
   Create two private repositories in the AWS Console (or via CLI):
   ```bash
   aws ecr create-repository --repository-name researchflow-backend
   aws ecr create-repository --repository-name researchflow-frontend
   ```

2. **Authenticate Docker with ECR**:
   ```bash
   aws ecr get-login-password --region us-east-1 | docker login --username AWS --password-stdin <aws_account_id>.dkr.ecr.us-east-1.amazonaws.com
   ```

3. **Build, Tag, and Push Backend**:
   ```bash
   docker build -t researchflow-backend ./backend
   docker tag researchflow-backend:latest <aws_account_id>.dkr.ecr.us-east-1.amazonaws.com/researchflow-backend:latest
   docker push <aws_account_id>.dkr.ecr.us-east-1.amazonaws.com/researchflow-backend:latest
   ```

4. **Build, Tag, and Push Frontend**:
   *Note: Next.js reads public environment variables at build-time. Set `NEXT_PUBLIC_API_BASE_URL` to your domain address before building.*
   ```bash
   docker build --build-arg NEXT_PUBLIC_API_BASE_URL=https://api.yourdomain.com -t researchflow-frontend ./frontend
   docker tag researchflow-frontend:latest <aws_account_id>.dkr.ecr.us-east-1.amazonaws.com/researchflow-frontend:latest
   docker push <aws_account_id>.dkr.ecr.us-east-1.amazonaws.com/researchflow-frontend:latest
   ```

---

### Step 2.2: Setup Managed Database (RDS MySQL)

1. Create a MySQL database instance in **Amazon RDS**:
   - **Engine**: MySQL 8.0
   - **Templates**: Production (Multi-AZ) or Dev/Test (Single-AZ)
   - **Master Username**: `researchflow`
   - **Master Password**: Generate a secure password.
   - **VPC Security Group**: Allow inbound connections on port `3306` only from your ECS task security groups.

---

### Step 2.3: Configure Secrets and Parameters

1. Create a new secret in **AWS Secrets Manager** (e.g., `production/researchflow/secrets`):
   - `GOOGLE_API_KEY`: `<your_gemini_api_key>`
   - `SERPAPI_API_KEY`: `<your_serp_api_key>`
   - `JWT_SECRET`: `<secure_random_string>`
   - `DATABASE_URL`: `mysql+pymysql://researchflow:<password>@<rds_endpoint>:3306/researchflow`

---

### Step 2.4: Setup ECS Task Definitions

#### Backend Task Definition (Fargate)
* **Image**: `<aws_account_id>.dkr.ecr.us-east-1.amazonaws.com/researchflow-backend:latest`
* **CPU/Memory**: 0.5 vCPU / 1GB RAM
* **Port Mappings**: Container Port `8000` (TCP)
* **Environment / Secrets**:
  - Map variables `GOOGLE_API_KEY`, `SERPAPI_API_KEY`, `JWT_SECRET`, and `DATABASE_URL` from the AWS Secrets Manager secret.
  - `JWT_ALGORITHM`: `HS256`
  - `JWT_EXPIRATION_MINUTES`: `60`

#### Frontend Task Definition (Fargate)
* **Image**: `<aws_account_id>.dkr.ecr.us-east-1.amazonaws.com/researchflow-frontend:latest`
* **CPU/Memory**: 0.25 vCPU / 512MB RAM
* **Port Mappings**: Container Port `3000` (TCP)
* **Environment Variables**:
  - `NEXT_PUBLIC_API_BASE_URL`: `https://api.yourdomain.com` (or your ALB DNS name)

---

### Step 2.5: Configure Network and Load Balancer (ALB)

1. **VPC**: Setup public and private subnets across at least two Availability Zones (AZs).
2. **ALB**: Deploy an Application Load Balancer in public subnets:
   - **ACM Certificate**: Request a certificate for your domain (`*.yourdomain.com`).
   - **HTTPS Listener (443)**: Default route redirects to Frontend Target Group (port 3000).
   - **Listener Rule**: Path `/api/*` and `/auth/*` and `/ws/*` redirects to Backend Target Group (port 8000).
     - *Note: Ensure your ALB is configured to support WebSocket connections by adjusting the connection idle timeout (e.g. 3600 seconds).*
   - **HTTP Listener (80)**: Automatically redirects all HTTP traffic to HTTPS.

---

### Step 2.6: Create and Run Database Migrations

Before launching the services, create the tables in your production database:
1. Spin up a temporary ECS task or run a script from a bastion host:
   ```bash
   # inside the backend container
   python create_tables.py
   ```

---

### Step 2.7: Deploy ECS Services

1. Create the **Backend ECS Service**:
   - Run in private subnets.
   - Attach to the ALB Backend Target Group.
   - Configure health check path: `/` (returns FastAPI application status).

2. Create the **Frontend ECS Service**:
   - Run in private subnets.
   - Attach to the ALB Frontend Target Group.
   - Configure health check path: `/` (returns Next.js landing page).

---

## 3. Scale and Maintenance Operations

### Persistent Vector Storage
* ChromaDB runs in-process and writes vector documents to SQLite inside `chroma_db/`.
* For production persistence, mount an **AWS EFS (Elastic File System)** volume to the backend ECS tasks at `/app/chroma_db` to ensure search indexes survive container recycles and scaling events.

### Logs and Monitoring
* All containers should stream stdout/stderr to **Amazon CloudWatch** via `awslogs` driver.
* Create CloudWatch Alarms for CPU/Memory utilization thresholds on Fargate tasks to auto-scale task counts.
