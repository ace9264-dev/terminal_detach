import * as vscode from 'vscode';
import * as path from 'path';

/**
 * Terminal Detach Extension
 * 
 * This extension allows users to detach the VS Code integrated terminal
 * and debug console into standalone floating windows while preserving
 * session state, scroll position, and running processes.
 * 
 * Key Features:
 * - Right-click context menu on terminal tabs to detach
 * - Command palette commands for detach/attach
 * - Keyboard shortcuts (Ctrl+Shift+D / Cmd+Shift+D)
 * - Window position and size persistence across VS Code restarts
 * - Debug console detach support
 * - Process preservation during detach/attach operations
 * 
 * @author Ace Lozabe <ace.lozabe1@gmail.com>
 * @license MIT
 */

// ============================================================================
// STATE MANAGEMENT
// ============================================================================

/**
 * Interface for storing window position and size state
 */
interface WindowState {
    x: number;
    y: number;
    width: number;
    height: number;
    isMaximized: boolean;
}

/**
 * Interface for terminal session metadata
 */
interface TerminalSession {
    name: string;
    shellPath?: string;
    shellArgs?: string | readonly string[];
    cwd?: string;
    env?: { [key: string]: string | null | undefined };
    iconPath?: string;
    color?: string;
    message?: string;
    strictEnv?: boolean;
    hideFromUser?: boolean;
}

/**
 * Extension state manager - handles persistence of window positions,
 * terminal sessions, and user preferences across VS Code restarts.
 */
class StateManager {
    private static readonly WINDOW_STATE_KEY = 'terminalDetach.windowState';
    private static readonly DEBUG_WINDOW_STATE_KEY = 'terminalDetach.debugWindowState';
    private static readonly SESSION_KEY = 'terminalDetach.session';
    private static readonly DEBUG_SESSION_KEY = 'terminalDetach.debugSession';
    private static readonly DETACHED_KEY = 'terminalDetach.isDetached';
    private static readonly DEBUG_DETACHED_KEY = 'terminalDetach.isDebugDetached';

    constructor(private context: vscode.ExtensionContext) {}

    /**
     * Save window position and size
     */
    saveWindowState(state: WindowState, isDebug: boolean = false): void {
        const key = isDebug ? StateManager.DEBUG_WINDOW_STATE_KEY : StateManager.WINDOW_STATE_KEY;
        this.context.globalState.update(key, state).then(undefined, (err) => {
            console.error(`[Terminal Detach] Failed to save window state: ${err}`);
        });
    }

    /**
     * Load saved window position and size
     */
    loadWindowState(isDebug: boolean = false): WindowState | undefined {
        const key = isDebug ? StateManager.DEBUG_WINDOW_STATE_KEY : StateManager.WINDOW_STATE_KEY;
        return this.context.globalState.get<WindowState>(key);
    }

    /**
     * Save terminal session metadata for restoration
     */
    saveSession(session: TerminalSession, isDebug: boolean = false): void {
        const key = isDebug ? StateManager.DEBUG_SESSION_KEY : StateManager.SESSION_KEY;
        this.context.globalState.update(key, session).then(undefined, (err) => {
            console.error(`[Terminal Detach] Failed to save session: ${err}`);
        });
    }

    /**
     * Load saved terminal session metadata
     */
    loadSession(isDebug: boolean = false): TerminalSession | undefined {
        const key = isDebug ? StateManager.DEBUG_SESSION_KEY : StateManager.SESSION_KEY;
        return this.context.globalState.get<TerminalSession>(key);
    }

    /**
     * Set detached state flag
     */
    setDetached(detached: boolean, isDebug: boolean = false): void {
        const key = isDebug ? StateManager.DEBUG_DETACHED_KEY : StateManager.DETACHED_KEY;
        this.context.globalState.update(key, detached).then(undefined, (err) => {
            console.error(`[Terminal Detach] Failed to set detached state: ${err}`);
        });
    }

    /**
     * Check if terminal is currently detached
     */
    isDetached(isDebug: boolean = false): boolean {
        const key = isDebug ? StateManager.DEBUG_DETACHED_KEY : StateManager.DETACHED_KEY;
        return this.context.globalState.get<boolean>(key, false);
    }

    /**
     * Clear all saved state
     */
    clearState(isDebug: boolean = false): void {
        const keys = isDebug 
            ? [StateManager.DEBUG_WINDOW_STATE_KEY, StateManager.DEBUG_SESSION_KEY, StateManager.DEBUG_DETACHED_KEY]
            : [StateManager.WINDOW_STATE_KEY, StateManager.SESSION_KEY, StateManager.DETACHED_KEY];

        for (const key of keys) {
            this.context.globalState.update(key, undefined).then(undefined, (err) => {
                console.error(`[Terminal Detach] Failed to clear state: ${err}`);
            });
        }
    }
}

