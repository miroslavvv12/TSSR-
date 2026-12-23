cd "$(dirname "$0")"
export PYTHONIOENCODING=utf-8
python build6.py && python ../refonte/boot.py new6.html && python ../refonte/mktest.py "../essai" && python copie.py
