import json
import os
import sys


def start_line(pid):
    sys.stdout.write(json.dumps({"pid": pid}, separators=(",", ":")) + "\n")
    sys.stdout.flush()


def run(source, config):
    sys.argv = ["-c", config]
    exec(compile(source, "<conductive-helper>", "exec"), {"__name__": "__main__"})


def detach(source, config):
    read_end, write_end = os.pipe()
    child = os.fork()
    if child == 0:
        code = 1
        try:
            os.close(read_end)
            os.setsid()
            null = os.open(os.devnull, os.O_RDWR)
            os.dup2(null, 0)
            os.dup2(null, 2)
            os.dup2(write_end, 1)
            os.close(null)
            os.close(write_end)
            run(source, config)
            code = 0
        except SystemExit as error:
            code = error.code if isinstance(error.code, int) else 1
        finally:
            try:
                sys.stdout.flush()
            except OSError:
                pass
            os._exit(code)
    os.close(write_end)
    start_line(child)
    with os.fdopen(read_end, "rb") as output:
        line = output.readline(65536)
    if not line.endswith(b"\n"):
        sys.exit(1)
    sys.stdout.buffer.write(line)
    sys.stdout.flush()


def main(mode, source, config):
    if mode == "detach":
        detach(source, config)
        return
    start_line(os.getpid())
    run(source, config)


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2], sys.argv[3])
