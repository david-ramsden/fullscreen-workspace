// Copyright (C) 2026 David Ramsden
// SPDX-License-Identifier: GPL-2.0-or-later

import GLib from 'gi://GLib';
import Meta from 'gi://Meta';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';

// Full screen windows we manage: window -> { origin, workspace }
//   origin:    workspace the window came from, or null if we didn't move it
//   workspace: workspace it was on when it went full screen
//
// Kept at module level so it survives the disable/enable cycle GNOME puts
// extensions through whenever the screen is locked.
const _windowData = new Map();

function _isMaximized(window) {
    // get_maximized() was replaced by is_maximized() in GNOME 49
    if (window.is_maximized)
        return window.is_maximized();
    return window.get_maximized() === Meta.MaximizeFlags.BOTH;
}

function _isFull(window) {
    return window.is_fullscreen() || _isMaximized(window);
}

function _isManageable(window) {
    return window.window_type === Meta.WindowType.NORMAL &&
        !window.get_transient_for() &&
        !window.is_on_all_workspaces();
}

// Position of a workspace, or -1 if it has since been removed. Don't use
// workspace.index() for this: it aborts the shell on a removed workspace.
function _indexOf(workspace) {
    const manager = global.workspace_manager;
    for (let i = 0; i < manager.get_n_workspaces(); i++) {
        if (manager.get_workspace_by_index(i) === workspace)
            return i;
    }
    return -1;
}

// Windows on a workspace other than the given one and its own dialogs
function _otherWindows(workspace, window = null) {
    return workspace.list_windows().filter(w =>
        w !== window &&
        !w.skip_taskbar &&
        !w.is_on_all_workspaces() &&
        !window?.is_ancestor_of_transient(w));
}

export default class FullscreenWorkspaceExtension {
    enable() {
        this._windows = new Set();
        this._idleIds = new Set();

        const windows = global.get_window_actors().map(a => a.get_meta_window());

        // Forget windows that closed or changed while we were disabled
        for (const window of _windowData.keys()) {
            if (!windows.includes(window) || !_isFull(window))
                _windowData.delete(window);
        }

        for (const window of windows) {
            // Leave windows that are already full screen where they are
            if (!_windowData.has(window) && _isManageable(window) && _isFull(window))
                _windowData.set(window, { origin: null, workspace: window.get_workspace() });
            this._trackWindow(window);
        }

        global.display.connectObject('window-created',
            (_display, window) => this._trackWindow(window), this);
        global.workspace_manager.connectObject('active-workspace-changed',
            () => this._updatePanelVisibility(), this);

        this._updatePanelVisibility();
    }

    disable() {
        global.display.disconnectObject(this);
        global.workspace_manager.disconnectObject(this);

        for (const window of this._windows)
            window.disconnectObject(this);
        this._windows.clear();

        for (const id of this._idleIds)
            GLib.source_remove(id);
        this._idleIds.clear();

        Main.panel.show();
    }

    _trackWindow(window) {
        this._windows.add(window);
        window.connectObject(
            'size-changed', () => this._onStateChanged(window),
            'notify::fullscreen', () => this._onStateChanged(window),
            'notify::minimized', () => this._updatePanelVisibility(),
            'unmanaged', () => this._onUnmanaged(window),
            this);
    }

    _onStateChanged(window) {
        const tracked = _windowData.has(window);
        const full = _isFull(window);

        if (full && !tracked && _isManageable(window))
            this._enterFull(window);
        else if (!full && tracked)
            this._leaveFull(window);
    }

    _enterFull(window) {
        const manager = global.workspace_manager;
        const origin = window.get_workspace();

        // Already alone, so it effectively has its own workspace
        if (_otherWindows(origin, window).length === 0) {
            _windowData.set(window, { origin: null, workspace: origin });
            this._updatePanelVisibility();
            return;
        }

        const time = global.get_current_time();
        const wasActive = origin.active;
        const workspace = manager.append_new_workspace(false, time);
        manager.reorder_workspace(workspace, _indexOf(origin) + 1);

        _windowData.set(window, { origin, workspace });
        window.change_workspace(workspace);
        if (wasActive)
            workspace.activate_with_focus(window, time);

        this._updatePanelVisibility();
    }

    _leaveFull(window) {
        const { origin, workspace } = _windowData.get(window);
        _windowData.delete(window);

        if (origin && _indexOf(origin) !== -1) {
            const wasActive = window.get_workspace().active;
            window.change_workspace(origin);
            if (wasActive)
                origin.activate_with_focus(window, global.get_current_time());
            this._queueIdle(() => this._removeIfUnused(workspace));
        }

        this._updatePanelVisibility();
    }

    _onUnmanaged(window) {
        window.disconnectObject(this);
        this._windows.delete(window);

        const data = _windowData.get(window);
        if (!data)
            return;
        _windowData.delete(window);
        this._updatePanelVisibility();

        if (!data.origin)
            return;

        // Go back once the window has really gone, unless something else is
        // on its workspace or the user has already moved elsewhere
        this._queueIdle(() => {
            if (_indexOf(data.origin) !== -1 &&
                global.workspace_manager.get_active_workspace() === data.workspace &&
                _otherWindows(data.workspace).length === 0)
                data.origin.activate(global.get_current_time());
            this._removeIfUnused(data.workspace);
        });
    }

    _queueIdle(callback) {
        const id = GLib.idle_add(GLib.PRIORITY_DEFAULT, () => {
            this._idleIds.delete(id);
            callback();
            return GLib.SOURCE_REMOVE;
        });
        this._idleIds.add(id);
    }

    // Remove a workspace we added once it's empty. With dynamic workspaces
    // GNOME does this itself; with a fixed number they would pile up.
    _removeIfUnused(workspace) {
        if (Meta.prefs_get_dynamic_workspaces() || _indexOf(workspace) === -1 ||
            workspace.active)
            return;

        if (workspace.list_windows().every(w => w.is_on_all_workspaces()))
            global.workspace_manager.remove_workspace(workspace, global.get_current_time());
    }

    _updatePanelVisibility() {
        const workspace = global.workspace_manager.get_active_workspace();
        const hasFull = workspace.list_windows()
            .some(w => _windowData.has(w) && !w.minimized);

        if (hasFull)
            Main.panel.hide();
        else
            Main.panel.show();
    }
}
