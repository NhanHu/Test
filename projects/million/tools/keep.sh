cd /home/claude/million
for i in 1 2 3 4 5 6 7 8 9; do
  n=$(ls frames | wc -l); [ $n -ge 777 ] && break
  for w in 0 1; do pgrep -f "drive.py $w 2" >/dev/null || (nohup python3 tools/drive.py $w 2 >> d$w.log 2>&1 &); done
  sleep 63
done
ls frames | wc -l