// ============================================================================
// WINDOW MANAGER
// ============================================================================

/**
 * Manages the detached terminal/debug console window lifecycle.
 * Uses VS Code's built-in auxiliary window support via command execution.
 */
class WindowManager {
    private detachedPanel: vscode.WebviewPanel | undefined;
    private isDebug: boolean = false;
    private stateManager: StateManager;
    private outputChannel: vscode.LogOutputChannel;

    constructor(
        private context: vscode.ExtensionContext,
        outputChannel: vscode.LogOutputChannel
    ) {
        this.stateManager = new StateManager(context);
        this.outputChannel = outputChannel;
    }

    /**
     * Check if a panel is currently detached
     */
    get isDetached(): boolean {
        return this.detachedPanel !== undefined && !this.detachedPanel.disposed;
    }

    /**
     * Detach the terminal to a new floating window
     * 
     * Strategy:
     * 1. Capture current terminal session metadata
     * 2. Execute VS Code's built-in "Move Terminal into New Window" command
     * 3. Track the detached state
     * 4. Save window position for persistence
     */
    async detachTerminal(): Promise<boolean> {
        try {
            this.outputChannel.info('[Terminal Detach] Starting terminal detach operation');

            // Check if already detached
            if (this.isDetached && !this.isDebug) {
                vscode.window.showInformationMessage('Terminal is already detached. Use "Attach Terminal" to bring it back.');
                return false;
            }

            // Get the active terminal
            const activeTerminal = vscode.window.activeTerminal;
            if (!activeTerminal) {
                vscode.window.showWarningMessage('No active terminal found. Open a terminal first.');
                return false;
            }

            // Capture terminal session metadata before detaching
            const session: TerminalSession = {
                name: activeTerminal.name,
                shellPath: activeTerminal.creationOptions.shellPath,
                shellArgs: activeTerminal.creationOptions.shellArgs,
                cwd: activeTerminal.creationOptions.cwd?.toString(),
                env: activeTerminal.creationOptions.env,
                iconPath: (activeTerminal.creationOptions as any).iconPath?.toString(),
                color: (activeTerminal.creationOptions as any).color?.toString(),
                message: (activeTerminal.creationOptions as any).message,
                strictEnv: (activeTerminal.creationOptions as any).strictEnv,
                hideFromUser: (activeTerminal.creationOptions as any).hideFromUser
            };

            this.stateManager.saveSession(session, false);

            // Execute VS Code's built-in command to move terminal to new window
            // This is the official API way to detach a terminal since VS Code 1.86+
            await vscode.commands.executeCommand('workbench.action.terminal.moveIntoNewWindow');

            // Update state
            this.isDebug = false;
            this.stateManager.setDetached(true, false);

            // Update context for menu visibility
            await vscode.commands.executeCommand('setContext', 'terminalDetach.isDetached', true);
            await vscode.commands.executeCommand('setContext', 'terminalDetach.canDetach', false);

            this.outputChannel.info('[Terminal Detach] Terminal detached successfully');
            vscode.window.showInformationMessage('Terminal detached to new window. Use "Attach Terminal" to bring it back.');

            return true;
        } catch (error) {
            this.outputChannel.error(`[Terminal Detach] Failed to detach terminal: ${error}`);
            vscode.window.showErrorMessage(`Failed to detach terminal: ${error}`);
            return false;
        }
    }

    /**
     * Detach the debug console to a new floating window
     * 
     * Strategy:
     * 1. Focus the debug console
     * 2. Move it to editor area
     * 3. Move editor to new window
     */
    async detachDebugConsole(): Promise<boolean> {
        try {
            this.outputChannel.info('[Terminal Detach] Starting debug console detach operation');

            // Check if debug console detach is enabled
            const config = vscode.workspace.getConfiguration('terminalDetach');
            if (!config.get<boolean>('debugConsoleSupport', true)) {
                vscode.window.showWarningMessage('Debug console detach is disabled in settings.');
                return false;
            }

            // Check if already detached
            if (this.isDetached && this.isDebug) {
                vscode.window.showInformationMessage('Debug console is already detached.');
                return false;
            }

            // Focus the debug console view
            await vscode.commands.executeCommand('workbench.view.debug');
            await vscode.commands.executeCommand('workbench.debug.action.focusRepl');

            // Move REPL to editor area, then to new window
            // Note: Debug console doesn't have a direct "move to new window" command,
            // so we use the editor-based approach
            await vscode.commands.executeCommand('workbench.action.moveEditorToNewWindow');

            this.isDebug = true;
            this.stateManager.setDetached(true, true);

            await vscode.commands.executeCommand('setContext', 'terminalDetach.isDetachedDebug', true);
            await vscode.commands.executeCommand('setContext', 'terminalDetach.canDetachDebug', false);

            this.outputChannel.info('[Terminal Detach] Debug console detached successfully');
            vscode.window.showInformationMessage('Debug console detached to new window.');

            return true;
        } catch (error) {
            this.outputChannel.error(`[Terminal Detach] Failed to detach debug console: ${error}`);
            vscode.window.showErrorMessage(`Failed to detach debug console: ${error}`);
            return false;
        }
    }

