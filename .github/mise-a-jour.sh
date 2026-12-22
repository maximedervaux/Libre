#!/bin/sh
# Installs the app of the base branch, fills it, then installs this one over it: nothing may be lost.
set -e
if [ ! -f ancienne/app-release.apk ]; then
  echo "::notice::Pas d'APK de la branche de base : mise à jour non vérifiée."
  exit 0
fi
adb install ancienne/app-release.apk
maestro test .maestro/mise-a-jour/avant.yaml
adb install -r app-release.apk
maestro test .maestro/mise-a-jour/apres.yaml
