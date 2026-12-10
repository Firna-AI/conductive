#!/usr/bin/python3
"""Check a stripped Instabox base machine against the saved list.

The operator build runs this as root after a cold restart:
  base-check.py <inputs folder> <expected Node version>
It prints one JSON object with the failed check names and safe facts.
"""

import json
import os
import pwd
import subprocess
import sys
import time


# The version command of each tool of the base image. A tool that cannot load
# a library, such as a rustc whose LLVM library a purge removed, fails here.
TOOLS = (
    ("node", "--version"),
    ("npm", "--version"),
    ("pnpm", "--version"),
    ("bun", "--version"),
    ("uv", "--version"),
    ("python3", "--version"),
    ("go", "version"),
    ("rustc", "--version"),
    ("cargo", "--version"),
    ("java", "-version"),
    ("javac", "-version"),
    ("gcc", "--version"),
    ("clang", "--version"),
    ("docker", "--version"),
    ("git", "--version"),
    ("gh", "--version"),
    ("google-chrome", "--version"),
)


def output(*arguments):
    try:
        result = subprocess.run(arguments, capture_output=True, text=True, timeout=60)
    except (OSError, subprocess.TimeoutExpired):
        return 127, ""
    return result.returncode, result.stdout.strip()


def broken_tools():
    return [name for name, flag in TOOLS if output(name, flag)[0] != 0]


def eventually(check, seconds):
    deadline = time.monotonic() + seconds
    while True:
        if check():
            return True
        if time.monotonic() >= deadline:
            return False
        time.sleep(1)


def installed(package):
    code, status = output("dpkg-query", "-W", "-f", "${Status}", package)
    return code == 0 and status.endswith(" installed")


def units_active(units):
    return all(output("systemctl", "is-active", "--quiet", unit)[0] == 0 for unit in units)


def notes_absent(spec):
    return not any(
        os.path.lexists(os.path.join("/data/home", name)) for name in spec["providerNotes"]
    )


def environment_clean(spec):
    with open("/etc/environment") as file:
        names = [line.split("=", 1)[0].strip() for line in file if "=" in line]
    return not any(name.startswith(tuple(spec["forbiddenEnvironment"])) for name in names)


def disk(path):
    stats = os.statvfs(path)
    return {"totalBytes": stats.f_blocks * stats.f_frsize, "freeBytes": stats.f_bavail * stats.f_frsize}


def home_on_data():
    home, data = os.stat("/home/user"), os.stat("/data/home")
    code, source = output("findmnt", "-n", "-o", "SOURCE", "/home/user")
    return (
        code == 0
        and (home.st_dev, home.st_ino) == (data.st_dev, data.st_ino)
        and source.endswith("[/home]")
    )


def checks(spec, node_version):
    swaps = output("swapon", "--noheadings")[1]
    local_bin = sorted(os.listdir("/usr/local/bin"))
    return {
        "foldersRemoved": not any(os.path.lexists(path) for path in spec["removeFolders"]),
        "unitsRemoved": not any(
            os.path.lexists(os.path.join(folder, unit))
            for unit in spec["removeUnits"]
            for folder in ("/etc/systemd/system", "/usr/lib/systemd/system")
        ),
        "packagesPurged": not any(installed(name) for name in spec["purgePackages"]),
        "localBinKept": set(local_bin) <= set(spec["keepLocalBin"]),
        "nodeModulesKept": set(os.listdir("/usr/local/lib/node_modules"))
        <= set(spec["keepNodeModules"]),
        "node": output("/usr/local/bin/node", "--version")[1] == node_version,
        "unitsEnabled": all(
            output("systemctl", "is-enabled", "--quiet", unit)[0] == 0
            for unit in spec["enableUnits"]
        ),
        "unitsActive": eventually(lambda: units_active(spec["activeUnits"]), 90),
        "swapOff": swaps == "" and os.path.exists("/etc/instabox/no-swap")
        and not os.path.lexists("/data/swapfile"),
        "homeEntry": pwd.getpwuid(1000).pw_dir == "/home/user",
        "homeOnData": home_on_data(),
        "providerNotesRemoved": eventually(lambda: notes_absent(spec), 60),
        "environmentClean": environment_clean(spec),
        "aptSources": sorted(os.listdir("/etc/apt/sources.list.d"))
        == ["google-chrome.sources", "ubuntu.sources"],
    }


def main(inputs, node_version):
    with open(os.path.join(inputs, "base-list.json")) as file:
        spec = json.load(file)
    results = checks(spec, node_version)
    broken = broken_tools()
    results["toolsRun"] = not broken
    return {
        "ok": all(results.values()),
        "failures": sorted(name for name, passed in results.items() if not passed),
        "brokenTools": broken,
        "root": disk("/"),
        "data": disk("/data"),
    }


if __name__ == "__main__":
    print(json.dumps(main(sys.argv[1], sys.argv[2])))
