"""Print only safe, fixed-key facts of a disposable live-check machine."""
import json
import os
import platform
import pwd
import re
import stat
import subprocess
import sys
import time

HOME = '/home/user'
NOTES = {
    'AGENTS.md': HOME + '/AGENTS.md',
    'README.md': HOME + '/README.md',
    'MACHINE.md': HOME + '/MACHINE.md',
    '.codex/AGENTS.md': HOME + '/.codex/AGENTS.md',
    '.claude/CLAUDE.md': HOME + '/.claude/CLAUDE.md',
}
COMPUTER = [
    'conductive-e2b-display.service',
    'conductive-e2b-desktop.service',
    'conductive-e2b-chrome.service',
    'conductive-e2b-computer-config.service',
]
GITHUB_KEYS = re.compile(
    r'^(JAVA_HOME|ANDROID_|CONDA|DOTNET_|GOROOT_|RUNNER_|AGENT_TOOLSDIRECTORY'
    r'|ACTIONS_|ImageOS|ImageVersion|CHROMEWEBDRIVER|GECKOWEBDRIVER|PIPX_)')


def run(arguments, timeout=60):
    try:
        result = subprocess.run(arguments, stdout=subprocess.PIPE,
                                stderr=subprocess.DEVNULL, text=True,
                                timeout=timeout, check=False)
        return result.returncode, result.stdout
    except (OSError, subprocess.TimeoutExpired):
        return -1, ''


def active(unit):
    return run(['systemctl', 'is-active', '--quiet', unit])[0] == 0


def disk(path):
    status = os.statvfs(path)
    return {
        'freeBytes': status.f_bavail * status.f_frsize,
        'rootFreeBytes': status.f_bfree * status.f_frsize,
        'totalBytes': status.f_blocks * status.f_frsize,
    }


def notes():
    return [label for label, path in NOTES.items() if os.path.lexists(path)]


def github_keys():
    found = set()
    with open('/etc/environment') as source:
        for line in source:
            key = line.split('=', 1)[0].strip()
            if GITHUB_KEYS.match(key):
                found.add(key if re.fullmatch(r'[A-Za-z0-9_]{1,64}', key)
                          else 'other')
    return sorted(found)


def safe(value, pattern):
    return value if re.fullmatch(pattern, value or '') else None


def base():
    deadline = time.time() + 60
    while time.time() < deadline and not all(active(u) for u in COMPUTER):
        time.sleep(1)
    _, units = run(['systemctl', 'list-unit-files', 'instabox-ci-runner*',
                    '--no-legend'])
    home, data = os.stat(HOME), os.stat('/data/home')
    _, node = run(['/usr/local/bin/node', '--version'])
    with open('/proc/swaps') as source:
        swaps = [line for line in source.read().splitlines()[1:] if line]
    passwd = pwd.getpwuid(1000).pw_dir
    with open('/etc/os-release') as source:
        release = source.read()
    return {
        'ubuntu2404': 'VERSION_ID="24.04"' in release,
        'kernel': safe(platform.release(), r'[A-Za-z0-9._-]{1,64}'),
        'ciRunnerUnits': len([line for line in units.splitlines() if line]),
        'ciRunnerFiles': any(os.path.lexists('/etc/systemd/system/' + name)
                             for name in ['instabox-ci-runner.path',
                                          'instabox-ci-runner.service']),
        'passwdHome': passwd if passwd in (HOME, '/data/home') else 'other',
        'homeIsDataHome': (home.st_dev, home.st_ino) == (data.st_dev,
                                                         data.st_ino),
        'homeMounted': os.path.ismount(HOME),
        'homeMode': oct(stat.S_IMODE(home.st_mode)),
        'root': disk('/'),
        'data': disk('/data'),
        'swapsActive': len(swaps),
        'noSwapMarker': os.path.exists('/etc/instabox/no-swap'),
        'swapFile': os.path.lexists('/data/swapfile'),
        'notes': notes(),
        'nodeVersion': safe(node.strip(), r'v\d+\.\d+\.\d+'),
        'docker': active('docker.service'),
        'computer': {unit: active(unit) for unit in COMPUTER},
        'githubEnvironment': github_keys(),
        'imageEnvironment': os.path.exists('/etc/profile.d/instabox-image.sh'),
        'tmpdirProfile': os.path.exists('/etc/profile.d/instabox-tmpdir.sh'),
    }


def environment(expected, label):
    path = '/run/ascii-secrets/env.sh'
    status = os.stat(path)
    current = subprocess.run(
        ['/bin/bash', '-c', '. "$1"; test "$CONDUCTIVE_LIVE_PROBE" = "$2"',
         'probe', path, expected], stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL, check=False).returncode == 0
    ingress_path = '/run/conductive-preview/ingress.json'
    ingress_status = os.stat(ingress_path)
    with open(ingress_path) as source:
        ingress = json.loads(source.read(4096))
    aliases = ingress.get('aliases') if isinstance(ingress, dict) else None
    return {
        'envCurrent': current,
        'envMode': oct(stat.S_IMODE(status.st_mode)),
        'envOwnerUid': status.st_uid,
        'ingressRootReadOnly': ingress_status.st_uid == 0 and
        stat.S_IMODE(ingress_status.st_mode) == 0o444,
        'ingressSandbox': isinstance(ingress, dict) and
        ingress.get('sandboxId') == label,
        'ingressDomain': isinstance(ingress, dict) and
        ingress.get('domain') == 'instabox.tech',
        'ingressAliases': sorted(str(key) for key in aliases)[:8]
        if isinstance(aliases, dict) else None,
    }


def clock():
    code, synced = run(['timedatectl', 'show', '-p', 'NTPSynchronized',
                        '--value'], timeout=10)
    return {
        'nowMs': time.time_ns() // 1_000_000,
        'ntpSynchronized': synced.strip() == 'yes' if code == 0 else None,
    }


def ticks(path, minimum_gap_ms):
    """The last pause in the tick file, and how long ticks ran after it."""
    with open(path) as source:
        values = [int(line) // 1_000_000 for line in source if
                  line.strip().isdigit()]
    gaps = [index for index in range(len(values) - 1)
            if values[index + 1] - values[index] >= minimum_gap_ms]
    if not gaps:
        return {'count': len(values), 'pauses': 0}
    index = gaps[-1]
    after = values[index + 1:]
    return {
        'count': len(values),
        'pauses': len(gaps),
        'lastGapMs': values[index + 1] - values[index],
        'gapStartMs': values[index],
        'gapEndMs': values[index + 1],
        'ticksAfterGap': len(after),
        'runAfterGapMs': after[-1] - after[0],
        'lastMs': values[-1],
    }


def main():
    mode = sys.argv[1]
    if mode == 'base':
        return base()
    if mode == 'environment':
        return environment(sys.argv[2], sys.argv[3])
    if mode == 'notes':
        return {'notes': notes()}
    if mode == 'clock':
        return clock()
    if mode == 'ticks':
        return ticks(sys.argv[2], int(sys.argv[3]))
    if mode == 'disk':
        return disk(sys.argv[2])
    raise ValueError('unknown mode')


print(json.dumps(main(), separators=(',', ':')))
