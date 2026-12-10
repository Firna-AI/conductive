import json
import os
import sys


def write(path, size, source):
    data = source.read(size + 1)
    if len(data) != size:
        raise ValueError("The input size does not match.")
    descriptor = os.open(path, os.O_WRONLY | os.O_TRUNC | os.O_NOFOLLOW)
    try:
        view = memoryview(data)
        while view:
            view = view[os.write(descriptor, view):]
        os.fsync(descriptor)
    finally:
        os.close(descriptor)


if __name__ == "__main__":
    config = json.loads(sys.argv[1])
    write(config["path"], config["sizeBytes"], sys.stdin.buffer)
