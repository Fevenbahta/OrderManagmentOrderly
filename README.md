# OrderFlow — Full-Stack Order Management System

A modern full-stack order management platform built with ASP.NET Core 8 Web API and React + TypeScript.

---

# Overview

OrderFlow is a scalable and production-ready order management system designed for businesses that need secure authentication, product management, order tracking, and role-based access control.

The project includes:

- ASP.NET Core 8 Web API backend
- React 18 + TypeScript frontend
- JWT Authentication
- Entity Framework Core 8
- SQLite database
- Tailwind CSS UI
- Docker support

---

# Tech Stack

| Category | Technology |
|---|---|
| Backend | ASP.NET Core 8 Web API |
| Frontend | React 18 + TypeScript |
| ORM | Entity Framework Core 8 |
| Database | SQLite |
| Authentication | JWT Bearer |
| Styling | Tailwind CSS |
| Forms | React Hook Form |
| Routing | React Router v6 |
| HTTP Client | Axios |
| Notifications | React Hot Toast |

---

# Features

## Authentication & Authorization

- JWT Authentication
- ASP.NET Core Identity
- Role-Based Access Control
- Protected API Endpoints
- Secure Password Hashing

## Product Management

- Create Products
- Update Products
- Soft Delete Products
- Product Activation/Deactivation
- Product Catalog System

## Order Management

- Create Orders
- Multiple Order Line Items
- VAT Calculation
- Auto Generated Order Numbers
- Customer Tracking
- User-Specific Orders

## Admin Features

- Full Product CRUD
- View All Orders
- Manage Products
- Admin Authorization Layer

---

# Project Structure

```bash
OrderFlow/
│
├── OrderManagement.API/
│   ├── Controllers/
│   ├── DTOs/
│   ├── Data/
│   ├── Models/
│   ├── Services/
│   ├── Migrations/
│   └── Program.cs
│
├── order-management-ui/
│   ├── src/
│   │   ├── pages/
│   │   ├── components/
│   │   ├── services/
│   │   ├── contexts/
│   │   └── types/
│   └── package.json
│
└── README.md
```

---

# Quick Start

## Prerequisites

Install the following tools before starting:

- .NET 8 SDK
- Node.js 18+
- Git

---

# Clone Repository

```bash
git clone <your-repository-url>

cd OrderFlow
```

---

# Backend Setup

## Switch to Backend Branch

```bash
git checkout Backend
```

## Navigate to API

```bash
cd OrderManagement.API
```

## Restore Dependencies

```bash
dotnet restore
```

## Apply Database Migrations

```bash
dotnet ef database update
```

## Run the Backend

```bash
dotnet run
```

Backend URL:

```bash
http://localhost:5000
```

---

# Backend Configuration

Create:

```bash
appsettings.Development.json
```

```json
{
  "ConnectionStrings": {
    "DefaultConnection": "Data Source=orderManagement.db"
  },
  "Jwt": {
    "Key": "YourSuperSecretKeyHere_Minimum32CharactersLong",
    "Issuer": "OrderManagementAPI",
    "Audience": "OrderManagementClient"
  }
}
```

---

# Default Admin Account

```text
Email: admin@ordermanagement.com
Password: Admin@123456
```

---

# Frontend Setup

## Switch to Frontend Branch

```bash
git checkout Frontend
```

## Navigate to Frontend

```bash
cd order-management-ui
```

## Install Dependencies

```bash
npm install
```

## Start Frontend Server

```bash
npm run dev
```

Frontend URL:

```bash
http://localhost:8080
```

---

# Environment Variables

Create a `.env` file:

```env
VITE_API_URL=http://localhost:5000/api
```

---

# Authentication Flow

```text
User Login/Register
        ↓
JWT Token Generated
        ↓
Frontend Stores Token
        ↓
Protected Requests Sent
        ↓
Backend Validates JWT
```

---

# Database Migrations

| Migration | Description |
|---|---|
| Initial | Users & Roles |
| Products | Product Catalog |
| Orders | Orders & Order Items |

---

# EF Core Commands

```bash
# Update Database
dotnet ef database update

# Add Migration
dotnet ef migrations add MigrationName

# Remove Last Migration
dotnet ef migrations remove

# View Migration List
dotnet ef migrations list
```

---

# Product Model

```text
Product
├── ProductName
├── Code
├── Price
├── Description
├── Unit
└── IsActive
```

---

# Order Structure

```text
Order
├── CustomerName
├── OrderDate
├── OrderNumber
├── TotalAmount
└── OrderItems[]

OrderItem
├── Product
├── Quantity
├── UnitPrice
├── VAT
└── Total
```

---

# API Endpoints

## Authentication

| Method | Endpoint |
|---|---|
| POST | /api/auth/register |
| POST | /api/auth/login |

---

## Products

| Method | Endpoint |
|---|---|
| GET | /api/products |
| GET | /api/products/all |
| GET | /api/products/{id} |
| POST | /api/products |
| PUT | /api/products/{id} |
| DELETE | /api/products/{id} |

---

## Orders

| Method | Endpoint |
|---|---|
| GET | /api/orders |
| GET | /api/orders/{id} |
| POST | /api/orders |
| PUT | /api/orders/{id} |
| DELETE | /api/orders/{id} |

---

# Branch Structure

```bash
main
├── Backend
└── Frontend
```

---

# Branch Commands

```bash
# Backend
git checkout Backend

# Frontend
git checkout Frontend

# Main
git checkout main
```

---

# Docker Support

## Backend Dockerfile

```dockerfile
FROM mcr.microsoft.com/dotnet/aspnet:8.0 AS base
WORKDIR /app
EXPOSE 80

FROM mcr.microsoft.com/dotnet/sdk:8.0 AS build
WORKDIR /src

COPY . .

RUN dotnet restore
RUN dotnet publish -c Release -o /app/publish

FROM base AS final
WORKDIR /app

COPY --from=build /app/publish .

ENTRYPOINT ["dotnet", "OrderManagement.API.dll"]
```

---

## Frontend Dockerfile

```dockerfile
FROM node:18 AS build

WORKDIR /app

COPY package*.json ./

RUN npm install

COPY . .

RUN npm run build

FROM nginx:alpine

COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
```

---

# Docker Compose

```yaml
version: '3.8'

services:
  backend:
    build: ./OrderManagement.API
    ports:
      - "5000:80"

  frontend:
    build: ./order-management-ui
    ports:
      - "8080:80"
    depends_on:
      - backend
```

---

# Production Build

## Backend

```bash
dotnet publish -c Release -o ./publish
```

## Frontend

```bash
npm run build
```

---

# Future Improvements

- Dashboard Analytics
- Email Notifications
- Inventory Tracking
- PDF Invoice Export
- Dark Mode
- Multi-Tenant Support
- Redis Caching
- Docker Compose Deployment
- CI/CD Pipeline

---



# Author

Developed using ASP.NET Core 8 and React TypeScript.
