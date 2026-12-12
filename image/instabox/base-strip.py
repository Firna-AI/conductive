#!/usr/bin/python3
"""Strip the ci template's extra software from an imported Instabox machine.

The operator build runs this as root on a machine from the imported snapshot:
  base-strip.py <inputs folder>
The folder holds base-list.json, restore.tar, image-files.txt.gz,
provider-notes.py, and the two provider notes units. The script prints one
JSON object. A failed step prints its name and exits 1. The apt purge runs
only when its simulated removal set equals the saved list and no package of
that set owns a file of the image, so a changed template or image stops the
build first.

The import keeps the template's package database but the image's debconf
database. A purge script that asks debconf a question of the template then
fails, so the list names the packages whose purge script the build removes.
"""

import gzip
import json
import os
import pwd
import shutil
import subprocess
import sys

USER_ID = 1000
HOME_LINE = (
    "/data/home /home/user none "
    "bind,nofail,x-systemd.requires-mounts-for=/data,"
    "x-systemd.before=user@1000.service 0 0\n"
)
HOME_DROP_IN = "[Unit]\nRequiresMountsFor=/home/user\n"
NOTES_DIR = "/usr/local/lib/conductive-instabox"


class StepError(Exception):
    """A failed step with a fixed name and safe details."""

    def __init__(self, step, details=None):
        super().__init__(step)
        self.step = step
        self.details = details or {}


def run(step, *arguments, environment=None):
    result = subprocess.run(
        arguments, capture_output=True, text=True, env=environment
    )
    if result.returncode != 0:
        lines = (result.stdout + result.stderr).strip().splitlines()[-5:]
        raise StepError(
            step,
            {"exitCode": result.returncode, "tail": [line[:200] for line in lines]},
        )
    return result.stdout


def purge_set(packages):
    output = run("purgeSimulation", "apt-get", "-s", "purge", *packages)
    return sorted(
        {line.split()[1] for line in output.splitlines() if line.startswith("Purg ")}
    )


def check_purge(spec):
    expected = sorted(set(spec["purgePackages"]) | set(spec["purgeAlsoRemoves"]))
    actual = purge_set(spec["purgePackages"])
    if actual != expected:
        raise StepError(
            "purgeSet",
            {
                "unexpected": sorted(set(actual) - set(expected)),
                "missing": sorted(set(expected) - set(actual)),
            },
        )
    return actual


def canonical(path):
    """The path through the real folders, as `/usr/lib` for merged `/lib`."""
    return os.path.join(os.path.realpath(os.path.dirname(path)), os.path.basename(path))


def check_overlap(inputs, packages):
    """Stops when a purged package owns a file that the image also has.

    The package database is the template's, so a purge of such a package
    would delete a file of the image, such as a library of the image's rustc.
    """
    with gzip.open(os.path.join(inputs, "image-files.txt.gz"), "rt") as file:
        image = {line.rstrip("\n") for line in file}
    overlapping = {}
    for package in packages:
        owned = run("purgeFiles", "dpkg-query", "-L", package).splitlines()
        shared = [
            path
            for path in owned
            if not os.path.isdir(path) and canonical(path) in image
        ]
        if shared:
            overlapping[package] = shared[:2]
    if overlapping:
        raise StepError("purgeOverlap", overlapping)


def swap_off():
    subprocess.run(["swapoff", "/data/swapfile"], capture_output=True)
    for path in ("/data/swapfile", "/data/.instabox-swapfile"):
        if os.path.lexists(path):
            os.unlink(path)
    os.makedirs("/etc/instabox", exist_ok=True)
    open("/etc/instabox/no-swap", "w").close()
    with open("/etc/fstab") as file:
        lines = file.readlines()
    kept = [line for line in lines if " swap " not in line and "\tswap\t" not in line]
    if kept != lines:
        with open("/etc/fstab", "w") as file:
            file.writelines(kept)


def remove_units(units):
    subprocess.run(["systemctl", "disable", "--now", *units], capture_output=True)
    for unit in units:
        for folder in ("/etc/systemd/system", "/usr/lib/systemd/system"):
            path = os.path.join(folder, unit)
            if os.path.lexists(path):
                os.unlink(path)


def remove_path(path):
    if os.path.islink(path) or os.path.isfile(path):
        os.unlink(path)
    elif os.path.isdir(path):
        shutil.rmtree(path)


def purge(spec):
    for mount in ("/data/home/.cargo", "/data/home/.rustup"):
        if os.path.ismount(mount):
            run("unmountRust", "umount", mount)
    for package in spec["purgeWithoutPostrm"]:
        script = f"/var/lib/dpkg/info/{package}.postrm"
        if os.path.lexists(script):
            os.unlink(script)
    environment = dict(os.environ, DEBIAN_FRONTEND="noninteractive")
    run("purge", "apt-get", "purge", "-y", *spec["purgePackages"], environment=environment)
    run("aptClean", "apt-get", "clean")


