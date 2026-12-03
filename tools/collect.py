"""Sample one directory for 60 seconds. Emits aggregate metadata only."""
import os, sys, time, json, uuid, datetime
from pathlib import Path
def scan(folder):
    result = {}
    for p in Path(folder).iterdir():
        try:
            if p.is_symlink() or not p.is_file(): continue
            s = p.stat()
            result[(s.st_dev,s.st_ino)] = (p.name,s.st_size)
        except FileNotFoundError: continue
    return result
before = scan(sys.argv[1])
time.sleep(60)
after = scan(sys.argv[1])
renames = sum(before[i][0] != after[i][0] for i in before.keys() & after.keys())
growth = sum(max(0,size-before.get(i,('',0))[1]) for i,(_,size) in after.items())
print(json.dumps([dict(id=str(uuid.uuid4()),host=sys.argv[2],time=datetime.datetime.now(datetime.timezone.utc).isoformat(timespec='seconds'),kind='file_sample',renames=renames,writeMiB=growth/1048576)]))
