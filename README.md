# OrderFlow — Full-Stack Order Management System

A complete order management application with **ASP.NET Core 8 Web API** backend and **React + TypeScript** frontend.

---

## Table of Contents
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Quick Start](#quick-start)
- [Backend Setup](#backend-setup)
- [Frontend Setup](#frontend-setup)
- [Database Migrations](#database-migrations)
- [Authentication & Authorization](#authentication--authorization)
- [API Endpoints](#api-endpoints)
- [Branch Structure](#branch-structure)
- [Building for Production](#building-for-production)

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| **Backend API** | ASP.NET Core 8 Web API |
| **Authentication** | ASP.NET Core Identity + JWT Bearer |
| **ORM** | Entity Framework Core 8 |
| **Database** | SQLite (swap to SQL Server) |
| **Frontend** | React 18 + TypeScript (Vite) |
| **HTTP Client** | Axios |
| **Forms** | React Hook Form |
| **Routing** | React Router v6 |
| **Styling** | Tailwind CSS |
| **Notifications** | React Hot Toast |

---

## Project Structure
OrderManagement/
│
├── OrderManagement.API/ # ASP.NET Core backend
│ ├── Controllers/
│ │ ├── AuthController.cs
│ │ ├── ProductsController.cs
│ │ └── OrdersController.cs
│ ├── Models/
│ │ ├── AppUser.cs
│ │ ├── Product.cs
│ │ ├── Order.cs
│ │ └── OrderItem.cs
│ ├── DTOs/
│ ├── Data/
│ │ ├── ApplicationDbContext.cs
│ │ └── DbInitializer.cs
│ ├── Services/
│ │ ├── TokenService.cs
│ │ └── OrderNumberService.cs
│ ├── Migrations/
│ └── Program.cs
│
├── order-management-ui/ # React frontend
│ ├── src/
│ │ ├── pages/
│ │ │ ├── auth/
│ │ │ ├── products/
│ │ │ └── orders/
│ │ ├── components/
│ │ │ ├── ui/
│ │ │ └── layout/
│ │ ├── contexts/
│ │ ├── services/
│ │ └── types/
│ └── package.json
│
└── README.md # This file

text

---

## Quick Start

### Prerequisites

- [.NET 8 SDK](https://dotnet.microsoft.com/download/dotnet/8.0)
- [Node.js 18+](https://nodejs.org/)
- [Git](https://git-scm.com/)

### Clone & Setup


# Clone the repository
git clone <your-repo-url>
cd OrderManagement

# The repo contains two branches:
# - Backend (ASP.NET Core API)
# - Frontend (React application)
Backend Setup
bash
# Switch to Backend branch
git checkout Backend

# Navigate to API project
cd OrderManagement.API

# Restore dependencies
dotnet restore

# Apply database migrations
dotnet ef database update

# Run the API
dotnet run
The API will run at: http://localhost:5000

Configuration
Create appsettings.Development.json:

json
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
Default Admin Account (auto-seeded)

Email: admin@ordermanagement.com

Password: Admin@123456

Frontend Setup
bash
# Switch to Frontend branch
git checkout Frontend

# Navigate to UI project
cd ordermanagementui

# Install dependencies
npm install

# Start development server
npm run dev
The frontend will run at: http://localhost:8080

Environment Variables
Create .env file:

env
VITE_API_URL=http://localhost:5000/api
Database Migrations
Three migrations in order:

#	Migration	Changes
1	Initial	User and role tables
2	Products	Product catalog
3	Orders	Order and line items
Run Migrations (from Backend branch)
bash
cd OrderManagement.API

# Update to latest migration
dotnet ef database update

# Add new migration
dotnet ef migrations add MigrationName

# Remove last migration (if needed)
dotnet ef migrations remove

# View migrations
dotnet ef migrations list
Authentication & Authorization
Roles
Role	Permissions
Admin	Full CRUD on products, view all orders, delete any order
User	View active products, create orders, view own orders only
JWT Flow
User registers/logins → receives JWT token

Frontend stores token in localStorage

Token sent in Authorization: Bearer <token> header

Backend validates token for protected routes

Product Fields
ProductName — string, required

Code — string, unique, required

Price — decimal, required

Description — string, optional

Unit — string (pcs, kg, box, etc.)

Order Header Fields
UserId — FK to the creating user (auto-set)

OrderDate — auto-set on creation

OrderNumber — auto-generated (ORD-YYYYMMDD-XXXXXX)

CustomerName — required

TotalAmount — read-only, calculated from line items

Order Line Item Fields
Product — selected from product catalog

Quantity — entered by user

UnitPrice — read-only, pulled from product price

Subtotal — read-only, Quantity × UnitPrice

VAT — entered as a dollar amount

Total — read-only, Subtotal + VAT

API Endpoints
Authentication
Method	Endpoint	Description	Access
POST	/api/auth/register	Register new user	Public
POST	/api/auth/login	Login & get JWT	Public
Products
Method	Endpoint	Description	Access
GET	/api/products	Get active products	Authenticated
GET	/api/products/all	Get all products (incl. inactive)	Admin
GET	/api/products/{id}	Get product by ID	Authenticated
POST	/api/products	Create new product	Admin
PUT	/api/products/{id}	Update product	Admin
DELETE	/api/products/{id}	Soft delete product	Admin
Orders
Method	Endpoint	Description	Access
GET	/api/orders	Get orders (Admin: all, User: own)	Authenticated
GET	/api/orders/{id}	Get order by ID	Own order or Admin
POST	/api/orders	Create new order	Authenticated
PUT	/api/orders/{id}	Update order	Own order or Admin
DELETE	/api/orders/{id}	Delete order	Admin
Branch Structure
This repository uses two branches:

text
main (or master)     # This README + project overview
├── Backend          # ASP.NET Core API code (capital B)
└── Frontend         # React frontend code (capital F)
Switching between branches
bash
# Work on backend
git checkout Backend

# Work on frontend
git checkout Frontend

# Return to main
git checkout main

# See all branches
git branch -a
Building for Production
Backend Publish
bash
cd OrderManagement.API

# Publish to ./publish folder
dotnet publish -c Release -o ./publish

# Deploy ./publish folder to your hosting provider (IIS/Azure/AWS)
Frontend Build
bash
cd order-management-ui

# Create production build
npm run build

# Output will be in ./dist folder
Docker Support (Optional)
Backend Dockerfile
dockerfile
FROM mcr.microsoft.com/dotnet/aspnet:8.0 AS base
WORKDIR /app
EXPOSE 80
EXPOSE 443

FROM mcr.microsoft.com/dotnet/sdk:8.0 AS build
WORKDIR /src
COPY ["OrderManagement.API/OrderManagement.API.csproj", "OrderManagement.API/"]
RUN dotnet restore "OrderManagement.API/OrderManagement.API.csproj"
COPY . .
WORKDIR "/src/OrderManagement.API"
RUN dotnet build "OrderManagement.API.csproj" -c Release -o /app/build

FROM build AS publish
RUN dotnet publish "OrderManagement.API.csproj" -c Release -o /app/publish

FROM base AS final
WORKDIR /app
COPY --from=publish /app/publish .
ENTRYPOINT ["dotnet", "OrderManagement.API.dll"]
Frontend Dockerfile
dockerfile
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
Build and Run with Docker Compose
yaml
version: '3.8'
services:
  backend:
    build: ./OrderManagement.API
    ports:
      - "5000:80"
    environment:
      - ConnectionStrings__DefaultConnection=Data Source=orderManagement.db
      
  frontend:
    build: ./order-management-ui
    ports:
      - "8080:80"
    depends_on:
      - backend