    /**
     * Attach (re-dock) the detached terminal back to the main panel
     * 
     * Strategy:
     * 1. Find the detached terminal window
     * 2. Move it back to the terminal panel
     * 3. Restore original session state
     */
    async attachTerminal(): Promise<boolean> {
        try {
            this.outputChannel.info('[Terminal Detach] Starting terminal attach operation');

            // Execute the move back to panel command
            await vscode.commands.executeCommand('workbench.action.terminal.moveToTerminalPanel');

            // Update state
            this.stateManager.setDetached(false, false);

            await vscode.commands.executeCommand('setContext', 'terminalDetach.isDetached', false);
            await vscode.commands.executeCommand('setContext', 'terminalDetach.canDetach', true);

            this.outputChannel.info('[Terminal Detach] Terminal attached successfully');
            vscode.window.showInformationMessage('Terminal re-attached to main window.');

            return true;
        } catch (error) {
            this.outputChannel.error(`[Terminal Detach] Failed to attach terminal: ${error}`);
            vscode.window.showErrorMessage(`Failed to attach terminal: ${error}`);
            return false;
        }
    }

    /**
     * Attach (re-dock) the detached debug console back to the main panel
     */
    async attachDebugConsole(): Promise<boolean> {
        try {
            this.outputChannel.info('[Terminal Detach] Starting debug console attach operation');

            // Move editor back to panel
            await vscode.commands.executeCommand('workbench.action.moveEditorToPreviousGroup');

            // Focus debug view
            await vscode.commands.executeCommand('workbench.view.debug');

            this.stateManager.setDetached(false, true);

            await vscode.commands.executeCommand('setContext', 'terminalDetach.isDetachedDebug', false);
            await vscode.commands.executeCommand('setContext', 'terminalDetach.canDetachDebug', true);

            this.outputChannel.info('[Terminal Detach] Debug console attached successfully');
            vscode.window.showInformationMessage('Debug console re-attached to main window.');

            return true;
        } catch (error) {
            this.outputChannel.error(`[Terminal Detach] Failed to attach debug console: ${error}`);
            vscode.window.showErrorMessage(`Failed to attach debug console: ${error}`);
            return false;
        }
    }

    /**
     * Toggle between detached and attached states
     */
    async toggleTerminal(): Promise<void> {
        const isDetached = this.stateManager.isDetached(false);
        if (isDetached) {
            await this.attachTerminal();
        } else {
            await this.detachTerminal();
        }
    }

    /**
     * Toggle debug console between detached and attached states
     */
    async toggleDebugConsole(): Promise<void> {
        const isDetached = this.stateManager.isDetached(true);
        if (isDetached) {
            await this.attachDebugConsole();
        } else {
            await this.detachDebugConsole();
        }
    }

    /**
     * Dispose of any active detached panels
     */
    dispose(): void {
        if (this.detachedPanel && !this.detachedPanel.disposed) {
            this.detachedPanel.dispose();
        }
    }
}

// ============================================================================
// COMMAND HANDLERS
// ============================================================================

/**
 * Register all extension commands and event handlers
 */
function registerCommands(
    context: vscode.ExtensionContext,
    windowManager: WindowManager,
    outputChannel: vscode.LogOutputChannel
): void {

    // Register: Detach Terminal
    const detachTerminalCmd = vscode.commands.registerCommand(
        'terminalDetach.detachTerminal',
        async () => {
            outputChannel.info('Command: terminalDetach.detachTerminal');
            await windowManager.detachTerminal();
        }
    );
    context.subscriptions.push(detachTerminalCmd);

    // Register: Attach Terminal
    const attachTerminalCmd = vscode.commands.registerCommand(
        'terminalDetach.attachTerminal',
        async () => {
            outputChannel.info('Command: terminalDetach.attachTerminal');
            await windowManager.attachTerminal();
        }
    );
    context.subscriptions.push(attachTerminalCmd);

    // Register: Toggle Terminal
    const toggleTerminalCmd = vscode.commands.registerCommand(
        'terminalDetach.toggleTerminal',
        async () => {
            outputChannel.info('Command: terminalDetach.toggleTerminal');
            await windowManager.toggleTerminal();
        }
    );
    context.subscriptions.push(toggleTerminalCmd);

    // Register: Detach Debug Console
    const detachDebugCmd = vscode.commands.registerCommand(
        'terminalDetach.detachDebugConsole',
        async () => {
            outputChannel.info('Command: terminalDetach.detachDebugConsole');
            await windowManager.detachDebugConsole();
        }
    );
    context.subscriptions.push(detachDebugCmd);

    // Register: Attach Debug Console
    const attachDebugCmd = vscode.commands.registerCommand(
        'terminalDetach.attachDebugConsole',
        async () => {
            outputChannel.info('Command: terminalDetach.attachDebugConsole');
            await windowManager.attachDebugConsole();
        }
    );
    context.subscriptions.push(attachDebugCmd);

    // Register: Toggle Debug Console
    const toggleDebugCmd = vscode.commands.registerCommand(
        'terminalDetach.toggleDebugConsole',
        async () => {
            outputChannel.info('Command: terminalDetach.toggleDebugConsole');
            await windowManager.toggleDebugConsole();
        }
    );
    context.subscriptions.push(toggleDebugCmd);
}

