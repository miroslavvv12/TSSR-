cd "$(dirname "$0")/../refonte"; W="../essai"
export PYTHONIOENCODING=utf-8; python build5.py && python boot.py new5.html && python mktest.py "$W"
