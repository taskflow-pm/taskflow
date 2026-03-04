# Contributing to TaskFlow

Thank you for your interest in contributing to TaskFlow! This guide will help you get started.

## Table of Contents

- [Code of Conduct](#code-of-conduct)
- [Getting Started](#getting-started)
- [Development Setup](#development-setup)
- [Making Changes](#making-changes)
- [Pull Request Process](#pull-request-process)
- [Coding Standards](#coding-standards)
- [Reporting Bugs](#reporting-bugs)
- [Requesting Features](#requesting-features)

## Code of Conduct

This project follows the [Contributor Covenant Code of Conduct](CODE_OF_CONDUCT.md). By participating, you are expected to uphold this code. Please report unacceptable behavior by opening an issue.

## Getting Started

1. **Fork the repository** on GitHub
2. **Clone your fork** locally:
   ```bash
   git clone https://github.com/YOUR_USERNAME/taskflow.git
   cd taskflow
   ```
3. **Add the upstream remote**:
   ```bash
   git remote add upstream https://github.com/taskflow-pm/taskflow.git
   ```

## Development Setup

### Prerequisites

- Node.js 18+
- PostgreSQL database
- npm

### Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Copy and configure environment variables:
   ```bash
   cp .env.example .env
   ```
   At minimum, you need `DATABASE_URL`, `AUTH_SECRET`, and `NEXTAUTH_URL`. See the [README](README.md#environment-variables) for details.

3. Push the database schema:
   ```bash
   npx prisma db push
   ```

4. Start the dev server:
   ```bash
   npm run dev
   ```

5. Open [http://localhost:3000](http://localhost:3000)

### Useful Commands

| Command | Description |
|---------|-------------|
| `npm run dev` | Start dev server |
| `npm run build` | Production build (catches type errors) |
| `npm run lint` | Run ESLint |
| `npx prisma studio` | Visual database browser |
| `npx prisma db push` | Push schema changes |

## Making Changes

1. **Create a branch** from `main`:
   ```bash
   git checkout -b feat/your-feature-name
   ```

   Use prefixes: `feat/`, `fix/`, `docs/`, `refactor/`, `chore/`

2. **Make your changes** — keep commits focused and atomic

3. **Test your changes**:
   - Run `npm run build` to check for type errors
   - Test the affected feature manually in the browser
   - Check mobile responsiveness (the app should work at 375px width)

4. **Commit with a clear message**:
   ```bash
   git commit -m "feat: add task priority filtering"
   ```

   Follow [Conventional Commits](https://www.conventionalcommits.org/):
   - `feat:` — new feature
   - `fix:` — bug fix
   - `docs:` — documentation changes
   - `refactor:` — code changes that don't add features or fix bugs
   - `chore:` — maintenance tasks

## Pull Request Process

1. **Push your branch**:
   ```bash
   git push origin feat/your-feature-name
   ```

2. **Open a Pull Request** against `main` on GitHub

3. **Fill in the PR template** with:
   - A clear description of what changed and why
   - Screenshots for UI changes
   - Steps to test the changes

4. **Address review feedback** — maintainers may request changes

5. **Merge** — once approved, a maintainer will merge your PR

### PR Guidelines

- Keep PRs focused — one feature or fix per PR
- Update documentation if your change affects the setup or usage
- Don't include unrelated changes (formatting, refactoring) in feature PRs
- Make sure `npm run build` passes before submitting

## Coding Standards

### General

- **TypeScript** — all new code should be fully typed, avoid `any`
- **Functional components** — use React function components with hooks
- **Server components by default** — only add `"use client"` when needed (state, effects, browser APIs)

### File Organization

- **Pages** go in `src/app/` following Next.js App Router conventions
- **API routes** go in `src/app/api/`
- **Reusable UI components** go in `src/components/ui/`
- **Feature components** go in `src/components/`
- **Hooks** go in `src/hooks/`
- **Utilities** go in `src/lib/`

### Styling

- Use **Tailwind CSS** utility classes
- Use the project's **design tokens** (e.g., `bg-primary`, `text-muted-foreground`, `border-border`)
- Follow the existing responsive patterns: `sm:`, `md:`, `lg:` breakpoints
- Mobile-first approach

### Database

- Define schema changes in `prisma/schema.prisma`
- Run `npx prisma db push` to apply changes during development
- All API routes should validate the session before performing operations

### Data Fetching

- Use **SWR** hooks for client-side data fetching
- Implement **optimistic updates** where appropriate for better UX
- Add proper error handling and loading states

## Reporting Bugs

Open a [GitHub issue](https://github.com/taskflow-pm/taskflow/issues/new) with:

- A clear title describing the bug
- Steps to reproduce
- Expected vs. actual behavior
- Browser and OS info
- Screenshots if applicable

## Requesting Features

Open a [GitHub issue](https://github.com/taskflow-pm/taskflow/issues/new) or [start a discussion](https://github.com/taskflow-pm/taskflow/discussions) with:

- A clear description of the feature
- The problem it solves
- Any mockups or examples from other tools

---

Thank you for helping make TaskFlow better!
