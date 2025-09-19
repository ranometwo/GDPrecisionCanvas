# Rule Builder Application

## Overview

A sophisticated loyalty program rule builder application that enables non-technical users to create, manage, and test complex business rules for customer engagement campaigns. The system uses a visual, drag-and-drop interface to define conditional logic and effects, with real-time testing capabilities and campaign management features.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React with TypeScript using Vite as the build tool
- **UI Library**: Radix UI components with shadcn/ui styling system
- **Styling**: Tailwind CSS with custom design tokens and CSS variables
- **State Management**: TanStack Query for server state, React hooks for local state
- **Routing**: Wouter for lightweight client-side routing
- **Form Handling**: React Hook Form with Zod validation

### Backend Architecture
- **Runtime**: Node.js with Express.js framework
- **Language**: TypeScript with ES modules
- **API Pattern**: RESTful endpoints with conventional HTTP methods
- **Middleware**: JSON parsing, URL encoding, request logging, and error handling
- **Development**: Hot reload with Vite middleware integration

### Database Layer
- **ORM**: Drizzle ORM for type-safe database operations
- **Database**: PostgreSQL with Neon serverless configuration
- **Schema Management**: Drizzle Kit for migrations and schema evolution
- **Connection**: Neon serverless driver with WebSocket support

### Rule Engine Architecture
- **Evaluation Model**: Parallel rule evaluation with short-circuiting optimization
- **Condition System**: Hierarchical condition groups with logical operators (ALL, ANY, NOT)
- **Effect System**: Dual-track effects (success and failure paths) with configurable actions
- **Formula Engine**: Mathematical expression evaluation for dynamic point calculations
- **Conflict Resolution**: Configurable policies for handling rule conflicts

### Data Models
- **Campaigns**: Container entities with versioning, timezone, and conflict policies
- **Rules**: Named units with conditions, effects, and ordering within campaigns
- **Conditions**: Nested groups and simple field-operator-value comparisons
- **Effects**: Actions like point awards, coupon creation, email sending, tier updates
- **Test Cases**: Saved test scenarios with expected results for validation

### Authentication & Authorization
- **Session Management**: PostgreSQL-backed sessions with connect-pg-simple
- **User System**: Basic username/password authentication
- **Security**: CSRF protection and secure session cookies

## External Dependencies

### Database Services
- **Neon Database**: Serverless PostgreSQL hosting with connection pooling
- **WebSocket Support**: Real-time capabilities through ws library

### UI Component Libraries
- **Radix UI**: Accessible, unstyled component primitives for complex interactions
- **Lucide React**: Consistent icon library for user interface elements
- **Embla Carousel**: Touch-friendly carousel component for template browsing

### Development Tools
- **Replit Integration**: Development environment plugins for runtime errors and debugging
- **ESBuild**: Fast JavaScript bundling for production builds
- **PostCSS**: CSS processing with Tailwind CSS integration

### Validation & Type Safety
- **Zod**: Runtime type validation and schema definition
- **Drizzle Zod**: Database schema to Zod schema generation
- **TypeScript**: Compile-time type checking across the entire stack

### Utility Libraries
- **Date-fns**: Date manipulation and formatting
- **Class Variance Authority**: Type-safe CSS class composition
- **CLSX & Tailwind Merge**: Conditional CSS class handling