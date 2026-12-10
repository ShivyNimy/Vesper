#!/bin/sh
# Boot-only opt-in; run before GDM, never restart a running session.
set -eu
case " $(cat /proc/cmdline) " in
    *" vesper.graphics=safe "*) /usr/local/bin/vesper-display-recovery --apply ;;
esac
