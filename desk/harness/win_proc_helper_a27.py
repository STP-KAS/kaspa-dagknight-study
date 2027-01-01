import ctypes, sys, json, time
from ctypes import wintypes

kernel32 = ctypes.WinDLL('kernel32', use_last_error=True)
ntdll = ctypes.WinDLL('ntdll')
PROCESS_SET_INFORMATION = 0x0200
PROCESS_QUERY_LIMITED_INFORMATION = 0x1000
PROCESS_QUERY_INFORMATION = 0x0400

class FILETIME(ctypes.Structure):
    _fields_ = [("dwLowDateTime", wintypes.DWORD), ("dwHighDateTime", wintypes.DWORD)]

class SPI(ctypes.Structure):
    _fields_ = [
        ("IdleTime", ctypes.c_longlong),
        ("KernelTime", ctypes.c_longlong),
        ("UserTime", ctypes.c_longlong),
        ("DpcTime", ctypes.c_longlong),
        ("InterruptTime", ctypes.c_longlong),
        ("InterruptCount", wintypes.ULONG),
    ]

def ft_to_ms(ft):
    val = (ft.dwHighDateTime << 32) | ft.dwLowDateTime
    return val / 10000.0

prev = None

def read_cpus():
    n = kernel32.GetActiveProcessorCount(0xFFFF)
    arr = (SPI * n)()
    retlen = wintypes.ULONG()
    status = ntdll.NtQuerySystemInformation(8, ctypes.byref(arr), ctypes.sizeof(arr), ctypes.byref(retlen))
    if status != 0:
        return None
    return [(arr[i].IdleTime, arr[i].KernelTime, arr[i].UserTime) for i in range(n)]

def cpu_pct():
    global prev
    cur = read_cpus()
    if cur is None:
        return {"ok": False}
    if prev is None or len(prev) != len(cur):
        prev = cur
        return {"ok": True, "pct": [None] * len(cur), "n": len(cur)}
    pct = []
    for (idle0, ker0, usr0), (idle1, ker1, usr1) in zip(prev, cur):
        total = (ker1 - ker0) + (usr1 - usr0)
        idle = idle1 - idle0
        if total <= 0:
            pct.append(None)
        else:
            busy = 100.0 * (1.0 - (idle / total))
            pct.append(round(max(0.0, min(100.0, busy)), 2))
    prev = cur
    return {"ok": True, "pct": pct, "n": len(cur)}

for line in sys.stdin:
    line = line.strip()
    if not line:
        continue
    req = json.loads(line)
    op = req.get("op")
    if op == "cpu_pct":
        print(json.dumps(cpu_pct()), flush=True)
        continue
    pid = int(req["pid"])
    if op == "set_aff":
        mask = int(req["mask"])
        h = kernel32.OpenProcess(PROCESS_SET_INFORMATION | PROCESS_QUERY_INFORMATION, False, pid)
        if not h:
            print(json.dumps({"ok": False, "err": ctypes.get_last_error()}), flush=True)
            continue
        ok = bool(kernel32.SetProcessAffinityMask(h, ctypes.c_size_t(mask)))
        p_aff = ctypes.c_size_t(0)
        s_aff = ctypes.c_size_t(0)
        kernel32.GetProcessAffinityMask(h, ctypes.byref(p_aff), ctypes.byref(s_aff))
        kernel32.CloseHandle(h)
        print(json.dumps({"ok": ok, "aff": p_aff.value, "sys": s_aff.value}), flush=True)
    elif op == "get_info":
        h = kernel32.OpenProcess(PROCESS_QUERY_LIMITED_INFORMATION, False, pid)
        if not h:
            print(json.dumps({"ok": False, "cpu_ms": 0, "aff": 0}), flush=True)
            continue
        c, e, k, u = FILETIME(), FILETIME(), FILETIME(), FILETIME()
        ok1 = bool(kernel32.GetProcessTimes(h, ctypes.byref(c), ctypes.byref(e), ctypes.byref(k), ctypes.byref(u)))
        cpu = (ft_to_ms(k) + ft_to_ms(u)) if ok1 else 0
        p_aff = ctypes.c_size_t(0)
        s_aff = ctypes.c_size_t(0)
        ok2 = bool(kernel32.GetProcessAffinityMask(h, ctypes.byref(p_aff), ctypes.byref(s_aff)))
        kernel32.CloseHandle(h)
        print(json.dumps({"ok": bool(ok1), "cpu_ms": cpu, "aff": p_aff.value if ok2 else 0}), flush=True)
    else:
        print(json.dumps({"ok": False}), flush=True)
