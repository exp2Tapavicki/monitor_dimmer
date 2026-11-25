#!/usr/bin/env bash
# Control the Monitor Dimmer GNOME Shell extension.
#
#   dim_monitor.sh DP-1        toggle dimming of monitor DP-1
#   dim_monitor.sh on DP-1     dim DP-1
#   dim_monitor.sh off DP-1    undim DP-1
#   dim_monitor.sh off-all     undim every monitor
#   dim_monitor.sh list        show connected monitors and their state
set -euo pipefail

call() {
  local method="$1"; shift
  gdbus call --session \
    --dest org.gnome.Shell \
    --object-path /org/gnome/Shell/Extensions/MonitorDimmer \
    --method "org.gnome.Shell.Extensions.MonitorDimmer.$method" "$@"
}

case "${1:-list}" in
  list)    call GetState | sed -E "s/^\('(.*)',\)$/\1/" | tr ' ' '\n' ;;
  on)      call SetDim "${2:?connector required}" true >/dev/null ;;
  off)     call SetDim "${2:?connector required}" false >/dev/null ;;
  off-all) call UndimAll >/dev/null ;;
  -h|--help) sed -n '2,8p' "$0" | sed 's/^# \{0,1\}//' ;;
  *)       call Toggle "$1" >/dev/null ;;
esac
