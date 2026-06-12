# Publishing Guide for Terminal Detach

This guide covers everything you need to publish the Terminal Detach extension to both the **VS Code Marketplace** and **Open VSX Registry**.

---

## Table of Contents

1. [Prerequisites](#prerequisites)
2. [VS Code Marketplace Setup](#vs-code-marketplace-setup)
3. [Open VSX Registry Setup](#open-vsx-registry-setup)
4. [Publishing Steps](#publishing-steps)
5. [Automated CI/CD Publishing](#automated-cicd-publishing)
6. [Troubleshooting](#troubleshooting)

---

## Prerequisites

### Required Software

- **Node.js** 18+ ([Download](https://nodejs.org/))
- **npm** (comes with Node.js)
- **VS Code** (for testing)

### Required Accounts

- **Microsoft Account** (for VS Code Marketplace)
- **Eclipse Foundation Account** (for Open VSX Registry)
- **GitHub Account** (for repository hosting)

### Install Publishing Tools

```bash
# Install VS Code Extension Manager (vsce)
npm install -g @vscode/vsce

# Install Open VSX CLI (ovsx)
npm install -g ovsx

# Verify installations
vsce --version
ovsx --version
```

---

## VS Code Marketplace Setup

### Step 1: Create a Publisher Account

1. Go to [Azure DevOps](https://dev.azure.com/)
2. Sign in with your Microsoft account (or create one)
3. Create a new organization (e.g., `AceLozabe`)
4. Go to **User Settings** → **Personal Access Tokens**
5. Click **New Token**

### Step 2: Create a Personal Access Token (PAT)

1. **Name**: `VS Code Marketplace Publish`
2. **Organization**: `All accessible organizations`
3. **Expiration**: Set to 1 year (or your preference)
4. **Scopes**: Select **Custom defined**
   - Expand **Marketplace** → Check **Manage**
5. Click **Create**
6. **COPY THE TOKEN IMMEDIATELY** — you cannot see it again!

### Step 3: Create Your Publisher

```bash
# Login to vsce
vsce login AceLozabe

# When prompted, paste your PAT token
# You should see: "The publisher 'AceLozabe' has been successfully logged in."
```

If you haven't created the publisher yet:

```bash
# Create publisher (only needed once)
vsce create-publisher AceLozabe
# Follow prompts to set display name, email, etc.
```

---

## Open VSX Registry Setup

### Step 1: Create Eclipse Foundation Account

1. Go to [Open VSX Registry](https://open-vsx.org/)
2. Click **Sign In** → **Create Account**
3. Sign up with your GitHub account or email
4. Verify your email address

### Step 2: Create Access Token

1. Go to [Open VSX Settings](https://open-vsx.org/user-settings/tokens)
2. Click **Generate New Token**
3. **Name**: `Terminal Detach Publish`
4. Click **Generate**
5. **COPY THE TOKEN** — you cannot see it again!

### Step 3: Login to Open VSX

```bash
# Create namespace (only needed once)
ovsx create-namespace AceLozabe

# Login
ovsx login AceLozabe
# When prompted, paste your Open VSX token
```

---

## Publishing Steps

### Step 1: Prepare Your Extension

Ensure all files are in place:

```
terminal-detach/
├── package.json          ✓
├── README.md             ✓
├── CHANGELOG.md          ✓
├── LICENSE               ✓
├── images/icon.png       ✓ (128x128 minimum)
├── src/extension.ts      ✓
└── tsconfig.json         ✓
```

### Step 2: Update Version

Update the version in `package.json` following [Semantic Versioning](https://semver.org/):

```bash
# Patch: bug fixes (1.0.0 → 1.0.1)
npm version patch

# Minor: new features, backward compatible (1.0.0 → 1.1.0)
npm version minor

# Major: breaking changes (1.0.0 → 2.0.0)
npm version major
```

This automatically:
- Updates `package.json` version
- Creates a git tag (e.g., `v1.0.1`)
- Commits the change

### Step 3: Install Dependencies & Compile

```bash
npm install
npm run compile
```

### Step 4: Package the Extension

```bash
# Create .vsix file
vsce package

# This creates: terminal-detach-1.0.0.vsix
```

### Step 5: Test the Package Locally

```bash
# Install the .vsix in VS Code for testing
# VS Code → Extensions → ... → Install from VSIX
```

### Step 6: Publish to VS Code Marketplace

```bash
# Publish (uses the PAT you set up earlier)
vsce publish

# Or with explicit token
vsce publish -p YOUR_VSCODE_PAT

# For pre-release versions
vsce publish --pre-release
```

### Step 7: Publish to Open VSX Registry

```bash
# Publish to Open VSX
ovsx publish

# Or with explicit token
ovsx publish -p YOUR_OVSX_PAT

# For pre-release versions
ovsx publish --pre-release
```

### Step 8: Create GitHub Release

1. Push your version tag:
   ```bash
   git push origin main
   git push origin v1.0.0
   ```

2. Go to GitHub → your repo → **Releases** → **Draft a new release**
3. Choose tag: `v1.0.0`
4. **Release title**: `Terminal Detach v1.0.0`
5. **Description**: Copy relevant section from `CHANGELOG.md`
6. Attach the `.vsix` file
7. Click **Publish release**

---

## Automated CI/CD Publishing

This repository includes a GitHub Actions workflow that automatically publishes when you push a version tag.

### Setup Secrets

1. Go to GitHub → your repo → **Settings** → **Secrets and variables** → **Actions**
2. Click **New repository secret**

Add these secrets:

| Secret Name | Value |
|-------------|-------|
| `VSCE_PAT` | Your VS Code Marketplace Personal Access Token |
| `OVSX_PAT` | Your Open VSX Registry Access Token |

### Automated Publishing Flow

1. Update version: `npm version patch|minor|major`
2. Push tag: `git push origin v1.0.0`
3. GitHub Actions automatically:
   - Runs tests on all platforms
   - Packages the extension
   - Publishes to VS Code Marketplace
   - Publishes to Open VSX Registry
   - Creates a GitHub Release with the `.vsix`

---

## Troubleshooting

### "Publisher not found"

```bash
# Create the publisher first
vsce create-publisher AceLozabe
```

### "Token expired"

1. Generate a new PAT in Azure DevOps
2. Re-login: `vsce login AceLozabe`

### "Extension already exists"

You cannot overwrite published versions. You must bump the version:
```bash
npm version patch
vsce publish
```

### "Icon not found"

Ensure `images/icon.png` exists and is at least 128x128 pixels. Check `package.json`:
```json
"icon": "images/icon.png"
```

### "README too long"

VS Code Marketplace has a README size limit. Keep your README under ~500KB.

### Open VSX "Namespace not found"

```bash
# Claim your namespace
ovsx create-namespace AceLozabe
```

If already claimed by someone else, contact Open VSX support.

---

## Quick Reference

```bash
# Full publish cycle
npm version patch
npm install
npm run compile
vsce package
vsce publish
ovsx publish
git push origin main
git push origin v1.0.0
```

```bash
# Just package (no publish)
npm run package
```

```bash
# Just publish (already packaged)
npm run publish:marketplace
npm run publish:openvsx
```

---

## Support

For publishing issues:
- **VS Code Marketplace**: [Documentation](https://code.visualstudio.com/api/working-with-extensions/publishing-extension)
- **Open VSX**: [Documentation](https://github.com/eclipse/openvsx/wiki/Publishing-Extensions)
- **Extension Issues**: [GitHub Issues](https://github.com/AceLozabe/terminal-detach/issues)
