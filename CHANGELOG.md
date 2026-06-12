# Changelog

All notable changes to the "Terminal Detach" extension will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0] - 2024-06-12

### Added
- Initial release of Terminal Detach extension
- **Detach Terminal** - Right-click on any terminal tab to detach it into a standalone floating window
- **Attach Terminal** - Re-dock detached terminals back to the main VS Code panel
- **Toggle Terminal** - Quick keyboard shortcut (`Ctrl+Shift+D` / `Cmd+Shift+D`) to toggle detach/attach
- **Debug Console Support** - Detach the Debug Console panel into its own window
- **Session Persistence** - Running processes continue uninterrupted during detach/attach operations
- **Scroll Position Preservation** - Maintains current view position when switching between detached and attached states
- **Window State Memory** - Remembers position, size, and maximized state across VS Code restarts
- **Configurable Settings**:
  - `terminalDetach.defaultWidth` - Default detached window width (default: 800px)
  - `terminalDetach.defaultHeight` - Default detached window height (default: 500px)
  - `terminalDetach.rememberPosition` - Remember window position across restarts (default: true)
  - `terminalDetach.alwaysOnTop` - Keep windows on top (default: false)
  - `terminalDetach.windowOpacity` - Window opacity 0.5-1.0 (default: 1.0)
  - `terminalDetach.showInTaskbar` - Show in OS taskbar (default: true)
  - `terminalDetach.preserveScrollPosition` - Preserve scroll position (default: true)
  - `terminalDetach.debugConsoleSupport` - Enable debug console detach (default: true)
- **Context Menu Integration** - Right-click on terminal tabs for quick detach/attach actions
- **Command Palette Support** - All commands accessible via Command Palette (`Ctrl+Shift+P`)
- **Keyboard Shortcuts** - Default keybindings for quick toggle operations
- **Cross-Platform** - Works on Windows, macOS, and Linux
- **MIT License** - Free and open source

### Known Limitations
- Only one terminal can be detached at a time per VS Code window
- Window opacity setting may not be supported on all Linux desktop environments
- Debug console detach requires the debug console to be in editor view first
- Terminal color themes may reset to default when re-attached (processes continue unaffected)