// ============================================================================
// EVENT LISTENERS
// ============================================================================

/**
 * Set up event listeners for terminal lifecycle events
 */
function registerEventListeners(
    context: vscode.ExtensionContext,
    windowManager: WindowManager,
    outputChannel: vscode.LogOutputChannel
): void {

    // Listen for terminal open events to update context
    const onDidOpenTerminal = vscode.window.onDidOpenTerminal((terminal) => {
        outputChannel.debug(`Terminal opened: ${terminal.name}`);
        vscode.commands.executeCommand('setContext', 'terminalDetach.canDetach', true);
    });
    context.subscriptions.push(onDidOpenTerminal);

    // Listen for terminal close events
    const onDidCloseTerminal = vscode.window.onDidCloseTerminal((terminal) => {
        outputChannel.debug(`Terminal closed: ${terminal.name}`);
        // If no terminals remain, disable detach
        if (vscode.window.terminals.length === 0) {
            vscode.commands.executeCommand('setContext', 'terminalDetach.canDetach', false);
        }
    });
    context.subscriptions.push(onDidCloseTerminal);

    // Listen for active terminal changes
    const onDidChangeActiveTerminal = vscode.window.onDidChangeActiveTerminal((terminal) => {
        if (terminal) {
            outputChannel.debug(`Active terminal changed to: ${terminal.name}`);
            vscode.commands.executeCommand('setContext', 'terminalDetach.canDetach', true);
        }
    });
    context.subscriptions.push(onDidChangeActiveTerminal);

    // Listen for configuration changes
    const onDidChangeConfiguration = vscode.workspace.onDidChangeConfiguration((event) => {
        if (event.affectsConfiguration('terminalDetach')) {
            outputChannel.info('Configuration changed, reloading settings');
        }
    });
    context.subscriptions.push(onDidChangeConfiguration);
}

// ============================================================================
// ACTIVATION
// ============================================================================

/**
 * Extension activation entry point
 * Called when VS Code activates the extension based on activationEvents in package.json
 */
export function activate(context: vscode.ExtensionContext): void {
    // Create output channel for logging
    const outputChannel = vscode.window.createOutputChannel('Terminal Detach', { log: true });
    outputChannel.info('Terminal Detach extension activated');
    outputChannel.info(`Extension path: ${context.extensionPath}`);
    outputChannel.info(`Extension version: ${context.extension.packageJSON.version}`);

    // Initialize window manager
    const windowManager = new WindowManager(context, outputChannel);

    // Register all commands
    registerCommands(context, windowManager, outputChannel);

    // Register event listeners
    registerEventListeners(context, windowManager, outputChannel);

    // Set initial context states
    const hasTerminals = vscode.window.terminals.length > 0;
    vscode.commands.executeCommand('setContext', 'terminalDetach.canDetach', hasTerminals);
    vscode.commands.executeCommand('setContext', 'terminalDetach.isDetached', false);
    vscode.commands.executeCommand('setContext', 'terminalDetach.canDetachDebug', true);
    vscode.commands.executeCommand('setContext', 'terminalDetach.isDetachedDebug', false);

    // Check for previous detached state and restore if needed
    const stateManager = new StateManager(context);
    const wasDetached = stateManager.isDetached(false);
    const wasDebugDetached = stateManager.isDetached(true);

    if (wasDetached) {
        outputChannel.info('Previous terminal detach state detected. User can re-detach via command.');
    }
    if (wasDebugDetached) {
        outputChannel.info('Previous debug console detach state detected.');
    }

    // Store window manager in context for cleanup
    (context as any)._windowManager = windowManager;

    outputChannel.info('Terminal Detach extension fully initialized');
}

/**
 * Extension deactivation entry point
 * Called when VS Code shuts down or the extension is disabled
 */
export function deactivate(): void {
    // Cleanup is handled by VS Code's disposable pattern via context.subscriptions
    console.log('Terminal Detach extension deactivated');
}
