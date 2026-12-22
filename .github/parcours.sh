#!/bin/sh
# Every flow of .maestro, with the help of telephone.py.
python3 .github/telephone.py &
phone=$!
trap 'kill $phone' EXIT
maestro test .maestro --format junit --output report.xml --debug-output maestro-debug
