import sys
import psutil

for proc in psutil.process_iter(['pid', 'name', 'cmdline']):
    if 'python' in proc.info['name'] and 'api.py' in ' '.join(proc.info['cmdline'] or []):
        print(f"Found api.py running at PID {proc.info['pid']}")
