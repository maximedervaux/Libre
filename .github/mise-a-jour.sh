#!/bin/sh
# Installs the app of the base branch, fills it, then installs this one over it: nothing may be lost.
set -e
if [ ! -f ancienne/app-release.apk ]; then
  echo "::notice::Pas d'APK de la branche de base : mise à jour non vérifiée."
  exit 0
fi
adb install ancienne/app-release.apk
ancienne=$(adb shell dumpsys package app.libre | sed -n 's/.*versionName=//p' | head -1 | tr -d '\r')
maestro test .maestro/mise-a-jour/avant.yaml
adb install -r app-release.apk
maestro test -e ANCIENNE="$ancienne" .maestro/mise-a-jour/apres.yaml
