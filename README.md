# Monitor Dimmer

A small GNOME Shell extension that blacks out individual monitors on demand.

It puts a black overlay over one monitor, picked by its connector name (`DP-1`, `HDMI-1`, ...). Your display layout stays the same: windows don't jump to other screens and nothing gets reconfigured. Use it to darken a side monitor while you watch a film, keep a screen dark during a call, or blank one screen without unplugging it.

You control it with a tiny script. Bind the script to a **keyboard shortcut** and you can toggle any monitor with one key press. You can also map a **mouse button** to that shortcut.

- Works with any number of monitors. Nothing is hardcoded.
- Dimmed monitors stay dimmed when the layout changes, and dim again when they are plugged back in.
- Supports GNOME Shell 49 and 50.

> The overlay is pure black, but the monitor's backlight stays on. This is a "blackout", not a power-off.

## Install

```bash
git clone https://github.com/exp2Tapavicki/monitor_dimmer.git
cd monitor_dimmer
./install.sh
```

Log out and back in, then enable it:

```bash
gnome-extensions enable monitor_dimmer@exp2Tapavicki
```

## Find your monitor names

```bash
./dim_monitor.sh list
```

```
DP-1=on
DP-2=on
HDMI-1=on
```

You can also run `ls /sys/class/drm/` and drop the `cardN-` prefix (so `card1-DP-2` becomes `DP-2`).

## Use the script

```bash
./dim_monitor.sh DP-2        # toggle DP-2
./dim_monitor.sh on DP-2     # dim DP-2
./dim_monitor.sh off DP-2    # undim DP-2
./dim_monitor.sh off-all     # undim everything
./dim_monitor.sh list        # show state
```

## Bind it to a keyboard shortcut

Running the script by hand gets old fast. Give each monitor its own shortcut.

### With GNOME Settings

1. Open **Settings → Keyboard → View and Customize Shortcuts → Custom Shortcuts**.
2. Click **Add Shortcut** (or **+**).
3. Name: `Dim DP-2`
   Command: `/full/path/to/monitor_dimmer/dim_monitor.sh DP-2` (use the **full path**)
   Shortcut: press the key combination you want, e.g. `Super+F1`.
4. Repeat for each monitor. An `off-all` shortcut is also worth adding (see below).

### From the terminal

This adds one custom shortcut. Change `NAME`, `CMD` and `KEY` as needed:

```bash
NAME="Dim DP-2"
CMD="$HOME/monitor_dimmer/dim_monitor.sh DP-2"
KEY="<Super>F1"

BASE=/org/gnome/settings-daemon/plugins/media-keys/custom-keybindings
SCHEMA=org.gnome.settings-daemon.plugins.media-keys
ID="monitor_dimmer-$(echo "$NAME" | tr -c 'a-zA-Z0-9\n' '-')"
P="$BASE/$ID/"

CUR=$(gsettings get $SCHEMA custom-keybindings)
if [[ "$CUR" == "@as []" || "$CUR" == "[]" ]]; then NEW="['$P']"
elif [[ "$CUR" != *"$P"* ]]; then NEW="${CUR%]}, '$P']"
else NEW="$CUR"; fi
gsettings set $SCHEMA custom-keybindings "$NEW"

gsettings set $SCHEMA.custom-keybinding:$P name "$NAME"
gsettings set $SCHEMA.custom-keybinding:$P command "$CMD"
gsettings set $SCHEMA.custom-keybinding:$P binding "$KEY"
```

## Use a mouse button

GNOME can't bind mouse buttons to shortcuts directly. Instead, make the mouse button send the key combination you picked above (e.g. `Super+F1`). Tools that can do this:

| Mouse | Tool |
|---|---|
| Logitech | [Solaar](https://github.com/pwr-Solaar/Solaar): *Rules* → "Key press" action |
| Logitech, Razer, SteelSeries and others | [Piper](https://github.com/libratbag/piper): assign a macro/key to the button |
| Any mouse | [input-remapper](https://github.com/sezanzeb/input-remapper): map the button to the key combo |

Pressing that mouse button then toggles the monitor.

## Escape hatch

If you dim every screen and lose track of your shortcuts:

- press your `off-all` shortcut, or
- switch to a text console (`Ctrl+Alt+F3`), log in and run
  `DBUS_SESSION_BUS_ADDRESS=unix:path=/run/user/$(id -u)/bus gnome-extensions disable monitor_dimmer@exp2Tapavicki`,
  then go back with `Ctrl+Alt+F2` (or whichever console your session is on).

Disabling the extension, logging out or locking/reloading the shell always removes every overlay.

## D-Bus API

Object `/org/gnome/Shell/Extensions/MonitorDimmer` on bus name `org.gnome.Shell`, interface `org.gnome.Shell.Extensions.MonitorDimmer`:

| Method | Signature | Description |
|---|---|---|
| `Toggle` | `(s connector) → (b is_dimmed)` | Toggle one monitor |
| `SetDim` | `(s connector, b dimmed)` | Set one monitor's state |
| `UndimAll` | `()` | Undim all monitors |
| `GetState` | `() → (s summary)` | e.g. `DP-1=on HDMI-1=dimmed` |

```bash
gdbus call --session --dest org.gnome.Shell \
  --object-path /org/gnome/Shell/Extensions/MonitorDimmer \
  --method org.gnome.Shell.Extensions.MonitorDimmer.Toggle DP-2
```

## Uninstall

```bash
gnome-extensions disable monitor_dimmer@exp2Tapavicki
rm -rf ~/.local/share/gnome-shell/extensions/monitor_dimmer@exp2Tapavicki
```

## License

[GPL-2.0-or-later](LICENSE)
