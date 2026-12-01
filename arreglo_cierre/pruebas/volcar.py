import sys, traceback, collections
c = collections.Counter(); ej = {}
for tid, fr in sys._current_frames().items():
    st = traceback.extract_stack(fr)
    clave = " <- ".join("%s:%d %s" % (f.filename.split("dist-packages/")[-1].split("python3.10/")[-1], f.lineno, f.name) for f in reversed(st[-9:]))
    c[clave] += 1
with open("/tmp/hilos2.txt", "w") as o:
    for k, n in c.most_common():
        o.write("%4d  %s\n\n" % (n, k))