def remove_extras(spec):
    removed = 0
    for path in spec["removeFolders"]:
        if os.path.lexists(path):
            remove_path(path)
            removed += 1
    modules = "/usr/local/lib/node_modules"
    for name in os.listdir(modules):
        if name not in spec["keepNodeModules"]:
            remove_path(os.path.join(modules, name))
            removed += 1
    for name in os.listdir("/usr/local/bin"):
        if name not in spec["keepLocalBin"]:
            remove_path(os.path.join("/usr/local/bin", name))
            removed += 1
    return removed


def remove_dangling_links(spec):
    roots = tuple(path.rstrip("/") + "/" for path in spec["removeFolders"])
    removed = 0
    for folder in ("/usr/bin", "/usr/sbin", "/usr/local/sbin"):
        for name in os.listdir(folder):
            path = os.path.join(folder, name)
            if not os.path.islink(path) or os.path.exists(path):
                continue
            target = os.path.join(folder, os.readlink(path))
            if os.path.normpath(target).startswith(roots):
                os.unlink(path)
                removed += 1
    return removed


def install_files(inputs):
    run("restore", "tar", "-xpf", os.path.join(inputs, "restore.tar"), "-C", "/", "--unlink-first")
    os.makedirs(NOTES_DIR, mode=0o755, exist_ok=True)
    shutil.copyfile(os.path.join(inputs, "provider-notes.py"), f"{NOTES_DIR}/provider-notes.py")
    os.chmod(f"{NOTES_DIR}/provider-notes.py", 0o644)
    for unit in ("conductive-instabox-notes.path", "conductive-instabox-notes.service"):
        shutil.copyfile(os.path.join(inputs, unit), f"/etc/systemd/system/{unit}")
        os.chmod(f"/etc/systemd/system/{unit}", 0o644)
    drop_in = "/etc/systemd/system/conductive-e2b-computer-config.service.d"
    os.makedirs(drop_in, mode=0o755, exist_ok=True)
    with open(f"{drop_in}/home.conf", "w") as file:
        file.write(HOME_DROP_IN)


def set_home(home):
    """Sets the home of UID 1000 in place, as instabox-user renames entries:
    usermod refuses while the user has processes, such as this exec session."""
    with open("/etc/passwd") as file:
        lines = file.readlines()
    updated = []
    for line in lines:
        fields = line.rstrip("\n").split(":")
        if len(fields) == 7 and fields[2] == str(USER_ID):
            fields[5] = home
            line = ":".join(fields) + "\n"
        updated.append(line)
    temporary = "/etc/passwd.conductive-home"
    with open(temporary, "w") as file:
        file.writelines(updated)
    os.chmod(temporary, 0o644)
    os.chown(temporary, 0, 0)
    os.replace(temporary, "/etc/passwd")
    if pwd.getpwuid(USER_ID).pw_dir != home:
        raise StepError("homeEntry")


def move_home():
    set_home("/home/user")
    if not os.path.ismount("/home/user"):
        if os.path.isdir("/home/user"):
            shutil.rmtree("/home/user")
        os.makedirs("/home/user", mode=0o755)
        os.chown("/home/user", USER_ID, USER_ID)
    with open("/etc/fstab") as file:
        lines = file.readlines()
    if HOME_LINE not in lines:
        with open("/etc/fstab", "a") as file:
            file.write(HOME_LINE)


def main(inputs):
    with open(os.path.join(inputs, "base-list.json")) as file:
        spec = json.load(file)
    planned = check_purge(spec)
    check_overlap(inputs, planned)
    swap_off()
    remove_units(spec["removeUnits"])
    purge(spec)
    removed = remove_extras(spec)
    links = remove_dangling_links(spec)
    install_files(inputs)
    move_home()
    run("daemonReload", "systemctl", "daemon-reload")
    run("enable", "systemctl", "enable", *spec["enableUnits"])
    run("providerNotes", "/usr/bin/python3", f"{NOTES_DIR}/provider-notes.py")
    run("journal", "journalctl", "--rotate")
    run("journalVacuum", "journalctl", "--vacuum-time=1s")
    return {"ok": True, "purged": len(planned), "removed": removed, "links": links}


if __name__ == "__main__":
    try:
        print(json.dumps(main(sys.argv[1])))
    except StepError as error:
        print(json.dumps({"ok": False, "step": error.step, "details": error.details}))
        sys.exit(1)
