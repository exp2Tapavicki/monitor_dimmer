// SPDX-License-Identifier: GPL-2.0-or-later
//
// Monitor Dimmer: blank individual monitors (by connector name, e.g. DP-1,
// HDMI-1) with a black overlay, controlled over D-Bus.

import Gio from 'gi://Gio';
import St from 'gi://St';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';

const DBUS_PATH = '/org/gnome/Shell/Extensions/MonitorDimmer';
const DBUS_XML = `
<node>
  <interface name="org.gnome.Shell.Extensions.MonitorDimmer">
    <method name="Toggle">
      <arg type="s" direction="in" name="connector"/>
      <arg type="b" direction="out" name="is_dimmed"/>
    </method>
    <method name="SetDim">
      <arg type="s" direction="in" name="connector"/>
      <arg type="b" direction="in" name="dimmed"/>
    </method>
    <method name="UndimAll"/>
    <method name="GetState">
      <arg type="s" direction="out" name="summary"/>
    </method>
  </interface>
</node>`;

export default class MonitorDimmerExtension extends Extension {
    enable() {
        // connector name -> true while dimmed
        this._dimmed = new Map();
        // connector name -> overlay actor
        this._overlays = new Map();
        this._monitorManager = global.backend.get_monitor_manager();

        this._monitorsChangedId = Main.layoutManager.connect('monitors-changed',
            () => this._syncOverlays());

        this._dbus = Gio.DBusExportedObject.wrapJSObject(DBUS_XML, this);
        this._dbus.export(Gio.DBus.session, DBUS_PATH);
    }

    disable() {
        if (this._monitorsChangedId) {
            Main.layoutManager.disconnect(this._monitorsChangedId);
            this._monitorsChangedId = null;
        }

        this._destroyOverlays();
        this._dimmed = null;
        this._monitorManager = null;

        if (this._dbus) {
            this._dbus.unexport();
            this._dbus = null;
        }
    }

    // ---- D-Bus methods ----

    Toggle(connector) {
        const next = !this._dimmed.get(connector);
        this.SetDim(connector, next);
        return this._dimmed.get(connector) ?? false;
    }

    SetDim(connector, dimmed) {
        if (dimmed && this._monitorIndex(connector) < 0) {
            console.warn(`Monitor Dimmer: no connected monitor named "${connector}"`);
            return;
        }

        if (dimmed)
            this._dimmed.set(connector, true);
        else
            this._dimmed.delete(connector);

        this._syncOverlays();
    }

    UndimAll() {
        this._dimmed.clear();
        this._syncOverlays();
    }

    GetState() {
        return this._connectors()
            .map(c => `${c}=${this._dimmed.get(c) ? 'dimmed' : 'on'}`)
            .join(' ');
    }

    // ---- internals ----

    _monitorIndex(connector) {
        return this._monitorManager.get_monitor_for_connector(connector);
    }

    _connectors() {
        return this._monitorManager.get_monitors()
            .filter(m => m.is_active())
            .map(m => m.get_connector());
    }

    _destroyOverlays() {
        for (const actor of this._overlays.values())
            actor.destroy();
        this._overlays.clear();
    }

    _syncOverlays() {
        this._destroyOverlays();

        for (const connector of this._dimmed.keys()) {
            const index = this._monitorIndex(connector);
            const monitor = Main.layoutManager.monitors[index];
            if (index < 0 || !monitor)
                continue; // unplugged; re-dims automatically if it comes back

            const actor = new St.Widget({
                name: `monitor-dimmer-${connector}`,
                style: 'background-color: #000000;',
                x: monitor.x,
                y: monitor.y,
                width: monitor.width,
                height: monitor.height,
                reactive: false,
                can_focus: false,
                track_hover: false,
            });
            Main.uiGroup.add_child(actor);
            Main.uiGroup.set_child_above_sibling(actor, null);
            this._overlays.set(connector, actor);
        }
    }
}
