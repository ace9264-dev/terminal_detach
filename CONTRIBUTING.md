# Contributing to Terminal Detach

Thank you for your interest in contributing! This project is free and open source, and community contributions are highly valued.

## Getting Started

1. Fork the repository on GitHub
2. Clone your fork locally
3. Create a new branch for your feature or fix

## Development Setup

```bash
# Clone your fork
git clone https://github.com/YOUR_USERNAME/terminal-detach.git
cd terminal-detach

# Install dependencies
npm install

# Compile TypeScript
npm run compile

# Open in VS Code and press F5 to run the extension
```

## Code Style

- Use TypeScript with strict mode enabled
- Follow existing code formatting and naming conventions
- Add JSDoc comments for public APIs
- Keep functions focused and modular

## Testing

Before submitting a PR:

```bash
npm run lint
npm run compile
npm test
```

## Submitting Changes

1. Ensure your code passes all tests and linting
2. Update `CHANGELOG.md` with your changes
3. Commit with clear, descriptive messages
4. Push to your fork and open a Pull Request

## Reporting Issues

- Use GitHub Issues for bug reports and feature requests
- Include VS Code version, OS, and steps to reproduce
- Check existing issues before creating a new one

## Code of Conduct

Be respectful, constructive, and inclusive. Harassment or discrimination of any kind will not be tolerated.
