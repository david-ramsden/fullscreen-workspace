import Meta from 'gi://Meta';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';

const _windowData = new Map();

function _onSizeChanged(window) {
    if (window.window_type !== Meta.WindowType.NORMAL)
        return;

    const maximized = window.get_maximized() === Meta.MaximizeFlags.BOTH;
    const data = _windowData.get(window);

    if (maximized && !data) {
        const workspaceManager = global.workspace_manager;
        const originIndex = window.get_workspace().index();

        workspaceManager.append_new_workspace(false, global.get_current_time());
        const newIndex = workspaceManager.get_n_workspaces() - 1;
        const newWorkspace = workspaceManager.get_workspace_by_index(newIndex);

        window.change_workspace(newWorkspace);
        newWorkspace.activate(global.get_current_time());

        _windowData.set(window, { originIndex });
        _updatePanelVisibility();
    } else if (!maximized && data) {
        const workspaceManager = global.workspace_manager;
        const targetIndex = Math.min(data.originIndex, workspaceManager.get_n_workspaces() - 1);
        const targetWorkspace = workspaceManager.get_workspace_by_index(targetIndex);

        window.change_workspace(targetWorkspace);
        targetWorkspace.activate(global.get_current_time());

        _windowData.delete(window);
        _updatePanelVisibility();
    }
}

function _updatePanelVisibility() {
    const activeWorkspace = global.workspace_manager.get_active_workspace();
    const windows = activeWorkspace.list_windows();
    const hasVisibleTracked = windows.some(w => _windowData.has(w) && !w.minimized);

    if (hasVisibleTracked) {
        Main.panel.hide();
    } else {
        Main.panel.show();
    }
}

function _onUnmanaged(window) {
    const hadData = _windowData.has(window);
    _windowData.delete(window);
    if (hadData)
        _updatePanelVisibility();
}

function _trackWindow(window) {
    const sizeId = window.connect('size-changed', _onSizeChanged);
    const minId = window.connect('notify::minimized', () => _updatePanelVisibility());
    const unmanagedId = window.connect('unmanaged', (w) => {
        _onUnmanaged(w);
        w.disconnect(sizeId);
        w.disconnect(minId);
        w.disconnect(unmanagedId);
    });
    return [
        { obj: window, id: sizeId },
        { obj: window, id: minId },
        { obj: window, id: unmanagedId },
    ];
}

let _signals = [];
let _createdId = null;
let _workspaceSwitchId = null;

export default class FullscreenWorkspaceExtension {
    enable() {
        _signals = [];

        for (const actor of global.get_window_actors()) {
            _signals.push(..._trackWindow(actor.get_meta_window()));
        }

        _createdId = global.display.connect('window-created', (_display, window) => {
            _signals.push(..._trackWindow(window));
        });

        _workspaceSwitchId = global.workspace_manager.connect('active-workspace-changed', () => {
            _updatePanelVisibility();
        });
    }

    disable() {
        if (_createdId !== null) {
            global.display.disconnect(_createdId);
            _createdId = null;
        }
        if (_workspaceSwitchId !== null) {
            global.workspace_manager.disconnect(_workspaceSwitchId);
            _workspaceSwitchId = null;
        }
        for (const { obj, id } of _signals) {
            try { obj.disconnect(id); } catch (_) {}
        }
        _signals = [];
        _windowData.clear();
        Main.panel.show();
    }
}
